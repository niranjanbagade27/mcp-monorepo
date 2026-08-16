package com.mcp.billing.model;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class InvoiceLineItem {
    private String id;

    @NotBlank(message = "Description is required")
    private String description;

    @Min(value = 1, message = "Quantity must be at least 1")
    private int quantity;

    @NotNull(message = "Unit price is required")
    private BigDecimal unitPrice;

    private BigDecimal total;

    public InvoiceLineItem() {
    }

    public InvoiceLineItem(String id, String description, int quantity, BigDecimal unitPrice) {
        this.id = id;
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.total = unitPrice.multiply(BigDecimal.valueOf(quantity));
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
        if (this.unitPrice != null) {
            this.total = this.unitPrice.multiply(BigDecimal.valueOf(quantity));
        }
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
        if (this.unitPrice != null) {
            this.total = this.unitPrice.multiply(BigDecimal.valueOf(this.quantity > 0 ? this.quantity : 1));
        }
    }

    public BigDecimal getTotal() {
        if (total == null && unitPrice != null) {
            return unitPrice.multiply(BigDecimal.valueOf(quantity > 0 ? quantity : 1));
        }
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
    }
}
