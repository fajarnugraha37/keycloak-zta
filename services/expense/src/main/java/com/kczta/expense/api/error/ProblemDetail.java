package com.kczta.expense.api.error;

import java.util.List;

public record ProblemDetail(
    String type,
    String title,
    int status,
    String detail,
    String instance,
    String traceId,
    List<FieldError> errors
) {
    public record FieldError(String field, String message) {}
}
