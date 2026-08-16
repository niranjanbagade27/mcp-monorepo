package com.mcp.billing.controller;

import com.mcp.billing.dto.CreateInvoiceRequest;
import com.mcp.billing.dto.CustomerBillingSummary;
import com.mcp.billing.dto.UpdateInvoiceStatusRequest;
import com.mcp.billing.model.Invoice;
import com.mcp.billing.model.InvoiceStatus;
import com.mcp.billing.repository.BillingRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/invoices")
@Tag(name = "Billing & Invoice Management", description = "REST APIs for managing customer invoices, payments, and financial summaries")
@CrossOrigin(origins = "*")
public class BillingController {

    private static final Logger log = LoggerFactory.getLogger(BillingController.class);
    private final BillingRepository billingRepository;

    public BillingController(BillingRepository billingRepository) {
        this.billingRepository = billingRepository;
    }

    @GetMapping
    @Operation(summary = "List all invoices", description = "Query invoices with optional filtering by customer ID or status (PAID, PENDING, OVERDUE, CANCELLED)")
    @ApiResponse(responseCode = "200", description = "Invoices retrieved successfully")
    public ResponseEntity<List<Invoice>> getInvoices(
            @Parameter(description = "Filter by Customer ID (e.g. CUST-101)")
            @RequestParam(required = false) String customerId,
            @Parameter(description = "Filter by status: PAID, PENDING, OVERDUE, CANCELLED")
            @RequestParam(required = false) InvoiceStatus status) {

        log.info("[GET /api/invoices] Request received - customerId: {}, status: {}", customerId, status);
        List<Invoice> list = billingRepository.findAll(customerId, status);
        log.debug("[GET /api/invoices] Returning {} invoices", list.size());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get invoice by ID", description = "Retrieve full invoice details including itemized line items")
    @ApiResponse(responseCode = "200", description = "Invoice found")
    @ApiResponse(responseCode = "404", description = "Invoice not found")
    public ResponseEntity<Invoice> getInvoiceById(@PathVariable String id) {
        log.info("[GET /api/invoices/{}] Fetching invoice details", id);
        return billingRepository.findById(id)
                .map(invoice -> {
                    log.debug("Invoice found: {} for customer: {}", invoice.getInvoiceNumber(), invoice.getCustomerId());
                    return ResponseEntity.ok(invoice);
                })
                .orElseThrow(() -> {
                    log.warn("[WARN] Invoice not found with ID: {}", id);
                    return new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found with ID: " + id);
                });
    }

    @PostMapping
    @Operation(summary = "Create a new invoice", description = "Generate an itemized invoice for a customer")
    @ApiResponse(responseCode = "201", description = "Invoice generated successfully")
    @ApiResponse(responseCode = "400", description = "Validation error in invoice request")
    public ResponseEntity<Invoice> createInvoice(@Valid @RequestBody CreateInvoiceRequest req) {
        log.info("[POST /api/invoices] Generating invoice for customer: {} (items: {})", req.getCustomerId(), req.getItems().size());

        Invoice invoice = new Invoice();
        invoice.setCustomerId(req.getCustomerId());
        invoice.setCustomerName(req.getCustomerName() != null ? req.getCustomerName() : req.getCustomerId());
        invoice.setItems(req.getItems());
        invoice.setStatus(InvoiceStatus.PENDING);
        invoice.setDueDate(req.getDueDate());
        invoice.setNotes(req.getNotes());

        Invoice saved = billingRepository.save(invoice);
        log.info("[POST /api/invoices] Successfully created invoice: {} with total: ${}", saved.getId(), saved.getTotalAmount());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/{id}/pay")
    @Operation(summary = "Record invoice payment", description = "Mark an invoice as PAID with current payment timestamp")
    @ApiResponse(responseCode = "200", description = "Invoice marked as paid")
    @ApiResponse(responseCode = "404", description = "Invoice not found")
    public ResponseEntity<Invoice> payInvoice(@PathVariable String id) {
        log.info("[PATCH /api/invoices/{}/pay] Processing payment for invoice", id);

        return billingRepository.findById(id)
                .map(invoice -> {
                    if (invoice.getStatus() == InvoiceStatus.PAID) {
                        log.info("Invoice {} is already marked as PAID", id);
                        return ResponseEntity.ok(invoice);
                    }
                    invoice.setStatus(InvoiceStatus.PAID);
                    invoice.setPaidAt(Instant.now());
                    Invoice updated = billingRepository.save(invoice);
                    log.info("[PATCH /api/invoices/{}/pay] Payment confirmed for invoice: {} (Amount: ${})", id, id, updated.getTotalAmount());
                    return ResponseEntity.ok(updated);
                })
                .orElseThrow(() -> {
                    log.warn("[WARN] Cannot process payment - invoice not found with ID: {}", id);
                    return new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found with ID: " + id);
                });
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update invoice status", description = "Change invoice status to PAID, PENDING, OVERDUE, or CANCELLED")
    @ApiResponse(responseCode = "200", description = "Status updated successfully")
    @ApiResponse(responseCode = "404", description = "Invoice not found")
    public ResponseEntity<Invoice> updateStatus(@PathVariable String id, @Valid @RequestBody UpdateInvoiceStatusRequest req) {
        log.info("[PATCH /api/invoices/{}/status] Updating status to: {}", id, req.getStatus());

        return billingRepository.findById(id)
                .map(invoice -> {
                    invoice.setStatus(req.getStatus());
                    if (req.getStatus() == InvoiceStatus.PAID && invoice.getPaidAt() == null) {
                        invoice.setPaidAt(Instant.now());
                    }
                    if (req.getNotes() != null) {
                        invoice.setNotes(req.getNotes());
                    }
                    Invoice updated = billingRepository.save(invoice);
                    log.info("[PATCH /api/invoices/{}/status] Status changed to {} for invoice {}", req.getStatus(), id);
                    return ResponseEntity.ok(updated);
                })
                .orElseThrow(() -> {
                    log.warn("[WARN] Cannot update status - invoice not found with ID: {}", id);
                    return new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found with ID: " + id);
                });
    }

    @GetMapping("/summary/{customerId}")
    @Operation(summary = "Get customer billing summary", description = "Calculate financial health summary including total billed, total paid, and overdue balances for a customer")
    @ApiResponse(responseCode = "200", description = "Billing summary calculated")
    public ResponseEntity<CustomerBillingSummary> getSummary(@PathVariable String customerId) {
        log.info("[GET /api/invoices/summary/{}] Calculating financial summary", customerId);
        CustomerBillingSummary summary = billingRepository.getSummaryByCustomerId(customerId);
        log.debug("Summary for {}: totalBilled={}, outstanding={}", customerId, summary.getTotalBilled(), summary.getOutstandingBalance());
        return ResponseEntity.ok(summary);
    }

    @GetMapping("/health")
    @Operation(summary = "Service Health Check")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "billing-service",
                "timestamp", System.currentTimeMillis()
        ));
    }
}
