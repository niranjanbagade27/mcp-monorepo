"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Bot,
  User,
  Sparkles,
  Shield,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Clock,
  Server,
  Zap,
  RefreshCw,
  Copy,
  Check,
  Code,
} from "lucide-react";
import axios from "axios";
import { Persona } from "./PersonaSwitcher";

interface ExecutionTrace {
  step1_toolSelected?: { toolName: string; arguments: any };
  step2_authValidation?: {
    decision: "APPROVED" | "DENIED";
    statusCode: number;
    user?: string;
    role?: string;
    requiredPermission?: string;
    reason?: string;
  };
  step3_backendDispatch?: {
    targetService?: string;
    status?: "SUCCESS" | "FAILED" | "SKIPPED";
    error?: string;
  };
  durationMs?: number;
}

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  persona?: Persona;
  text: string;
  timestamp: string;
  toolCall?: {
    toolName: string;
    arguments: any;
    result?: any;
    error?: string;
    authorized: boolean;
    trace?: ExecutionTrace;
  };
}

const PRESET_PROMPTS = [
  { label: "📋 List all active customers", prompt: "Show me all active customers in the system." },
  { label: "🕒 Get 3 most recent customers", prompt: "Get the top 3 most recently registered customers." },
  { label: "🛑 Block customer CUST-104", prompt: "Block customer account CUST-104 for security non-compliance." },
  { label: "⚠️ Find overdue invoices", prompt: "Find all overdue invoices and show customer details." },
  { label: "💳 Pay invoice INV-1002", prompt: "Pay invoice INV-1002 for Acme Corporation." },
  { label: "🏢 Create a new customer", prompt: "Create a new customer named 'TechPulse AI', email 'billing@techpulse.ai', company 'TechPulse AI Inc', tier 'PREMIUM', credit limit 35000." },
  { label: "📊 Audit customer CUST-101", prompt: "Perform a complete billing audit and invoice summary for customer CUST-101." },
  { label: "🚨 Pay invoice as Charlie (Test 403 block)", prompt: "Pay invoice INV-1003 right now." },
  { label: "🚫 Query as Eve (Test Suspended block)", prompt: "List all customers." },
];

