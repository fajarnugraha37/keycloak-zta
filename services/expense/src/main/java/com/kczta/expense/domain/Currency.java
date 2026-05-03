package com.kczta.expense.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "currency")
public class Currency extends BaseEntity {

    @Column(nullable = false, unique = true, length = 5)
    public String code;

    @Column(nullable = false, length = 100)
    public String name;

    @Column(name = "is_active", nullable = false)
    public boolean isActive = true;
}
