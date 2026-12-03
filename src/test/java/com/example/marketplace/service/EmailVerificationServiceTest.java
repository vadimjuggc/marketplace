package com.example.marketplace.service;

import com.example.marketplace.entity.EmailVerification;
import com.example.marketplace.exception.EmailVerificationException;
import com.example.marketplace.exception.UserAlreadyExistsException;
import com.example.marketplace.repository.EmailVerificationRepository;
import com.example.marketplace.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailVerificationServiceTest {

    @Mock
    private EmailVerificationRepository emailVerificationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private EmailService emailService;

    private EmailVerificationService service;

    @BeforeEach
    void setUp() {
        service = new EmailVerificationService(
                emailVerificationRepository,
                userRepository,
                passwordEncoder,
                emailService,
                15,
                60,
                5
        );
    }

    @Test
    @DisplayName("requestCode сохраняет хэш кода и отправляет 6-значный код на email")
    void requestCode_Success() {
        when(userRepository.existsByNickName("new_user")).thenReturn(false);
        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(emailVerificationRepository.findByEmailIgnoreCase("new@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("hashedCode");

        service.requestCode("new_user", "New@Example.com");

        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendVerificationCode(eq("new@example.com"), codeCaptor.capture(), eq(15));
        assertTrue(codeCaptor.getValue().matches("\\d{6}"));

        ArgumentCaptor<EmailVerification> entityCaptor = ArgumentCaptor.forClass(EmailVerification.class);
        verify(emailVerificationRepository).save(entityCaptor.capture());
        assertEquals("new@example.com", entityCaptor.getValue().getEmail());
        assertEquals("hashedCode", entityCaptor.getValue().getCodeHash());
        assertEquals(0, entityCaptor.getValue().getAttempts());
    }

    @Test
    @DisplayName("requestCode отклоняет занятый email")
    void requestCode_DuplicateEmail_Throws() {
        when(userRepository.existsByNickName("new_user")).thenReturn(false);
        when(userRepository.existsByEmail("taken@example.com")).thenReturn(true);

        assertThrows(UserAlreadyExistsException.class, () -> service.requestCode("new_user", "taken@example.com"));
        verify(emailService, never()).sendVerificationCode(anyString(), anyString(), anyInt());
    }

    @Test
    @DisplayName("requestCode отклоняет слишком частую повторную отправку (429)")
    void requestCode_Cooldown_ThrowsTooManyRequests() {
        EmailVerification existing = new EmailVerification();
        existing.setId(1L);
        existing.setEmail("user@example.com");
        existing.setLastSentAt(LocalDateTime.now().minusSeconds(10));

        when(userRepository.existsByNickName("new_user")).thenReturn(false);
        when(userRepository.existsByEmail("user@example.com")).thenReturn(false);
        when(emailVerificationRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(existing));

        EmailVerificationException ex = assertThrows(
                EmailVerificationException.class,
                () -> service.requestCode("new_user", "user@example.com")
        );

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
        verify(emailService, never()).sendVerificationCode(anyString(), anyString(), anyInt());
    }

    @Test
    @DisplayName("verifyAndConsumeCode удаляет запись при верном коде")
    void verifyAndConsumeCode_Success() {
        EmailVerification existing = new EmailVerification();
        existing.setId(1L);
        existing.setEmail("user@example.com");
        existing.setCodeHash("hashedCode");
        existing.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        existing.setAttempts(0);

        when(emailVerificationRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("123456", "hashedCode")).thenReturn(true);

        service.verifyAndConsumeCode("user@example.com", "123456");

        verify(emailVerificationRepository).delete(existing);
    }

    @Test
    @DisplayName("verifyAndConsumeCode увеличивает счётчик попыток при неверном коде")
    void verifyAndConsumeCode_WrongCode_IncrementsAttempts() {
        EmailVerification existing = new EmailVerification();
        existing.setId(1L);
        existing.setEmail("user@example.com");
        existing.setCodeHash("hashedCode");
        existing.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        existing.setAttempts(1);

        when(emailVerificationRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("999999", "hashedCode")).thenReturn(false);

        EmailVerificationException ex = assertThrows(
                EmailVerificationException.class,
                () -> service.verifyAndConsumeCode("user@example.com", "999999")
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals(2, existing.getAttempts());
        verify(emailVerificationRepository).save(existing);
    }

    @Test
    @DisplayName("verifyAndConsumeCode удаляет просроченный код")
    void verifyAndConsumeCode_Expired_DeletesAndThrows() {
        EmailVerification existing = new EmailVerification();
        existing.setId(1L);
        existing.setEmail("user@example.com");
        existing.setExpiresAt(LocalDateTime.now().minusMinutes(1));

        when(emailVerificationRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(existing));

        EmailVerificationException ex = assertThrows(
                EmailVerificationException.class,
                () -> service.verifyAndConsumeCode("user@example.com", "123456")
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verify(emailVerificationRepository).delete(existing);
    }
}
