package com.kczta.notification.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "notification_template")
public class NotificationTemplate {

    @Id
    @Column(name = "template_code", length = 50)
    public String templateCode;

    @Column(name = "subject_template", nullable = false, length = 500)
    public String subjectTemplate;

    @Column(name = "body_html_template", nullable = false, columnDefinition = "TEXT")
    public String bodyHtmlTemplate;

    @Column(name = "is_active", nullable = false)
    public boolean isActive = true;
}
