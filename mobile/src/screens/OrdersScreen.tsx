import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatCurrency, formatDate } from '../api';
import type { Order } from '../types';
import { COLORS, RADIUS } from '../theme';
import { PrimaryButton, SecondaryButton, StatusPill } from '../components/UI';

interface OrdersScreenProps {
  onRequireAuth: () => void;
}

export const OrdersScreen: React.FC<OrdersScreenProps> = ({ onRequireAuth }) => {
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async (isRefresh = false) => {
    if (!isAuthenticated) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<Order[]>('/api/orders/my');
      setOrders(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadOrders(false);
  }, [loadOrders]);

  const handleCancel = (order: Order) => {
    Alert.alert(
      'Cancel Order',
      `Cancel ${order.orderNumber} and restore reserved inventory?`,
      [
        { text: 'Keep Order', style: 'cancel' },
        {
          text: 'Cancel Order',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiRequest<Order>(`/api/orders/${order.id}/cancel`, { method: 'POST' });
              await loadOrders(true);
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Could not cancel order');
            }
          },
        },
      ]
    );
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.center}>
        <Ionicons name="receipt-outline" size={46} color={COLORS.gold} />
        <Text style={styles.emptyTitle}>Track your orders</Text>
        <Text style={styles.emptySub}>Sign in to view live order statuses and receipts.</Text>
        <View style={{ width: '100%', marginTop: 8 }}>
          <PrimaryButton label="Sign In / Create Account" onPress={onRequireAuth} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>My Orders</Text>
        <Text style={styles.sub}>Live order history from Order Service</Text>
      </View>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.gold} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={{ color: COLORS.danger, textAlign: 'center' }}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => String(o.id)}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadOrders(true)}
              tintColor={COLORS.gold}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptySub}>No orders yet. Your purchases will show up here.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.orderNum}>{item.orderNumber}</Text>
                <Text style={styles.amount}>{formatCurrency(item.totalAmount)}</Text>
              </View>
              <View style={styles.pills}>
                <StatusPill status={item.status} />
                <StatusPill status={item.paymentStatus} />
              </View>
              <Text style={styles.meta}>
                {formatDate(item.createdAt)} · {item.items.length} item(s)
              </Text>
              {item.items.map((line) => (
                <Text key={line.id} style={styles.itemLine}>
                  {line.quantity}× {line.productName} ({formatCurrency(line.lineTotal)})
                </Text>
              ))}
              {item.status === 'PENDING' || item.status === 'CONFIRMED' ? (
                <View style={{ marginTop: 10 }}>
                  <SecondaryButton
                    label="Cancel Order & Restore Stock"
                    danger
                    onPress={() => handleCancel(item)}
                  />
                </View>
              ) : null}
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.obsidian },
  header: { padding: 16, paddingBottom: 12 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.white },
  sub: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 6,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNum: { fontSize: 16, fontWeight: '800', color: COLORS.white },
  amount: { fontSize: 17, fontWeight: '800', color: COLORS.gold },
  pills: { flexDirection: 'row', gap: 8, marginTop: 2 },
  meta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  itemLine: { fontSize: 12, color: '#CBD5E1' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10 },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: COLORS.white },
  emptySub: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
});
