package com.cartsphere.order.service;

import com.cartsphere.order.client.ProductClient;
import com.cartsphere.order.dto.ApiResponse;
import com.cartsphere.order.dto.CreateOrderRequest;
import com.cartsphere.order.dto.OrderItemRequest;
import com.cartsphere.order.dto.OrderResponse;
import com.cartsphere.order.dto.ProductSummaryDto;
import com.cartsphere.order.dto.StockUpdateRequest;
import com.cartsphere.order.entity.Order;
import com.cartsphere.order.entity.OrderItem;
import com.cartsphere.order.entity.OrderStatus;
import com.cartsphere.order.entity.PaymentStatus;
import com.cartsphere.order.exception.ExternalServiceException;
import com.cartsphere.order.exception.InsufficientStockException;
import com.cartsphere.order.exception.InvalidOrderStateException;
import com.cartsphere.order.exception.ResourceNotFoundException;
import com.cartsphere.order.repository.OrderRepository;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.Year;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private static final Map<OrderStatus, Set<OrderStatus>> ALLOWED_TRANSITIONS = new EnumMap<>(OrderStatus.class);

    static {
        ALLOWED_TRANSITIONS.put(OrderStatus.PENDING, EnumSet.of(OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.CONFIRMED, EnumSet.of(OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.PROCESSING, EnumSet.of(OrderStatus.SHIPPED, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.SHIPPED, EnumSet.of(OrderStatus.DELIVERED));
        ALLOWED_TRANSITIONS.put(OrderStatus.DELIVERED, EnumSet.noneOf(OrderStatus.class));
        ALLOWED_TRANSITIONS.put(OrderStatus.CANCELLED, EnumSet.noneOf(OrderStatus.class));
    }

    private final OrderRepository orderRepository;
    private final ProductClient productClient;
    private final CouponService couponService;

    public OrderService(OrderRepository orderRepository, ProductClient productClient, CouponService couponService) {
        this.orderRepository = orderRepository;
        this.productClient = productClient;
        this.couponService = couponService;
    }

    public OrderResponse placeOrder(Long userId, CreateOrderRequest request) {
        // Merge duplicate productIds in case the client submits the same item twice
        Map<Long, Integer> requestedQuantities = new LinkedHashMap<>();
        for (OrderItemRequest item : request.items()) {
            requestedQuantities.merge(item.productId(), item.quantity(), Integer::sum);
        }

        List<ReservedStock> reserved = new ArrayList<>();
        Order order = new Order();
        order.setOrderNumber(generateOrderNumber());
        order.setUserId(userId);
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setShippingAddress(request.shippingAddress().trim());
        order.setShippingPhone(request.shippingPhone().trim());

        BigDecimal totalAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        try {
            for (Map.Entry<Long, Integer> entry : requestedQuantities.entrySet()) {
                Long productId = entry.getKey();
                int qty = entry.getValue();

                ProductSummaryDto product = fetchProduct(productId);
                reserveProductStock(productId, qty, product.name());
                reserved.add(new ReservedStock(productId, qty));

                BigDecimal unitPrice = product.price().setScale(2, RoundingMode.HALF_UP);
                BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
                order.addItem(new OrderItem(productId, product.name(), unitPrice, qty, lineTotal));
                totalAmount = totalAmount.add(lineTotal);
            }

            if (request.couponCode() != null && !request.couponCode().isBlank()) {
                var discountResult = couponService.validateAndCalculate(request.couponCode(), totalAmount);
                order.setCouponCode(discountResult.code());
                order.setDiscountAmount(discountResult.discountAmount());
                order.setTotalAmount(discountResult.finalTotal());
            } else {
                order.setCouponCode(null);
                order.setDiscountAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
                order.setTotalAmount(totalAmount);
            }
            Order saved = orderRepository.save(order);
            return OrderResponse.from(saved);
        } catch (RuntimeException ex) {
            compensateStock(reserved);
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getOrdersForUser(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(OrderResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders(OrderStatus status) {
        List<Order> orders = status != null
                ? orderRepository.findByStatusOrderByCreatedAtDesc(status)
                : orderRepository.findAllBy(Sort.by(Sort.Direction.DESC, "createdAt"));
        return orders.stream().map(OrderResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderByIdForUser(Long userId, boolean isAdmin, Long orderId) {
        Order order = findOrderWithItems(orderId);
        if (!isAdmin && !order.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not have permission to view this order");
        }
        return OrderResponse.from(order);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderInternal(Long orderId) {
        return OrderResponse.from(findOrderWithItems(orderId));
    }

    public OrderResponse cancelOrder(Long userId, boolean isAdmin, Long orderId) {
        Order order = findOrderWithItems(orderId);
        if (!isAdmin && !order.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not have permission to cancel this order");
        }
        OrderStatus current = order.getStatus();
        if (current == OrderStatus.CANCELLED) {
            throw new InvalidOrderStateException("Order is already cancelled");
        }
        if (current == OrderStatus.SHIPPED || current == OrderStatus.DELIVERED) {
            throw new InvalidOrderStateException("Orders that have shipped or been delivered cannot be cancelled");
        }

        // Atomic CAS transition prevents double stock release under concurrent requests
        int updated = orderRepository.compareAndSwapStatus(orderId, current, OrderStatus.CANCELLED, Instant.now());
        if (updated == 0) {
            throw new InvalidOrderStateException("Order state changed concurrently. Please refresh and try again.");
        }

        Order refreshed = findOrderWithItems(orderId);
        if (refreshed.getPaymentStatus() == PaymentStatus.SUCCESS) {
            refreshed.setPaymentStatus(PaymentStatus.REFUNDED);
            refreshed = orderRepository.save(refreshed);
        }

        List<ReservedStock> toRelease = refreshed.getItems().stream()
                .map(item -> new ReservedStock(item.getProductId(), item.getQuantity()))
                .toList();
        compensateStock(toRelease);

        return OrderResponse.from(refreshed);
    }

    public OrderResponse updateOrderStatus(Long orderId, OrderStatus newStatus) {
        Order order = findOrderWithItems(orderId);
        OrderStatus current = order.getStatus();
        if (current == newStatus) {
            return OrderResponse.from(order);
        }
        if (!ALLOWED_TRANSITIONS.getOrDefault(current, Set.of()).contains(newStatus)) {
            throw new InvalidOrderStateException(
                    "Invalid status transition from " + current + " to " + newStatus
            );
        }

        int updated = orderRepository.compareAndSwapStatus(orderId, current, newStatus, Instant.now());
        if (updated == 0) {
            throw new InvalidOrderStateException("Order state changed concurrently. Please refresh and try again.");
        }

        Order refreshed = findOrderWithItems(orderId);
        if (newStatus == OrderStatus.CANCELLED) {
            if (refreshed.getPaymentStatus() == PaymentStatus.SUCCESS) {
                refreshed.setPaymentStatus(PaymentStatus.REFUNDED);
                refreshed = orderRepository.save(refreshed);
            }
            List<ReservedStock> toRelease = refreshed.getItems().stream()
                    .map(item -> new ReservedStock(item.getProductId(), item.getQuantity()))
                    .toList();
            compensateStock(toRelease);
        }
        return OrderResponse.from(refreshed);
    }

    @Transactional
    public OrderResponse updatePaymentStatus(Long orderId, PaymentStatus paymentStatus) {
        Order order = findOrderWithItems(orderId);
        if (order.getStatus() == OrderStatus.CANCELLED && paymentStatus != PaymentStatus.REFUNDED) {
            throw new InvalidOrderStateException("Cannot record payment for a cancelled order");
        }
        order.setPaymentStatus(paymentStatus);
        if (paymentStatus == PaymentStatus.SUCCESS && order.getStatus() == OrderStatus.PENDING) {
            order.setStatus(OrderStatus.CONFIRMED);
        }
        return OrderResponse.from(orderRepository.save(order));
    }

    private ProductSummaryDto fetchProduct(Long productId) {
        try {
            ApiResponse<ProductSummaryDto> response = productClient.getProduct(productId);
            if (response == null || !response.success() || response.data() == null) {
                throw new ExternalServiceException("Product service returned an invalid response for product " + productId);
            }
            return response.data();
        } catch (FeignException.NotFound ex) {
            throw new ResourceNotFoundException("Product not found with id: " + productId);
        } catch (FeignException ex) {
            log.error("Failed to fetch product {}: status={}", productId, ex.status());
            throw new ExternalServiceException("Product service is currently unavailable. Please try again.");
        }
    }

    private void reserveProductStock(Long productId, int qty, String productName) {
        try {
            productClient.reserveStock(productId, new StockUpdateRequest(qty));
        } catch (FeignException.Conflict ex) {
            throw new InsufficientStockException("Insufficient stock for product: " + productName);
        } catch (FeignException.NotFound ex) {
            throw new ResourceNotFoundException("Product not found with id: " + productId);
        } catch (FeignException ex) {
            log.error("Failed to reserve stock for product {}: status={}", productId, ex.status());
            throw new ExternalServiceException("Unable to reserve inventory right now. Please try again.");
        }
    }

    private void compensateStock(List<ReservedStock> reserved) {
        for (ReservedStock stock : reserved) {
            try {
                productClient.releaseStock(stock.productId(), new StockUpdateRequest(stock.quantity()));
            } catch (Exception ex) {
                log.error(
                        "Stock compensation failed for productId={}, quantity={}. Manual reconciliation required.",
                        stock.productId(),
                        stock.quantity(),
                        ex
                );
            }
        }
    }

    private Order findOrderWithItems(Long orderId) {
        return orderRepository.findWithItemsById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));
    }

    private String generateOrderNumber() {
        String shortId = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        return "CS-" + Year.now().getValue() + "-" + shortId;
    }

    private record ReservedStock(Long productId, int quantity) {
    }
}
