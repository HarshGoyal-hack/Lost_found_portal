package com.university.lostandfound.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private JdbcTemplate jdbc;

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CreateUserRequest body) {
        if (body == null || isBlank(body.username) || isBlank(body.password)) {
            return ResponseEntity.badRequest().body("username and password are required");
        }

        String role = normalizeRole(body.role);

        final String sql = "INSERT INTO users (username, password_hash, role) VALUES (?,?,?)";
        try {
            int rows = jdbc.update(sql, body.username.trim(), body.password, role);
            if (rows > 0) {
                return ResponseEntity.ok(Map.of(
                        "status", "OK",
                        "username", body.username.trim(),
                        "role", role
                ));
            }
            return ResponseEntity.internalServerError().body("Insert failed");
        } catch (DataIntegrityViolationException e) {
            // likely UNIQUE constraint on username
            return ResponseEntity.status(409).body("username already exists");
        }
    }

    // --- DTO ---
    public static class CreateUserRequest {
        public String username;
        public String password;
        public String role; // "student" or "admin"
    }

    private static String normalizeRole(String role) {
        if (role == null) return "student";
        String r = role.trim().toLowerCase();
        return (r.equals("admin") || r.equals("student")) ? r : "student";
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }
}
