package com.kczta.notification.infrastructure;

import com.kczta.notification.domain.*;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class NotificationTemplateRepository implements PanacheRepositoryBase<NotificationTemplate, String> {
    public NotificationTemplate findActiveByCode(String code) {
        return find("templateCode = ?1 and isActive = true", code).firstResult();
    }
}
