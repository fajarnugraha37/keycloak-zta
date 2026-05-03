package com.kczta.expense.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public record CreateReportRequest(
    @NotBlank String title,
    @NotNull UUID baseCurrencyId,
    List<CreateLineItemRequest> lineItems
) {}
