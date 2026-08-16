package com.mcp.billing.dto;

import com.mcp.billing.model.InvoiceStatus;
import jakarta.validation.constraints.NotNull;

public class UpdateInvoiceStatusRequest {
    @NotNull(message = "Status is required (PAID, PENDING, OVERDUE, CANCELLED)")
    private InvoiceStatus status;

    private String notes;

    public UpdateInvoiceStatusRequest() {
    }

    public UpdateInvoiceStatusRequest(InvoiceStatus status) {
        this.status = status;
    }

    public InvoiceStatus getStatus() {
        return status;
    }

    public void setStatus(InvoiceStatus status) {
        this.status = status;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
