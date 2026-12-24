package com.cartsphere.user.controller;

import com.cartsphere.user.dto.ChangePasswordRequest;
import com.cartsphere.user.dto.LoginRequest;
import com.cartsphere.user.dto.RegisterRequest;
import com.cartsphere.user.dto.UpdateProfileRequest;
import com.cartsphere.user.entity.Role;
import com.cartsphere.user.entity.User;
import com.cartsphere.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndUserControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    @Test
    void registerLoginProfileAndPasswordFlow_worksEndToEnd() throws Exception {
        RegisterRequest register = new RegisterRequest(
                "Aarav Sharma",
                "Aarav@CartSphere.local",
                "StrongPass123",
                "",
                "12 MG Road, Bengaluru"
        );

        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.tokenType", is("Bearer")))
                .andExpect(jsonPath("$.data.user.email", is("aarav@cartsphere.local")))
                .andExpect(jsonPath("$.data.user.role", is("CUSTOMER")))
                .andExpect(jsonPath("$.data.user.passwordHash").doesNotExist())
                .andReturn();

        JsonNode regJson = objectMapper.readTree(regResult.getResponse().getContentAsString());
        String token = regJson.get("data").get("token").asText();
        assertThat(token).isNotBlank();

        // Duplicate email rejected with 409
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isConflict());

        // Second user with blank phone succeeds (null normalization avoids unique conflict)
        RegisterRequest secondUser = new RegisterRequest(
                "Meera Nair",
                "meera@cartsphere.local",
                "StrongPass456",
                "   ",
                null
        );
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(secondUser)))
                .andExpect(status().isCreated());

        // Bad password rejected with 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("aarav@cartsphere.local", "WrongPass"))))
                .andExpect(status().isUnauthorized());

        // Profile update
        UpdateProfileRequest update = new UpdateProfileRequest("Aarav K. Sharma", "+91-9876543210", "45 Indiranagar");
        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName", is("Aarav K. Sharma")))
                .andExpect(jsonPath("$.data.phone", is("+91-9876543210")));

        // Customer cannot list all users
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        // Change password
        mockMvc.perform(put("/api/users/me/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ChangePasswordRequest("StrongPass123", "EvenStronger999"))))
                .andExpect(status().isOk());

        // Login with new password succeeds
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("aarav@cartsphere.local", "EvenStronger999"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty());
    }

    @Test
    void adminEndpoint_allowsAdminAndBlocksUnauthenticated() throws Exception {
        userRepository.save(new User(
                "CartSphere Admin",
                "admin@cartsphere.local",
                passwordEncoder.encode("AdminPass#2026"),
                null,
                null,
                Role.ADMIN
        ));

        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin@cartsphere.local", "AdminPass#2026"))))
                .andExpect(status().isOk())
                .andReturn();

        String adminToken = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("data").get("token").asText();

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].role", is("ADMIN")));

        // Admin search + delete another user + self-delete protection
        User customer = userRepository.save(new User(
                "Delete Me",
                "deleteme@cartsphere.local",
                passwordEncoder.encode("Pass#2026"),
                null,
                null,
                Role.CUSTOMER
        ));
        mockMvc.perform(get("/api/users").param("search", "deleteme")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()", is(1)));
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/users/{id}", customer.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        long adminId = userRepository.findByEmailIgnoreCase("admin@cartsphere.local").orElseThrow().getId();
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/users/{id}", adminId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());
    }
}
