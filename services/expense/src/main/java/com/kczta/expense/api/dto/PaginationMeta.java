package com.kczta.expense.api.dto;

public record PaginationMeta(int page, int limit, long totalItems, int totalPages) {}
