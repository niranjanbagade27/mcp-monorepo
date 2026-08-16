@echo off
echo Stopping MCP Ecosystem services on ports 8081, 8082, 8083, 4000, 3000...

for %%P in (8081, 8082, 8083, 4000, 3000) do (
    for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":%%P" ^| findstr "LISTENING"') do (
        echo Killing PID %%a on port %%P...
        taskkill /F /PID %%a 2>nul
    )
)

echo All services stopped.
