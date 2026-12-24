package com.cartsphere.order.service;

import com.cartsphere.order.client.ProductClient;
import com.cartsphere.order.dto.ApiResponse;
import com.cartsphere.order.dto.CreateOrderRequest;
import com.cartsphere.order.dto.OrderItemRequest;
import com.cartsphere.order.dto.OrderResponse;
import com.cartsphere.order.dto.ProductSummaryDto;
import com.cartsphere.order.dto.StockUpdateRequest;
import com.cartsphere.order.entity.Order;
import com.cartsphere.order.entity.OrderStatus;
import com.cartsphere.order.entity.PaymentStatus;
import com.cartsphere.order.exception.InsufficientStockException;
import com.cartsphere.order.repository.OrderRepository;
import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProductClient productClient;

    @Mock
    private CouponService couponService;

    @InjectMocks
    private OrderService orderService;

    @Test
    void placeOrder_calculatesServerSideTotalAndSaves() {
        ProductSummaryDto p1 = new ProductSummaryDto(1L, "Headphones", new BigDecimal("149.99"), 10, "Audio", true);
        ProductSummaryDto p2 = new ProductSummaryDto(2L, "Keyboard", new BigDecimal("100.00"), 8, "Electronics", true);

        when(productClient.getProduct(1L)).thenReturn(ApiResponse.ok("ok", p1));
        when(productClient.getProduct(2L)).thenReturn(ApiResponse.ok("ok", p2));
        when(productClient.reserveStock(eq(1L), any(StockUpdateRequest.class))).thenReturn(ApiResponse.ok("ok", p1));
        when(productClient.reserveStock(eq(2L), any(StockUpdateRequest.class))).thenReturn(ApiResponse.ok("ok", p2));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(42L);
            return o;
        });

        CreateOrderRequest request = new CreateOrderRequest(
                List.of(new OrderItemRequest(1L, 2), new OrderItemRequest(2L, 1)),
                "221B Baker St",
                "9876543210"
        );

        OrderResponse response = orderService.placeOrder(7L, request);

        assertThat(response.id()).isEqualTo(42L);
        assertThat(response.userId()).isEqualTo(7L);
        assertThat(response.totalAmount()).isEqualByComparingTo("399.98");
        assertThat(response.status()).isEqualTo(OrderStatus.PENDING);
        assertThat(response.paymentStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(response.items()).hasSize(2);
        verify(productClient, never()).releaseStock(any(), any());
    }

    @Test
    void placeOrder_compensatesPreviouslyReservedStockWhenLaterItemFails() {
        ProductSummaryDto p1 = new ProductSummaryDto(1L, "Headphones", new BigDecimal("149.99"), 10, "Audio", true);
        ProductSummaryDto p2 = new ProductSummaryDto(2L, "Monitor", new BigDecimal("389.00"), 1, "Electronics", true);

        Request dummyReq = Request.create(Request.HttpMethod.POST, "/internal/products/2/reserve", Map.of(), null, StandardCharsets.UTF_8, new RequestTemplate());
        FeignException.Conflict conflict = new FeignException.Conflict("Out of stock", dummyReq, null, Map.of());

        when(productClient.getProduct(1L)).thenReturn(ApiResponse.ok("ok", p1));
        when(productClient.getProduct(2L)).thenReturn(ApiResponse.ok("ok", p2));
        when(productClient.reserveStock(eq(1L), any(StockUpdateRequest.class))).thenReturn(ApiResponse.ok("ok", p1));
        when(productClient.reserveStock(eq(2L), any(StockUpdateRequest.class))).thenThrow(conflict);

        CreateOrderRequest request = new CreateOrderRequest(
                List.of(new OrderItemRequest(1L, 2), new OrderItemRequest(2L, 5)),
                "221B Baker St",
                "9876543210"
        );

        assertThatThrownBy(() -> orderService.placeOrder(7L, request))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("Monitor");

        verify(productClient).releaseStock(eq(1L), eq(new StockUpdateRequest(2)));
        verify(orderRepository, never()).save(any());
    }
}
