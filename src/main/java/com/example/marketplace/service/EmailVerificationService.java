package com.example.marketplace.service;

import com.example.marketplace.entity.EmailVerification;
import com.example.marketplace.exception.EmailVerificationException;
import com.example.marketplace.exception.UserAlreadyExistsException;
import com.example.marketplace.repository.EmailVerificationRepository;
import com.example.marketplace.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;

@Service
public class EmailVerificationService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final EmailVerificationRepository emailVerificationRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final int codeTtlMinutes;
    private final int resendCooldownSeconds;
    private final int maxAttempts;

    public EmailVerificationService(
            EmailVerificationRepository emailVerificationRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService,
            @Value("${app.verification.code-ttl-minutes:15}") int codeTtlMinutes,
            @Value("${app.verification.resend-cooldown-seconds:60}") int resendCooldownSeconds,
            @Value("${app.verification.max-attempts:5}") int maxAttempts
    ) {
        this.emailVerificationRepository = emailVerificationRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.codeTtlMinutes = codeTtlMinutes;
        this.resendCooldownSeconds = resendCooldownSeconds;
        this.maxAttempts = maxAttempts;
    }

    public int getResendCooldownSeconds() {
        return resendCooldownSeconds;
    }

    @Transactional
    public void requestCode(String nickName, String email) {
        String cleanNick = nickName.trim();
        String normalizedEmail = email.trim().toLowerCase();

        if (userRepository.existsByNickName(cleanNick)) {
            throw new UserAlreadyExistsException("Пользователь с таким именем уже существует");
        }
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new UserAlreadyExistsException("Пользователь с таким email уже существует");
        }

        LocalDateTime now = LocalDateTime.now();
        EmailVerification verification = emailVerificationRepository
                .findByEmailIgnoreCase(normalizedEmail)
                .orElseGet(EmailVerification::new);

        if (verification.getId() != null && verification.getLastSentAt() != null) {
            LocalDateTime nextAllowedAt = verification.getLastSentAt().plusSeconds(resendCooldownSeconds);
            if (nextAllowedAt.isAfter(now)) {
                long secondsLeft = Math.max(1, Duration.between(now, nextAllowedAt).getSeconds());
                throw new EmailVerificationException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Повторная отправка кода доступна через " + secondsLeft + " сек."
                );
            }
        }

        String code = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));

        verification.setEmail(normalizedEmail);
        verification.setCodeHash(passwordEncoder.encode(code));
        verification.setExpiresAt(now.plusMinutes(codeTtlMinutes));
        verification.setAttempts(0);
        verification.setLastSentAt(now);

        emailVerificationRepository.save(verification);
        emailService.sendVerificationCode(normalizedEmail, code, codeTtlMinutes);
    }

    @Transactional(noRollbackFor = EmailVerificationException.class)
    public void verifyAndConsumeCode(String email, String code) {
        String normalizedEmail = email.trim().toLowerCase();
        LocalDateTime now = LocalDateTime.now();

        EmailVerification verification = emailVerificationRepository
                .findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new EmailVerificationException(
                        HttpStatus.BAD_REQUEST,
                        "Сначала запросите код подтверждения на email"
                ));

        if (verification.getExpiresAt().isBefore(now)) {
            emailVerificationRepository.delete(verification);
            throw new EmailVerificationException(
                    HttpStatus.BAD_REQUEST,
                    "Срок действия кода истёк. Запросите новый код"
            );
        }

        if (verification.getAttempts() >= maxAttempts) {
            emailVerificationRepository.delete(verification);
            throw new EmailVerificationException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Превышено количество попыток. Запросите новый код"
            );
        }

        if (!passwordEncoder.matches(code.trim(), verification.getCodeHash())) {
            int nextAttempts = verification.getAttempts() + 1;
            if (nextAttempts >= maxAttempts) {
                emailVerificationRepository.delete(verification);
                throw new EmailVerificationException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Превышено количество попыток. Запросите новый код"
                );
            }
            verification.setAttempts(nextAttempts);
            emailVerificationRepository.save(verification);
            throw new EmailVerificationException(
                    HttpStatus.BAD_REQUEST,
                    "Неверный код подтверждения (осталось попыток: " + (maxAttempts - nextAttempts) + ")"
            );
        }

        emailVerificationRepository.delete(verification);
    }

    @Scheduled(fixedDelay = 3600000)
    public void purgeExpired() {
        emailVerificationRepository.deleteByExpiresAtBefore(LocalDateTime.now());
    }
}
