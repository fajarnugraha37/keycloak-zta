package com.kczta.notification.domain;

import com.kczta.notification.infrastructure.*;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import io.quarkus.qute.Engine;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.jboss.logging.Logger;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

@ApplicationScoped
public class EmailService {
    private static final Logger LOG = Logger.getLogger(EmailService.class);

    @Inject Mailer mailer;
    @Inject Engine qute;
    @Inject NotificationTemplateRepository templateRepo;
    @Inject NotificationLogRepository logRepo;

    @Transactional
    public void send(String templateCode, String recipientEmail, UUID recipientUserId, Map<String, Object> data) {
        var template = templateRepo.findActiveByCode(templateCode);
        if (template == null) {
            LOG.warnf("Template not found: %s", templateCode);
            return;
        }

        try {
            var subject = qute.parse(template.subjectTemplate).data(data).render();
            var body = qute.parse(template.bodyHtmlTemplate).data(data).render();

            mailer.send(Mail.withHtml(recipientEmail, subject, body));

            var log = new NotificationLog();
            log.templateCode = templateCode;
            log.recipientEmail = recipientEmail;
            log.recipientUserId = recipientUserId;
            log.status = "SENT";
            logRepo.persist(log);

            LOG.infof("Email sent: %s to %s", templateCode, recipientEmail);
        } catch (Exception e) {
            LOG.errorf(e, "Email failed: %s to %s", templateCode, recipientEmail);

            var log = new NotificationLog();
            log.templateCode = templateCode;
            log.recipientEmail = recipientEmail;
            log.recipientUserId = recipientUserId;
            log.status = "FAILED";
            log.errorReason = e.getMessage();
            logRepo.persist(log);
        }
    }
}
