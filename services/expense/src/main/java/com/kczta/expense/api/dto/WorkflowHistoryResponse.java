package com.kczta.expense.api.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record WorkflowHistoryResponse(
    UUID id,
    UUID expenseLineItemId,
    String fromStatus,
    String toStatus,
    UUID actorId,
    String actorName,
    OffsetDateTime actionTimestamp,
    String commentNote,
    String attachmentUrlKey
) {}
