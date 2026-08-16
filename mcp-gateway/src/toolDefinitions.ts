import { callBillingService, callCustomerService } from "./backendClient.js";

export interface ToolDefinition {
  name: string;
  description: string;
  category: "Customer Service" | "Billing Service";
  requiredPermission: string;
  inputSchema: {
    type: "object";
    properties: Record<string, any>;
    required?: string[];
  };
  handler: (args: any, userEmail: string) => Promise<any>;
}

export const MCP_TOOLS: ToolDefinition[] = [
  // ---------------- Customer Tools ----------------
  {
    name: "list_customers",
    description: "Search and list customer accounts with optional filters by status, tier, or keyword search.",
    category: "Customer Service",
    requiredPermission: "customers:read",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["ACTIVE", "SUSPENDED", "ONBOARDING", "INACTIVE"],
          description: "Optional customer account status filter",
        },
        tier: {
          type: "string",
          enum: ["STANDARD", "PREMIUM", "ENTERPRISE"],
          description: "Optional customer service tier filter",
        },
        search: {
          type: "string",
          description: "Search query across name, email, or company",
        },
      },
    },
    handler: async (args, userEmail) => {
      const params: Record<string, any> = {};
      if (args.status) params.status = args.status;
      if (args.tier) params.tier = args.tier;
      if (args.search) params.search = args.search;
      return await callCustomerService("GET", "/api/customers", undefined, params, userEmail);
    },
  },
  {
    name: "get_customer",
    description: "Retrieve comprehensive details for a specific customer by their ID.",
    category: "Customer Service",
    requiredPermission: "customers:read",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Customer identifier (e.g. CUST-101)",
        },
      },
      required: ["id"],
    },
    handler: async (args, userEmail) => {
      return await callCustomerService("GET", `/api/customers/${encodeURIComponent(args.id)}`, undefined, undefined, userEmail);
    },
  },
  {
    name: "get_recent_customers",
    description: "Get the most recently registered customers ordered by registration date descending.",
    category: "Customer Service",
    requiredPermission: "customers:read",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Number of recent customers to retrieve (default: 5, max: 50)",
        },
      },
    },
    handler: async (args, userEmail) => {
      const limit = args.limit || 5;
      return await callCustomerService("GET", "/api/customers/recent", undefined, { limit }, userEmail);
    },
  },
  {
    name: "create_customer",
    description: "Register a new customer profile with company info, contact details, service tier, and credit limit.",
    category: "Customer Service",
    requiredPermission: "customers:write",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Full name or primary contact name" },
        email: { type: "string", description: "Customer business email address" },
        company: { type: "string", description: "Company or organization name" },
        phone: { type: "string", description: "Contact phone number" },
        address: { type: "string", description: "Physical or billing address" },
        tier: {
          type: "string",
          enum: ["STANDARD", "PREMIUM", "ENTERPRISE"],
          description: "Service tier plan",
        },
        creditLimit: { type: "number", description: "Credit limit in USD" },
      },
      required: ["name", "email", "company", "tier"],
    },
    handler: async (args, userEmail) => {
      return await callCustomerService("POST", "/api/customers", args, undefined, userEmail);
    },
  },
  {
    name: "update_customer",
    description: "Update existing customer details such as status, tier, contact info, or credit limit.",
    category: "Customer Service",
    requiredPermission: "customers:write",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Customer ID (e.g. CUST-101)" },
        name: { type: "string", description: "Updated name" },
        email: { type: "string", description: "Updated email" },
        company: { type: "string", description: "Updated company name" },
        phone: { type: "string", description: "Updated phone number" },
        address: { type: "string", description: "Updated address" },
        tier: {
          type: "string",
          enum: ["STANDARD", "PREMIUM", "ENTERPRISE"],
          description: "Updated service tier",
        },
        status: {
          type: "string",
          enum: ["ACTIVE", "SUSPENDED", "ONBOARDING", "INACTIVE"],
          description: "Updated account status",
        },
        creditLimit: { type: "number", description: "Updated credit limit in USD" },
      },
      required: ["id"],
    },
    handler: async (args, userEmail) => {
      const { id, ...body } = args;
      return await callCustomerService("PATCH", `/api/customers/${encodeURIComponent(id)}`, body, undefined, userEmail);
    },
  },
  {
    name: "block_customer",
    description: "Block or suspend a customer account by customer ID with an optional reason.",
    category: "Customer Service",
    requiredPermission: "customers:write",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Customer ID to block (e.g. CUST-101)" },
        reason: { type: "string", description: "Reason for administrative block" },
      },
      required: ["id"],
    },
    handler: async (args, userEmail) => {
      const params: Record<string, any> = {};
      if (args.reason) params.reason = args.reason;
      return await callCustomerService("PATCH", `/api/customers/${encodeURIComponent(args.id)}/block`, undefined, params, userEmail);
    },
  },

  // ---------------- Billing Tools ----------------
  {
    name: "list_invoices",
    description: "Retrieve customer invoices with optional filters by customer ID or status (PAID, PENDING, OVERDUE, CANCELLED).",
    category: "Billing Service",
    requiredPermission: "billing:read",
    inputSchema: {
      type: "object",
      properties: {
        customerId: {
          type: "string",
          description: "Filter invoices for a specific Customer ID (e.g. CUST-101)",
        },
        status: {
          type: "string",
          enum: ["PAID", "PENDING", "OVERDUE", "CANCELLED"],
          description: "Filter by payment status",
        },
      },
    },
    handler: async (args, userEmail) => {
      const params: Record<string, any> = {};
      if (args.customerId) params.customerId = args.customerId;
      if (args.status) params.status = args.status;
      return await callBillingService("GET", "/api/invoices", undefined, params, userEmail);
    },
  },
  {
    name: "get_invoice",
    description: "Get full invoice details including itemized line items and tax calculations.",
    category: "Billing Service",
    requiredPermission: "billing:read",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Invoice identifier (e.g. INV-1001)",
        },
      },
      required: ["id"],
    },
    handler: async (args, userEmail) => {
      return await callBillingService("GET", `/api/invoices/${encodeURIComponent(args.id)}`, undefined, undefined, userEmail);
    },
  },
  {
    name: "create_invoice",
    description: "Generate a new itemized billing invoice for a customer.",
    category: "Billing Service",
    requiredPermission: "billing:write",
    inputSchema: {
      type: "object",
      properties: {
        customerId: { type: "string", description: "Target Customer ID (e.g. CUST-101)" },
        customerName: { type: "string", description: "Customer display name" },
        items: {
          type: "array",
          description: "List of invoice line items",
          items: {
            type: "object",
            properties: {
              description: { type: "string", description: "Item or service description" },
              quantity: { type: "number", description: "Item quantity" },
              unitPrice: { type: "number", description: "Price per unit in USD" },
            },
            required: ["description", "quantity", "unitPrice"],
          },
        },
        dueDate: { type: "string", description: "Due date in YYYY-MM-DD format" },
        notes: { type: "string", description: "Invoice terms or special notes" },
      },
      required: ["customerId", "items"],
    },
    handler: async (args, userEmail) => {
      return await callBillingService("POST", "/api/invoices", args, undefined, userEmail);
    },
  },
  {
    name: "pay_invoice",
    description: "Process and record a payment for an outstanding or overdue invoice.",
    category: "Billing Service",
    requiredPermission: "billing:pay",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Invoice identifier to mark as paid (e.g. INV-1002)",
        },
      },
      required: ["id"],
    },
    handler: async (args, userEmail) => {
      return await callBillingService("PATCH", `/api/invoices/${encodeURIComponent(args.id)}/pay`, undefined, undefined, userEmail);
    },
  },
  {
    name: "get_customer_billing_summary",
    description: "Calculate overall financial standing for a customer, including total billed, total paid, and overdue balances.",
    category: "Billing Service",
    requiredPermission: "billing:read",
    inputSchema: {
      type: "object",
      properties: {
        customerId: {
          type: "string",
          description: "Customer identifier (e.g. CUST-101)",
        },
      },
      required: ["customerId"],
    },
    handler: async (args, userEmail) => {
      return await callBillingService("GET", `/api/invoices/summary/${encodeURIComponent(args.customerId)}`, undefined, undefined, userEmail);
    },
  },
];
