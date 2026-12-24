package com.cartsphere.product.service;

import com.cartsphere.product.dto.ProductRequest;
import com.cartsphere.product.dto.ProductResponse;
import com.cartsphere.product.entity.Product;
import com.cartsphere.product.exception.InsufficientStockException;
import com.cartsphere.product.exception.ResourceNotFoundException;
import com.cartsphere.product.repository.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class ProductService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt", "price", "name", "quantity");

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getProducts(
            String search,
            String category,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            boolean inStockOnly,
            String sortBy,
            String sortDir
    ) {
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new IllegalArgumentException("minPrice cannot be greater than maxPrice");
        }
        Sort sort = buildSort(sortBy, sortDir);
        List<Product> products = productRepository.searchCatalog(
                normalizeFilter(search),
                normalizeFilter(category),
                minPrice,
                maxPrice,
                inStockOnly,
                sort
        );
        return products.stream().map(ProductResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getLowStockProducts(int threshold) {
        int safeThreshold = Math.max(0, threshold);
        return productRepository.findByQuantityLessThanEqualOrderByQuantityAsc(safeThreshold)
                .stream()
                .map(ProductResponse::from)
                .toList();
    }

    @Transactional
    public ProductResponse updateStock(Long id, int newQuantity) {
        if (newQuantity < 0) {
            throw new IllegalArgumentException("Quantity cannot be negative");
        }
        int updated = productRepository.setStock(id, newQuantity, Instant.now());
        if (updated == 0) {
            throw new ResourceNotFoundException("Product not found with id: " + id);
        }
        return ProductResponse.from(findEntityById(id));
    }

    @Transactional(readOnly = true)
    public List<String> getCategories() {
        return productRepository.findDistinctCategories();
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        return ProductResponse.from(findEntityById(id));
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        Product product = new Product();
        applyRequest(product, request);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = findEntityById(id);
        applyRequest(product, request);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = findEntityById(id);
        productRepository.delete(product);
    }

    @Transactional
    public ProductResponse reserveStock(Long id, int quantity) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity to reserve must be at least 1");
        }
        int updated = productRepository.decrementStock(id, quantity, Instant.now());
        if (updated == 0) {
            if (!productRepository.existsById(id)) {
                throw new ResourceNotFoundException("Product not found with id: " + id);
            }
            throw new InsufficientStockException("Insufficient stock for product id: " + id);
        }
        return ProductResponse.from(findEntityById(id));
    }

    @Transactional
    public ProductResponse releaseStock(Long id, int quantity) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity to release must be at least 1");
        }
        int updated = productRepository.incrementStock(id, quantity, Instant.now());
        if (updated == 0) {
            throw new ResourceNotFoundException("Product not found with id: " + id);
        }
        return ProductResponse.from(findEntityById(id));
    }

    private Product findEntityById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }

    private void applyRequest(Product product, ProductRequest request) {
        product.setName(request.name().trim());
        product.setDescription(request.description() == null ? null : request.description().trim());
        product.setPrice(request.price().setScale(2, RoundingMode.HALF_UP));
        product.setQuantity(request.quantity());
        product.setCategory(request.category().trim());
        product.setImageUrl(sanitizeImageUrl(request.imageUrl()));
    }

    private String sanitizeImageUrl(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return null;
        }
        String trimmed = imageUrl.trim();
        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (lower.startsWith("https://") || lower.startsWith("http://") || trimmed.startsWith("/")) {
            return trimmed;
        }
        throw new IllegalArgumentException("Image URL must use http://, https://, or a relative path");
    }

    private String normalizeFilter(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private Sort buildSort(String sortBy, String sortDir) {
        String field = (sortBy != null && ALLOWED_SORT_FIELDS.contains(sortBy)) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(direction, field).and(Sort.by(Sort.Direction.ASC, "id"));
    }
}
