package com.cartsphere.product.service;

import com.cartsphere.product.dto.ProductRequest;
import com.cartsphere.product.dto.ProductResponse;
import com.cartsphere.product.entity.Product;
import com.cartsphere.product.exception.InsufficientStockException;
import com.cartsphere.product.exception.ResourceNotFoundException;
import com.cartsphere.product.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private ProductService productService;

    private Product sampleProduct;

    @BeforeEach
    void setUp() {
        sampleProduct = new Product(
                "Nova Headphones",
                "Wireless ANC headphones",
                new BigDecimal("149.99"),
                10,
                "Audio",
                "https://example.com/headphones.jpg"
        );
        sampleProduct.setId(1L);
    }

    @Test
    void createProduct_trimsFieldsAndSaves() {
        ProductRequest request = new ProductRequest(
                "  Nova Headphones  ",
                "  Wireless ANC headphones ",
                new BigDecimal("149.99"),
                10,
                "  Audio ",
                "https://example.com/headphones.jpg"
        );
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> {
            Product saved = inv.getArgument(0);
            saved.setId(1L);
            return saved;
        });

        ProductResponse response = productService.createProduct(request);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.name()).isEqualTo("Nova Headphones");
        assertThat(response.category()).isEqualTo("Audio");
        assertThat(response.price()).isEqualByComparingTo("149.99");
        assertThat(response.inStock()).isTrue();
    }

    @Test
    void createProduct_rejectsUnsafeImageUrl() {
        ProductRequest request = new ProductRequest(
                "Bad Image",
                "Desc",
                new BigDecimal("10.00"),
                5,
                "Audio",
                "javascript:alert(1)"
        );

        assertThatThrownBy(() -> productService.createProduct(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Image URL");
    }

    @Test
    void reserveStock_succeedsWhenStockUpdated() {
        sampleProduct.setQuantity(7);
        when(productRepository.decrementStock(eq(1L), eq(3), any(Instant.class))).thenReturn(1);
        when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));

        ProductResponse response = productService.reserveStock(1L, 3);

        assertThat(response.quantity()).isEqualTo(7);
        verify(productRepository).decrementStock(eq(1L), eq(3), any(Instant.class));
    }

    @Test
    void reserveStock_throwsConflictWhenInsufficientStock() {
        when(productRepository.decrementStock(eq(1L), eq(50), any(Instant.class))).thenReturn(0);
        when(productRepository.existsById(1L)).thenReturn(true);

        assertThatThrownBy(() -> productService.reserveStock(1L, 50))
                .isInstanceOf(InsufficientStockException.class);
    }

    @Test
    void reserveStock_throwsNotFoundWhenProductMissing() {
        when(productRepository.decrementStock(eq(99L), eq(2), any(Instant.class))).thenReturn(0);
        when(productRepository.existsById(99L)).thenReturn(false);

        assertThatThrownBy(() -> productService.reserveStock(99L, 2))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void releaseStock_restoresInventory() {
        sampleProduct.setQuantity(12);
        when(productRepository.incrementStock(eq(1L), eq(2), any(Instant.class))).thenReturn(1);
        when(productRepository.findById(1L)).thenReturn(Optional.of(sampleProduct));

        ProductResponse response = productService.releaseStock(1L, 2);

        assertThat(response.quantity()).isEqualTo(12);
        verify(productRepository).incrementStock(eq(1L), eq(2), any(Instant.class));
    }

    @Test
    void releaseStock_throwsNotFoundWhenProductMissing() {
        when(productRepository.incrementStock(eq(99L), eq(2), any(Instant.class))).thenReturn(0);

        assertThatThrownBy(() -> productService.releaseStock(99L, 2))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
