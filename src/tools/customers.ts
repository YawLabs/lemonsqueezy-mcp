import { z } from "zod";
import { apiPatch, apiPost, encodePath, getHandler, listHandler, lsIdSchema } from "../api.js";
import { ToolInputError } from "../guardrails.js";

export const customerTools = [
  {
    name: "ls_get_customer",
    authorityClass: "pii" as const,
    description:
      "Get a specific customer by ID, including name, email, city, country, MRR, total revenue, and customer portal URL.",
    annotations: {
      title: "Get customer",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: z.object({
      customerId: lsIdSchema.describe("The customer ID"),
      include: z
        .string()
        .max(10000)
        .optional()
        .describe(
          "Comma-separated related resources to include (e.g. 'store,orders,subscriptions,license-keys,affiliates')",
        ),
    }),
    handler: getHandler("/customers", "customerId"),
  },
  {
    name: "ls_list_customers",
    authorityClass: "pii" as const,
    description:
      "List all customers, optionally filtered by store or email. Results are paginated — check meta.page in the response for currentPage, lastPage, and total.",
    annotations: {
      title: "List customers",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: z.object({
      storeId: lsIdSchema.optional().describe("Filter by store ID"),
      email: z.string().email().max(320).optional().describe("Filter by customer email"),
      include: z
        .string()
        .max(10000)
        .optional()
        .describe(
          "Comma-separated related resources to include (e.g. 'store,orders,subscriptions,license-keys,affiliates')",
        ),
      pageNumber: z.number().int().min(1).optional().describe("Page number (1-indexed)"),
      pageSize: z.number().int().min(1).max(100).optional().describe("Results per page (1-100)"),
    }),
    handler: listHandler("/customers", { storeId: "store_id", email: "email" }),
  },
  {
    name: "ls_create_customer",
    authorityClass: "pii" as const,
    description: "Create a new customer in a store.",
    annotations: {
      title: "Create customer",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: z.object({
      storeId: lsIdSchema.describe("The store ID to create the customer in"),
      name: z.string().max(10000).describe("Customer's full name"),
      email: z.string().email().max(320).describe("Customer's email address"),
      city: z.string().max(10000).optional().describe("Customer's city"),
      region: z.string().max(10000).optional().describe("Customer's region/state"),
      country: z.string().max(10000).optional().describe("Customer's country (ISO 3166-1 alpha-2 code, e.g. 'US')"),
    }),
    handler: async (input: {
      storeId: string;
      name: string;
      email: string;
      city?: string;
      region?: string;
      country?: string;
    }) => {
      const attributes: Record<string, unknown> = {
        name: input.name,
        email: input.email,
      };
      if (input.city !== undefined) attributes.city = input.city;
      if (input.region !== undefined) attributes.region = input.region;
      if (input.country !== undefined) attributes.country = input.country;

      return apiPost("/customers", {
        data: {
          type: "customers",
          attributes,
          relationships: {
            store: { data: { type: "stores", id: input.storeId } },
          },
        },
      });
    },
  },
  {
    name: "ls_update_customer",
    authorityClass: "pii" as const,
    description:
      "Update an existing customer's name, email, city, region, country, or status. The only supported status value is 'archived'; setting it here archives the customer, the same operation as the dedicated archive-customer tool, and is treated as destructive (rate-limited and audited). Other field edits are not.",
    annotations: {
      title: "Update customer",
      readOnlyHint: false,
      // Static true: MCP defines false as "only additive updates", and every
      // field here overwrites the existing value (status can archive). The
      // predicate below still decides per call whether the server-side
      // destructive limiter and audit log engage (isDestructiveCall in
      // guardrails.ts never reads this hint when a predicate exists).
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    // Setting status to "archived" via this tool is the same operation as
    // ls_archive_customer and must engage the same rate limiter / audit log;
    // otherwise the dedicated archive tool's destructive flag becomes a side
    // channel anyone can route around. Other field edits (name, email,
    // address) stay on the regular path. The schema constrains `status` to
    // the literal "archived" so a typo ("archive", "Archived") fails at
    // validation rather than slipping past the predicate as a non-destructive
    // PATCH that the API would 422 anyway.
    isDestructive: (input: Record<string, unknown>) => input.status === "archived",
    inputSchema: z.object({
      customerId: lsIdSchema.describe("The customer ID to update"),
      name: z.string().max(10000).optional().describe("New name"),
      email: z.string().email().max(320).optional().describe("New email"),
      city: z.string().max(10000).optional().describe("New city"),
      region: z.string().max(10000).optional().describe("New region/state"),
      country: z.string().max(10000).optional().describe("New country (ISO 3166-1 alpha-2 code)"),
      status: z
        .literal("archived")
        .optional()
        .describe("Set to 'archived' to archive the customer. Same effect as the dedicated archive-customer tool."),
    }),
    handler: async (input: {
      customerId: string;
      name?: string;
      email?: string;
      city?: string;
      region?: string;
      country?: string;
      status?: "archived";
    }) => {
      const attributes: Record<string, unknown> = {};
      if (input.name !== undefined) attributes.name = input.name;
      if (input.email !== undefined) attributes.email = input.email;
      if (input.city !== undefined) attributes.city = input.city;
      if (input.region !== undefined) attributes.region = input.region;
      if (input.country !== undefined) attributes.country = input.country;
      if (input.status !== undefined) attributes.status = input.status;

      // An empty PATCH is a meaningless call that the API would reject with a
      // less clear message. Reject locally so the caller sees what they did
      // wrong before a round-trip. Matches ls_update_webhook /
      // ls_update_subscription / ls_update_license_key.
      if (Object.keys(attributes).length === 0) {
        throw new ToolInputError(
          "ls_update_customer requires at least one of: name, email, city, region, country, status",
        );
      }

      return apiPatch(`/customers/${encodePath(input.customerId)}`, {
        data: {
          type: "customers",
          id: input.customerId,
          attributes,
        },
      });
    },
  },
  {
    name: "ls_archive_customer",
    authorityClass: "pii" as const,
    description:
      "Archive a customer. Sets their status to 'archived'. This is reversible by updating their status back.",
    annotations: {
      title: "Archive customer",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: z.object({
      customerId: lsIdSchema.describe("The customer ID to archive"),
    }),
    handler: async (input: { customerId: string }) => {
      return apiPatch(`/customers/${encodePath(input.customerId)}`, {
        data: {
          type: "customers",
          id: input.customerId,
          attributes: { status: "archived" },
        },
      });
    },
  },
] as const;
