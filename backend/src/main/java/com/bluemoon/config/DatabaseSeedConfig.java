package com.bluemoon.config;

import com.bluemoon.model.User;
import com.bluemoon.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DatabaseSeedConfig {

    @Bean
    public CommandLineRunner seedDefaultUsers(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            seedUserIfMissing(userRepository, passwordEncoder, "admin", "admin123", "ADMIN", "Admin");
            seedUserIfMissing(userRepository, passwordEncoder, "manager", "manager123", "MANAGER", "Manager");
            seedUserIfMissing(userRepository, passwordEncoder, "resident", "resident123", "RESIDENT", "Resident");
        };
    }

    private static void seedUserIfMissing(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            String username,
            String rawPassword,
            String role,
            String fullName
    ) {
        if (userRepository.existsByUsername(username)) return;

        User u = new User();
        u.setUsername(username);
        u.setPassword(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setFullName(fullName);
        u.setActive(true);
        userRepository.save(u);
    }
}

