package com.mcp.billing;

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
class BillingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void testGetInvoicesReturnsSeedData() throws Exception {
        mockMvc.perform(get("/api/invoices"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(5))))
                .andExpect(jsonPath("$[0].invoiceNumber", notNullValue()));
    }

    @Test
    void testGetInvoiceById() throws Exception {
        mockMvc.perform(get("/api/invoices/INV-1001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerId", is("CUST-101")))
                .andExpect(jsonPath("$.status", is("PAID")));
    }

    @Test
    void testCreateInvoiceAndPay() throws Exception {
        String createJson = """
                {
                    "customerId": "CUST-102",
                    "customerName": "TechNova Labs",
                    "items": [
                        {
                            "description": "Server Migration",
                            "quantity": 2,
                            "unitPrice": 1500.00
                        }
                    ]
                }
                """;

        String resp = mockMvc.perform(post("/api/invoices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andExpect(jsonPath("$.totalAmount", is(3300.0))) // 3000 + 10% tax = 3300
                .andReturn().getResponse().getContentAsString();

        // Pay pending invoice
        mockMvc.perform(patch("/api/invoices/INV-1002/pay"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PAID")))
                .andExpect(jsonPath("$.paidAt", notNullValue()));
    }

    @Test
    void testCustomerBillingSummary() throws Exception {
        mockMvc.perform(get("/api/invoices/summary/CUST-101"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerId", is("CUST-101")))
                .andExpect(jsonPath("$.totalInvoices", greaterThanOrEqualTo(2)));
    }

    @Test
    void testActuatorHealth() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")));
    }
}
