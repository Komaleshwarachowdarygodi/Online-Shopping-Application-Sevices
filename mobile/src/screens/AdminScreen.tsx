import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest, formatCurrency, formatDate } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Order, OrderStatus, Payment, Product, Role, User } from '../types';
import { COLORS, RADIUS } from '../theme';
import { BrandHeader, PrimaryButton, StatusPill } from '../components/UI';

type AdminTab = 'overview' | 'products' | 'orders' | 'payments' | 'users';
const ORDER_NEXT: Record<OrderStatus, OrderStatus | null> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PROCESSING',
  PROCESSING: 'SHIPPED',
  SHIPPED: 'DELIVERED',
  DELIVERED: null,
  CANCELLED: null,
};

export const AdminScreen: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [section, setSection] = useState<AdminTab>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState('Electronics');
  const [pPrice, setPPrice] = useState('');
  const [pQty, setPQty] = useState('10');
  const [pDesc, setPDesc] = useState('');
  const [pImg, setPImg] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [p, o, pay, u] = await Promise.all([
        apiRequest<Product[]>('/api/products', { auth: false }),
        apiRequest<Order[]>('/api/orders'),
        apiRequest<Payment[]>('/api/payments'),
        apiRequest<User[]>('/api/users'),
      ]);
      setProducts(p.data);
      setOrders(o.data);
      setPayments(pay.data);
      setUsers(u.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const revenue = payments
    .filter((p) => p.status === 'SUCCESS')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const lowStock = products.filter((p) => p.quantity <= 5).length;

  const handleCreateProduct = async () => {
    if (!pName.trim() || !pPrice.trim()) {
      Alert.alert('Missing fields', 'Enter a product name and price.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/api/products', {
        method: 'POST',
        body: {
          name: pName.trim(),
          category: pCat.trim() || 'General',
          price: Number(pPrice),
          quantity: Number(pQty || 0),
          description: pDesc.trim(),
          imageUrl: pImg.trim() || null,
        },
      });
      setShowAdd(false);
      setPName('');
      setPPrice('');
      setPQty('10');
      setPDesc('');
      setPImg('');
      await loadAll(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not create product');
    } finally {
      setSaving(false);
    }
  };

  const handleRestock = async (p: Product) => {
    try {
      await apiRequest(`/api/products/${p.id}/stock`, {
        method: 'PATCH',
        body: { quantity: p.quantity + 10 },
      });
      await loadAll(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Stock update failed');
    }
  };

  const handleDeleteProduct = (p: Product) => {
    Alert.alert('Delete Product', `Remove "${p.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/api/products/${p.id}`, { method: 'DELETE' });
            await loadAll(true);
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Delete failed');
          }
        },
      },
    ]);
  };

  const handleAdvanceOrder = async (order: Order, nextStatus: OrderStatus) => {
    try {
      await apiRequest(`/api/orders/${order.id}/status`, {
        method: 'PUT',
        body: { status: nextStatus },
      });
      await loadAll(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const handleRefund = (pay: Payment) => {
    Alert.alert('Refund Payment', `Refund ${pay.paymentReference} (${formatCurrency(pay.amount)})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Refund',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/api/payments/${pay.id}/refund`, { method: 'POST' });
            await loadAll(true);
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Refund failed');
          }
        },
      },
    ]);
  };

  const handleToggleRole = async (u: User) => {
    if (currentUser && u.id === currentUser.id) return;
    const nextRole: Role = u.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN';
    try {
      await apiRequest(`/api/users/${u.id}/role`, {
        method: 'PUT',
        body: { role: nextRole },
      });
      await loadAll(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Role update failed');
    }
  };

  const pills: { key: AdminTab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'products', label: `Products (${products.length})` },
    { key: 'orders', label: `Orders (${orders.length})` },
    { key: 'payments', label: `Payments (${payments.length})` },
    { key: 'users', label: `Users (${users.length})` },
  ];

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <BrandHeader subtitle="Admin Console" />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.pillRow}
      >
        {pills.map((p) => {
          const active = section === p.key;
          return (
            <TouchableOpacity
              key={p.key}
              onPress={() => setSection(p.key)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{p.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.gold} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={{ color: COLORS.danger, textAlign: 'center' }}>{error}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void loadAll(true)} tintColor={COLORS.gold} />
          }
        >
          {section === 'overview' && (
            <>
              <View style={styles.kpiGrid}>
                {[
                  { label: 'Revenue', value: formatCurrency(revenue), color: COLORS.gold },
                  { label: 'Orders', value: String(orders.length), color: COLORS.white },
                  { label: 'Products', value: String(products.length), color: COLORS.success },
                  { label: 'Users', value: String(users.length), color: COLORS.white },
                ].map((k) => (
                  <View key={k.label} style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>{k.label}</Text>
                    <Text style={[styles.kpiValue, { color: k.color }]}>{k.value}</Text>
                  </View>
                ))}
              </View>
              {lowStock > 0 && (
                <View style={styles.warnCard}>
                  <Ionicons name="warning-outline" size={18} color={COLORS.warning} />
                  <Text style={styles.warnText}>{lowStock} product(s) have 5 or fewer units left.</Text>
                </View>
              )}
              <Text style={styles.subHeading}>Recent Orders</Text>
              {orders.slice(0, 5).map((o) => (
                <View key={o.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.title}>{o.orderNumber}</Text>
                    <Text style={styles.gold}>{formatCurrency(o.totalAmount)}</Text>
                  </View>
                  <View style={styles.statusRow}>
                    <StatusPill status={o.status} />
                    <StatusPill status={o.paymentStatus} />
                  </View>
                </View>
              ))}
            </>
          )}

          {section === 'products' && (
            <>
              <PrimaryButton label="Add New Product" icon="add" onPress={() => setShowAdd(true)} />
              {products.map((p) => (
                <View key={p.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.title, { flex: 1 }]} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.gold}>{formatCurrency(p.price)}</Text>
                  </View>
                  <Text style={styles.meta}>{p.category} · {p.quantity} units</Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity onPress={() => void handleRestock(p)} style={styles.smallBtn}>
                      <Text style={styles.smallBtnText}>+10 Stock</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteProduct(p)} style={[styles.smallBtn, styles.dangerBtn]}>
                      <Text style={[styles.smallBtnText, { color: COLORS.danger }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </>
          )}

          {section === 'orders' &&
            orders.map((o) => {
              const next = ORDER_NEXT[o.status];
              return (
                <View key={o.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.title}>{o.orderNumber}</Text>
                    <Text style={styles.gold}>{formatCurrency(o.totalAmount)}</Text>
                  </View>
                  <Text style={styles.meta}>User #{o.userId} · {formatDate(o.createdAt)}</Text>
                  <View style={styles.statusRow}>
                    <StatusPill status={o.status} />
                    <StatusPill status={o.paymentStatus} />
                  </View>
                  {next && (
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        onPress={() => void handleAdvanceOrder(o, next)}
                        style={styles.smallBtn}
                      >
                        <Text style={styles.smallBtnText}>Mark {next}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}

          {section === 'payments' &&
            payments.map((pay) => (
              <View key={pay.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.mono}>{pay.paymentReference}</Text>
                  <Text style={styles.gold}>{formatCurrency(pay.amount)}</Text>
                </View>
                <Text style={styles.meta}>Order #{pay.orderId} · {pay.paymentMethod}</Text>
                <View style={styles.rowBetween}>
                  <StatusPill status={pay.status} />
                  {pay.status === 'SUCCESS' && (
                    <TouchableOpacity onPress={() => handleRefund(pay)} style={styles.smallBtn}>
                      <Text style={styles.smallBtnText}>Refund</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}

          {section === 'users' &&
            users.map((u) => (
              <View key={u.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{u.fullName}</Text>
                    <Text style={styles.meta}>{u.email}</Text>
                  </View>
                  <View style={styles.roleBadge}>
                    <Text style={styles.roleText}>{u.role}</Text>
                  </View>
                </View>
                {currentUser && u.id !== currentUser.id && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity onPress={() => void handleToggleRole(u)} style={styles.smallBtn}>
                      <Text style={styles.smallBtnText}>
                        Switch to {u.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
        </ScrollView>
      )}

      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Product</Text>
            <TextInput style={styles.input} value={pName} onChangeText={setPName} placeholder="Product name" placeholderTextColor={COLORS.muted} />
            <TextInput style={styles.input} value={pCat} onChangeText={setPCat} placeholder="Category" placeholderTextColor={COLORS.muted} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput style={[styles.input, { flex: 1 }]} value={pPrice} onChangeText={setPPrice} placeholder="Price" keyboardType="decimal-pad" placeholderTextColor={COLORS.muted} />
              <TextInput style={[styles.input, { flex: 1 }]} value={pQty} onChangeText={setPQty} placeholder="Qty" keyboardType="number-pad" placeholderTextColor={COLORS.muted} />
            </View>
            <TextInput style={styles.input} value={pImg} onChangeText={setPImg} placeholder="Image URL (optional)" autoCapitalize="none" placeholderTextColor={COLORS.muted} />
            <TextInput style={[styles.input, { minHeight: 60 }]} value={pDesc} onChangeText={setPDesc} placeholder="Description" multiline placeholderTextColor={COLORS.muted} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <TouchableOpacity onPress={() => setShowAdd(false)} style={[styles.smallBtn, { flex: 1, alignItems: 'center', paddingVertical: 12 }]}>
                <Text style={styles.smallBtnText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <PrimaryButton label={saving ? 'Saving...' : 'Create'} disabled={saving} onPress={() => void handleCreateProduct()} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.obsidian },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
  pillRow: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  pill: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pillActive: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  pillText: { fontSize: 12, fontWeight: '700', color: '#CBD5E1' },
  pillTextActive: { color: COLORS.goldInk },
  content: { paddingHorizontal: 16, paddingBottom: 28, gap: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
  },
  kpiLabel: { fontSize: 11, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase' },
  kpiValue: { fontSize: 24, fontWeight: '800', marginTop: 4 },
  warnCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    padding: 12,
  },
  warnText: { fontSize: 12, fontWeight: '600', color: COLORS.warning, flex: 1 },
  subHeading: { fontSize: 15, fontWeight: '800', color: COLORS.white, marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.white },
  mono: { fontSize: 12, fontWeight: '700', color: COLORS.white },
  gold: { fontSize: 15, fontWeight: '800', color: COLORS.gold },
  meta: { fontSize: 12, color: COLORS.muted },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  smallBtn: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  dangerBtn: { borderColor: COLORS.dangerBorder, backgroundColor: COLORS.dangerBg },
  smallBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  roleBadge: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(245,213,30,0.45)',
    backgroundColor: 'rgba(245,213,30,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  roleText: { fontSize: 10, fontWeight: '800', color: COLORS.gold },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    gap: 10,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: COLORS.white, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.white,
  },
});
