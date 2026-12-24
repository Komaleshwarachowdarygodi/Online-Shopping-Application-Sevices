package com.cartsphere.payment.controller;

import com.cartsphere.payment.client.OrderClient;
import com.cartsphere.payment.dto.ApiResponse;
import com.cartsphere.payment.dto.OrderPaymentStatusUpdateRequest;
import com.cartsphere.payment.dto.OrderSummaryDto;
import com.cartsphere.payment.dto.ProcessPaymentRequest;
import com.cartsphere.payment.entity.PaymentMethod;
import com.cartsphere.payment.entity.PaymentStatus;
import com.cartsphere.payment.repository.PaymentRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;

import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PaymentControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private OrderClient orderClient;

    @Value("${security.jwt.secret}")
    private String jwtSecret;

    @BeforeEach
    void setUp() {
        paymentRepository.deleteAll();
    }

    private String generateToken(String userId, String role) {
        SecretKey key = Keys.hmacShaKeyFor(Base64.getDecoder().decode(jwtSecret));
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(userId)
                .claim("role", role)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(3600)))
                .signWith(key)
                .compact();
    }

    @Test
    void paymentFlow_supportsFailureRetrySuccessAndPreventsDoublePayment() throws Exception {
        OrderSummaryDto order = new OrderSummaryDto(55L, "CS-2026-ABC123", 10L, new BigDecimal("299.98"), "PENDING", "PENDING");
        when(orderClient.getOrder(55L)).thenReturn(ApiResponse.ok("ok", order));
        when(orderClient.updatePaymentStatus(eq(55L), any(OrderPaymentStatusUpdateRequest.class)))
                .thenReturn(ApiResponse.ok("ok", order));

        String userToken = generateToken("10", "CUSTOMER");
        String otherUserToken = generateToken("99", "CUSTOMER");

        // Another user cannot pay for order 55
        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + otherUserToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ProcessPaymentRequest(55L, PaymentMethod.CARD, PaymentStatus.SUCCESS))))
                .andExpect(status().isForbidden());

        // Simulated decline records FAILED payment
        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ProcessPaymentRequest(55L, PaymentMethod.CARD, PaymentStatus.FAILED))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status", is("FAILED")))
                .andExpect(jsonPath("$.data.amount", is(299.98)));

        // Retry with SUCCESS completes payment and syncs order-service
        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ProcessPaymentRequest(55L, PaymentMethod.UPI, PaymentStatus.SUCCESS))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status", is("SUCCESS")))
                .andExpect(jsonPath("$.data.paymentMethod", is("UPI")));

        verify(orderClient).updatePaymentStatus(eq(55L), eq(new OrderPaymentStatusUpdateRequest(PaymentStatus.SUCCESS)));

        // Second successful payment blocked with 409 Conflict
        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ProcessPaymentRequest(55L, PaymentMethod.CARD, PaymentStatus.SUCCESS))))
                .andExpect(status().isConflict());

        // Customer cannot list all payments
        mockMvc.perform(get("/api/payments")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // Customer can view own payment history
        var listResult = mockMvc.perform(get("/api/payments/my")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()", is(2)))
                .andReturn();

        long successPaymentId = 0L;
        for (var node : objectMapper.readTree(listResult.getResponse().getContentAsString()).get("data")) {
            if ("SUCCESS".equals(node.get("status").asText())) {
                successPaymentId = node.get("id").asLong();
            }
        }

        // Single payment receipt check (owner allowed, other blocked)
        mockMvc.perform(get("/api/payments/{id}", successPaymentId)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("SUCCESS")));
        mockMvc.perform(get("/api/payments/{id}", successPaymentId)
                        .header("Authorization", "Bearer " + otherUserToken))
                .andExpect(status().isForbidden());

        // Admin can refund SUCCESS payment and sync REFUNDED to order-service
        String adminToken = generateToken("1", "ADMIN");
        mockMvc.perform(post("/api/payments/{id}/refund", successPaymentId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("REFUNDED")));
        verify(orderClient).updatePaymentStatus(eq(55L), eq(new OrderPaymentStatusUpdateRequest(PaymentStatus.REFUNDED)));
    }
}
