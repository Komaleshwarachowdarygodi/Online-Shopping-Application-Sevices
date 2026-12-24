package com.cartsphere.user.service;

import com.cartsphere.user.dto.AuthResponse;
import com.cartsphere.user.dto.ChangePasswordRequest;
import com.cartsphere.user.dto.LoginRequest;
import com.cartsphere.user.dto.RegisterRequest;
import com.cartsphere.user.dto.UpdateProfileRequest;
import com.cartsphere.user.dto.UserResponse;
import com.cartsphere.user.entity.Role;
import com.cartsphere.user.entity.User;
import com.cartsphere.user.exception.ConflictException;
import com.cartsphere.user.exception.ResourceNotFoundException;
import com.cartsphere.user.exception.UnauthorizedException;
import com.cartsphere.user.repository.UserRepository;
import com.cartsphere.user.security.JwtService;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email already exists");
        }
        String phone = normalizeOptional(request.phone());
        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new ConflictException("An account with this phone number already exists");
        }

        User user = new User(
                request.fullName().trim(),
                email,
                passwordEncoder.encode(request.password()),
                phone,
                normalizeOptional(request.address()),
                Role.CUSTOMER
        );
        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return AuthResponse.bearer(token, jwtService.getExpirationMs(), UserResponse.from(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        String token = jwtService.generateToken(user);
        return AuthResponse.bearer(token, jwtService.getExpirationMs(), UserResponse.from(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getById(Long userId) {
        return UserResponse.from(findEntityById(userId));
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = findEntityById(userId);
        String phone = normalizeOptional(request.phone());
        if (phone != null && userRepository.existsByPhoneAndIdNot(phone, userId)) {
            throw new ConflictException("This phone number is already in use by another account");
        }
        user.setFullName(request.fullName().trim());
        user.setPhone(phone);
        user.setAddress(normalizeOptional(request.address()));
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = findEntityById(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Current password is incorrect");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new IllegalArgumentException("New password must be different from your current password");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers(String search) {
        List<User> users;
        if (search != null && !search.isBlank()) {
            String trimmed = search.trim();
            users = userRepository.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrderByCreatedAtDesc(trimmed, trimmed);
        } else {
            users = userRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
        }
        return users.stream().map(UserResponse::from).toList();
    }

    @Transactional
    public void deleteUser(Long actorUserId, Long targetUserId) {
        if (actorUserId.equals(targetUserId)) {
            throw new IllegalArgumentException("You cannot delete your own account");
        }
        User user = findEntityById(targetUserId);
        userRepository.delete(user);
    }

    @Transactional
    public UserResponse updateRole(Long actorUserId, Long targetUserId, Role newRole) {
        if (actorUserId.equals(targetUserId) && newRole != Role.ADMIN) {
            throw new IllegalArgumentException("You cannot remove your own ADMIN role");
        }
        User user = findEntityById(targetUserId);
        user.setRole(newRole);
        return UserResponse.from(userRepository.save(user));
    }

    private User findEntityById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
