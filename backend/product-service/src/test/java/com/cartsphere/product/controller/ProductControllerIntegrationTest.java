package com.cartsphere.product.controller;

import com.cartsphere.product.dto.ProductRequest;
import com.cartsphere.product.dto.StockUpdateRequest;
import com.cartsphere.product.entity.Product;
import com.cartsphere.product.repository.ProductRepository;
import com.cartsphere.product.security.InternalServiceKeyFilter;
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
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProductControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${security.jwt.secret}")
    private String jwtSecret;

    @Value("${security.internal.service-key}")
    private String internalServiceKey;

    private Product audioProduct;
    private Product electronicsProduct;

    @BeforeEach
    void setUp() {
        productRepository.deleteAll();
        audioProduct = productRepository.save(new Product(
                "Nova Pro Headphones",
                "Studio wireless headphones",
                new BigDecimal("149.99"),
                5,
                "Audio",
                "https://example.com/nova.jpg"
        ));
        electronicsProduct = productRepository.save(new Product(
                "Obsidian Mechanical Keyboard",
                "75% aluminum keyboard",
                new BigDecimal("119.00"),
                12,
                "Electronics",
                "https://example.com/kbd.jpg"
        ));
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
    void publicCatalog_supportsListSearchCategoryAndCategories() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data", hasSize(2)));

        mockMvc.perform(get("/api/products").param("search", "keyboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].name", is("Obsidian Mechanical Keyboard")));

        mockMvc.perform(get("/api/products").param("category", "audio"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id", is(audioProduct.getId().intValue())));

        mockMvc.perform(get("/api/products").param("minPrice", "130").param("maxPrice", "200"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].name", is("Nova Pro Headphones")));

        mockMvc.perform(get("/api/products").param("inStockOnly", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));

        mockMvc.perform(get("/api/products/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", containsInAnyOrder("Audio", "Electronics")));

        mockMvc.perform(get("/api/products/{id}", electronicsProduct.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.price", is(119.0)));
    }

    @Test
    void adminCrud_enforcesAuthAndRbac() throws Exception {
        ProductRequest request = new ProductRequest(
                "Vertex 4K Monitor",
                "27-inch IPS UHD display",
                new BigDecimal("389.00"),
                8,
                "Electronics",
                "https://example.com/monitor.jpg"
        );
        String body = objectMapper.writeValueAsString(request);

        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + generateToken("10", "CUSTOMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        String adminToken = generateToken("1", "ADMIN");
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name", is("Vertex 4K Monitor")))
                .andExpect(jsonPath("$.data.inStock", is(true)));

        ProductRequest updateRequest = new ProductRequest(
                "Nova Pro Headphones V2",
                "Updated description",
                new BigDecimal("169.50"),
                9,
                "Audio",
                "https://example.com/nova-v2.jpg"
        );
        mockMvc.perform(put("/api/products/{id}", audioProduct.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name", is("Nova Pro Headphones V2")))
                .andExpect(jsonPath("$.data.quantity", is(9)));

        mockMvc.perform(delete("/api/products/{id}", audioProduct.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/products/{id}", audioProduct.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminStockEndpoints_supportLowStockAndPatchStock() throws Exception {
        String adminToken = generateToken("1", "ADMIN");
        String customerToken = generateToken("10", "CUSTOMER");

        // Customer blocked from low-stock
        mockMvc.perform(get("/api/products/low-stock")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        // audioProduct has quantity=5, electronicsProduct has 12
        mockMvc.perform(get("/api/products/low-stock").param("threshold", "5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id", is(audioProduct.getId().intValue())));

        // PATCH stock sets quantity directly
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/products/{id}/stock", audioProduct.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantity\":25}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.quantity", is(25)));
    }

    @Test
    void reviewsEndpoints_supportPublicReadSubmitAndOwnerDelete() throws Exception {
        String userToken = generateToken("10", "CUSTOMER");

        // Unauthenticated cannot submit
        mockMvc.perform(post("/api/products/{id}/reviews", audioProduct.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":5,\"title\":\"Awesome\",\"comment\":\"Crystal clear sound!\"}"))
                .andExpect(status().isUnauthorized());

        // Customer submits review
        var res = mockMvc.perform(post("/api/products/{id}/reviews", audioProduct.getId())
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":5,\"title\":\"Awesome\",\"comment\":\"Crystal clear sound!\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.rating", is(5)))
                .andReturn();
        long reviewId = objectMapper.readTree(res.getResponse().getContentAsString()).get("data").get("id").asLong();

        // Public GET returns summary
        mockMvc.perform(get("/api/products/{id}/reviews", audioProduct.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalReviews", is(1)))
                .andExpect(jsonPath("$.data.averageRating", is(5.0)));

        // Owner deletes review
        mockMvc.perform(delete("/api/products/{id}/reviews/{reviewId}", audioProduct.getId(), reviewId)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());
    }

    @Test
    void createProduct_returns400ForInvalidPayload() throws Exception {
        ProductRequest invalid = new ProductRequest(
                "",
                "Missing name and negative price",
                new BigDecimal("-5.00"),
                -1,
                "",
                null
        );

        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + generateToken("1", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.data.name").exists())
                .andExpect(jsonPath("$.data.price").exists())
                .andExpect(jsonPath("$.data.quantity").exists())
                .andExpect(jsonPath("$.data.category").exists());
    }

    @Test
    void internalStockEndpoints_requireInternalKeyAndSupportAtomicReserveAndRelease() throws Exception {
        String reservePayload = objectMapper.writeValueAsString(new StockUpdateRequest(3));

        mockMvc.perform(post("/internal/products/{id}/reserve", audioProduct.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reservePayload))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/internal/products/{id}/reserve", audioProduct.getId())
                        .header("Authorization", "Bearer " + generateToken("1", "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reservePayload))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/internal/products/{id}/reserve", audioProduct.getId())
                        .header(InternalServiceKeyFilter.HEADER_NAME, "wrong-key")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reservePayload))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/internal/products/{id}/reserve", audioProduct.getId())
                        .header(InternalServiceKeyFilter.HEADER_NAME, internalServiceKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reservePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.quantity", is(2)))
                .andExpect(jsonPath("$.data.inStock", is(true)));

        // Over-reserve fails with 409 Conflict
        mockMvc.perform(post("/internal/products/{id}/reserve", audioProduct.getId())
                        .header(InternalServiceKeyFilter.HEADER_NAME, internalServiceKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new StockUpdateRequest(3))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success", is(false)));

        // Release compensation restores quantity back to 5
        mockMvc.perform(post("/internal/products/{id}/release", audioProduct.getId())
                        .header(InternalServiceKeyFilter.HEADER_NAME, internalServiceKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reservePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.quantity", is(5)));
    }
}
