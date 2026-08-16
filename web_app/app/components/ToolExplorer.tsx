"use client";

import React, { useState } from "react";
import { Server, Play, Shield, CheckCircle2, XCircle, Code, ChevronRight } from "lucide-react";
import axios from "axios";
import { Persona } from "./PersonaSwitcher";

interface ToolItem {
  name: string;
  category: "Customer Service" | "Billing Service";
  description: string;
  requiredPermission: string;
  inputSchema: any;
  defaultPayload: string;
}

const TOOLS_CATALOG: ToolItem[] = [
  {
    name: "list_customers",
    category: "Customer Service",
    description: "Search and list customer accounts with optional status/tier filters.",
    requiredPermission: "customers:read",
    inputSchema: {
      status: "ACTIVE | SUSPENDED | ONBOARDING | INACTIVE (optional)",
      tier: "STANDARD | PREMIUM | ENTERPRISE (optional)",
      search: "string (optional)",
    },
    defaultPayload: JSON.stringify({ status: "ACTIVE" }, null, 2),
  },
  {
    name: "get_customer",
    category: "Customer Service",
    description: "Retrieve complete profile for a customer by ID.",
    requiredPermission: "customers:read",
    inputSchema: { id: "string (e.g. CUST-101)" },
    defaultPayload: JSON.stringify({ id: "CUST-101" }, null, 2),
  },
  {
    name: "get_recent_customers",
    category: "Customer Service",
    description: "Retrieve top K most recent customers ordered by registration date descending.",
    requiredPermission: "customers:read",
    inputSchema: { limit: "number (default: 5)" },
    defaultPayload: JSON.stringify({ limit: 3 }, null, 2),
  },
  {
    name: "create_customer",
    category: "Customer Service",
    description: "Register a new customer profile into Customer Service.",
    requiredPermission: "customers:write",
    inputSchema: {
      name: "string",
      email: "string",
      company: "string",
      phone: "string",
      address: "string",
      tier: "STANDARD | PREMIUM | ENTERPRISE",
      creditLimit: "number",
    },
    defaultPayload: JSON.stringify(
      {
        name: "Quantum Dynamics",
        email: "contact@quantumdyn.io",
        company: "Quantum Dynamics Corp",
        phone: "+1-555-8822",
        address: "500 Silicon Alley, NY",
        tier: "ENTERPRISE",
        creditLimit: 100000,
      },
      null,
      2
    ),
  },
  {
    name: "update_customer",
    category: "Customer Service",
    description: "Update existing customer status, tier, or contact details.",
    requiredPermission: "customers:write",
    inputSchema: {
      id: "string",
      tier: "STANDARD | PREMIUM | ENTERPRISE (optional)",
      status: "ACTIVE | SUSPENDED | ONBOARDING (optional)",
      creditLimit: "number (optional)",
    },
    defaultPayload: JSON.stringify({ id: "CUST-101", tier: "ENTERPRISE" }, null, 2),
  },
  {
    name: "block_customer",
    category: "Customer Service",
    description: "Block or suspend a customer account by ID with an optional reason.",
    requiredPermission: "customers:write",
    inputSchema: {
      id: "string (e.g. CUST-103)",
      reason: "string (optional)",
    },
    defaultPayload: JSON.stringify({ id: "CUST-103", reason: "Suspicious fraudulent activity detected" }, null, 2),
  },
  {
    name: "list_invoices",
    category: "Billing Service",
    description: "Retrieve customer invoices with optional filters.",
    requiredPermission: "billing:read",
    inputSchema: {
      customerId: "string (optional)",
      status: "PAID | PENDING | OVERDUE | CANCELLED (optional)",
    },
    defaultPayload: JSON.stringify({ status: "OVERDUE" }, null, 2),
  },
  {
    name: "get_invoice",
    category: "Billing Service",
    description: "Get full itemized invoice details and tax breakdown.",
    requiredPermission: "billing:read",
    inputSchema: { id: "string (e.g. INV-1001)" },
    defaultPayload: JSON.stringify({ id: "INV-1001" }, null, 2),
  },
  {
    name: "create_invoice",
    category: "Billing Service",
    description: "Generate a new itemized billing invoice.",
    requiredPermission: "billing:write",
    inputSchema: {
      customerId: "string",
      customerName: "string",
      items: "Array<{ description: string, quantity: number, unitPrice: number }>",
      notes: "string (optional)",
    },
    defaultPayload: JSON.stringify(
      {
        customerId: "CUST-102",
        customerName: "TechNova Labs",
        items: [
          { description: "Custom Cloud Migration", quantity: 1, unitPrice: 4500.0 },
          { description: "Security Audit", quantity: 1, unitPrice: 2200.0 },
        ],
        notes: "Net 30 terms",
      },
      null,
      2
    ),
  },
  {
    name: "pay_invoice",
    category: "Billing Service",
    description: "Process payment and mark invoice as PAID.",
    requiredPermission: "billing:pay",
    inputSchema: { id: "string (e.g. INV-1002)" },
    defaultPayload: JSON.stringify({ id: "INV-1002" }, null, 2),
  },
  {
    name: "get_customer_billing_summary",
    category: "Billing Service",
    description: "Calculate overall financial standing for a customer.",
    requiredPermission: "billing:read",
    inputSchema: { customerId: "string (e.g. CUST-101)" },
    defaultPayload: JSON.stringify({ customerId: "CUST-101" }, null, 2),
  },
];

