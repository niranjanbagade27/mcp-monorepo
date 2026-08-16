import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { MCP_TOOLS } from "./toolDefinitions.js";
import { evaluateAuthorization } from "./authClient.js";
import { telemetry } from "./telemetry.js";
import { checkServicesHealth } from "./backendClient.js";

dotenv.config();

const PORT = parseInt(process.env.PORT || "4000", 10);
const app = express();

app.use(cors());
app.use(express.json());

// Track active MCP SSE transports
const activeTransports = new Map<string, SSEServerTransport>();

// Initialize MCP Server instance
const mcpServer = new Server(
  {
    name: "enterprise-mcp-gateway",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
      prompts: {},
    },
  }
);

// ---------------- 1. MCP Tools Handler ----------------
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => {
  telemetry.logEvent("INFO", "SYSTEM", "mcp-client", "Listing MCP Tools registered on Gateway");
  return {
    tools: MCP_TOOLS.map((t) => ({
      name: t.name,
      description: `[Required Permission: ${t.requiredPermission}] ${t.description}`,
      inputSchema: t.inputSchema,
    })),
  };
});

mcpServer.setRequestHandler(CallToolRequestSchema, async (request, extra) => {
  const { name, arguments: toolArgs } = request.params;
  const startTime = Date.now();

  // Extract auth token from extra context or arguments
  const token =
    (toolArgs as any)?._token ||
    (toolArgs as any)?.token ||
    (extra as any)?.token ||
    "token-alice-admin-xyz"; // fallback default demo token if not passed in stdio

  telemetry.recordRequest("mcp-client", name);

  const tool = MCP_TOOLS.find((t) => t.name === name);
  if (!tool) {
    telemetry.recordBackendError();
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Error: Tool '${name}' is not registered on this MCP Gateway.`,
        },
      ],
    };
  }

  // 1. Auth check
  const authResult = await evaluateAuthorization(token, name);
  if (!authResult.authorized) {
    const errorMsg = `[SECURITY BLOCK 403] User '${authResult.email || "Unknown"}' is NOT authorized to execute tool '${name}'. Reason: ${authResult.reason}`;
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: errorMsg,
        },
      ],
    };
  }

  // 2. Execute tool
  try {
    const cleanArgs = { ...(toolArgs || {}) };
    delete cleanArgs._token;
    delete cleanArgs.token;

    const result = await tool.handler(cleanArgs, authResult.email || "authenticated-user");
    const duration = Date.now() - startTime;
    telemetry.recordSuccess(duration);

    telemetry.logEvent(
      "INFO",
      "TOOL_EXECUTION",
      authResult.email || "authenticated-user",
      `Tool '${name}' executed successfully`,
      name,
      duration,
      200
    );

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (err: any) {
    telemetry.recordBackendError();
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Backend Execution Error: ${err.message}`,
        },
      ],
    };
  }
});

// ---------------- 2. MCP Resources Handler ----------------
mcpServer.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "system://health",
        name: "Microservices & Gateway Health Status",
        mimeType: "application/json",
      },
      {
        uri: "audit://security-log",
        name: "Live Security Violations and Access Control Logs",
        mimeType: "application/json",
      },
      {
        uri: "metrics://gateway-stats",
        name: "Real-time Gateway Metrics and Request Counts",
        mimeType: "application/json",
      },
    ],
  };
});

mcpServer.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  const servicesHealth = await checkServicesHealth();

  if (uri === "system://health") {
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              gateway: "UP",
              ...servicesHealth,
              timestamp: new Date().toISOString(),
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (uri === "audit://security-log") {
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(telemetry.getRecentViolations(), null, 2),
        },
      ],
    };
  }

  if (uri === "metrics://gateway-stats") {
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(telemetry.getMetrics(servicesHealth), null, 2),
        },
      ],
    };
  }

  throw new Error(`Resource URI '${uri}' not found`);
});

// ---------------- 3. MCP Prompts Handler ----------------
mcpServer.setRequestHandler(ListPromptsRequestSchema, async () => {
  return {
    prompts: [
      {
        name: "customer_billing_audit",
        description: "Perform a comprehensive financial standing and invoice audit for a customer",
        arguments: [
          {
            name: "customerId",
            description: "The customer ID (e.g. CUST-101)",
            required: true,
          },
        ],
      },
      {
        name: "recent_onboarding_review",
        description: "Analyze the most recently onboarded customers and open accounts",
        arguments: [
          {
            name: "limit",
            description: "Number of recent customers to review (default: 5)",
            required: false,
          },
        ],
      },
    ],
  };
});

mcpServer.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: promptArgs } = request.params;

  if (name === "customer_billing_audit") {
    const customerId = promptArgs?.customerId || "CUST-101";
    return {
      description: `Perform billing and customer standing audit for ${customerId}`,
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Please audit customer '${customerId}'. Step 1: Retrieve customer details using get_customer. Step 2: Retrieve billing summary and list of all invoices. Step 3: Identify any overdue invoices and report current credit standing.`,
          },
        },
      ],
    };
  }

  if (name === "recent_onboarding_review") {
    const limit = promptArgs?.limit || "5";
    return {
      description: "Review recent customer registrations and status",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Fetch the top ${limit} most recent customers using get_recent_customers, check their service tiers and statuses, and summarize any action items.`,
          },
        },
      ],
    };
  }

  throw new Error(`Prompt '${name}' not found`);
});

