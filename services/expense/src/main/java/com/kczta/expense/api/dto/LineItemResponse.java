package com.kczta.expense.api.dto;

import java.math.BigDecimal;

public record LineItemResponse(
    java.util.UUID id,
    String status,
    java.util.UUID categoryId,
    String categoryName,
    String transactionDate,
    String description,
    BigDecimal originalAmount,
    java.util.UUID originalCurrencyId,
    String originalCurrencyCode,
    BigDecimal exchangeRate,
    BigDecimal baseCurrencyAmount,
    String receiptUrlKey,
    boolean isPolicyViolation,
    String violationReason
) {}
