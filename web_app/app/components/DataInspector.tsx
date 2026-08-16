"use client";

import React, { useEffect, useState } from "react";
import { Users, FileText, Search, RefreshCw, DollarSign, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import axios from "axios";

export function DataInspector() {
  const [activeTab, setActiveTab] = useState<"customers" | "invoices">("customers");
  const [customers, setCustomers] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [cRes, iRes] = await Promise.allSettled([
        axios.get("http://localhost:8081/api/customers", { timeout: 2000 }),
        axios.get("http://localhost:8082/api/invoices", { timeout: 2000 }),
      ]);
      if (cRes.status === "fulfilled") setCustomers(cRes.value.data);
      if (iRes.status === "fulfilled") setInvoices(iRes.value.data);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredCustomers = customers.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.company?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()) ||
      c.id?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredInvoices = invoices.filter(
    (i) =>
      i.invoiceNumber?.toLowerCase().includes(search.toLowerCase()) ||
      i.customerId?.toLowerCase().includes(search.toLowerCase()) ||
      i.customerName?.toLowerCase().includes(search.toLowerCase()) ||
      i.status?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="glass-panel" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Top Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={() => setActiveTab("customers")}
            style={{
              background: activeTab === "customers" ? "rgba(56, 189, 248, 0.2)" : "rgba(255, 255, 255, 0.05)",
              color: activeTab === "customers" ? "#38bdf8" : "var(--text-secondary)",
              border: activeTab === "customers" ? "1px solid #38bdf8" : "1px solid var(--border-subtle)",
              borderRadius: "8px",
              padding: "8px 16px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Users size={15} />
            <span>Customers ({customers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("invoices")}
            style={{
              background: activeTab === "invoices" ? "rgba(168, 85, 247, 0.2)" : "rgba(255, 255, 255, 0.05)",
              color: activeTab === "invoices" ? "#c084fc" : "var(--text-secondary)",
              border: activeTab === "invoices" ? "1px solid #a855f7" : "1px solid var(--border-subtle)",
              borderRadius: "8px",
              padding: "8px 16px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <FileText size={15} />
            <span>Invoices ({invoices.length})</span>
          </button>
        </div>

        {/* Search & Refresh */}
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: "10px", top: "10px", color: "var(--text-muted)" }} />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                background: "rgba(15, 23, 42, 0.8)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "6px",
                padding: "8px 12px 8px 32px",
                fontSize: "0.8125rem",
                color: "#fff",
                outline: "none",
                width: "220px",
              }}
            />
          </div>

          <button onClick={fetchData} className="btn-secondary" style={{ fontSize: "0.8125rem" }}>
            <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Customers Table */}
      {activeTab === "customers" && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)", textAlign: "left" }}>
                <th style={{ padding: "10px 12px" }}>ID</th>
                <th style={{ padding: "10px 12px" }}>Name / Company</th>
                <th style={{ padding: "10px 12px" }}>Email</th>
                <th style={{ padding: "10px 12px" }}>Tier</th>
                <th style={{ padding: "10px 12px" }}>Status</th>
                <th style={{ padding: "10px 12px", textAlign: "right" }}>Credit Limit</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((c) => (
                <tr
                  key={c.id}
                  style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.04)", transition: "background 0.15s" }}
                  className="glass-panel-interactive"
                >
                  <td style={{ padding: "10px 12px", fontFamily: "JetBrains Mono", color: "#38bdf8", fontWeight: 600 }}>
                    {c.id}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{c.name}</div>
                    <div style={{ fontSize: "0.6875rem", color: "var(--text-muted)" }}>{c.company}</div>
                  </td>
                  <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>{c.email}</td>
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "0.6875rem",
                        fontWeight: 600,
                        background:
                          c.tier === "ENTERPRISE"
                            ? "rgba(168, 85, 247, 0.2)"
                            : c.tier === "PREMIUM"
                            ? "rgba(56, 189, 248, 0.2)"
                            : "rgba(148, 163, 184, 0.2)",
                        color:
                          c.tier === "ENTERPRISE"
                            ? "#c084fc"
                            : c.tier === "PREMIUM"
                            ? "#38bdf8"
                            : "#cbd5e1",
                      }}
                    >
                      {c.tier}
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "0.6875rem",
                        fontWeight: 600,
                        background:
                          c.status === "ACTIVE"
                            ? "rgba(16, 185, 129, 0.2)"
                            : "rgba(244, 63, 94, 0.2)",
                        color: c.status === "ACTIVE" ? "#34d399" : "#fb7185",
                      }}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "JetBrains Mono", color: "#34d399" }}>
                    ${Number(c.creditLimit).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Invoices Table */}
      {activeTab === "invoices" && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)", textAlign: "left" }}>
                <th style={{ padding: "10px 12px" }}>Invoice #</th>
                <th style={{ padding: "10px 12px" }}>Customer</th>
                <th style={{ padding: "10px 12px" }}>Due Date</th>
                <th style={{ padding: "10px 12px" }}>Status</th>
                <th style={{ padding: "10px 12px", textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((inv) => (
                <tr
                  key={inv.id}
                  style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.04)", transition: "background 0.15s" }}
                  className="glass-panel-interactive"
                >
                  <td style={{ padding: "10px 12px", fontFamily: "JetBrains Mono", color: "#c084fc", fontWeight: 600 }}>
                    {inv.invoiceNumber}
                  </td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{inv.customerName}</div>
                    <div style={{ fontSize: "0.6875rem", color: "var(--text-muted)", fontFamily: "JetBrains Mono" }}>
                      {inv.customerId}
                    </div>
                  </td>
                  <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>{inv.dueDate}</td>
                  <td style={{ padding: "10px 12px" }}>
                    <span
                      style={{
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "0.6875rem",
                        fontWeight: 600,
                        background:
                          inv.status === "PAID"
                            ? "rgba(16, 185, 129, 0.2)"
                            : inv.status === "PENDING"
                            ? "rgba(245, 158, 11, 0.2)"
                            : "rgba(244, 63, 94, 0.2)",
                        color:
                          inv.status === "PAID"
                            ? "#34d399"
                            : inv.status === "PENDING"
                            ? "#fbbf24"
                            : "#fb7185",
                      }}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "JetBrains Mono", color: "#fff", fontWeight: 700 }}>
                    ${Number(inv.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
