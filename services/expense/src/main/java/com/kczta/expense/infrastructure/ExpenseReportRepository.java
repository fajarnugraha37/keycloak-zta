package com.kczta.expense.infrastructure;

import com.kczta.expense.domain.ExpenseReport;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import io.quarkus.panache.common.Parameters;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.UUID;

@ApplicationScoped
public class ExpenseReportRepository implements PanacheRepositoryBase<ExpenseReport, UUID> {

    public List<ExpenseReport> findByOwner(UUID userId, int page, int limit) {
        return find("createdBy = ?1 and deletedFlag = false order by updatedAt desc",
                userId)
                .page(page, limit)
                .list();
    }

    public long countByOwner(UUID userId) {
        return count("createdBy = ?1 and deletedFlag = false", userId);
    }

    public List<ExpenseReport> findPendingByDepartment(UUID departmentId, int page, int limit) {
        return find("currentAssigneeGroupId = ?1 and status = ?2 and deletedFlag = false order by submittedAt asc",
                departmentId, "SUBMITTED")
                .page(page, limit)
                .list();
    }

    public long countPendingByDepartment(UUID departmentId) {
        return count("currentAssigneeGroupId = ?1 and status = ?2 and deletedFlag = false",
                departmentId, "SUBMITTED");
    }

    public List<ExpenseReport> findApprovedForPayout(int page, int limit) {
        return find("status in (?1, ?2) and deletedFlag = false order by approvedAt asc",
                "APPROVED", "PARTIALLY_APPROVED")
                .page(page, limit)
                .list();
    }

    public long countApprovedForPayout() {
        return count("status in (?1, ?2) and deletedFlag = false",
                "APPROVED", "PARTIALLY_APPROVED");
    }

    public List<ExpenseReport> findHistoryByOwner(UUID userId, int page, int limit) {
        return find("createdBy = ?1 and status in (?2, ?3) and deletedFlag = false order by updatedAt desc",
                userId, "PAID", "PAYMENT_FAILED")
                .page(page, limit)
                .list();
    }

    public ExpenseReport findByIdWithLineItems(UUID id) {
        return find("id = ?1 and deletedFlag = false", id).firstResult();
    }

    public void softDelete(ExpenseReport report, UUID deletedBy) {
        report.deletedFlag = true;
        report.deletedAt = java.time.OffsetDateTime.now();
        report.deletedBy = deletedBy;
        persist(report);
    }
}
