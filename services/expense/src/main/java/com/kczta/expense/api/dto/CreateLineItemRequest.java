package com.kczta.expense.api.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record CreateLineItemRequest(
    @NotNull UUID categoryId,
    @NotNull String transactionDate,
    @NotNull String originalAmount,
    @NotNull UUID originalCurrencyId,
    String exchangeRate,
    String description
) {}
