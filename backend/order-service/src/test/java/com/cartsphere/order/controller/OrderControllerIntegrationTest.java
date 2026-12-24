package com.cartsphere.order.controller;

import com.cartsphere.order.client.ProductClient;
import com.cartsphere.order.dto.ApiResponse;
import com.cartsphere.order.dto.CreateOrderRequest;
import com.cartsphere.order.dto.OrderItemRequest;
import com.cartsphere.order.dto.PaymentStatusUpdateRequest;
import com.cartsphere.order.dto.ProductSummaryDto;
import com.cartsphere.order.dto.StockUpdateRequest;
import com.cartsphere.order.entity.PaymentStatus;
import com.cartsphere.order.repository.OrderRepository;
import com.cartsphere.order.security.InternalServiceKeyFilter;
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
import org.springframework.test.web.servlet.MvcResult;

import javax.crypto.SecretKey;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;

import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OrderControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private ProductClient productClient;

    @Value("${security.jwt.secret}")
    private String jwtSecret;

    @Value("${security.internal.service-key}")
    private String internalServiceKey;

    @BeforeEach
    void setUp() {
        orderRepository.deleteAll();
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
    void fullOrderLifecycle_enforcesOwnershipInternalKeyAndCompensation() throws Exception {
        ProductSummaryDto p1 = new ProductSummaryDto(1L, "Keyboard", new BigDecimal("119.00"), 12, "Electronics", true);
        when(productClient.getProduct(1L)).thenReturn(ApiResponse.ok("ok", p1));
        when(productClient.reserveStock(eq(1L), any(StockUpdateRequest.class))).thenReturn(ApiResponse.ok("ok", p1));
        when(productClient.releaseStock(eq(1L), any(StockUpdateRequest.class))).thenReturn(ApiResponse.ok("ok", p1));

        String userToken = generateToken("10", "CUSTOMER");
        String otherUserToken = generateToken("20", "CUSTOMER");
        String adminToken = generateToken("1", "ADMIN");

        CreateOrderRequest request = new CreateOrderRequest(
                List.of(new OrderItemRequest(1L, 2)),
                "100 Cyber Hub, Hyderabad",
                "9000012345"
        );

        MvcResult result = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.totalAmount", is(238.0)))
                .andExpect(jsonPath("$.data.status", is("PENDING")))
                .andReturn();

        long orderId = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("data").get("id").asLong();

        // Other customer cannot view order
        mockMvc.perform(get("/api/orders/{id}", orderId)
                        .header("Authorization", "Bearer " + otherUserToken))
                .andExpect(status().isForbidden());

        // Customer cannot list all orders
        mockMvc.perform(get("/api/orders")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // Internal payment update requires key
        mockMvc.perform(put("/internal/orders/{id}/payment-status", orderId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new PaymentStatusUpdateRequest(PaymentStatus.SUCCESS))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/internal/orders/{id}/payment-status", orderId)
                        .header(InternalServiceKeyFilter.HEADER_NAME, internalServiceKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new PaymentStatusUpdateRequest(PaymentStatus.SUCCESS))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paymentStatus", is("SUCCESS")))
                .andExpect(jsonPath("$.data.status", is("CONFIRMED")));

        // Cancelling confirmed paid order sets REFUNDED and releases stock
        mockMvc.perform(post("/api/orders/{id}/cancel", orderId)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("CANCELLED")))
                .andExpect(jsonPath("$.data.paymentStatus", is("REFUNDED")));

        // Second cancel fails cleanly with 409 Conflict and does NOT double-release stock
        mockMvc.perform(post("/api/orders/{id}/cancel", orderId)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isConflict());

        // Admin filter by status works
        mockMvc.perform(get("/api/orders").param("status", "CANCELLED")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()", is(1)));

        verify(productClient, org.mockito.Mockito.times(1)).releaseStock(eq(1L), eq(new StockUpdateRequest(2)));
    }

    @Test
    void couponEndpoints_validateAndApplyDiscount() throws Exception {
        String userToken = generateToken("10", "CUSTOMER");

        // Public active coupons seeded automatically
        mockMvc.perform(get("/api/orders/coupons/active"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()", is(3)));

        // Validate WELCOME10 (10% off $200 = $20 off, final $180)
        mockMvc.perform(post("/api/orders/validate-coupon")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"welcome10\",\"subtotal\":200.00}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.discountAmount", is(20.0)))
                .andExpect(jsonPath("$.data.finalTotal", is(180.0)));

        // SAVE20 requires min $100
        mockMvc.perform(post("/api/orders/validate-coupon")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"SAVE20\",\"subtotal\":50.00}"))
                .andExpect(status().isBadRequest());
    }
}
