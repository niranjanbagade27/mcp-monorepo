"use client";

import React, { useEffect, useState } from "react";
import { Activity, ExternalLink, Shield, Server, FileText, RefreshCw } from "lucide-react";
import axios from "axios";

interface ServiceStatus {
  customerService: boolean;
  billingService: boolean;
  authService: boolean;
  mcpGateway: boolean;
}

export function Header({
  activeTab,
  setActiveTab,
}: {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}) {
  const [status, setStatus] = useState<ServiceStatus>({
    customerService: false,
    billingService: false,
    authService: false,
    mcpGateway: false,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const checkHealth = async () => {
    setIsRefreshing(true);
    try {
      const resp = await axios.get("http://localhost:4000/api/gateway/health", { timeout: 2500 });
      if (resp.data && resp.data.servicesHealth) {
        setStatus({
          customerService: !!resp.data.servicesHealth.customerService,
          billingService: !!resp.data.servicesHealth.billingService,
          authService: !!resp.data.servicesHealth.authService,
          mcpGateway: resp.data.status === "UP",
        });
      }
    } catch {
      setStatus({
        customerService: false,
        billingService: false,
        authService: false,
        mcpGateway: false,
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header
      style={{
        borderBottom: "1px solid var(--border-subtle)",
        background: "rgba(9, 13, 22, 0.85)",
        backdropFilter: "blur(16px)",
        position: "sticky",
        top: 0,
        zIndex: 50,
        padding: "12px 24px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          maxWidth: "1600px",
          margin: "0 auto",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        {/* Logo & Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #38bdf8 0%, #6366f1 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 20px rgba(56, 189, 248, 0.4)",
            }}
          >
            <Shield size={20} color="#fff" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h1 style={{ fontSize: "1.15rem", fontWeight: 800, letterSpacing: "-0.01em" }}>
                MCP Gateway & Platform
              </h1>
              <span
                style={{
                  background: "rgba(56, 189, 248, 0.15)",
                  color: "#38bdf8",
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  padding: "2px 6px",
                  borderRadius: "4px",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                }}
              >
                RBAC PROTECTED
              </span>
            </div>
            <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              Model Context Protocol • Spring Boot Microservices • Live Telemetry
            </p>
          </div>
        </div>

        {/* Live Service Status Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            background: "rgba(15, 23, 42, 0.6)",
            padding: "6px 12px",
            borderRadius: "12px",
            border: "1px solid var(--border-subtle)",
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
            <Server size={13} />
            Services:
          </div>

          {/* Customer Service */}
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <span className={`status-dot ${status.customerService ? "active" : "error"}`} />
            <a
              href="http://localhost:8081/swagger-ui/index.html"
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: "0.75rem",
                color: status.customerService ? "var(--text-primary)" : "var(--accent-rose)",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "3px",
              }}
              title="Open Customer Service Swagger UI (:8081)"
            >
              Customer :8081
              <ExternalLink size={10} color="var(--text-muted)" />
            </a>
          </div>

          <div style={{ width: "1px", height: "14px", background: "var(--border-subtle)" }} />

          {/* Billing Service */}
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <span className={`status-dot ${status.billingService ? "active" : "error"}`} />
            <a
              href="http://localhost:8082/swagger-ui/index.html"
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: "0.75rem",
                color: status.billingService ? "var(--text-primary)" : "var(--accent-rose)",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "3px",
              }}
              title="Open Billing Service Swagger UI (:8082)"
            >
              Billing :8082
              <ExternalLink size={10} color="var(--text-muted)" />
            </a>
          </div>

          <div style={{ width: "1px", height: "14px", background: "var(--border-subtle)" }} />

          {/* Auth Service */}
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <span className={`status-dot ${status.authService ? "active" : "error"}`} />
            <a
              href="http://localhost:8083/swagger-ui/index.html"
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: "0.75rem",
                color: status.authService ? "var(--text-primary)" : "var(--accent-rose)",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "3px",
              }}
              title="Open Auth Service Swagger UI (:8083)"
            >
              Auth :8083
              <ExternalLink size={10} color="var(--text-muted)" />
            </a>
          </div>

          <div style={{ width: "1px", height: "14px", background: "var(--border-subtle)" }} />

          {/* MCP Gateway */}
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <span className={`status-dot ${status.mcpGateway ? "active" : "error"}`} />
            <span
              style={{
                fontSize: "0.75rem",
                color: status.mcpGateway ? "#38bdf8" : "var(--accent-rose)",
                fontWeight: 600,
              }}
            >
              MCP Gateway :4000
            </span>
          </div>

          <button
            onClick={checkHealth}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              padding: "2px 4px",
              color: "var(--text-muted)",
            }}
            title="Refresh Service Statuses"
          >
            <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: "flex", gap: "6px" }}>
          {[
            { id: "chat", label: "LLM Assistant", icon: Activity },
            { id: "dashboard", label: "Gateway Telemetry", icon: Shield },
            { id: "tools", label: "MCP Tools (11)", icon: Server },
            { id: "data", label: "Data Inspector", icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: "7px 14px",
                  borderRadius: "8px",
                  border: isActive
                    ? "1px solid rgba(56, 189, 248, 0.4)"
                    : "1px solid transparent",
                  background: isActive
                    ? "rgba(56, 189, 248, 0.15)"
                    : "transparent",
                  color: isActive ? "#38bdf8" : "var(--text-secondary)",
                  fontSize: "0.8125rem",
                  fontWeight: isActive ? 600 : 500,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.15s ease",
                }}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
