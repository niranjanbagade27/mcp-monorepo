import axios from "axios";
import { telemetry } from "./telemetry.js";

const CUSTOMER_SERVICE_URL = process.env.CUSTOMER_SERVICE_URL || "http://localhost:8081";
const BILLING_SERVICE_URL = process.env.BILLING_SERVICE_URL || "http://localhost:8082";
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || "http://localhost:8083";

export async function checkServicesHealth(): Promise<{
  customerService: boolean;
  billingService: boolean;
  authService: boolean;
}> {
  const [cust, bill, auth] = await Promise.allSettled([
    axios.get(`${CUSTOMER_SERVICE_URL}/actuator/health`, { timeout: 2000 }),
    axios.get(`${BILLING_SERVICE_URL}/actuator/health`, { timeout: 2000 }),
    axios.get(`${AUTH_SERVICE_URL}/actuator/health`, { timeout: 2000 }),
  ]);

  return {
    customerService: cust.status === "fulfilled" && cust.value.status === 200,
    billingService: bill.status === "fulfilled" && bill.value.status === 200,
    authService: auth.status === "fulfilled" && auth.value.status === 200,
  };
}

export async function callCustomerService(
  method: "GET" | "POST" | "PATCH",
  path: string,
  data?: any,
  params?: any,
  userEmail: string = "system"
): Promise<any> {
  const startTime = Date.now();
  const url = `${CUSTOMER_SERVICE_URL}${path}`;

  try {
    const response = await axios({
      method,
      url,
      data,
      params,
      timeout: 8000,
    });
    const duration = Date.now() - startTime;
    telemetry.logEvent(
      "INFO",
      "BACKEND_DISPATCH",
      userEmail,
      `Customer-Service [${method} ${path}] succeeded`,
      undefined,
      duration,
      response.status
    );
    return response.data;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    telemetry.recordBackendError();
    const statusCode = error.response?.status || 500;
    const errorMsg = error.response?.data?.message || error.message;

    telemetry.logEvent(
      "ERROR",
      "BACKEND_DISPATCH",
      userEmail,
      `Customer-Service [${method} ${path}] failed: ${errorMsg}`,
      undefined,
      duration,
      statusCode
    );
    throw new Error(`Customer Service Error (${statusCode}): ${errorMsg}`);
  }
}

export async function callBillingService(
  method: "GET" | "POST" | "PATCH",
  path: string,
  data?: any,
  params?: any,
  userEmail: string = "system"
): Promise<any> {
  const startTime = Date.now();
  const url = `${BILLING_SERVICE_URL}${path}`;

  try {
    const response = await axios({
      method,
      url,
      data,
      params,
      timeout: 8000,
    });
    const duration = Date.now() - startTime;
    telemetry.logEvent(
      "INFO",
      "BACKEND_DISPATCH",
      userEmail,
      `Billing-Service [${method} ${path}] succeeded`,
      undefined,
      duration,
      response.status
    );
    return response.data;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    telemetry.recordBackendError();
    const statusCode = error.response?.status || 500;
    const errorMsg = error.response?.data?.message || error.message;

    telemetry.logEvent(
      "ERROR",
      "BACKEND_DISPATCH",
      userEmail,
      `Billing-Service [${method} ${path}] failed: ${errorMsg}`,
      undefined,
      duration,
      statusCode
    );
    throw new Error(`Billing Service Error (${statusCode}): ${errorMsg}`);
  }
}