export function ToolExplorer({
  activePersona,
  onActivityLogged,
}: {
  activePersona: Persona;
  onActivityLogged: () => void;
}) {
  const [selectedTool, setSelectedTool] = useState<ToolItem>(TOOLS_CATALOG[0]);
  const [inputPayload, setInputPayload] = useState<string>(TOOLS_CATALOG[0].defaultPayload);
  const [isRunning, setIsRunning] = useState(false);
  const [executionResponse, setExecutionResponse] = useState<any>(null);

  const handleSelectTool = (tool: ToolItem) => {
    setSelectedTool(tool);
    setInputPayload(tool.defaultPayload);
    setExecutionResponse(null);
  };

  const handleExecute = async () => {
    setIsRunning(true);
    setExecutionResponse(null);
    let parsedArgs = {};
    try {
      parsedArgs = JSON.parse(inputPayload);
    } catch {
      setExecutionResponse({ error: "Invalid JSON in argument payload" });
      setIsRunning(false);
      return;
    }

    try {
      const resp = await axios.post("http://localhost:4000/api/gateway/execute-tool", {
        toolName: selectedTool.name,
        arguments: parsedArgs,
        token: activePersona.token,
        userEmail: activePersona.email,
      });
      setExecutionResponse(resp.data);
    } catch (err: any) {
      setExecutionResponse(err.response?.data || { error: err.message });
    } finally {
      setIsRunning(false);
      onActivityLogged();
    }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "20px" }}>
      {/* Tools List */}
      <div className="glass-panel" style={{ padding: "16px", maxHeight: "680px", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
          <Server size={18} color="#38bdf8" />
          <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>Registered MCP Tools ({TOOLS_CATALOG.length})</h3>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {TOOLS_CATALOG.map((t) => {
            const isSelected = selectedTool.name === t.name;
            const hasPermission = activePersona.permissions.includes(t.requiredPermission);

            return (
              <div
                key={t.name}
                onClick={() => handleSelectTool(t)}
                style={{
                  background: isSelected
                    ? "rgba(56, 189, 248, 0.15)"
                    : "rgba(15, 23, 42, 0.5)",
                  border: isSelected
                    ? "1px solid #38bdf8"
                    : "1px solid var(--border-subtle)",
                  borderRadius: "8px",
                  padding: "10px 12px",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
                className="glass-panel-interactive"
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: "0.8125rem",
                      fontFamily: "JetBrains Mono",
                      color: isSelected ? "#38bdf8" : "var(--text-primary)",
                    }}
                  >
                    {t.name}
                  </span>
                  <span
                    style={{
                      fontSize: "0.625rem",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: hasPermission ? "rgba(16, 185, 129, 0.15)" : "rgba(244, 63, 94, 0.15)",
                      color: hasPermission ? "#34d399" : "#fb7185",
                      fontWeight: 600,
                      fontFamily: "JetBrains Mono",
                    }}
                  >
                    {hasPermission ? "ALLOWED" : "BLOCKED"}
                  </span>
                </div>
                <div style={{ fontSize: "0.6875rem", color: "var(--text-muted)", marginBottom: "4px" }}>
                  {t.description}
                </div>
                <div style={{ fontSize: "0.625rem", color: "#94a3b8", fontFamily: "JetBrains Mono" }}>
                  Req: {t.requiredPermission}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tool Runner & Inspector Panel */}
      <div className="glass-panel" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Tool Header */}
        <div style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: "14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <h2 style={{ fontSize: "1.25rem", fontFamily: "JetBrains Mono", color: "#38bdf8" }}>
              {selectedTool.name}()
            </h2>
            <span
              style={{
                background: "rgba(99, 102, 241, 0.15)",
                color: "#818cf8",
                fontSize: "0.75rem",
                padding: "3px 8px",
                borderRadius: "6px",
                fontWeight: 600,
              }}
            >
              {selectedTool.category}
            </span>
          </div>
          <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            {selectedTool.description}
          </p>
          <div style={{ marginTop: "6px", fontSize: "0.75rem", color: "var(--text-muted)" }}>
            Required RBAC Claim: <code style={{ fontFamily: "JetBrains Mono", color: "#fbbf24" }}>{selectedTool.requiredPermission}</code>
          </div>
        </div>

        {/* Arguments Editor */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
              JSON Arguments
            </label>
            <button
              onClick={() => setInputPayload(selectedTool.defaultPayload)}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--accent-cyan)",
                fontSize: "0.6875rem",
                cursor: "pointer",
              }}
            >
              Reset to Default
            </button>
          </div>
          <textarea
            value={inputPayload}
            onChange={(e) => setInputPayload(e.target.value)}
            rows={5}
            style={{
              width: "100%",
              background: "#030712",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              padding: "10px 12px",
              color: "#e2e8f0",
              fontFamily: "JetBrains Mono",
              fontSize: "0.8125rem",
              outline: "none",
            }}
          />
        </div>

        {/* Action Button */}
        <div>
          <button
            onClick={handleExecute}
            disabled={isRunning}
            className="btn-primary"
            style={{ width: "100%", justifyContent: "center", padding: "10px" }}
          >
            <Play size={16} />
            <span>Execute Tool via MCP Gateway as {activePersona.name}</span>
          </button>
        </div>

        {/* Live Execution Output & Trace */}
        {executionResponse && (
          <div
            style={{
              background: "rgba(9, 13, 22, 0.8)",
              border: executionResponse.authorized
                ? "1px solid rgba(16, 185, 129, 0.3)"
                : "1px solid rgba(244, 63, 94, 0.3)",
              borderRadius: "10px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                {executionResponse.authorized ? (
                  <CheckCircle2 size={16} color="#34d399" />
                ) : (
                  <XCircle size={16} color="#fb7185" />
                )}
                <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  {executionResponse.authorized ? "200 OK — Tool Executed" : "403 Forbidden — Security Blocked"}
                </span>
              </div>
              <span style={{ fontSize: "0.75rem", fontFamily: "JetBrains Mono", color: "var(--text-muted)" }}>
                Latency: {executionResponse.executionTrace?.durationMs || 10}ms
              </span>
            </div>

            <pre
              style={{
                background: "#030712",
                padding: "12px",
                borderRadius: "6px",
                fontSize: "0.75rem",
                fontFamily: "JetBrains Mono",
                overflowX: "auto",
                maxHeight: "240px",
                color: executionResponse.authorized ? "#38bdf8" : "#fb7185",
              }}
            >
              {JSON.stringify(executionResponse, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
