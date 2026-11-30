import { z } from "zod";
import { apiDelete, apiPatch, encodePath, getHandler, listHandler, lsIdSchema } from "../api.js";
import { ToolInputError } from "../guardrails.js";

export const subscriptionTools = [
  {
    name: "ls_get_subscription",
    authorityClass: "read" as const,
    description:
      "Get a specific subscription by ID, including status, billing interval, renewal date, and customer info.",
    annotations: {
      title: "Get subscription",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: z.object({
      subscriptionId: lsIdSchema.describe("The subscription ID"),
      include: z
        .string()
        .max(10000)
        .optional()
        .describe(
          "Comma-separated related resources to include (e.g. 'store,customer,order,order-item,product,variant,subscription-items,subscription-invoices')",
        ),
    }),
    handler: getHandler("/subscriptions", "subscriptionId"),
  },
  {
    name: "ls_list_subscriptions",
    authorityClass: "read" as const,
    description:
      "List all subscriptions, optionally filtered by store, order, product, variant, or status. Results are paginated — check meta.page in the response for currentPage, lastPage, and total.",
    annotations: {
      title: "List subscriptions",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: z.object({
      storeId: lsIdSchema.optional().describe("Filter by store ID"),
      orderId: lsIdSchema.optional().describe("Filter by order ID"),
      orderItemId: lsIdSchema.optional().describe("Filter by order item ID"),
      productId: lsIdSchema.optional().describe("Filter by product ID"),
      variantId: lsIdSchema.optional().describe("Filter by variant ID"),
      userEmail: z.string().email().max(320).optional().describe("Filter by user email"),
      status: z
        .enum(["on_trial", "active", "paused", "past_due", "unpaid", "cancelled", "expired"])
        .optional()
        .describe("Filter by subscription status"),
      include: z
        .string()
        .max(10000)
        .optional()
        .describe(
          "Comma-separated related resources to include (e.g. 'store,customer,order,order-item,product,variant')",
        ),
      pageNumber: z.number().int().min(1).optional().describe("Page number (1-indexed)"),
      pageSize: z.number().int().min(1).max(100).optional().describe("Results per page (1-100)"),
    }),
    handler: listHandler("/subscriptions", {
      storeId: "store_id",
      orderId: "order_id",
      orderItemId: "order_item_id",
      productId: "product_id",
      variantId: "variant_id",
      userEmail: "user_email",
      status: "status",
    }),
  },
  {
    name: "ls_update_subscription",
    authorityClass: "recurring" as const,
    description:
      "Update a subscription. Can change the variant (plan switch), pause/unpause, set billing anchor, or update invoice details. Pausing (`pause: 'void'` or `'free'`), switching plan (`variantId`), changing the billing anchor (`billingAnchor`), invoicing immediately (`invoiceImmediately: true`), or changing the trial end (`trialEndsAt`) changes what the customer pays or when, and is treated as destructive (rate-limited and audited); resuming (`pause: 'resume'`), un-cancelling (`cancelled: false`), `invoiceImmediately: false` and `disableProrations` are not. Cancellation is not done here; it is a separate cancel-subscription operation.",
    annotations: {
      title: "Update subscription",
      readOnlyHint: false,
      // Static true: MCP defines false as "only additive updates", and
      // several inputs here pause, re-plan or re-bill the customer. The
      // predicate below still decides per call whether the server-side
      // destructive limiter and audit log engage (isDestructiveCall in
      // guardrails.ts never reads this hint when a predicate exists).
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    // The calls that change what the customer pays, or when, are destructive
    // so they engage the rate limiter and audit log:
    //   - pause "void" / "free"     pauses the subscription
    //   - variantId                 plan switch
    //   - billingAnchor             per LemonSqueezy's update-subscription docs,
    //                               a new anchor issues a paid, prorated trial
    //                               that is charged when it ends
    //   - invoiceImmediately: true  per the same docs, the update is charged
    //                               now: a prorated invoice is generated and
    //                               payment attempted
    //   - trialEndsAt (any value)   ending or shortening a trial brings the
    //                               first charge forward; extending it does
    //                               not, but telling which needs a fetch, so
    //                               any change (null included) counts
    // Intentional exclusions:
    //   - pause === "resume"        un-pause
    //   - cancelled === false       un-cancel before expiry
    //     These two are a consistent pair: each reverses a destructive action
    //     and returns the customer to billing they had already agreed to, so
    //     they are treated alike.
    //   - invoiceImmediately: false the default proration behaviour
    //   - disableProrations         toggle on plan-change behavior; the plan
    //                               change itself (variantId) already counts
    isDestructive: (input: Record<string, unknown>) =>
      (typeof input.pause === "string" && input.pause !== "resume") ||
      typeof input.variantId === "string" ||
      input.billingAnchor !== undefined ||
      input.invoiceImmediately === true ||
      input.trialEndsAt !== undefined,
    inputSchema: z.object({
      subscriptionId: lsIdSchema.describe("The subscription ID to update"),
      variantId: lsIdSchema.optional().describe("New variant ID for plan switching"),
      pause: z
        .enum(["void", "free", "resume"])
        .optional()
        .describe("Pause mode: 'void' (pause, skip billing), 'free' (pause, keep access free), or 'resume' to unpause"),
      cancelled: z
        .literal(false)
        .optional()
        .describe(
          "Set to false to un-cancel a subscription before it expires. Cancelling is a separate cancel-subscription operation, not this field.",
        ),
      billingAnchor: z.number().int().min(1).max(28).optional().describe("Day of month (1-28) to anchor billing to"),
      invoiceImmediately: z
        .boolean()
        .optional()
        .describe("If true, invoice immediately when updating (default false for prorated changes)"),
      disableProrations: z.boolean().optional().describe("If true, disable prorations when changing plans"),
      trialEndsAt: z
        .string()
        .max(10000)
        .nullable()
        .optional()
        .describe("Set trial end date (ISO 8601 format). Set to null to end trial immediately."),
    }),
    handler: async (input: {
      subscriptionId: string;
      variantId?: string;
      pause?: string;
      cancelled?: false;
      billingAnchor?: number;
      invoiceImmediately?: boolean;
      disableProrations?: boolean;
      trialEndsAt?: string | null;
    }) => {
      const attributes: Record<string, unknown> = {};
      if (input.variantId !== undefined) attributes.variant_id = Number(input.variantId);
      if (input.pause !== undefined) attributes.pause = input.pause === "resume" ? null : { mode: input.pause };
      if (input.cancelled !== undefined) attributes.cancelled = input.cancelled;
      if (input.billingAnchor !== undefined) attributes.billing_anchor = input.billingAnchor;
      if (input.invoiceImmediately !== undefined) attributes.invoice_immediately = input.invoiceImmediately;
      if (input.disableProrations !== undefined) attributes.disable_prorations = input.disableProrations;
      if (input.trialEndsAt !== undefined) attributes.trial_ends_at = input.trialEndsAt;

      // An empty PATCH is a meaningless call that the API would reject with a
      // less clear message. Reject locally so the caller sees what they did
      // wrong before a round-trip. Matches ls_update_webhook /
      // ls_update_customer / ls_update_license_key.
      if (Object.keys(attributes).length === 0) {
        throw new ToolInputError(
          "ls_update_subscription requires at least one of: variantId, pause, cancelled, billingAnchor, invoiceImmediately, disableProrations, trialEndsAt",
        );
      }

      return apiPatch(`/subscriptions/${encodePath(input.subscriptionId)}`, {
        data: {
          type: "subscriptions",
          id: input.subscriptionId,
          attributes,
        },
      });
    },
  },
  {
    name: "ls_cancel_subscription",
    authorityClass: "recurring" as const,
    description:
      "Cancel a subscription. The subscription remains active until the end of the current billing period, then expires.",
    annotations: {
      title: "Cancel subscription",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: z.object({
      subscriptionId: lsIdSchema.describe("The subscription ID to cancel"),
    }),
    handler: async (input: { subscriptionId: string }) => {
      return apiDelete(`/subscriptions/${encodePath(input.subscriptionId)}`);
    },
  },
] as const;
