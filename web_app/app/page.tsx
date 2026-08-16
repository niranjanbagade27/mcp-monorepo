"use client";

import React, { useState } from "react";
import { Header } from "./components/Header";
import { PersonaSwitcher, PRESET_PERSONAS, Persona } from "./components/PersonaSwitcher";
import { ChatPlayground } from "./components/ChatPlayground";
import { GatewayDashboard } from "./components/GatewayDashboard";
import { ToolExplorer } from "./components/ToolExplorer";
import { DataInspector } from "./components/DataInspector";

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>("chat");
  const [activePersona, setActivePersona] = useState<Persona>(PRESET_PERSONAS[0]);
  const [customToken, setCustomToken] = useState<string>("");
  const [telemetryVersion, setTelemetryVersion] = useState<number>(0);

  const handleActivityLogged = () => {
    setTelemetryVersion((prev) => prev + 1);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header with live health check & Swagger links */}
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Container */}
      <main
        style={{
          flex: 1,
          maxWidth: "1600px",
          width: "100%",
          margin: "0 auto",
          padding: "20px 24px 40px",
        }}
      >
        {/* Active Persona Context Bar */}
        <PersonaSwitcher
          currentPersona={activePersona}
          onSelectPersona={setActivePersona}
          customToken={customToken}
          setCustomToken={setCustomToken}
        />

        {/* Tab Content */}
        {activeTab === "chat" && (
          <ChatPlayground
            activePersona={activePersona}
            onActivityLogged={handleActivityLogged}
          />
        )}

        {activeTab === "dashboard" && <GatewayDashboard key={telemetryVersion} />}

        {activeTab === "tools" && (
          <ToolExplorer
            activePersona={activePersona}
            onActivityLogged={handleActivityLogged}
          />
        )}

        {activeTab === "data" && <DataInspector key={telemetryVersion} />}
      </main>

      {/* Footer */}
      <footer
        style={{
          borderTop: "1px solid var(--border-subtle)",
          padding: "16px 24px",
          textAlign: "center",
          fontSize: "0.75rem",
          color: "var(--text-muted)",
          background: "rgba(9, 13, 22, 0.95)",
        }}
      >
        Enterprise Model Context Protocol (MCP) Ecosystem • Customer Service :8081 • Billing Service :8082 • Auth Service :8083 • MCP Gateway :4000 • Web App :3000
      </footer>
    </div>
  );
}
