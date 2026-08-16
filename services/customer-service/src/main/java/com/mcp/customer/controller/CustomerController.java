package com.mcp.customer.controller;

import com.mcp.customer.dto.CreateCustomerRequest;
import com.mcp.customer.dto.UpdateCustomerRequest;
import com.mcp.customer.model.Customer;
import com.mcp.customer.model.CustomerStatus;
import com.mcp.customer.model.CustomerTier;
import com.mcp.customer.repository.CustomerRepository;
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

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/customers")
@Tag(name = "Customer Management", description = "REST APIs for querying and managing customer accounts")
@CrossOrigin(origins = "*")
public class CustomerController {

    private static final Logger log = LoggerFactory.getLogger(CustomerController.class);
    private final CustomerRepository customerRepository;

    public CustomerController(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    @GetMapping
    @Operation(summary = "List all customers", description = "Query customers with optional filtering by status, tier, or search keyword")
    @ApiResponse(responseCode = "200", description = "Customers retrieved successfully")
    public ResponseEntity<List<Customer>> getCustomers(
            @Parameter(description = "Filter by status: ACTIVE, SUSPENDED, ONBOARDING, INACTIVE")
            @RequestParam(required = false) CustomerStatus status,
            @Parameter(description = "Filter by tier: STANDARD, PREMIUM, ENTERPRISE")
            @RequestParam(required = false) CustomerTier tier,
            @Parameter(description = "Keyword search in name, email, or company")
            @RequestParam(required = false) String search) {
        
        log.info("[GET /api/customers] Request received - status: {}, tier: {}, search: {}", status, tier, search);
        List<Customer> list = customerRepository.findAll(status, tier, search);
        log.debug("[GET /api/customers] Returning {} customers", list.size());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/recent")
    @Operation(summary = "Get most recent K customers", description = "Retrieve the most recently registered customers ordered by creation time descending")
    @ApiResponse(responseCode = "200", description = "Recent customers retrieved successfully")
    public ResponseEntity<List<Customer>> getRecentCustomers(
            @Parameter(description = "Number of recent customers to retrieve (default: 5, max: 50)")
            @RequestParam(defaultValue = "5") int limit) {
        
        log.info("[GET /api/customers/recent] Fetching top {} recent customers", limit);
        List<Customer> list = customerRepository.findRecent(limit);
        log.debug("[GET /api/customers/recent] Returned {} recent customers", list.size());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get customer by ID", description = "Retrieve a single customer profile by their unique identifier")
    @ApiResponse(responseCode = "200", description = "Customer found")
    @ApiResponse(responseCode = "404", description = "Customer not found")
    public ResponseEntity<Customer> getCustomerById(@PathVariable String id) {
        log.info("[GET /api/customers/{}] Fetching customer details", id);
        return customerRepository.findById(id)
                .map(customer -> {
                    log.debug("Customer found: {}", customer.getName());
                    return ResponseEntity.ok(customer);
                })
                .orElseThrow(() -> {
                    log.warn("[WARN] Customer not found with ID: {}", id);
                    return new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found with ID: " + id);
                });
    }

    @PostMapping
    @Operation(summary = "Create a new customer", description = "Register a new customer account")
    @ApiResponse(responseCode = "201", description = "Customer created successfully")
    @ApiResponse(responseCode = "400", description = "Validation error in request payload")
    public ResponseEntity<Customer> createCustomer(@Valid @RequestBody CreateCustomerRequest req) {
        log.info("[POST /api/customers] Creating new customer - Name: {}, Email: {}, Company: {}, Tier: {}",
                req.getName(), req.getEmail(), req.getCompany(), req.getTier());
        
        Customer customer = new Customer();
        customer.setName(req.getName());
        customer.setEmail(req.getEmail());
        customer.setCompany(req.getCompany());
        customer.setPhone(req.getPhone());
        customer.setAddress(req.getAddress());
        customer.setTier(req.getTier());
        customer.setStatus(req.getStatus() != null ? req.getStatus() : CustomerStatus.ACTIVE);
        customer.setCreditLimit(req.getCreditLimit());

        Customer saved = customerRepository.save(customer);
        log.info("[POST /api/customers] Successfully created customer with generated ID: {}", saved.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update customer fields", description = "Partially update an existing customer's status, tier, credit limit, address, or contact info")
    @ApiResponse(responseCode = "200", description = "Customer updated successfully")
    @ApiResponse(responseCode = "404", description = "Customer not found")
    public ResponseEntity<Customer> patchCustomer(@PathVariable String id, @RequestBody UpdateCustomerRequest req) {
        log.info("[PATCH /api/customers/{}] Updating customer fields", id);

        return customerRepository.findById(id)
                .map(customer -> {
                    if (req.getName() != null) customer.setName(req.getName());
                    if (req.getEmail() != null) customer.setEmail(req.getEmail());
                    if (req.getCompany() != null) customer.setCompany(req.getCompany());
                    if (req.getPhone() != null) customer.setPhone(req.getPhone());
                    if (req.getAddress() != null) customer.setAddress(req.getAddress());
                    if (req.getTier() != null) customer.setTier(req.getTier());
                    if (req.getStatus() != null) customer.setStatus(req.getStatus());
                    if (req.getCreditLimit() != null) customer.setCreditLimit(req.getCreditLimit());

                    Customer updated = customerRepository.save(customer);
                    log.info("[PATCH /api/customers/{}] Successfully updated customer: {}", id, updated.getName());
                    return ResponseEntity.ok(updated);
                })
                .orElseThrow(() -> {
                    log.warn("[WARN] Cannot update - customer not found with ID: {}", id);
                    return new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found with ID: " + id);
                });
    }

    @PatchMapping("/{id}/block")
    @Operation(summary = "Block a customer", description = "Accepts customer ID and sets their account status to BLOCKED")
    @ApiResponse(responseCode = "200", description = "Customer blocked successfully")
    @ApiResponse(responseCode = "404", description = "Customer not found")
    public ResponseEntity<Customer> blockCustomer(
            @Parameter(description = "Customer ID (e.g., CUST-101)")
            @PathVariable String id,
            @Parameter(description = "Optional reason for blocking")
            @RequestParam(required = false) String reason) {
        log.warn("[PATCH /api/customers/{}/block] Request received to block customer. Reason: {}", id, reason);

        return customerRepository.blockCustomer(id, reason)
                .map(customer -> {
                    log.warn("[SECURITY/AUDIT] Customer {} ({}) successfully BLOCKED.", id, customer.getName());
                    return ResponseEntity.ok(customer);
                })
                .orElseThrow(() -> {
                    log.warn("[WARN] Cannot block - customer not found with ID: {}", id);
                    return new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found with ID: " + id);
                });
    }

    @PostMapping("/{id}/block")
    @Operation(summary = "Block a customer (POST alias)", description = "Accepts customer ID and sets their account status to BLOCKED")
    @ApiResponse(responseCode = "200", description = "Customer blocked successfully")
    @ApiResponse(responseCode = "404", description = "Customer not found")
    public ResponseEntity<Customer> blockCustomerPost(
            @Parameter(description = "Customer ID (e.g., CUST-101)")
            @PathVariable String id,
            @Parameter(description = "Optional reason for blocking")
            @RequestParam(required = false) String reason) {
        return blockCustomer(id, reason);
    }

    @GetMapping("/health")
    @Operation(summary = "Service Health Check")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "customer-service",
                "timestamp", System.currentTimeMillis()
        ));
    }
}
