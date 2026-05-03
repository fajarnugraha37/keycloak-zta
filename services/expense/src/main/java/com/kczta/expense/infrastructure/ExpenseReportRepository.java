package com.kczta.expense.infrastructure;

import com.kczta.expense.domain.ExpenseReport;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.UUID;

@ApplicationScoped
public class ExpenseReportRepository implements PanacheRepositoryBase<ExpenseReport, UUID> {

    /**
     * ZTA: Find reports accessible by user — implicit ownership OR explicit ACL.
     * ARCHITECTURE.md:60-61 — Authorization enforced at database query level.
     */
    public List<ExpenseReport> findAllAccessibleByUser(UUID userId, List<String> attributes, int page, int limit) {
        var q = "deletedFlag = false and (createdBy = :userId " +
                "or id in (select a.resourceId from Acl a where a.resourceType = 'ExpenseReport' " +
                "and (a.grantedToUserId = :userId or a.grantedToAttribute in :attributes))) " +
                "order by updatedAt desc";
        return find(q, io.quarkus.panache.common.Parameters
                        .with("userId", userId)
                        .and("attributes", attributes))
                .page(page, limit)
                .list();
    }

    public long countAccessibleByUser(UUID userId, List<String> attributes) {
        return count("deletedFlag = false and (createdBy = ?1 " +
                "or id in (select a.resourceId from Acl a where a.resourceType = 'ExpenseReport' " +
                "and (a.grantedToUserId = ?1 or a.grantedToAttribute in ?2)))",
                userId, attributes);
    }

    public List<ExpenseReport> findPendingByDepartment(UUID departmentId, int page, int limit) {
        return find("currentAssigneeGroupId = ?1 and status = 'SUBMITTED' and deletedFlag = false order by submittedAt asc",
                departmentId)
                .page(page, limit)
                .list();
    }

    public List<ExpenseReport> findApprovedForPayout(int page, int limit) {
        return find("status in ('APPROVED', 'PARTIALLY_APPROVED') and deletedFlag = false order by approvedAt asc")
                .page(page, limit)
                .list();
    }

    public List<ExpenseReport> findHistoryByUser(UUID userId, List<String> attributes, int page, int limit) {
        var q = "deletedFlag = false and status in ('PAID', 'PAYMENT_FAILED') " +
                "and (createdBy = :userId " +
                "or id in (select a.resourceId from Acl a where a.resourceType = 'ExpenseReport' " +
                "and (a.grantedToUserId = :userId or a.grantedToAttribute in :attributes))) " +
                "order by updatedAt desc";
        return find(q, io.quarkus.panache.common.Parameters
                        .with("userId", userId)
                        .and("attributes", attributes))
                .page(page, limit)
                .list();
    }

    public ExpenseReport findByIdIfAccessible(UUID id, UUID userId, List<String> attributes) {
        var q = "id = :id and deletedFlag = false and (createdBy = :userId " +
                "or id in (select a.resourceId from Acl a where a.resourceType = 'ExpenseReport' " +
                "and (a.grantedToUserId = :userId or a.grantedToAttribute in :attributes)))";
        return find(q, io.quarkus.panache.common.Parameters
                        .with("id", id)
                        .and("userId", userId)
                        .and("attributes", attributes))
                .firstResult();
    }

    public ExpenseReport findById(UUID id) {
        return find("id = ?1 and deletedFlag = false", id).firstResult();
    }

    public void softDelete(ExpenseReport report, UUID deletedBy) {
        report.deletedFlag = true;
        report.deletedAt = java.time.OffsetDateTime.now();
        report.deletedBy = deletedBy;
        persist(report);
    }
}
