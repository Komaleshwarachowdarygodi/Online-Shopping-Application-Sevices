package com.cartsphere.product.dto;

import com.cartsphere.product.entity.ProductReview;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public record ReviewResponse(
        Long id,
        Long productId,
        Long userId,
        String userName,
        Integer rating,
        String title,
        String comment,
        Instant createdAt,
        Instant updatedAt
) {
    public static ReviewResponse from(ProductReview r) {
        return new ReviewResponse(
                r.getId(),
                r.getProductId(),
                r.getUserId(),
                r.getUserName(),
                r.getRating(),
                r.getTitle(),
                r.getComment(),
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }

    public record Summary(
            double averageRating,
            long totalReviews,
            Map<Integer, Long> distribution,
            List<ReviewResponse> reviews
    ) {
    }
}
