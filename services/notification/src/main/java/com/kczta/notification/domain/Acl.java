package com.kczta.notification.domain;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "acls")
public class Acl {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    public UUID id;

    @Column(name = "resource_type", nullable = false, length = 100)
    public String resourceType;

    @Column(name = "resource_id", nullable = false)
    public UUID resourceId;

    @Column(name = "granted_to_user_id")
    public UUID grantedToUserId;

    @Column(name = "granted_to_attribute", length = 255)
    public String grantedToAttribute;

    @Column(name = "permission_level", nullable = false, length = 20)
    public String permissionLevel;

    @Column(name = "created_at", nullable = false)
    public OffsetDateTime createdAt = OffsetDateTime.now();
}
