package com.cartsphere.user.config;

import com.cartsphere.user.entity.Role;
import com.cartsphere.user.entity.User;
import com.cartsphere.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class AdminBootstrapper implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapper.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;

    public AdminBootstrapper(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin-bootstrap.email:}") String adminEmail,
            @Value("${app.admin-bootstrap.password:}") String adminPassword,
            @Value("${app.admin-bootstrap.name:CartSphere Admin}") String adminName
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminName = adminName;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(Role.ADMIN)) {
            return;
        }
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.info("No ADMIN user found and ADMIN_BOOTSTRAP_EMAIL/PASSWORD not configured; skipping bootstrap");
            return;
        }
        if (adminPassword.length() < 8) {
            log.warn("ADMIN_BOOTSTRAP_PASSWORD must be at least 8 characters; skipping admin bootstrap");
            return;
        }
        String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            log.warn("Cannot bootstrap admin: email already exists as a non-admin account");
            return;
        }
        String displayName = (adminName == null || adminName.isBlank()) ? "CartSphere Admin" : adminName.trim();
        User admin = new User(
                displayName,
                normalizedEmail,
                passwordEncoder.encode(adminPassword),
                null,
                null,
                Role.ADMIN
        );
        userRepository.save(admin);
        log.info("Bootstrapped initial ADMIN account for {}", normalizedEmail);
    }
}
