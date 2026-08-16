package com.mcp.auth.controller;

import com.mcp.auth.dto.AuthorizeRequest;
import com.mcp.auth.dto.AuthorizeResponse;
import com.mcp.auth.dto.LoginRequest;
import com.mcp.auth.dto.LoginResponse;
import com.mcp.auth.model.UserAccount;
import com.mcp.auth.model.UserRole;
import com.mcp.auth.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication & Authorization", description = "RBAC Policy Engine and Token Verification for MCP Gateway")
@CrossOrigin(origins = "*")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private final UserRepository userRepository;

    // Tool to required permission mapping
    private static final Map<String, String> TOOL_PERMISSION_MAP = Map.ofEntries(
            Map.entry("list_customers", "customers:read"),
            Map.entry("get_customer", "customers:read"),
            Map.entry("get_recent_customers", "customers:read"),
            Map.entry("create_customer", "customers:write"),
            Map.entry("update_customer", "customers:write"),
            Map.entry("block_customer", "customers:write"),
            Map.entry("list_invoices", "billing:read"),
            Map.entry("get_invoice", "billing:read"),
            Map.entry("create_invoice", "billing:write"),
            Map.entry("pay_invoice", "billing:pay"),
            Map.entry("get_customer_billing_summary", "billing:read")
    );

    public AuthController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PostMapping("/login")
    @Operation(summary = "User Login", description = "Authenticate using email and password to receive a token and claims")
    @ApiResponse(responseCode = "200", description = "Login successful")
    @ApiResponse(responseCode = "401", description = "Invalid credentials or account inactive")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest req) {
        log.info("[POST /api/auth/login] Login attempt for email: {}", req.getEmail());

        Optional<UserAccount> userOpt = userRepository.findByEmail(req.getEmail());
        if (userOpt.isEmpty() || !userOpt.get().getPassword().equals(req.getPassword())) {
            log.warn("[SECURITY-WARN] Failed login attempt for email: {}", req.getEmail());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        UserAccount user = userOpt.get();
        if (!user.isActive()) {
            log.warn("[SECURITY-WARN] Inactive/suspended user attempted login: {}", req.getEmail());
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is suspended or inactive");
        }

        log.info("[SECURITY-INFO] User {} authenticated successfully with role: {}", user.getEmail(), user.getRole());
        return ResponseEntity.ok(new LoginResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getPermissions(),
                user.getToken()
        ));
    }

    @PostMapping("/authorize")
    @Operation(summary = "Authorize MCP Tool or Action", description = "Evaluates whether the bearer token possesses permission to execute the specified MCP tool or resource action")
    @ApiResponse(responseCode = "200", description = "Authorization evaluation complete (check 'authorized' boolean)")
    public ResponseEntity<AuthorizeResponse> authorize(@Valid @RequestBody AuthorizeRequest req) {
        String token = req.getToken();
        String toolName = req.getToolName();
        String resource = req.getResource();
        String action = req.getAction();

        log.info("[POST /api/auth/authorize] Evaluating token for tool='{}', resource='{}', action='{}'", toolName, resource, action);

        // 1. Resolve required permission
        String requiredPermission = null;
        if (toolName != null && TOOL_PERMISSION_MAP.containsKey(toolName)) {
            requiredPermission = TOOL_PERMISSION_MAP.get(toolName);
        } else if (resource != null && action != null) {
            requiredPermission = resource + ":" + action;
        }

        if (requiredPermission == null) {
            log.warn("[SECURITY-WARN] Unknown tool or resource action requested: tool='{}', resource='{}'", toolName, resource);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(AuthorizeResponse.denied("Unknown tool or permission specification: " + toolName, "none"));
        }

        // 2. Validate token
        Optional<UserAccount> userOpt = userRepository.findByToken(token);
        if (userOpt.isEmpty()) {
            log.warn("[SECURITY-VIOLATION] Invalid or unknown token supplied for tool '{}'", toolName);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(AuthorizeResponse.denied("Invalid or expired session token", requiredPermission));
        }

        UserAccount user = userOpt.get();

        // 3. Check active state
        if (!user.isActive() || user.getRole() == UserRole.ROLE_SUSPENDED) {
            log.warn("[SECURITY-VIOLATION] Suspended user '{}' attempted to access tool '{}'", user.getEmail(), toolName);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(AuthorizeResponse.denied("User account '" + user.getEmail() + "' is suspended or deactivated", requiredPermission));
        }

        // 4. Check permission
        if (!user.getRole().hasPermission(requiredPermission)) {
            log.warn("[SECURITY-VIOLATION] User '{}' (Role: {}) denied access to tool '{}'. Missing permission '{}'",
                    user.getEmail(), user.getRole(), toolName, requiredPermission);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(AuthorizeResponse.denied("User '" + user.getEmail() + "' (Role: " + user.getRole() + ") lacks permission: '" + requiredPermission + "'", requiredPermission));
        }

        log.info("[SECURITY-INFO] Access GRANTED: User '{}' authorized for tool '{}' ({})", user.getEmail(), toolName, requiredPermission);
        return ResponseEntity.ok(AuthorizeResponse.granted(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getPermissions(),
                requiredPermission
        ));
    }

    @GetMapping("/users")
    @Operation(summary = "List demo users and personas", description = "Retrieve list of all pre-configured demo users with their assigned tokens and RBAC permissions for easy testing")
    public ResponseEntity<List<Map<String, Object>>> listUsers() {
        List<Map<String, Object>> list = userRepository.findAll().stream().map(u -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", u.getId());
            map.put("name", u.getName());
            map.put("email", u.getEmail());
            map.put("role", u.getRole());
            map.put("active", u.isActive());
            map.put("token", u.getToken());
            map.put("permissions", u.getPermissions());
            return map;
        }).toList();

        return ResponseEntity.ok(list);
    }

    @GetMapping("/health")
    @Operation(summary = "Service Health Check")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "auth-service",
                "timestamp", System.currentTimeMillis()
        ));
    }
}