export function ChatPlayground({
  activePersona,
  onActivityLogged,
}: {
  activePersona: Persona;
  onActivityLogged: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-welcome",
      sender: "assistant",
      text: "👋 Hello! I am your Enterprise MCP Assistant. Every request you make is governed by the Model Context Protocol Gateway, checked against our central Auth & RBAC service, and executed on the backend Spring Boot microservices. What would you like to do?",
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const toggleTrace = (id: string) => {
    setExpandedTraces((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Autonomous Smart Agent tool resolution logic
  const resolveAndExecute = async (userPrompt: string) => {
    setIsLoading(true);
    const p = userPrompt.toLowerCase();

    // Natural Language Tool Selection
    let toolName = "list_customers";
    let toolArgs: Record<string, any> = {};

    if (p.includes("recent") && p.includes("customer")) {
      toolName = "get_recent_customers";
      const match = p.match(/\b([1-9]|10)\b/);
      toolArgs = { limit: match ? parseInt(match[1], 10) : 3 };
    } else if (p.includes("block") && (p.includes("cust-") || p.includes("customer"))) {
      toolName = "block_customer";
      const match = userPrompt.match(/CUST-\d+/i);
      toolArgs = {
        id: match ? match[0].toUpperCase() : "CUST-104",
        reason: "Administrative security lock",
      };
    } else if (p.includes("create") && p.includes("customer")) {
      toolName = "create_customer";
      toolArgs = {
        name: "TechPulse AI",
        email: "billing@techpulse.ai",
        company: "TechPulse AI Inc",
        phone: "+1-555-0999",
        address: "700 Innovation Way, Austin, TX",
        tier: "PREMIUM",
        creditLimit: 35000,
      };
    } else if (p.includes("pay") && (p.includes("inv-") || p.includes("invoice"))) {
      toolName = "pay_invoice";
      const match = userPrompt.match(/INV-\d+/i);
      toolArgs = { id: match ? match[0].toUpperCase() : "INV-1002" };
    } else if (p.includes("overdue") || (p.includes("invoice") && p.includes("list"))) {
      toolName = "list_invoices";
      if (p.includes("overdue")) toolArgs = { status: "OVERDUE" };
      else if (p.includes("paid")) toolArgs = { status: "PAID" };
      else if (p.includes("pending")) toolArgs = { status: "PENDING" };
    } else if (p.includes("audit") || p.includes("summary") || p.includes("balance")) {
      toolName = "get_customer_billing_summary";
      const match = userPrompt.match(/CUST-\d+/i);
      toolArgs = { customerId: match ? match[0].toUpperCase() : "CUST-101" };
    } else if (p.includes("customer") && (p.includes("cust-") || p.includes("detail") || p.includes("get"))) {
      toolName = "get_customer";
      const match = userPrompt.match(/CUST-\d+/i);
      toolArgs = { id: match ? match[0].toUpperCase() : "CUST-101" };
    } else if (p.includes("invoice") && p.includes("inv-")) {
      toolName = "get_invoice";
      const match = userPrompt.match(/INV-\d+/i);
      toolArgs = { id: match ? match[0].toUpperCase() : "INV-1001" };
    } else if (p.includes("customer")) {
      toolName = "list_customers";
      if (p.includes("active")) toolArgs = { status: "ACTIVE" };
      else if (p.includes("suspended")) toolArgs = { status: "SUSPENDED" };
    }

    try {
      // Execute through MCP Gateway
      const response = await axios.post("http://localhost:4000/api/gateway/execute-tool", {
        toolName,
        arguments: toolArgs,
        token: activePersona.token,
        userEmail: activePersona.email,
      });

      const data = response.data;
      const trace = data.executionTrace;

      let assistantText = "";
      if (toolName === "get_recent_customers") {
        assistantText = `Retrieved top ${data.result?.length} recent customers from Customer Service.`;
      } else if (toolName === "list_customers") {
        assistantText = `Found ${data.result?.length} customer records matching query.`;
      } else if (toolName === "pay_invoice") {
        assistantText = `Payment processed successfully for invoice ${data.result?.invoiceNumber}. Total: $${data.result?.totalAmount}. Status is now PAID.`;
      } else if (toolName === "get_customer_billing_summary") {
        assistantText = `Financial summary for ${data.result?.customerId}: Total Billed: $${data.result?.totalBilled}, Outstanding: $${data.result?.outstandingBalance}, Overdue: $${data.result?.overdueBalance}.`;
      } else if (toolName === "create_customer") {
        assistantText = `Customer '${data.result?.name}' registered successfully with ID ${data.result?.id}.`;
      } else if (toolName === "block_customer") {
        assistantText = `Customer '${data.result?.name}' (${data.result?.id}) has been BLOCKED. Status: ${data.result?.status}.`;
      } else {
        assistantText = `Successfully executed tool '${toolName}'.`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: "msg-" + Date.now(),
          sender: "assistant",
          text: assistantText,
          timestamp: new Date().toLocaleTimeString(),
          toolCall: {
            toolName,
            arguments: toolArgs,
            result: data.result,
            authorized: true,
            trace,
          },
        },
      ]);
    } catch (err: any) {
      const errData = err.response?.data;
      const isSecurityBlock = err.response?.status === 403 || err.response?.status === 401;

      let explanation = "";
      if (isSecurityBlock) {
        explanation = `🛡️ Security Violation Blocked: User '${activePersona.email}' with role '${activePersona.role}' lacks permission to execute tool '${toolName}'. The security violation was logged to the Gateway telemetry.`;
      } else {
        explanation = `Backend Service Error: ${errData?.error || err.message}`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: "msg-" + Date.now(),
          sender: "assistant",
          text: explanation,
          timestamp: new Date().toLocaleTimeString(),
          toolCall: {
            toolName,
            arguments: toolArgs,
            error: errData?.error || err.message,
            authorized: false,
            trace: errData?.executionTrace,
          },
        },
      ]);
    } finally {
      setIsLoading(false);
      onActivityLogged();
    }
  };

  const handleSend = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: "msg-" + Date.now(),
      sender: "user",
      persona: activePersona,
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    resolveAndExecute(text);
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr",
        gap: "16px",
      }}
    >
      {/* Preset Quick Actions */}
      <div className="glass-panel" style={{ padding: "12px 16px" }}>
        <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: "8px", textTransform: "uppercase" }}>
          ⚡ Quick Test Scenarios & RBAC Prompts
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {PRESET_PROMPTS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(preset.prompt)}
              disabled={isLoading}
              style={{
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "0.75rem",
                color: "var(--text-primary)",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
              className="glass-panel-interactive"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Stream */}
      <div
        className="glass-panel"
        style={{
          minHeight: "520px",
          maxHeight: "640px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Messages Scroll Area */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          {messages.map((msg) => {
            const isUser = msg.sender === "user";
            const traceId = msg.id;
            const isExpanded = expandedTraces[traceId] ?? true; // default open for visibility

            return (
              <div
                key={msg.id}
                style={{
                  display: "flex",
                  gap: "12px",
                  alignSelf: isUser ? "flex-end" : "flex-start",
                  maxWidth: isUser ? "85%" : "92%",
                  flexDirection: isUser ? "row-reverse" : "row",
                }}
                className="animate-fade-in"
              >
                {/* Avatar */}
                <div
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "10px",
                    background: isUser
                      ? "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)"
                      : "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    boxShadow: isUser
                      ? "0 0 12px rgba(168, 85, 247, 0.4)"
                      : "0 0 12px rgba(56, 189, 248, 0.4)",
                  }}
                >
                  {isUser ? <User size={18} color="#fff" /> : <Bot size={18} color="#fff" />}
                </div>

                {/* Content Box */}
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {/* Sender Name & Meta */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                      justifyContent: isUser ? "flex-end" : "flex-start",
                    }}
                  >
                    <span>{isUser ? `${msg.persona?.name || "User"} (${msg.persona?.role || "Active"})` : "MCP Assistant"}</span>
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                  </div>

                  {/* Message Bubble */}
                  <div
                    style={{
                      background: isUser
                        ? "linear-gradient(135deg, rgba(99, 102, 241, 0.25) 0%, rgba(168, 85, 247, 0.25) 100%)"
                        : "rgba(15, 23, 42, 0.8)",
                      border: isUser
                        ? "1px solid rgba(168, 85, 247, 0.4)"
                        : "1px solid var(--border-subtle)",
                      borderRadius: "12px",
                      padding: "14px 18px",
                      fontSize: "0.875rem",
                      lineHeight: "1.5",
                      color: "var(--text-primary)",
                      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)",
                    }}
                  >
                    {msg.text}

                    {/* Visual 4-Step MCP Execution Trace */}
                    {msg.toolCall && (
                      <div
                        style={{
                          marginTop: "14px",
                          borderTop: "1px solid rgba(255, 255, 255, 0.08)",
                          paddingTop: "12px",
                        }}
                      >
                        <div
                          onClick={() => toggleTrace(traceId)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            cursor: "pointer",
                            marginBottom: isExpanded ? "10px" : "0",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.8125rem", fontWeight: 600 }}>
                            <Zap size={14} color="#38bdf8" />
                            <span>MCP Execution Trace:</span>
                            <span style={{ fontFamily: "JetBrains Mono", color: "#38bdf8" }}>
                              {msg.toolCall.toolName}()
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            {msg.toolCall.authorized ? (
                              <span
                                style={{
                                  background: "rgba(16, 185, 129, 0.15)",
                                  color: "#34d399",
                                  fontSize: "0.6875rem",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  fontWeight: 600,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "3px",
                                }}
                              >
                                <CheckCircle2 size={11} /> 200 AUTHORIZED
                              </span>
                            ) : (
                              <span
                                style={{
                                  background: "rgba(244, 63, 94, 0.15)",
                                  color: "#fb7185",
                                  fontSize: "0.6875rem",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  fontWeight: 600,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "3px",
                                }}
                              >
                                <XCircle size={11} /> 403 SECURITY BLOCKED
                              </span>
                            )}
                            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </div>
                        </div>

                        {/* Expanded 4-Step Diagram */}
                        {isExpanded && (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "8px",
                              background: "rgba(9, 13, 22, 0.7)",
                              borderRadius: "8px",
                              padding: "12px",
                              border: "1px solid rgba(255, 255, 255, 0.05)",
                              fontSize: "0.75rem",
                            }}
                          >
                            {/* Step 1: Tool Selection */}
                            <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                              <span style={{ background: "rgba(56, 189, 248, 0.2)", color: "#38bdf8", padding: "1px 6px", borderRadius: "4px", fontWeight: 700 }}>
                                1. MCP Tool Invoked
                              </span>
                              <span style={{ fontFamily: "JetBrains Mono", color: "var(--text-secondary)" }}>
                                {msg.toolCall.toolName}({JSON.stringify(msg.toolCall.arguments)})
                              </span>
                            </div>

                            {/* Step 2: Auth Validation */}
                            <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                              <span
                                style={{
                                  background: msg.toolCall.authorized
                                    ? "rgba(16, 185, 129, 0.2)"
                                    : "rgba(244, 63, 94, 0.2)",
                                  color: msg.toolCall.authorized ? "#34d399" : "#fb7185",
                                  padding: "1px 6px",
                                  borderRadius: "4px",
                                  fontWeight: 700,
                                }}
                              >
                                2. Auth Service Policy Check
                              </span>
                              <span style={{ color: "var(--text-secondary)" }}>
                                {msg.toolCall.authorized ? (
                                  <span>
                                    Granted permission for role <strong style={{ color: "#34d399" }}>{msg.toolCall.trace?.step2_authValidation?.role || activePersona.role}</strong>
                                  </span>
                                ) : (
                                  <span style={{ color: "#fb7185" }}>
                                    Access DENIED: {msg.toolCall.trace?.step2_authValidation?.reason || msg.toolCall.error}
                                  </span>
                                )}
                              </span>
                            </div>

                            {/* Step 3: Backend Dispatch */}
                            {msg.toolCall.authorized && (
                              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                                <span style={{ background: "rgba(168, 85, 247, 0.2)", color: "#c084fc", padding: "1px 6px", borderRadius: "4px", fontWeight: 700 }}>
                                  3. Microservice Dispatch
                                </span>
                                <span style={{ color: "var(--text-secondary)" }}>
                                  Target: <strong>{msg.toolCall.trace?.step3_backendDispatch?.targetService || "Backend Service"}</strong> (Status: 200 OK, Latency: {msg.toolCall.trace?.durationMs || 12}ms)
                                </span>
                              </div>
                            )}

                            {/* Step 4: Tool Result / Output */}
                            <div style={{ marginTop: "4px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                                <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>
                                  Payload Data:
                                </span>
                                <button
                                  onClick={() =>
                                    copyToClipboard(
                                      JSON.stringify(msg.toolCall?.result || msg.toolCall?.error, null, 2),
                                      traceId
                                    )
                                  }
                                  style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "var(--text-muted)",
                                    fontSize: "0.6875rem",
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "3px",
                                  }}
                                >
                                  {copiedId === traceId ? <Check size={11} color="#34d399" /> : <Copy size={11} />}
                                  {copiedId === traceId ? "Copied" : "Copy JSON"}
                                </button>
                              </div>
                              <pre
                                style={{
                                  background: "#030712",
                                  padding: "8px 10px",
                                  borderRadius: "6px",
                                  fontSize: "0.7rem",
                                  fontFamily: "JetBrains Mono",
                                  overflowX: "auto",
                                  maxHeight: "180px",
                                  color: msg.toolCall.authorized ? "#e2e8f0" : "#fb7185",
                                }}
                              >
                                {JSON.stringify(msg.toolCall.result || { error: msg.toolCall.error }, null, 2)}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div style={{ display: "flex", gap: "12px", alignItems: "center" }} className="animate-fade-in">
              <div
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "10px",
                  background: "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Bot size={18} color="#fff" />
              </div>
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.8)",
                  borderRadius: "12px",
                  padding: "12px 18px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "0.8125rem",
                  color: "var(--text-secondary)",
                }}
              >
                <RefreshCw size={14} className="animate-spin" color="#38bdf8" />
                <span>Evaluating permissions with Auth Service & querying MCP Gateway...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div
          style={{
            padding: "14px 18px",
            borderTop: "1px solid var(--border-subtle)",
            background: "rgba(9, 13, 22, 0.95)",
            display: "flex",
            gap: "10px",
            alignItems: "center",
          }}
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder={`Ask MCP Assistant as ${activePersona.name} (e.g. "Get recent customers", "Pay invoice INV-1002")...`}
            style={{
              flex: 1,
              background: "rgba(15, 23, 42, 0.8)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              padding: "10px 14px",
              color: "#fff",
              fontSize: "0.875rem",
              outline: "none",
            }}
          />
          <button
            onClick={() => handleSend()}
            disabled={isLoading || !inputText.trim()}
            className="btn-primary"
            style={{ opacity: isLoading || !inputText.trim() ? 0.5 : 1 }}
          >
            <Send size={15} />
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  );
}
