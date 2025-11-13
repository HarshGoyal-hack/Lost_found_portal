package com.university.lostandfound.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private JdbcTemplate jdbc;

    // Quick mapping check: http://localhost:8080/api/auth/health
    @GetMapping("/health")
    public String health() {
        return "OK";
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest body) {
        if (body == null || isBlank(body.username) || isBlank(body.password)) {
            return ResponseEntity.badRequest().body("username and password are required");
        }

        final String sql = """
            SELECT id, username, role
            FROM users
            WHERE username = ? AND password_hash = ?
            LIMIT 1
        """;

        try {
            Map<String, Object> row = jdbc.queryForMap(sql, body.username.trim(), body.password);
            return ResponseEntity.ok(Map.of(
                    "status", "OK",
                    "id", row.get("id"),
                    "username", row.get("username"),
                    "role", row.get("role")
            ));
        } catch (EmptyResultDataAccessException e) {
            return ResponseEntity.status(401).body("Invalid credentials");
        }
    }

    // --- DTO ---
    public static class LoginRequest {
        public String username;
        public String password;
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }
}
