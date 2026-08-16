"use client";

import React from "react";
import { User, Key, Lock, CheckCircle2, AlertTriangle, ShieldAlert } from "lucide-react";

export interface Persona {
  id: string;
  name: string;
  email: string;
  role: string;
  token: string;
  description: string;
  permissions: string[];
  badgeClass: string;
}

export const PRESET_PERSONAS: Persona[] = [
  {
    id: "USER-001",
    name: "Alice Vance",
    email: "alice@company.com",
    role: "ROLE_ADMIN",
    token: "token-alice-admin-xyz",
    description: "Full Admin: customers (read/write), billing (read/write/pay)",
    permissions: ["customers:read", "customers:write", "billing:read", "billing:write", "billing:pay"],
    badgeClass: "badge-admin",
  },
  {
    id: "USER-002",
    name: "Bob Martinez",
    email: "bob@company.com",
    role: "ROLE_BILLING_AGENT",
    token: "token-bob-billing-xyz",
    description: "Billing Specialist: billing (read/write/pay), customers (read)",
    permissions: ["customers:read", "billing:read", "billing:write", "billing:pay"],
    badgeClass: "badge-billing",
  },
  {
    id: "USER-003",
    name: "Charlie Davis",
    email: "charlie@company.com",
    role: "ROLE_CUSTOMER_SUPPORT",
    token: "token-charlie-support-xyz",
    description: "Support Rep: customers (read/write), billing (read only - cannot pay or create invoices)",
    permissions: ["customers:read", "customers:write", "billing:read"],
    badgeClass: "badge-support",
  },
  {
    id: "USER-004",
    name: "Diana Prince",
    email: "diana@company.com",
    role: "ROLE_READONLY",
    token: "token-diana-readonly-xyz",
    description: "Auditor: customers (read), billing (read)",
    permissions: ["customers:read", "billing:read"],
    badgeClass: "badge-readonly",
  },
  {
    id: "USER-005",
    name: "Eve Hacker",
    email: "eve@company.com",
    role: "ROLE_SUSPENDED",
    token: "token-eve-suspended-xyz",
    description: "Suspended Account: 0 permissions (triggers 403 Security Violations)",
    permissions: [],
    badgeClass: "badge-suspended",
  },
];

interface PersonaSwitcherProps {
  currentPersona: Persona;
  onSelectPersona: (persona: Persona) => void;
  customToken: string;
  setCustomToken: (t: string) => void;
}

export function PersonaSwitcher({
  currentPersona,
  onSelectPersona,
  customToken,
  setCustomToken,
}: PersonaSwitcherProps) {
  return (
    <div
      className="glass-panel"
      style={{
        padding: "16px 20px",
        marginBottom: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <User size={16} color="#38bdf8" />
          <span style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--text-primary)" }}>
            Active User Persona & Security Context
          </span>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
            (Select identity to test authorization enforcement & security violation triggers)
          </span>
        </div>

        {/* Current Active Persona Summary */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>Acting as:</span>
          <span className={`badge-role ${currentPersona.badgeClass}`}>
            {currentPersona.name} ({currentPersona.role})
          </span>
        </div>
      </div>

      {/* Persona Selection Buttons */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "10px",
        }}
      >
        {PRESET_PERSONAS.map((p) => {
          const isSelected = currentPersona.email === p.email;
          return (
            <div
              key={p.id}
              onClick={() => onSelectPersona(p)}
              style={{
                background: isSelected
                  ? "rgba(56, 189, 248, 0.12)"
                  : "rgba(15, 23, 42, 0.5)",
                border: isSelected
                  ? "1px solid #38bdf8"
                  : "1px solid var(--border-subtle)",
                borderRadius: "10px",
                padding: "12px 14px",
                cursor: "pointer",
                transition: "all 0.2s ease",
                position: "relative",
              }}
              className="glass-panel-interactive"
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <span style={{ fontWeight: 600, fontSize: "0.875rem", color: isSelected ? "#38bdf8" : "var(--text-primary)" }}>
                  {p.name}
                </span>
                <span className={`badge-role ${p.badgeClass}`} style={{ fontSize: "0.6875rem" }}>
                  {p.role.replace("ROLE_", "")}
                </span>
              </div>
              <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", lineHeight: "1.35", marginBottom: "8px" }}>
                {p.description}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                {p.permissions.length > 0 ? (
                  p.permissions.map((perm) => (
                    <span
                      key={perm}
                      style={{
                        background: "rgba(255, 255, 255, 0.05)",
                        fontSize: "0.625rem",
                        padding: "1px 5px",
                        borderRadius: "4px",
                        color: "var(--text-muted)",
                        fontFamily: "JetBrains Mono",
                      }}
                    >
                      {perm}
                    </span>
                  ))
                ) : (
                  <span
                    style={{
                      background: "rgba(244, 63, 94, 0.15)",
                      fontSize: "0.625rem",
                      padding: "1px 6px",
                      borderRadius: "4px",
                      color: "#fb7185",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "3px",
                    }}
                  >
                    <ShieldAlert size={10} /> 0 Permissions
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
