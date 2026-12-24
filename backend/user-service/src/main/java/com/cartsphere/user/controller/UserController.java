package com.cartsphere.user.controller;

import com.cartsphere.user.dto.ApiResponse;
import com.cartsphere.user.dto.ChangePasswordRequest;
import com.cartsphere.user.dto.RoleUpdateRequest;
import com.cartsphere.user.dto.UpdateProfileRequest;
import com.cartsphere.user.dto.UserResponse;
import com.cartsphere.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(Authentication authentication) {
        Long userId = parseUserId(authentication);
        return ResponseEntity.ok(ApiResponse.ok("Profile retrieved successfully", userService.getById(userId)));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> updateCurrentUser(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        Long userId = parseUserId(authentication);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated successfully", userService.updateProfile(userId, request)));
    }

    @PutMapping("/me/password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        Long userId = parseUserId(authentication);
        userService.changePassword(userId, request);
        return ResponseEntity.ok(ApiResponse.ok("Password updated successfully", null));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers(
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Users retrieved successfully", userService.getAllUsers(search)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(
            Authentication authentication,
            @PathVariable Long id
    ) {
        Long actorUserId = parseUserId(authentication);
        userService.deleteUser(actorUserId, id);
        return ResponseEntity.ok(ApiResponse.ok("User deleted successfully", null));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("User retrieved successfully", userService.getById(id)));
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserRole(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody RoleUpdateRequest request
    ) {
        Long actorUserId = parseUserId(authentication);
        UserResponse updated = userService.updateRole(actorUserId, id, request.role());
        return ResponseEntity.ok(ApiResponse.ok("User role updated successfully", updated));
    }

    private Long parseUserId(Authentication authentication) {
        try {
            return Long.parseLong(authentication.getName());
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Invalid authenticated user identifier");
        }
    }
}
