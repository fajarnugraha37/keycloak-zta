package com.kczta.notification.infrastructure;

import com.kczta.notification.domain.NotificationLog;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.UUID;

@ApplicationScoped
public class NotificationLogRepository implements PanacheRepositoryBase<NotificationLog, UUID> {
    public List<NotificationLog> findRecent(int page, int limit) {
        return findAll(Sort.descending("sentAt")).page(page, limit).list();
    }
    public long countAll() { return count(); }
}
