package com.mcp.auth.dto;

import com.mcp.auth.model.UserRole;
import java.util.Set;

public class AuthorizeResponse {
    private boolean authorized;
    private String userId;
    private String name;
    private String email;
    private UserRole role;
    private Set<String> permissions;
    private String requiredPermission;
    private String reason;

    public AuthorizeResponse() {
    }

    public static AuthorizeResponse granted(String userId, String name, String email, UserRole role, Set<String> permissions, String requiredPermission) {
        AuthorizeResponse resp = new AuthorizeResponse();
        resp.authorized = true;
        resp.userId = userId;
        resp.name = name;
        resp.email = email;
        resp.role = role;
        resp.permissions = permissions;
        resp.requiredPermission = requiredPermission;
        resp.reason = "Access granted";
        return resp;
    }

    public static AuthorizeResponse denied(String reason, String requiredPermission) {
        AuthorizeResponse resp = new AuthorizeResponse();
        resp.authorized = false;
        resp.reason = reason;
        resp.requiredPermission = requiredPermission;
        return resp;
    }

    public boolean isAuthorized() {
        return authorized;
    }

    public void setAuthorized(boolean authorized) {
        this.authorized = authorized;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public Set<String> getPermissions() {
        return permissions;
    }

    public void setPermissions(Set<String> permissions) {
        this.permissions = permissions;
    }

    public String getRequiredPermission() {
        return requiredPermission;
    }

    public void setRequiredPermission(String requiredPermission) {
        this.requiredPermission = requiredPermission;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
