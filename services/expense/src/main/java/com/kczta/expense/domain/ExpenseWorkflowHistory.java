package com.kczta.expense.domain;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "expense_workflow_history")
public class ExpenseWorkflowHistory extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expense_report_id", nullable = false)
    public ExpenseReport expenseReport;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expense_line_item_id")
    public ExpenseLineItem expenseLineItem;

    @Column(name = "from_status", length = 30)
    public String fromStatus;

    @Column(name = "to_status", nullable = false, length = 30)
    public String toStatus;

    @Column(name = "actor_id", nullable = false)
    public UUID actorId;

    @Column(name = "action_timestamp", nullable = false)
    public OffsetDateTime actionTimestamp = OffsetDateTime.now();

    @Column(name = "comment_note", columnDefinition = "TEXT")
    public String commentNote;

    @Column(name = "attachment_url_key", length = 500)
    public String attachmentUrlKey;
}
