package com.kczta.expense.api.dto;

import jakarta.validation.constraints.NotBlank;

public record ClarificationRequest(@NotBlank String clarificationNote) {}
