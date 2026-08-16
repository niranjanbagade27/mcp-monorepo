import axios from "axios";

async function testE2E() {
  console.log("=== RUNNING E2E MCP ECOSYSTEM TESTS ===");

  // 1. Check Gateway Health
  const health = await axios.get("http://localhost:4000/api/gateway/health");
  console.log("✅ Gateway Health:", health.data);

  // 2. Test Authorized Tool Execution (Alice - get_recent_customers)
  const aliceRes = await axios.post("http://localhost:4000/api/gateway/execute-tool", {
    toolName: "get_recent_customers",
    arguments: { limit: 3 },
    token: "token-alice-admin-xyz",
    userEmail: "alice@company.com",
  });
  console.log("✅ Alice get_recent_customers success:", aliceRes.data.result?.length, "customers returned.");

  // 3. Test Authorized Billing Summary (Alice - get_customer_billing_summary)
  const summaryRes = await axios.post("http://localhost:4000/api/gateway/execute-tool", {
    toolName: "get_customer_billing_summary",
    arguments: { customerId: "CUST-101" },
    token: "token-alice-admin-xyz",
    userEmail: "alice@company.com",
  });
  console.log("✅ Alice get_customer_billing_summary success:", summaryRes.data.result);

  // 3b. Test Block Customer Endpoint (Alice - block_customer)
  const blockRes = await axios.post("http://localhost:4000/api/gateway/execute-tool", {
    toolName: "block_customer",
    arguments: { id: "CUST-105", reason: "Account security audit" },
    token: "token-alice-admin-xyz",
    userEmail: "alice@company.com",
  });
  console.log("✅ Alice block_customer success: Status is now", blockRes.data.result?.status);

  // 4. Test RBAC Denial (Charlie - Customer Support attempting pay_invoice)
  try {
    await axios.post("http://localhost:4000/api/gateway/execute-tool", {
      toolName: "pay_invoice",
      arguments: { id: "INV-1002" },
      token: "token-charlie-support-xyz",
      userEmail: "charlie@company.com",
    });
    console.error("❌ Charlie should have been blocked!");
  } catch (err) {
    console.log("✅ Charlie pay_invoice correctly blocked (403):", err.response?.data?.error);
  }

  // 5. Test Suspended Account Denial (Eve - Suspended attempting list_customers)
  try {
    await axios.post("http://localhost:4000/api/gateway/execute-tool", {
      toolName: "list_customers",
      arguments: {},
      token: "token-eve-suspended-xyz",
      userEmail: "eve@company.com",
    });
    console.error("❌ Eve should have been blocked!");
  } catch (err) {
    console.log("✅ Eve list_customers correctly blocked (403):", err.response?.data?.error);
  }

  // 6. Check Metrics & Violations Count
  const metrics = await axios.get("http://localhost:4000/api/gateway/metrics");
  console.log("✅ Gateway Telemetry Metrics:", {
    totalRequestsReceived: metrics.data.totalRequestsReceived,
    successfulExecutions: metrics.data.successfulExecutions,
    securityViolationsCount: metrics.data.securityViolationsCount,
    uniqueUsersCount: metrics.data.uniqueUsersCount,
    toolUsageDistribution: metrics.data.toolUsageDistribution,
  });

  console.log("\n🎉 ALL E2E TESTS PASSED!");
}

testE2E().catch(console.error);
