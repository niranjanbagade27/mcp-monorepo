import axios from "axios";
import { AuthEvaluationResult } from "./types.js";
import { telemetry } from "./telemetry.js";

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || "http://localhost:8083";

export async function evaluateAuthorization(
  token: string,
  toolName: string
): Promise<AuthEvaluationResult> {
  const startTime = Date.now();

  if (!token || token.trim().length === 0) {
    const reason = "Missing authorization token";
    telemetry.recordSecurityViolation({
      userEmail: "unauthenticated",
      role: "ANONYMOUS",
      toolName,
      requiredPermission: "authenticated",
      reason,
    });
    return {
      authorized: false,
      reason,
    };
  }

  try {
    const response = await axios.post<AuthEvaluationResult>(
      `${AUTH_SERVICE_URL}/api/auth/authorize`,
      {
        token,
        toolName,
      },
      { timeout: 5000 }
    );

    const data = response.data;
    const durationMs = Date.now() - startTime;

    if (data.authorized) {
      telemetry.logEvent(
        "INFO",
        "AUTH_CHECK",
        data.email || "unknown",
        `Authorization GRANTED for tool '${toolName}' (${data.requiredPermission})`,
        toolName,
        durationMs,
        200
      );
      return data;
    } else {
      telemetry.recordSecurityViolation({
        userEmail: data.email || "unknown",
        role: data.role || "UNKNOWN",
        toolName,
        requiredPermission: data.requiredPermission || "unknown",
        reason: data.reason || "Permission denied",
      });
      return data;
    }
  } catch (error: any) {
    const durationMs = Date.now() - startTime;
    const responseData = error.response?.data;
    const statusCode = error.response?.status;
    const reason =
      responseData?.reason ||
      responseData?.message ||
      (statusCode === 401
        ? "Invalid or expired token"
        : statusCode === 403
        ? "Access forbidden for this role"
        : `Auth Service communication error: ${error.message}`);

    const userEmail = responseData?.email || "token:" + token.substring(0, 8) + "...";
    const role = responseData?.role || (statusCode === 401 ? "INVALID_TOKEN" : "FORBIDDEN");
    const requiredPermission = responseData?.requiredPermission || "tool:" + toolName;

    telemetry.recordSecurityViolation({
      userEmail,
      role,
      toolName,
      requiredPermission,
      reason,
    });

    telemetry.logEvent(
      "WARN",
      "AUTH_CHECK",
      userEmail,
      `Authorization DENIED for tool '${toolName}'. Reason: ${reason}`,
      toolName,
      durationMs,
      statusCode || 500
    );

    return {
      authorized: false,
      email: userEmail,
      role,
      requiredPermission,
      reason,
    };
  }
}
