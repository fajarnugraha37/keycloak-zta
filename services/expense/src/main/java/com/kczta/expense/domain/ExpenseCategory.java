package com.kczta.expense.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "expense_category")
public class ExpenseCategory extends BaseEntity {

    @Column(nullable = false, length = 100)
    public String name;

    @Column(name = "soft_limit_amount", precision = 19, scale = 4)
    public BigDecimal softLimitAmount;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "limit_currency_id")
    public Currency limitCurrency;

    @Column(name = "is_active", nullable = false)
    public boolean isActive = true;
}
