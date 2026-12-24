package com.cartsphere.product.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReviewRequest(
        @NotNull(message = "Rating is required")
        @Min(value = 1, message = "Rating must be between 1 and 5")
        @Max(value = 5, message = "Rating must be between 1 and 5")
        Integer rating,

        @Size(max = 120, message = "Title must not exceed 120 characters")
        String title,

        @NotBlank(message = "Review comment is required")
        @Size(min = 3, max = 1000, message = "Comment must be between 3 and 1000 characters")
        String comment
) {
}
