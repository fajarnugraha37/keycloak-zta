package com.kczta.expense.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.*;

@Entity
@Table(name = "expense_report")
public class ExpenseReport extends BaseEntity {

    @Column(nullable = false, length = 255)
    public String title;

    @Column(nullable = false, length = 30)
    public String status = "DRAFT";

    @Column(name = "total_base_amount", nullable = false, precision = 19, scale = 4)
    public BigDecimal totalBaseAmount = BigDecimal.ZERO;

    @Column(name = "approved_base_amount", precision = 19, scale = 4)
    public BigDecimal approvedBaseAmount = BigDecimal.ZERO;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "base_currency_id", nullable = false)
    public Currency baseCurrency;

    @Column(name = "current_assignee_id")
    public UUID currentAssigneeId;

    @Column(name = "current_assignee_group_id")
    public UUID currentAssigneeGroupId;

    @Column(name = "submitted_at")
    public OffsetDateTime submittedAt;

    @Column(name = "approved_at")
    public OffsetDateTime approvedAt;

    // Audit
    @Column(name = "created_by", nullable = false, updatable = false)
    public UUID createdBy;

    @Column(name = "updated_by")
    public UUID updatedBy;

    @Column(name = "deleted_flag", nullable = false)
    public boolean deletedFlag = false;

    @Column(name = "deleted_at")
    public OffsetDateTime deletedAt;

    @Column(name = "deleted_by")
    public UUID deletedBy;

    // Optimistic Locking
    @Version
    @Column(nullable = false)
    public int version = 0;

    @OneToMany(mappedBy = "expenseReport", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    public List<ExpenseLineItem> lineItems = new ArrayList<>();

    @OneToMany(mappedBy = "expenseReport", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("actionTimestamp DESC")
    public List<ExpenseWorkflowHistory> workflowHistory = new ArrayList<>();
}
