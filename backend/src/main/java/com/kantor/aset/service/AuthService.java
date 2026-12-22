package com.kantor.aset.service;

import com.kantor.aset.dto.Dtos.LoginRequest;
import com.kantor.aset.dto.Dtos.LoginResponse;
import com.kantor.aset.dto.Dtos.UserResponse;
import com.kantor.aset.entity.User;
import com.kantor.aset.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private static final Duration TOKEN_TTL = Duration.ofMinutes(30);

    private record TokenSession(Long userId, Instant expiresAt) {}

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    // shortcut: token in-memory reset saat restart dan hanya untuk 1 instance, pindah ke Redis/JWT/DB jika multi-instance
    private final Map<String, TokenSession> activeTokens = new ConcurrentHashMap<>();

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public LoginResponse login(LoginRequest request) {
        String username = request.username().trim();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Username atau password salah"));

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Username atau password salah");
        }

        Instant now = Instant.now();
        activeTokens.entrySet().removeIf(entry -> !entry.getValue().expiresAt().isAfter(now));

        String token = UUID.randomUUID().toString();
        activeTokens.put(token, new TokenSession(user.getId(), now.plus(TOKEN_TTL)));

        return new LoginResponse(token, toUserResponse(user));
    }

    public void logout(String token) {
        if (token != null) {
            activeTokens.remove(token);
        }
    }

    public Optional<User> getUserByToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        TokenSession session = activeTokens.get(token);
        if (session == null) {
            return Optional.empty();
        }
        if (!session.expiresAt().isAfter(Instant.now())) {
            activeTokens.remove(token);
            return Optional.empty();
        }
        return userRepository.findById(session.userId());
    }

    public String hashPassword(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }

    public UserResponse toUserResponse(User user) {
        return new UserResponse(user.getId(), user.getUsername(), user.getFullName(), user.getRole());
    }
}
