package com.mcp.billing.repository;

import com.mcp.billing.dto.CustomerBillingSummary;
import com.mcp.billing.model.Invoice;
import com.mcp.billing.model.InvoiceLineItem;
import com.mcp.billing.model.InvoiceStatus;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Repository
public class BillingRepository {

    private static final Logger log = LoggerFactory.getLogger(BillingRepository.class);
    private final Map<String, Invoice> store = new ConcurrentHashMap<>();
    private final AtomicLong idSequence = new AtomicLong(1007);

    @PostConstruct
    public void initSeedData() {
        log.info("Initializing in-memory seed data for Billing Service...");

        LocalDate today = LocalDate.now();
        Instant now = Instant.now();

        // Seed Invoices for CUST-101 (Acme Corp)
        List<InvoiceLineItem> items1 = List.of(
                new InvoiceLineItem("ITEM-1", "Enterprise Cloud Hosting - Q3", 1, BigDecimal.valueOf(12500.00)),
                new InvoiceLineItem("ITEM-2", "Premium 24/7 SLA Support", 3, BigDecimal.valueOf(1500.00))
        );
        createSeedInvoice("INV-1001", "CUST-101", "Acme Corporation", items1, InvoiceStatus.PAID, today.minusDays(45), today.minusDays(15), now.minus(20, ChronoUnit.DAYS), "Annual renewal contract");

        List<InvoiceLineItem> items2 = List.of(
                new InvoiceLineItem("ITEM-3", "Enterprise Dedicated Cluster Provisioning", 2, BigDecimal.valueOf(8000.00))
        );
        createSeedInvoice("INV-1002", "CUST-101", "Acme Corporation", items2, InvoiceStatus.PENDING, today.minusDays(10), today.plusDays(20), null, "Milestone 2 Delivery");

        // Seed Invoices for CUST-102 (TechNova Labs)
        List<InvoiceLineItem> items3 = List.of(
                new InvoiceLineItem("ITEM-4", "AI Inference API Quota (10M Tokens)", 5, BigDecimal.valueOf(1200.00)),
                new InvoiceLineItem("ITEM-5", "Model Fine-Tuning Setup", 1, BigDecimal.valueOf(4500.00))
        );
        createSeedInvoice("INV-1003", "CUST-102", "TechNova Labs", items3, InvoiceStatus.OVERDUE, today.minusDays(40), today.minusDays(10), null, "Overdue warning sent on 3rd day");

        // Seed Invoices for CUST-103 (Apex Global Logistics)
        List<InvoiceLineItem> items4 = List.of(
                new InvoiceLineItem("ITEM-6", "Fleet Telematics Integration API", 1, BigDecimal.valueOf(22000.00)),
                new InvoiceLineItem("ITEM-7", "Custom Sensor Data Pipeline", 1, BigDecimal.valueOf(8500.00))
        );
        createSeedInvoice("INV-1004", "CUST-103", "Apex Global Logistics", items4, InvoiceStatus.PAID, today.minusDays(60), today.minusDays(30), now.minus(32, ChronoUnit.DAYS), "Paid via Wire Transfer");

        List<InvoiceLineItem> items5 = List.of(
                new InvoiceLineItem("ITEM-8", "Monthly Data Streaming Ingestion", 1, BigDecimal.valueOf(9800.00))
        );
        createSeedInvoice("INV-1005", "CUST-103", "Apex Global Logistics", items5, InvoiceStatus.PENDING, today.minusDays(5), today.plusDays(25), null, "Standard Net-30 invoice");

        // Seed Invoices for CUST-104 (Quantum Software)
        List<InvoiceLineItem> items6 = List.of(
                new InvoiceLineItem("ITEM-9", "Legacy System Migration Support", 1, BigDecimal.valueOf(7500.00))
        );
        createSeedInvoice("INV-1006", "CUST-104", "Quantum Software", items6, InvoiceStatus.OVERDUE, today.minusDays(65), today.minusDays(35), null, "Account suspended due to unpaid invoice");

        // Seed Invoices for CUST-105 (Solaris Health)
        List<InvoiceLineItem> items7 = List.of(
                new InvoiceLineItem("ITEM-10", "HIPAA Compliant Vault Storage", 12, BigDecimal.valueOf(850.00)),
                new InvoiceLineItem("ITEM-11", "Security Audit & Compliance Certificate", 1, BigDecimal.valueOf(3800.00))
        );
        createSeedInvoice("INV-1007", "CUST-105", "Solaris Health", items7, InvoiceStatus.PAID, today.minusDays(20), today.plusDays(10), now.minus(5, ChronoUnit.DAYS), "Early payment discount applied");

        log.info("Initialized {} invoices in in-memory repository.", store.size());
    }

