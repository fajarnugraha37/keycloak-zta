package com.kczta.expense.infrastructure;

import com.kczta.expense.domain.Acl;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.List;
import java.util.UUID;

@ApplicationScoped
public class AclRepository implements PanacheRepositoryBase<Acl, UUID> {

    public List<Acl> findPermissions(String resourceType, UUID resourceId, UUID userId, List<String> userAttributes) {
        var query = "resourceType = :type and resourceId = :resourceId and " +
                    "(grantedToUserId = :userId or grantedToAttribute in :attributes)";
        return find(query,
                io.quarkus.panache.common.Parameters.with("type", resourceType)
                        .and("resourceId", resourceId)
                        .and("userId", userId)
                        .and("attributes", userAttributes))
                .list();
    }
}
