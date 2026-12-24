package com.cartsphere.order.dto;

import java.math.BigDecimal;

public record ProductSummaryDto(
        Long id,
        String name,
        BigDecimal price,
        Integer quantity,
        String category,
        boolean inStock
) {
}
