package com.kczta.expense.api.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record ExpenseReportResponse(
    UUID id,
    String title,
    String status,
    BigDecimal totalBaseAmount,
    BigDecimal approvedBaseAmount,
    UUID baseCurrencyId,
    String baseCurrencyCode,
    UUID currentAssigneeId,
    UUID currentAssigneeGroupId,
    OffsetDateTime submittedAt,
    OffsetDateTime approvedAt,
    String createdByName,
    String departmentName,
    List<LineItemResponse> lineItems,
    List<WorkflowHistoryResponse> workflowHistory
) {}
