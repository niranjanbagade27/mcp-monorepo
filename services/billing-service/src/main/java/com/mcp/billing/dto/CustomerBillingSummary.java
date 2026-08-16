package com.mcp.billing.dto;

import java.math.BigDecimal;

public class CustomerBillingSummary {
    private String customerId;
    private long totalInvoices;
    private long paidInvoices;
    private long pendingInvoices;
    private long overdueInvoices;
    private BigDecimal totalBilled;
    private BigDecimal totalPaid;
    private BigDecimal outstandingBalance;
    private BigDecimal overdueBalance;

    public CustomerBillingSummary() {
    }

    public CustomerBillingSummary(String customerId, long totalInvoices, long paidInvoices, long pendingInvoices, long overdueInvoices, BigDecimal totalBilled, BigDecimal totalPaid, BigDecimal outstandingBalance, BigDecimal overdueBalance) {
        this.customerId = customerId;
        this.totalInvoices = totalInvoices;
        this.paidInvoices = paidInvoices;
        this.pendingInvoices = pendingInvoices;
        this.overdueInvoices = overdueInvoices;
        this.totalBilled = totalBilled;
        this.totalPaid = totalPaid;
        this.outstandingBalance = outstandingBalance;
        this.overdueBalance = overdueBalance;
    }

    public String getCustomerId() {
        return customerId;
    }

    public void setCustomerId(String customerId) {
        this.customerId = customerId;
    }

    public long getTotalInvoices() {
        return totalInvoices;
    }

    public void setTotalInvoices(long totalInvoices) {
        this.totalInvoices = totalInvoices;
    }

    public long getPaidInvoices() {
        return paidInvoices;
    }

    public void setPaidInvoices(long paidInvoices) {
        this.paidInvoices = paidInvoices;
    }

    public long getPendingInvoices() {
        return pendingInvoices;
    }

    public void setPendingInvoices(long pendingInvoices) {
        this.pendingInvoices = pendingInvoices;
    }

    public long getOverdueInvoices() {
        return overdueInvoices;
    }

    public void setOverdueInvoices(long overdueInvoices) {
        this.overdueInvoices = overdueInvoices;
    }

    public BigDecimal getTotalBilled() {
        return totalBilled;
    }

    public void setTotalBilled(BigDecimal totalBilled) {
        this.totalBilled = totalBilled;
    }

    public BigDecimal getTotalPaid() {
        return totalPaid;
    }

    public void setTotalPaid(BigDecimal totalPaid) {
        this.totalPaid = totalPaid;
    }

    public BigDecimal getOutstandingBalance() {
        return outstandingBalance;
    }

    public void setOutstandingBalance(BigDecimal outstandingBalance) {
        this.outstandingBalance = outstandingBalance;
    }

    public BigDecimal getOverdueBalance() {
        return overdueBalance;
    }

    public void setOverdueBalance(BigDecimal overdueBalance) {
        this.overdueBalance = overdueBalance;
    }
}
