package com.kczta.expense.domain;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "user_profiles_view")
public class UserProfileView {

    @Id
    @Column(name = "id")
    public UUID id;

    @Column(name = "full_name", nullable = false, length = 255)
    public String fullName;

    @Column(nullable = false, length = 255)
    public String email;

    @Column(name = "department_id")
    public UUID departmentId;

    @Column(name = "department_name", length = 255)
    public String departmentName;

    @Column(name = "updated_at", nullable = false)
    public OffsetDateTime updatedAt;
}
