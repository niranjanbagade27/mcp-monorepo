package com.mcp.auth.dto;

import com.mcp.auth.model.UserRole;
import java.util.Set;

public class LoginResponse {
    private String userId;
    private String name;
    private String email;
    private UserRole role;
    private Set<String> permissions;
    private String token;

    public LoginResponse() {
    }

    public LoginResponse(String userId, String name, String email, UserRole role, Set<String> permissions, String token) {
        this.userId = userId;
        this.name = name;
        this.email = email;
        this.role = role;
        this.permissions = permissions;
        this.token = token;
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

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }
}
