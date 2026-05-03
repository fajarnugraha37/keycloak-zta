package com.kczta.expense.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "expense_line_item")
public class ExpenseLineItem extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expense_report_id", nullable = false)
    public ExpenseReport expenseReport;

    @Column(nullable = false, length = 30)
    public String status = "PENDING";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expense_category_id", nullable = false)
    public ExpenseCategory expenseCategory;

    @Column(name = "transaction_date", nullable = false)
    public LocalDate transactionDate;

    @Column(columnDefinition = "TEXT")
    public String description;

    @Column(name = "original_amount", nullable = false, precision = 19, scale = 4)
    public BigDecimal originalAmount;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "original_currency_id", nullable = false)
    public Currency originalCurrency;

    @Column(name = "exchange_rate", precision = 19, scale = 6)
    public BigDecimal exchangeRate;

    @Column(name = "base_currency_amount", nullable = false, precision = 19, scale = 4)
    public BigDecimal baseCurrencyAmount;

    @Column(name = "receipt_url_key", length = 500)
    public String receiptUrlKey;

    @Column(name = "is_policy_violation", nullable = false)
    public boolean isPolicyViolation = false;

    @Column(name = "violation_reason", columnDefinition = "TEXT")
    public String violationReason;

    // Audit
    @Column(name = "created_by", nullable = false, updatable = false)
    public UUID createdBy;

    @Column(name = "updated_by")
    public UUID updatedBy;

    @Column(name = "deleted_flag", nullable = false)
    public boolean deletedFlag = false;

    @Column(name = "deleted_at")
    public java.time.OffsetDateTime deletedAt;

    @Column(name = "deleted_by")
    public UUID deletedBy;
}
