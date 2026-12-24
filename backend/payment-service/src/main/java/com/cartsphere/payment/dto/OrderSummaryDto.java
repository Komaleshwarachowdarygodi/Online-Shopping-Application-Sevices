package com.cartsphere.payment.dto;

import java.math.BigDecimal;

public record OrderSummaryDto(
        Long id,
        String orderNumber,
        Long userId,
        BigDecimal totalAmount,
        String status,
        String paymentStatus
) {
}
