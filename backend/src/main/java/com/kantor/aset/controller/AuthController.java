package com.kantor.aset.controller;

import com.kantor.aset.config.AuthInterceptor;
import com.kantor.aset.dto.Dtos.LoginRequest;
import com.kantor.aset.dto.Dtos.LoginResponse;
import com.kantor.aset.dto.Dtos.UserResponse;
import com.kantor.aset.entity.User;
import com.kantor.aset.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(HttpServletRequest request) {
        String token = (String) request.getAttribute(AuthInterceptor.AUTH_TOKEN_ATTR);
        authService.logout(token);
        return ResponseEntity.ok(Map.of("message", "Logout berhasil"));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(HttpServletRequest request) {
        User currentUser = (User) request.getAttribute(AuthInterceptor.CURRENT_USER_ATTR);
        return ResponseEntity.ok(authService.toUserResponse(currentUser));
    }
}
