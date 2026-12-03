package com.example.marketplace.service;

import com.example.marketplace.exception.EmailVerificationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String fromAddress;
    private final String mailUsername;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${app.mail.from:no-reply@stash.local}") String fromAddress,
            @Value("${spring.mail.username:}") String mailUsername
    ) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
        this.mailUsername = mailUsername;
    }

    public void sendVerificationCode(String toEmail, String code, int ttlMinutes) {
        if (mailUsername == null || mailUsername.isBlank()) {
            throw new EmailVerificationException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Отправка писем не настроена на сервере"
            );
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(toEmail);
        message.setSubject("STASH. — Код подтверждения регистрации");
        message.setText(
                "Здравствуйте!\n\n"
                        + "Ваш код подтверждения для регистрации на STASH.: " + code + "\n\n"
                        + "Код действует " + ttlMinutes + " минут.\n"
                        + "Если вы не запрашивали регистрацию, просто проигнорируйте это письмо."
        );

        try {
            mailSender.send(message);
        } catch (MailException e) {
            throw new EmailVerificationException(
                    HttpStatus.BAD_GATEWAY,
                    "Не удалось отправить письмо подтверждения. Проверьте email и настройки почты"
            );
        }
    }
}
