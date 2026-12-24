package com.cartsphere.order.dto;

import com.cartsphere.order.entity.Coupon;

import java.math.BigDecimal;
import java.time.Instant;

public record CouponResponse(
        Long id,
        String code,
        String description,
        Coupon.DiscountType discountType,
        BigDecimal discountValue,
        BigDecimal minOrderAmount,
        boolean active,
        Instant createdAt
) {
    public static CouponResponse from(Coupon c) {
        return new CouponResponse(
                c.getId(),
                c.getCode(),
                c.getDescription(),
                c.getDiscountType(),
                c.getDiscountValue(),
                c.getMinOrderAmount(),
                c.isActive(),
                c.getCreatedAt()
        );
    }

    public record ValidationResult(
            String code,
            String description,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal finalTotal
    ) {
    }
}
