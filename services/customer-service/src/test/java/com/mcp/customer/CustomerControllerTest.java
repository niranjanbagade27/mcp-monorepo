package com.mcp.customer;

import com.mcp.customer.model.CustomerStatus;
import com.mcp.customer.model.CustomerTier;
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
class CustomerControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void testGetCustomersReturnsSeedData() throws Exception {
        mockMvc.perform(get("/api/customers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(5))))
                .andExpect(jsonPath("$[0].name", notNullValue()));
    }

    @Test
    void testGetRecentCustomers() throws Exception {
        mockMvc.perform(get("/api/customers/recent?limit=3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)));
    }

    @Test
    void testGetCustomerById() throws Exception {
        mockMvc.perform(get("/api/customers/CUST-101"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is("CUST-101")))
                .andExpect(jsonPath("$.company", is("Acme Corp")));
    }

    @Test
    void testCreateAndPatchCustomer() throws Exception {
        String jsonPayload = """
                {
                    "name": "Apex Dynamic Inc",
                    "email": "hello@apexdynamic.com",
                    "company": "Apex Dynamic",
                    "tier": "ENTERPRISE",
                    "creditLimit": 120000
                }
                """;

        String response = mockMvc.perform(post("/api/customers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.name", is("Apex Dynamic Inc")))
                .andReturn().getResponse().getContentAsString();

        // Extract ID and patch
        mockMvc.perform(patch("/api/customers/CUST-101")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\": \"+1-555-9999\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone", is("+1-555-9999")));
    }

    @Test
    void testBlockCustomer() throws Exception {
        mockMvc.perform(patch("/api/customers/CUST-103/block?reason=Suspicious+activity"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is("CUST-103")))
                .andExpect(jsonPath("$.status", is("BLOCKED")));

        // Test blocking non-existent customer returns 404
        mockMvc.perform(patch("/api/customers/CUST-99999/block"))
                .andExpect(status().isNotFound());
    }

    @Test
    void testActuatorHealth() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")));
    }
}
