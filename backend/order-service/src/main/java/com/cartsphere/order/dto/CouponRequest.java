package com.cartsphere.order.dto;

import com.cartsphere.order.entity.Coupon;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record CouponRequest(
        @NotBlank(message = "Coupon code is required")
        @Size(min = 3, max = 32, message = "Coupon code must be 3–32 characters")
        String code,

        @Size(max = 160)
        String description,

        @NotNull(message = "Discount type is required")
        Coupon.DiscountType discountType,

        @NotNull(message = "Discount value is required")
        @DecimalMin(value = "0.01", message = "Discount value must be greater than 0")
        BigDecimal discountValue,

        @DecimalMin(value = "0.00", message = "Minimum order amount cannot be negative")
        BigDecimal minOrderAmount,

        Boolean active
) {
}
