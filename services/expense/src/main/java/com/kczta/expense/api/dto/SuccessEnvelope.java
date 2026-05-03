package com.kczta.expense.api.dto;

public record SuccessEnvelope<T>(T data, Object meta) {}
