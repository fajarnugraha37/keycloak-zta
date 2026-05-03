package com.kczta.expense.domain;

public enum ExpenseStatus {
    DRAFT,
    SUBMITTED,
    CLARIFICATION_REQUESTED,
    APPROVED,
    PARTIALLY_APPROVED,
    REJECTED,
    PROCESSING_PAYMENT,
    PAID,
    PAYMENT_FAILED,
    PARTIALLY_PAID
}
