"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldAlert,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Users,
  Clock,
  Search,
  Filter,
  RefreshCw,
  Server,
  Zap,
} from "lucide-react";
import axios from "axios";

interface Metrics {
  totalRequestsReceived: number;
  successfulExecutions: number;
  securityViolationsCount: number;
  backendErrorsCount: number;
  uniqueUsersCount: number;
  uniqueUsers: string[];
  toolUsageDistribution: Record<string, number>;
  averageLatencyMs: number;
  uptimeSeconds: number;
  servicesHealth: {
    customerService: boolean;
    billingService: boolean;
    authService: boolean;
  };
}

interface Violation {
  id: string;
  timestamp: string;
  userEmail: string;
  role: string;
  toolName: string;
  requiredPermission: string;
  reason: string;
}

interface AuditLog {
  id: string;
  timestamp: string;
  level: "INFO" | "WARN" | "ERROR" | "SECURITY_VIOLATION";
  type: string;
  user: string;
  toolName?: string;
  message: string;
  durationMs?: number;
  statusCode?: number;
}

export function GatewayDashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [logFilter, setLogFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTelemetry = async () => {
    setIsRefreshing(true);
    try {
      const [mRes, vRes, lRes] = await Promise.allSettled([
        axios.get("http://localhost:4000/api/gateway/metrics", { timeout: 2000 }),
        axios.get("http://localhost:4000/api/gateway/violations", { timeout: 2000 }),
        axios.get("http://localhost:4000/api/gateway/audit-logs?limit=100", { timeout: 2000 }),
      ]);

      if (mRes.status === "fulfilled") setMetrics(mRes.value.data);
      if (vRes.status === "fulfilled") setViolations(vRes.value.data);
      if (lRes.status === "fulfilled") setLogs(lRes.value.data);
    } catch {
      // ignore
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 3000);
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchesFilter =
      logFilter === "ALL" ||
      (logFilter === "VIOLATIONS" && log.level === "SECURITY_VIOLATION") ||
      (logFilter === "ERRORS" && (log.level === "ERROR" || log.level === "WARN")) ||
      (logFilter === "INFO" && log.level === "INFO");

    const matchesSearch =
      searchQuery === "" ||
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.toolName && log.toolName.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Top Header & Refresh */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 800 }}>MCP Gateway Telemetry & Observability</h2>
          <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            Real-time security auditing, policy violation logs, and MCP traffic metrics
          </p>
        </div>
        <button
          onClick={fetchTelemetry}
          className="btn-secondary"
          style={{ fontSize: "0.8125rem" }}
        >
          <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "14px",
        }}
      >
        {/* Card 1: Total Requests */}
        <div className="glass-panel" style={{ padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Total Requests
            </span>
            <Activity size={16} color="#38bdf8" />
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#38bdf8" }}>
            {metrics?.totalRequestsReceived || 0}
          </div>
          <div style={{ fontSize: "0.6875rem", color: "var(--text-muted)", marginTop: "4px" }}>
            Handled by MCP Gateway
          </div>
        </div>

        {/* Card 2: Security Violations */}
        <div
          className="glass-panel"
          style={{
            padding: "16px",
            border: (metrics?.securityViolationsCount || 0) > 0 ? "1px solid rgba(244, 63, 94, 0.4)" : "1px solid var(--border-subtle)",
            background: (metrics?.securityViolationsCount || 0) > 0 ? "rgba(244, 63, 94, 0.08)" : undefined,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#fb7185", textTransform: "uppercase" }}>
              Security Violations
            </span>
            <ShieldAlert size={16} color="#fb7185" />
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#fb7185" }}>
            {metrics?.securityViolationsCount || 0}
          </div>
          <div style={{ fontSize: "0.6875rem", color: "#fb7185", marginTop: "4px" }}>
            Blocked by RBAC Engine
          </div>
        </div>

        {/* Card 3: Successful Tool Executions */}
        <div className="glass-panel" style={{ padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Successful Runs
            </span>
            <CheckCircle2 size={16} color="#34d399" />
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#34d399" }}>
            {metrics?.successfulExecutions || 0}
          </div>
          <div style={{ fontSize: "0.6875rem", color: "var(--text-muted)", marginTop: "4px" }}>
            Avg Latency: {metrics?.averageLatencyMs || 0}ms
          </div>
        </div>

        {/* Card 4: Unique Identities */}
        <div className="glass-panel" style={{ padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Active Personas
            </span>
            <Users size={16} color="#a855f7" />
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "#c084fc" }}>
            {metrics?.uniqueUsersCount || 0}
          </div>
          <div style={{ fontSize: "0.6875rem", color: "var(--text-muted)", marginTop: "4px" }}>
            Distinct tokens evaluated
          </div>
        </div>
      </div>

      {/* Security Violations Section */}
      <div className="glass-panel" style={{ padding: "18px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
          <ShieldAlert size={18} color="#fb7185" />
          <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#fb7185" }}>
            Live Security Violations & Access Denials ({violations.length})
          </h3>
        </div>

        {violations.length === 0 ? (
          <div
            style={{
              padding: "24px",
              textAlign: "center",
              color: "var(--text-muted)",
              fontSize: "0.8125rem",
              background: "rgba(15, 23, 42, 0.4)",
              borderRadius: "8px",
            }}
          >
            No security violations recorded yet. (Try executing a restricted tool as Charlie or Eve in the Chat tab!)
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "240px", overflowY: "auto" }}>
            {violations.map((v) => (
              <div
                key={v.id}
                style={{
                  background: "rgba(244, 63, 94, 0.08)",
                  border: "1px solid rgba(244, 63, 94, 0.25)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.75rem",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span
                    style={{
                      background: "rgba(244, 63, 94, 0.25)",
                      color: "#fb7185",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontFamily: "JetBrains Mono",
                    }}
                  >
                    403 FORBIDDEN
                  </span>
                  <div>
                    <span style={{ fontWeight: 600, color: "#fff" }}>{v.userEmail}</span>
                    <span style={{ color: "var(--text-muted)", marginLeft: "6px" }}>({v.role})</span>
                    <div style={{ color: "#fb7185", marginTop: "2px" }}>
                      Attempted tool: <code style={{ fontFamily: "JetBrains Mono" }}>{v.toolName}</code> — {v.reason}
                    </div>
                  </div>
                </div>
                <div style={{ color: "var(--text-muted)", fontFamily: "JetBrains Mono" }}>
                  {new Date(v.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Audit Log Stream */}
      <div className="glass-panel" style={{ padding: "18px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "14px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Activity size={18} color="#38bdf8" />
            <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>Gateway Structured Audit Stream</h3>
          </div>

          {/* Search & Filter Controls */}
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <div style={{ position: "relative" }}>
              <Search size={13} style={{ position: "absolute", left: "9px", top: "9px", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Search audit logs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  background: "rgba(15, 23, 42, 0.8)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "6px",
                  padding: "6px 10px 6px 28px",
                  fontSize: "0.75rem",
                  color: "#fff",
                  outline: "none",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "4px" }}>
              {["ALL", "VIOLATIONS", "ERRORS", "INFO"].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setLogFilter(filter)}
                  style={{
                    background: logFilter === filter ? "rgba(56, 189, 248, 0.2)" : "rgba(255, 255, 255, 0.05)",
                    color: logFilter === filter ? "#38bdf8" : "var(--text-muted)",
                    border: logFilter === filter ? "1px solid #38bdf8" : "1px solid transparent",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "0.6875rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <div style={{ maxHeight: "320px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px" }}>
          {filteredLogs.length === 0 ? (
            <div style={{ padding: "20px", textAlign: "center", color: "var(--text-muted)", fontSize: "0.75rem" }}>
              No audit records matching search filter.
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isViol = log.level === "SECURITY_VIOLATION";
              const isErr = log.level === "ERROR";
              const isWarn = log.level === "WARN";

              return (
                <div
                  key={log.id}
                  style={{
                    background: isViol
                      ? "rgba(244, 63, 94, 0.08)"
                      : isErr
                      ? "rgba(239, 68, 68, 0.08)"
                      : "rgba(15, 23, 42, 0.6)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "6px",
                    padding: "8px 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "0.75rem",
                    gap: "12px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "0.625rem",
                        fontWeight: 700,
                        fontFamily: "JetBrains Mono",
                        background: isViol
                          ? "rgba(244, 63, 94, 0.25)"
                          : isErr
                          ? "rgba(239, 68, 68, 0.25)"
                          : isWarn
                          ? "rgba(245, 158, 11, 0.25)"
                          : "rgba(16, 185, 129, 0.2)",
                        color: isViol
                          ? "#fb7185"
                          : isErr
                          ? "#f87171"
                          : isWarn
                          ? "#fbbf24"
                          : "#34d399",
                      }}
                    >
                      {log.level}
                    </span>

                    <span style={{ color: "var(--text-muted)", fontFamily: "JetBrains Mono", fontSize: "0.6875rem" }}>
                      [{log.user}]
                    </span>

                    <span style={{ color: "var(--text-primary)", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                      {log.message}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                    {log.durationMs !== undefined && (
                      <span style={{ color: "var(--text-muted)", fontFamily: "JetBrains Mono", fontSize: "0.6875rem" }}>
                        {log.durationMs}ms
                      </span>
                    )}
                    <span style={{ color: "var(--text-muted)", fontFamily: "JetBrains Mono", fontSize: "0.6875rem" }}>
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
