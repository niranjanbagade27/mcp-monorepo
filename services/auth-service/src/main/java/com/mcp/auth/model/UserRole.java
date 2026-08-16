package com.mcp.auth.model;

import java.util.Set;

public enum UserRole {
    ROLE_ADMIN(Set.of(
            "customers:read",
            "customers:write",
            "billing:read",
            "billing:write",
            "billing:pay"
    )),
    ROLE_BILLING_AGENT(Set.of(
            "customers:read",
            "billing:read",
            "billing:write",
            "billing:pay"
    )),
    ROLE_CUSTOMER_SUPPORT(Set.of(
            "customers:read",
            "customers:write",
            "billing:read"
    )),
    ROLE_READONLY(Set.of(
            "customers:read",
            "billing:read"
    )),
    ROLE_SUSPENDED(Set.of());

    private final Set<String> permissions;

    UserRole(Set<String> permissions) {
        this.permissions = permissions;
    }

    public Set<String> getPermissions() {
        return permissions;
    }

    public boolean hasPermission(String permission) {
        return permissions.contains(permission);
    }
}
