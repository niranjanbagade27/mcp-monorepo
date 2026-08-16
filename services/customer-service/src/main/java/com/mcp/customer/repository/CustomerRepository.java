package com.mcp.customer.repository;

import com.mcp.customer.model.Customer;
import com.mcp.customer.model.CustomerStatus;
import com.mcp.customer.model.CustomerTier;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Repository
public class CustomerRepository {

    private static final Logger log = LoggerFactory.getLogger(CustomerRepository.class);
    private final Map<String, Customer> store = new ConcurrentHashMap<>();
    private final AtomicLong idSequence = new AtomicLong(107);

    @PostConstruct
    public void initSeedData() {
        log.info("Initializing in-memory seed data for Customer Service...");
        
        Instant now = Instant.now();
        
        save(new Customer("CUST-101", "Acme Corporation", "contact@acme.com", "Acme Corp", "+1-555-0101", "100 Tech Way, San Francisco, CA", CustomerTier.ENTERPRISE, CustomerStatus.ACTIVE, BigDecimal.valueOf(50000), now.minus(10, ChronoUnit.DAYS), now.minus(2, ChronoUnit.DAYS)));
        save(new Customer("CUST-102", "TechNova Labs", "ops@technova.io", "TechNova Labs", "+1-555-0102", "450 Innovation Blvd, Austin, TX", CustomerTier.PREMIUM, CustomerStatus.ACTIVE, BigDecimal.valueOf(25000), now.minus(8, ChronoUnit.DAYS), now.minus(1, ChronoUnit.DAYS)));
        save(new Customer("CUST-103", "Apex Global Logistics", "billing@apexlogistics.com", "Apex Logistics", "+1-555-0103", "789 Freight Rd, Chicago, IL", CustomerTier.ENTERPRISE, CustomerStatus.ACTIVE, BigDecimal.valueOf(100000), now.minus(6, ChronoUnit.DAYS), now.minus(6, ChronoUnit.DAYS)));
        save(new Customer("CUST-104", "Quantum Software", "devs@quantumsoft.net", "Quantum Software", "+1-555-0104", "12 Binary Lane, Seattle, WA", CustomerTier.STANDARD, CustomerStatus.SUSPENDED, BigDecimal.valueOf(10000), now.minus(5, ChronoUnit.DAYS), now.minus(3, ChronoUnit.DAYS)));
        save(new Customer("CUST-105", "Solaris Health", "admin@solarishealth.org", "Solaris Health", "+1-555-0105", "300 Care Blvd, Boston, MA", CustomerTier.PREMIUM, CustomerStatus.ACTIVE, BigDecimal.valueOf(40000), now.minus(3, ChronoUnit.DAYS), now.minus(1, ChronoUnit.DAYS)));
        save(new Customer("CUST-106", "Hyperion AI Systems", "info@hyperion.ai", "Hyperion AI", "+1-555-0106", "88 Silicon Dr, San Jose, CA", CustomerTier.ENTERPRISE, CustomerStatus.ONBOARDING, BigDecimal.valueOf(75000), now.minus(1, ChronoUnit.DAYS), now.minus(1, ChronoUnit.DAYS)));
        save(new Customer("CUST-107", "BlueWave Media", "hello@bluewave.co", "BlueWave Media", "+1-555-0107", "55 Ocean Ave, Miami, FL", CustomerTier.STANDARD, CustomerStatus.ACTIVE, BigDecimal.valueOf(15000), now.minus(12, ChronoUnit.HOURS), now.minus(12, ChronoUnit.HOURS)));

        log.info("Initialized {} customers in in-memory repository.", store.size());
    }

    public List<Customer> findAll(CustomerStatus status, CustomerTier tier, String search) {
        return store.values().stream()
                .filter(c -> status == null || c.getStatus() == status)
                .filter(c -> tier == null || c.getTier() == tier)
                .filter(c -> {
                    if (search == null || search.trim().isEmpty()) return true;
                    String q = search.toLowerCase();
                    return c.getName().toLowerCase().contains(q)
                            || c.getEmail().toLowerCase().contains(q)
                            || c.getCompany().toLowerCase().contains(q)
                            || c.getId().toLowerCase().contains(q);
                })
                .sorted(Comparator.comparing(Customer::getCreatedAt).reversed())
                .collect(Collectors.toList());
    }

    public Optional<Customer> findById(String id) {
        return Optional.ofNullable(store.get(id));
    }

    public List<Customer> findRecent(int limit) {
        int effectiveLimit = Math.max(1, Math.min(limit, 50));
        return store.values().stream()
                .sorted(Comparator.comparing(Customer::getCreatedAt).reversed())
                .limit(effectiveLimit)
                .collect(Collectors.toList());
    }

    public Customer save(Customer customer) {
        if (customer.getId() == null || customer.getId().trim().isEmpty()) {
            customer.setId("CUST-" + idSequence.incrementAndGet());
        }
        if (customer.getCreatedAt() == null) {
            customer.setCreatedAt(Instant.now());
        }
        customer.setUpdatedAt(Instant.now());
        store.put(customer.getId(), customer);
        return customer;
    }

    public Optional<Customer> blockCustomer(String id, String reason) {
        Customer customer = store.get(id);
        if (customer == null) {
            return Optional.empty();
        }
        customer.setStatus(CustomerStatus.BLOCKED);
        customer.setUpdatedAt(Instant.now());
        store.put(id, customer);
        log.warn("[SECURITY/BLOCK] Customer {} ({}) has been BLOCKED. Reason: {}", id, customer.getName(), reason != null ? reason : "Administrative block");
        return Optional.of(customer);
    }

    public boolean existsById(String id) {
        return store.containsKey(id);
    }
}
