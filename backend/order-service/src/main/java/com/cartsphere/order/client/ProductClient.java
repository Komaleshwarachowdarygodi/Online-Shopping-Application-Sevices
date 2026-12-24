package com.cartsphere.order.client;

import com.cartsphere.order.dto.ApiResponse;
import com.cartsphere.order.dto.ProductSummaryDto;
import com.cartsphere.order.dto.StockUpdateRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(
        name = "product-service",
        url = "${clients.product-service.url:}",
        configuration = ProductFeignConfig.class
)
public interface ProductClient {

    @GetMapping("/internal/products/{id}")
    ApiResponse<ProductSummaryDto> getProduct(@PathVariable("id") Long id);

    @PostMapping("/internal/products/{id}/reserve")
    ApiResponse<ProductSummaryDto> reserveStock(
            @PathVariable("id") Long id,
            @RequestBody StockUpdateRequest request
    );

    @PostMapping("/internal/products/{id}/release")
    ApiResponse<ProductSummaryDto> releaseStock(
            @PathVariable("id") Long id,
            @RequestBody StockUpdateRequest request
    );
}
