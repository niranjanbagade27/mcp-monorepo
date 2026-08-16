package com.mcp.auth;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void testLoginSuccess() throws Exception {
        String loginJson = """
                {
                    "email": "alice@company.com",
                    "password": "admin123"
                }
                """;

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId", is("USER-001")))
                .andExpect(jsonPath("$.role", is("ROLE_ADMIN")))
                .andExpect(jsonPath("$.token", is("token-alice-admin-xyz")));
    }

    @Test
    void testLoginInvalidCredentials() throws Exception {
        String loginJson = """
                {
                    "email": "alice@company.com",
                    "password": "wrongpassword"
                }
                """;

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testAuthorizeAdminAllowedForAnyTool() throws Exception {
        String reqJson = """
                {
                    "token": "token-alice-admin-xyz",
                    "toolName": "pay_invoice"
                }
                """;

        mockMvc.perform(post("/api/auth/authorize")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reqJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authorized", is(true)))
                .andExpect(jsonPath("$.role", is("ROLE_ADMIN")));
    }

    @Test
    void testAuthorizeCustomerSupportDeniedForPayInvoice() throws Exception {
        String reqJson = """
                {
                    "token": "token-charlie-support-xyz",
                    "toolName": "pay_invoice"
                }
                """;

        mockMvc.perform(post("/api/auth/authorize")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reqJson))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.authorized", is(false)))
                .andExpect(jsonPath("$.requiredPermission", is("billing:pay")));
    }

    @Test
    void testAuthorizeSuspendedEveDenied() throws Exception {
        String reqJson = """
                {
                    "token": "token-eve-suspended-xyz",
                    "toolName": "list_customers"
                }
                """;

        mockMvc.perform(post("/api/auth/authorize")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reqJson))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.authorized", is(false)));
    }

    @Test
    void testActuatorHealth() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")));
    }
}
