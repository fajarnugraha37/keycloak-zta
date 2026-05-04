package com.kczta.notification.domain;

import com.kczta.notification.infrastructure.*;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import io.quarkus.qute.Engine;
import io.quarkus.qute.Template;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.jboss.logging.Logger;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@ApplicationScoped
public class EmailService {
    private static final Logger LOG = Logger.getLogger(EmailService.class);

    @Inject Mailer mailer;
    @Inject Engine qute;
    @Inject NotificationTemplateRepository templateRepo;
    @Inject NotificationLogRepository logRepo;

    private final Map<String, Template> subjectCache = new ConcurrentHashMap<>();
    private final Map<String, Template> bodyCache = new ConcurrentHashMap<>();

    public void clearCache(String templateCode) {
        subjectCache.remove(templateCode);
        bodyCache.remove(templateCode);
        LOG.infof("Cleared template cache for: %s", templateCode);
    }

    @Transactional
    public void send(String templateCode, String recipientEmail, UUID recipientUserId, Map<String, Object> data) {
        var template = templateRepo.findActiveByCode(templateCode);
        if (template == null) {
            LOG.warnf("Template not found: %s", templateCode);
            return;
        }

        try {
            var subjectTpl = subjectCache.computeIfAbsent(templateCode, k -> qute.parse(template.subjectTemplate));
            var bodyTpl = bodyCache.computeIfAbsent(templateCode, k -> qute.parse(template.bodyHtmlTemplate));

            var subject = subjectTpl.data(data).render();
            var body = bodyTpl.data(data).render();

            // Note: Sending email inside @Transactional introduces a risk of duplicate emails 
            // if the DB commit fails after the SMTP message is successfully dispatched. 
            // This is an accepted "at-least-once" delivery trade-off without utilizing 2PC.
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
