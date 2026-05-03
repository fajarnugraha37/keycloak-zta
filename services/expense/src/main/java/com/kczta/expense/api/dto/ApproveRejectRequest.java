package com.kczta.expense.api.dto;

import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public record ApproveRejectRequest(
    List<LineItemAction> lineItemActions,
    String generalComment
) {
    public record LineItemAction(
        @NotNull UUID lineItemId,
        @NotNull String action,
        String rejectReason
    ) {}
}
