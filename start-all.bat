@echo off
setlocal enabledelayedexpansion

set "MVN_BIN=%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.9.6\0f95e7798d182e3371f3fee6d8202d3a56e6d71dfd3a2402139882ef2fbe7476\bin\mvn.cmd"
if not exist "%MVN_BIN%" set "MVN_BIN=mvn"

echo ===============================================================================
echo   Starting Enterprise Model Context Protocol (MCP) Monorepo Ecosystem
echo ===============================================================================

echo [1/5] Starting Customer Service (Spring Boot :8081)...
start "Customer Service (:8081)" cmd /c "cd /d services\customer-service && "%MVN_BIN%" spring-boot:run"

echo [2/5] Starting Billing Service (Spring Boot :8082)...
start "Billing Service (:8082)" cmd /c "cd /d services\billing-service && "%MVN_BIN%" spring-boot:run"

echo [3/5] Starting Auth and Authorization Service (Spring Boot :8083)...
start "Auth Service (:8083)" cmd /c "cd /d services\auth-service && "%MVN_BIN%" spring-boot:run"

echo [4/5] Starting MCP Gateway (:4000)...
start "MCP Gateway (:4000)" cmd /c "cd /d mcp-gateway && npm start"

echo [5/5] Starting Web App UI (:3000)...
start "Web App (:3000)" cmd /c "cd /d web_app && npm run dev"

echo ===============================================================================
echo   All services launched in separate windows!
echo   - Customer Service Swagger: http://localhost:8081/swagger-ui/index.html
echo   - Billing Service Swagger:  http://localhost:8082/swagger-ui/index.html
echo   - Auth Service Swagger:     http://localhost:8083/swagger-ui/index.html
echo   - MCP Gateway Telemetry:    http://localhost:4000/api/gateway/metrics
echo   - Web Control Center UI:    http://localhost:3000
echo ===============================================================================
