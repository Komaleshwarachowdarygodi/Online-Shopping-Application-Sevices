package com.cartsphere.product.service;

import com.cartsphere.product.dto.ReviewRequest;
import com.cartsphere.product.dto.ReviewResponse;
import com.cartsphere.product.entity.ProductReview;
import com.cartsphere.product.exception.ResourceNotFoundException;
import com.cartsphere.product.repository.ProductRepository;
import com.cartsphere.product.repository.ProductReviewRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProductReviewService {

    private final ProductReviewRepository reviewRepository;
    private final ProductRepository productRepository;

    public ProductReviewService(
            ProductReviewRepository reviewRepository,
            ProductRepository productRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public ReviewResponse.Summary getReviewsForProduct(Long productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product not found with id: " + productId);
        }
        List<ProductReview> list = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
        Map<Integer, Long> distribution = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            distribution.put(star, 0L);
        }
        long sum = 0L;
        for (ProductReview r : list) {
            sum += r.getRating();
            distribution.merge(r.getRating(), 1L, Long::sum);
        }
        double average = list.isEmpty() ? 0.0 : Math.round((sum * 10.0) / list.size()) / 10.0;
        return new ReviewResponse.Summary(
                average,
                list.size(),
                distribution,
                list.stream().map(ReviewResponse::from).toList()
        );
    }

    @Transactional
    public ReviewResponse submitReview(Long productId, Long userId, String userName, ReviewRequest request) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product not found with id: " + productId);
        }
        ProductReview review = reviewRepository.findByProductIdAndUserId(productId, userId)
                .orElseGet(ProductReview::new);
        review.setProductId(productId);
        review.setUserId(userId);
        review.setUserName((userName == null || userName.isBlank()) ? "Verified Shopper" : userName.trim());
        review.setRating(request.rating());
        review.setTitle(request.title() == null || request.title().isBlank() ? null : request.title().trim());
        review.setComment(request.comment().trim());
        return ReviewResponse.from(reviewRepository.save(review));
    }

    @Transactional
    public void deleteReview(Long productId, Long reviewId, Long userId, boolean isAdmin) {
        ProductReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + reviewId));
        if (!review.getProductId().equals(productId)) {
            throw new ResourceNotFoundException("Review does not belong to product " + productId);
        }
        if (!isAdmin && !review.getUserId().equals(userId)) {
            throw new AccessDeniedException("You can only delete your own review");
        }
        reviewRepository.delete(review);
    }
}