// ---------------- 4. SSE Transport Endpoints ----------------
app.get("/sse", async (req: Request, res: Response) => {
  console.log("[MCP-GATEWAY] Client connecting via SSE transport...");
  const transport = new SSEServerTransport("/messages", res);
  const sessionId = transport.sessionId;
  activeTransports.set(sessionId, transport);

  req.on("close", () => {
    console.log(`[MCP-GATEWAY] SSE Session closed: ${sessionId}`);
    activeTransports.delete(sessionId);
  });

  await mcpServer.connect(transport);
});

app.post("/messages", async (req: Request, res: Response) => {
  const sessionId = req.query.sessionId as string;
  const transport = activeTransports.get(sessionId);

  if (!transport) {
    res.status(404).json({ error: "SSE Transport session not found" });
    return;
  }

  await transport.handlePostMessage(req, res);
});

// ---------------- 5. REST Tool Execution Bridge ----------------
app.post("/api/gateway/execute-tool", async (req: Request, res: Response) => {
  const startTime = Date.now();
  const authHeader = req.headers.authorization;
  const token =
    req.body.token ||
    (authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null);
  const toolName = req.body.toolName;
  const toolArgs = req.body.arguments || {};
  const requestedBy = req.body.userEmail || "anonymous";

  telemetry.recordRequest(requestedBy, toolName);

  if (!toolName) {
    res.status(400).json({ error: "Missing required parameter 'toolName'" });
    return;
  }

  const tool = MCP_TOOLS.find((t) => t.name === toolName);
  if (!tool) {
    telemetry.recordBackendError();
    res.status(404).json({ error: `Tool '${toolName}' not found on MCP Gateway` });
    return;
  }

  // 1. Evaluate Authorization via Auth Service
  const authEvaluation = await evaluateAuthorization(token, toolName);
  if (!authEvaluation.authorized) {
    res.status(403).json({
      success: false,
      authorized: false,
      error: `Security Violation: ${authEvaluation.reason}`,
      authEvaluation,
      executionTrace: {
        step1_toolSelected: { toolName, arguments: toolArgs },
        step2_authValidation: {
          decision: "DENIED",
          statusCode: 403,
          requiredPermission: tool.requiredPermission,
          reason: authEvaluation.reason,
        },
        step3_backendDispatch: { skipped: true },
        durationMs: Date.now() - startTime,
      },
    });
    return;
  }

  // 2. Dispatch to Backend Microservice
  try {
    const userEmail = authEvaluation.email || requestedBy;
    const result = await tool.handler(toolArgs, userEmail);
    const duration = Date.now() - startTime;
    telemetry.recordSuccess(duration);

    telemetry.logEvent(
      "INFO",
      "TOOL_EXECUTION",
      userEmail,
      `Tool '${toolName}' executed successfully`,
      toolName,
      duration,
      200
    );

    res.json({
      success: true,
      authorized: true,
      toolName,
      result,
      authEvaluation,
      executionTrace: {
        step1_toolSelected: { toolName, arguments: toolArgs },
        step2_authValidation: {
          decision: "APPROVED",
          statusCode: 200,
          user: authEvaluation.email,
          role: authEvaluation.role,
          requiredPermission: tool.requiredPermission,
        },
        step3_backendDispatch: {
          targetService: tool.category,
          status: "SUCCESS",
        },
        durationMs: duration,
      },
    });
  } catch (error: any) {
    const duration = Date.now() - startTime;
    telemetry.recordBackendError();
    res.status(500).json({
      success: false,
      authorized: true,
      error: error.message,
      authEvaluation,
      executionTrace: {
        step1_toolSelected: { toolName, arguments: toolArgs },
        step2_authValidation: {
          decision: "APPROVED",
          statusCode: 200,
          user: authEvaluation.email,
          role: authEvaluation.role,
        },
        step3_backendDispatch: {
          targetService: tool.category,
          status: "FAILED",
          error: error.message,
        },
        durationMs: duration,
      },
    });
  }
});

// ---------------- 6. Telemetry & Observability Endpoints ----------------
app.get("/api/gateway/metrics", async (_req: Request, res: Response) => {
  const servicesHealth = await checkServicesHealth();
  res.json(telemetry.getMetrics(servicesHealth));
});

app.get("/api/gateway/audit-logs", (req: Request, res: Response) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 100;
  res.json(telemetry.getRecentLogs(limit));
});

app.get("/api/gateway/violations", (_req: Request, res: Response) => {
  res.json(telemetry.getRecentViolations());
});

app.get("/api/gateway/tools", (_req: Request, res: Response) => {
  res.json(
    MCP_TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      category: t.category,
      requiredPermission: t.requiredPermission,
      inputSchema: t.inputSchema,
    }))
  );
});

app.get("/api/gateway/health", async (_req: Request, res: Response) => {
  const servicesHealth = await checkServicesHealth();
  res.json({
    status: "UP",
    service: "mcp-gateway",
    servicesHealth,
    timestamp: new Date().toISOString(),
  });
});

// Start listening
app.listen(PORT, () => {
  console.log(`\n===============================================================`);
  console.log(`  🛡️  MODEL CONTEXT PROTOCOL (MCP) GATEWAY RUNNING ON PORT ${PORT}`);
  console.log(`  - MCP SSE Transport: http://localhost:${PORT}/sse`);
  console.log(`  - Tool Execution API: POST http://localhost:${PORT}/api/gateway/execute-tool`);
  console.log(`  - Telemetry & Metrics: GET http://localhost:${PORT}/api/gateway/metrics`);
  console.log(`  - Registered MCP Tools: ${MCP_TOOLS.length} domain tools`);
  console.log(`===============================================================\n`);
});
