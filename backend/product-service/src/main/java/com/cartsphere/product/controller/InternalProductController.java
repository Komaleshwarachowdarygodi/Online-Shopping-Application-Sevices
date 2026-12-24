package com.cartsphere.product.controller;

import com.cartsphere.product.dto.ApiResponse;
import com.cartsphere.product.dto.ProductResponse;
import com.cartsphere.product.dto.StockUpdateRequest;
import com.cartsphere.product.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/products")
public class InternalProductController {

    private final ProductService productService;

    public InternalProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductForOrder(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Product retrieved", productService.getProductById(id)));
    }

    @PostMapping("/{id}/reserve")
    public ResponseEntity<ApiResponse<ProductResponse>> reserveStock(
            @PathVariable Long id,
            @Valid @RequestBody StockUpdateRequest request
    ) {
        ProductResponse updated = productService.reserveStock(id, request.quantity());
        return ResponseEntity.ok(ApiResponse.ok("Stock reserved successfully", updated));
    }

    @PostMapping("/{id}/release")
    public ResponseEntity<ApiResponse<ProductResponse>> releaseStock(
            @PathVariable Long id,
            @Valid @RequestBody StockUpdateRequest request
    ) {
        ProductResponse updated = productService.releaseStock(id, request.quantity());
        return ResponseEntity.ok(ApiResponse.ok("Stock released successfully", updated));
    }
}
