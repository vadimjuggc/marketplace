package com.example.marketplace.controller;

import com.example.marketplace.dto.AuthResponse;
import com.example.marketplace.dto.LoginRequest;
import com.example.marketplace.dto.RegisterRequest;
import com.example.marketplace.dto.SendVerificationCodeRequest;
import com.example.marketplace.entity.Role;
import com.example.marketplace.entity.User;
import com.example.marketplace.exception.UserAlreadyExistsException;
import com.example.marketplace.security.JwtService;
import com.example.marketplace.service.EmailVerificationService;
import com.example.marketplace.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserService userService;
    private final JwtService jwtService;
    private final EmailVerificationService emailVerificationService;

    public AuthController(
            UserService userService,
            JwtService jwtService,
            EmailVerificationService emailVerificationService
    ) {
        this.userService = userService;
        this.jwtService = jwtService;
        this.emailVerificationService = emailVerificationService;
    }

    @PostMapping("/register/send-code")
    public ResponseEntity<?> sendVerificationCode(@Valid @RequestBody SendVerificationCodeRequest request) {
        try {
            emailVerificationService.requestCode(request.nickName(), request.email());
            return ResponseEntity.ok(Map.of(
                    "message", "Код подтверждения отправлен на " + request.email().trim().toLowerCase(),
                    "cooldownSeconds", emailVerificationService.getResendCooldownSeconds()
            ));
        } catch (UserAlreadyExistsException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> createUser(@Valid @RequestBody RegisterRequest request) {
        try {
            emailVerificationService.verifyAndConsumeCode(request.email(), request.code());

            User user = new User();
            user.setNickName(request.nickName().trim());
            user.setEmail(request.email().trim().toLowerCase());
            user.setPassword(request.password());
            user.setActive(true);
            user.setRole(Role.ROLE_USER);

            userService.createUser(user);
            return ResponseEntity.status(HttpStatus.CREATED).build();
        } catch (UserAlreadyExistsException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest loginRequest) {
        User user = userService.login(loginRequest.identifier(), loginRequest.password());
        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return ResponseEntity.ok(new AuthResponse(user.getId(), token, user.getNickName(), user.getRole().name()));
    }
}
