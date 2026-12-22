package com.kantor.aset.config;

import com.kantor.aset.entity.Role;
import com.kantor.aset.entity.User;
import com.kantor.aset.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;
import java.util.Optional;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String CURRENT_USER_ATTR = "currentUser";
    public static final String AUTH_TOKEN_ATTR = "authToken";

    private final AuthService authService;

    public AuthInterceptor(AuthService authService) {
        this.authService = authService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws IOException {
        // Izinkan preflight CORS dan endpoint login tanpa token
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String uri = request.getRequestURI();
        if ("/api/auth/login".equals(uri)) {
            return true;
        }

        String authHeader = request.getHeader("Authorization");
        String token = null;
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7).trim();
        }

        Optional<User> userOpt = authService.getUserByToken(token);
        if (userOpt.isEmpty()) {
            writeError(response, HttpServletResponse.SC_UNAUTHORIZED, "Silakan login terlebih dahulu");
            return false;
        }

        User user = userOpt.get();

        // Pembatasan akses API berdasarkan role
        if (uri.startsWith("/api/admin") && user.getRole() != Role.ADMIN) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, "Akses ditolak: fitur ini khusus Admin");
            return false;
        }
        if (uri.startsWith("/api/user") && user.getRole() != Role.USER) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, "Akses ditolak: halaman ini khusus Karyawan (User)");
            return false;
        }

        request.setAttribute(CURRENT_USER_ATTR, user);
        request.setAttribute(AUTH_TOKEN_ATTR, token);
        return true;
    }

    private void writeError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"message\":\"" + message + "\"}");
    }
}
