export interface AuthEvaluationResult {
  authorized: boolean;
  userId?: string;
  name?: string;
  email?: string;
  role?: string;
  permissions?: string[];
  requiredPermission?: string;
  reason?: string;
}

export interface SecurityViolation {
  id: string;
  timestamp: string;
  userEmail: string;
  role: string;
  toolName: string;
  requiredPermission: string;
  reason: string;
  ipAddress?: string;
  payload?: any;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  level: "INFO" | "WARN" | "ERROR" | "SECURITY_VIOLATION";
  type: "TOOL_EXECUTION" | "AUTH_CHECK" | "SECURITY_VIOLATION" | "BACKEND_DISPATCH" | "SYSTEM";
  user: string;
  toolName?: string;
  message: string;
  durationMs?: number;
  statusCode?: number;
  metadata?: Record<string, any>;
}

export interface GatewayMetrics {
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
