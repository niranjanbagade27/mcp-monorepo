package com.mcp.auth.dto;

import jakarta.validation.constraints.NotBlank;

public class AuthorizeRequest {
    @NotBlank(message = "Token is required")
    private String token;

    private String toolName;
    private String resource;
    private String action;

    public AuthorizeRequest() {
    }

    public AuthorizeRequest(String token, String toolName, String resource, String action) {
        this.token = token;
        this.toolName = toolName;
        this.resource = resource;
        this.action = action;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getToolName() {
        return toolName;
    }

    public void setToolName(String toolName) {
        this.toolName = toolName;
    }

    public String getResource() {
        return resource;
    }

    public void setResource(String resource) {
        this.resource = resource;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }
}