    private void createSeedInvoice(String id, String customerId, String customerName, List<InvoiceLineItem> items, InvoiceStatus status, LocalDate issueDate, LocalDate dueDate, Instant paidAt, String notes) {
        BigDecimal subtotal = items.stream().map(InvoiceLineItem::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal tax = subtotal.multiply(BigDecimal.valueOf(0.10)); // 10% tax
        BigDecimal total = subtotal.add(tax);

        Invoice inv = new Invoice(
                id,
                id,
                customerId,
                customerName,
                new ArrayList<>(items),
                subtotal,
                tax,
                total,
                status,
                issueDate,
                dueDate,
                paidAt,
                notes,
                Instant.now().minus(30, ChronoUnit.DAYS),
                Instant.now()
        );
        store.put(id, inv);
    }

    public List<Invoice> findAll(String customerId, InvoiceStatus status) {
        return store.values().stream()
                .filter(inv -> customerId == null || inv.getCustomerId().equalsIgnoreCase(customerId))
                .filter(inv -> status == null || inv.getStatus() == status)
                .sorted(Comparator.comparing(Invoice::getIssueDate).reversed())
                .collect(Collectors.toList());
    }

    public Optional<Invoice> findById(String id) {
        return Optional.ofNullable(store.get(id));
    }

    public Invoice save(Invoice invoice) {
        if (invoice.getId() == null || invoice.getId().trim().isEmpty()) {
            invoice.setId("INV-" + idSequence.incrementAndGet());
            invoice.setInvoiceNumber(invoice.getId());
        }
        if (invoice.getCreatedAt() == null) {
            invoice.setCreatedAt(Instant.now());
        }
        if (invoice.getIssueDate() == null) {
            invoice.setIssueDate(LocalDate.now());
        }
        if (invoice.getDueDate() == null) {
            invoice.setDueDate(LocalDate.now().plusDays(30));
        }

        // Calculate subtotal, tax, total
        BigDecimal subtotal = invoice.getItems().stream()
                .map(InvoiceLineItem::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal tax = subtotal.multiply(BigDecimal.valueOf(0.10));
        invoice.setSubtotal(subtotal);
        invoice.setTax(tax);
        invoice.setTotalAmount(subtotal.add(tax));
        invoice.setUpdatedAt(Instant.now());

        store.put(invoice.getId(), invoice);
        return invoice;
    }

    public CustomerBillingSummary getSummaryByCustomerId(String customerId) {
        List<Invoice> list = store.values().stream()
                .filter(inv -> inv.getCustomerId().equalsIgnoreCase(customerId))
                .toList();

        long totalCount = list.size();
        long paidCount = list.stream().filter(i -> i.getStatus() == InvoiceStatus.PAID).count();
        long pendingCount = list.stream().filter(i -> i.getStatus() == InvoiceStatus.PENDING).count();
        long overdueCount = list.stream().filter(i -> i.getStatus() == InvoiceStatus.OVERDUE).count();

        BigDecimal totalBilled = list.stream()
                .map(Invoice::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalPaid = list.stream()
                .filter(i -> i.getStatus() == InvoiceStatus.PAID)
                .map(Invoice::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal overdueBalance = list.stream()
                .filter(i -> i.getStatus() == InvoiceStatus.OVERDUE)
                .map(Invoice::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal outstandingBalance = list.stream()
                .filter(i -> i.getStatus() == InvoiceStatus.PENDING || i.getStatus() == InvoiceStatus.OVERDUE)
                .map(Invoice::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new CustomerBillingSummary(
                customerId,
                totalCount,
                paidCount,
                pendingCount,
                overdueCount,
                totalBilled,
                totalPaid,
                outstandingBalance,
                overdueBalance
        );
    }
}
