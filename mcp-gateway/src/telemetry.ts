import { AuditLogEntry, GatewayMetrics, SecurityViolation } from "./types.js";

class TelemetryStore {
  private startTime = Date.now();
  private totalRequests = 0;
  private successfulExecutions = 0;
  private securityViolationsCount = 0;
  private backendErrorsCount = 0;
  private uniqueUsersSet = new Set<string>();
  private toolUsage: Record<string, number> = {};
  private totalDurationMs = 0;
  private durationCount = 0;

  private violations: SecurityViolation[] = [];
  private auditLogs: AuditLogEntry[] = [];
  private readonly MAX_LOGS = 500;

  public logEvent(
    level: "INFO" | "WARN" | "ERROR" | "SECURITY_VIOLATION",
    type: "TOOL_EXECUTION" | "AUTH_CHECK" | "SECURITY_VIOLATION" | "BACKEND_DISPATCH" | "SYSTEM",
    user: string,
    message: string,
    toolName?: string,
    durationMs?: number,
    statusCode?: number,
    metadata?: Record<string, any>
  ): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: "LOG-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7),
      timestamp: new Date().toISOString(),
      level,
      type,
      user: user || "anonymous",
      toolName,
      message,
      durationMs,
      statusCode,
      metadata,
    };

    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > this.MAX_LOGS) {
      this.auditLogs.pop();
    }

    // Console logging with colors and structured tags
    const timeStr = entry.timestamp.replace("T", " ").substring(0, 23);
    const colorTag =
      level === "SECURITY_VIOLATION"
        ? "\x1b[41m\x1b[37m[SECURITY-VIOLATION]\x1b[0m"
        : level === "ERROR"
        ? "\x1b[31m[ERROR]\x1b[0m"
        : level === "WARN"
        ? "\x1b[33m[WARN]\x1b[0m"
        : "\x1b[32m[INFO]\x1b[0m";

    console.log(
      `${timeStr} ${colorTag} \x1b[36m[MCP-GATEWAY]\x1b[0m [User: \x1b[35m${entry.user}\x1b[0m] ${message}${
        durationMs !== undefined ? ` \x1b[90m(${durationMs}ms)\x1b[0m` : ""
      }`
    );

    return entry;
  }

  public recordRequest(user: string, toolName?: string) {
    this.totalRequests++;
    if (user && user !== "anonymous" && user.trim().length > 0) {
      this.uniqueUsersSet.add(user.trim());
    }
    if (toolName) {
      this.toolUsage[toolName] = (this.toolUsage[toolName] || 0) + 1;
    }
  }

  public recordSuccess(durationMs: number) {
    this.successfulExecutions++;
    this.totalDurationMs += durationMs;
    this.durationCount++;
  }

  public recordBackendError() {
    this.backendErrorsCount++;
  }

  public recordSecurityViolation(violation: Omit<SecurityViolation, "id" | "timestamp">) {
    this.securityViolationsCount++;
    const record: SecurityViolation = {
      id: "VIO-" + Date.now() + "-" + Math.random().toString(36).substring(2, 6),
      timestamp: new Date().toISOString(),
      ...violation,
    };
    this.violations.unshift(record);
    if (this.violations.length > 200) {
      this.violations.pop();
    }

    this.logEvent(
      "SECURITY_VIOLATION",
      "SECURITY_VIOLATION",
      violation.userEmail,
      `Blocked unauthorized invocation of '${violation.toolName}'. Reason: ${violation.reason}`,
      violation.toolName,
      undefined,
      403,
      { requiredPermission: violation.requiredPermission, role: violation.role }
    );
  }

  public getMetrics(servicesHealth: { customerService: boolean; billingService: boolean; authService: boolean }): GatewayMetrics {
    return {
      totalRequestsReceived: this.totalRequests,
      successfulExecutions: this.successfulExecutions,
      securityViolationsCount: this.securityViolationsCount,
      backendErrorsCount: this.backendErrorsCount,
      uniqueUsersCount: this.uniqueUsersSet.size,
      uniqueUsers: Array.from(this.uniqueUsersSet),
      toolUsageDistribution: { ...this.toolUsage },
      averageLatencyMs: this.durationCount > 0 ? Math.round(this.totalDurationMs / this.durationCount) : 0,
      uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000),
      servicesHealth,
    };
  }

  public getRecentViolations(): SecurityViolation[] {
    return [...this.violations];
  }

  public getRecentLogs(limit = 100): AuditLogEntry[] {
    return this.auditLogs.slice(0, limit);
  }
}

export const telemetry = new TelemetryStore();
