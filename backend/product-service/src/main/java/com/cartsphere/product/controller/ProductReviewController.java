package com.cartsphere.product.controller;

import com.cartsphere.product.dto.ApiResponse;
import com.cartsphere.product.dto.ReviewRequest;
import com.cartsphere.product.dto.ReviewResponse;
import com.cartsphere.product.security.JwtService;
import com.cartsphere.product.service.ProductReviewService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products/{productId}/reviews")
public class ProductReviewController {

    private final ProductReviewService reviewService;
    private final JwtService jwtService;

    public ProductReviewController(ProductReviewService reviewService, JwtService jwtService) {
        this.reviewService = reviewService;
        this.jwtService = jwtService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<ReviewResponse.Summary>> getReviews(@PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Reviews retrieved successfully",
                reviewService.getReviewsForProduct(productId)
        ));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ReviewResponse>> submitReview(
            @PathVariable Long productId,
            Authentication authentication,
            HttpServletRequest request,
            @Valid @RequestBody ReviewRequest body
    ) {
        Long userId = Long.parseLong(authentication.getName());
        String displayName = extractDisplayName(request);
        ReviewResponse saved = reviewService.submitReview(productId, userId, displayName, body);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Review saved successfully", saved));
    }

    @DeleteMapping("/{reviewId}")
    public ResponseEntity<ApiResponse<Void>> deleteReview(
            @PathVariable Long productId,
            @PathVariable Long reviewId,
            Authentication authentication
    ) {
        Long userId = Long.parseLong(authentication.getName());
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        reviewService.deleteReview(productId, reviewId, userId, isAdmin);
        return ResponseEntity.ok(ApiResponse.ok("Review deleted successfully", null));
    }

    private String extractDisplayName(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            try {
                Claims claims = jwtService.parseClaims(header.substring(7).trim());
                String fullName = claims.get("fullName", String.class);
                if (fullName != null && !fullName.isBlank()) {
                    return fullName;
                }
            } catch (Exception ignored) {
                // fallback below
            }
        }
        return "Verified Shopper";
    }
}
