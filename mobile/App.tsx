import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider, useCart } from './src/context/CartContext';
import type { Order, Payment, Product } from './src/types';
import { COLORS, RADIUS } from './src/theme';
import { CatalogScreen } from './src/screens/CatalogScreen';
import { ProductDetailScreen } from './src/screens/ProductDetailScreen';
import { CartScreen } from './src/screens/CartScreen';
import { CheckoutScreen } from './src/screens/CheckoutScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { AdminScreen } from './src/screens/AdminScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { PrimaryButton, StatusPill } from './src/components/UI';
import { formatCurrency } from './src/api';

type TabKey = 'catalog' | 'cart' | 'orders' | 'admin' | 'profile';

const AppShell: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const { totalItems } = useCart();

  const [tab, setTab] = useState<TabKey>('catalog');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [confirmation, setConfirmation] = useState<{ order: Order; payment: Payment } | null>(null);

  const openCheckout = () => {
    if (!isAuthenticated) {
      setShowAuth(true);
      return;
    }
    setShowCheckout(true);
  };

  if (showAuth) {
    return (
      <SafeAreaView style={styles.safe}>
        <AuthScreen
          initialMode="register"
          onCancel={() => setShowAuth(false)}
          onSuccess={() => setShowAuth(false)}
        />
      </SafeAreaView>
    );
  }

  if (confirmation) {
    const ok = confirmation.payment.status === 'SUCCESS';
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.confirmWrap}>
          <View style={styles.confirmCard}>
            <Ionicons
              name={ok ? 'checkmark-circle' : 'close-circle'}
              size={64}
              color={ok ? COLORS.success : COLORS.danger}
            />
            <Text style={styles.confirmTitle}>
              {ok ? 'Order Confirmed!' : 'Payment Declined'}
            </Text>
            <Text style={styles.confirmSub}>
              {ok
                ? 'Your simulated payment succeeded and order is confirmed.'
                : confirmation.payment.failureReason || 'Simulated decline selected.'}
            </Text>
            <View style={styles.confirmBox}>
              <Text style={styles.confirmMeta}>Order: {confirmation.order.orderNumber}</Text>
              <Text style={styles.confirmMeta}>
                Total: {formatCurrency(confirmation.order.totalAmount)}
              </Text>
              <Text style={styles.confirmMeta}>Ref: {confirmation.payment.paymentReference}</Text>
              <View style={{ marginTop: 6 }}>
                <StatusPill status={confirmation.payment.status} />
              </View>
            </View>
            <View style={{ width: '100%', gap: 10 }}>
              <PrimaryButton
                label="View My Orders"
                onPress={() => {
                  setConfirmation(null);
                  setShowCheckout(false);
                  setTab('orders');
                }}
              />
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (showCheckout) {
    return (
      <SafeAreaView style={styles.safe}>
        <CheckoutScreen
          onBack={() => setShowCheckout(false)}
          onComplete={(order, payment) => {
            setShowCheckout(false);
            setConfirmation({ order, payment });
          }}
        />
      </SafeAreaView>
    );
  }

  if (selectedProduct) {
    return (
      <SafeAreaView style={styles.safe}>
        <ProductDetailScreen
          product={selectedProduct}
          onBack={() => setSelectedProduct(null)}
          onGoToCart={() => {
            setSelectedProduct(null);
            setTab('cart');
          }}
        />
      </SafeAreaView>
    );
  }

  const tabs: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'catalog', label: 'Shop', icon: 'storefront-outline' },
    { key: 'cart', label: 'Cart', icon: 'cart-outline' },
    { key: 'orders', label: 'Orders', icon: 'receipt-outline' },
    ...(isAdmin ? [{ key: 'admin' as TabKey, label: 'Admin', icon: 'shield-checkmark-outline' as const }] : []),
    { key: 'profile', label: 'Account', icon: 'person-outline' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={{ flex: 1 }}>
        {tab === 'catalog' ? (
          <CatalogScreen onSelectProduct={setSelectedProduct} />
        ) : tab === 'cart' ? (
          <CartScreen onCheckout={openCheckout} onBrowse={() => setTab('catalog')} />
        ) : tab === 'orders' ? (
          <OrdersScreen onRequireAuth={() => setShowAuth(true)} />
        ) : tab === 'admin' && isAdmin ? (
          <AdminScreen />
        ) : (
          <ProfileScreen onRequireAuth={() => setShowAuth(true)} />
        )}
      </View>

      <View style={styles.tabBar}>
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={styles.tabItem}
              activeOpacity={0.8}
            >
              <View style={{ position: 'relative' }}>
                <Ionicons
                  name={t.icon}
                  size={22}
                  color={active ? COLORS.gold : COLORS.muted}
                />
                {t.key === 'cart' && totalItems > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{totalItems}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.tabLabel, active && { color: COLORS.gold, fontWeight: '700' }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <StatusBar style="light" />
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.obsidian },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.charcoal,
    paddingVertical: 8,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  badge: {
    position: 'absolute',
    right: -8,
    top: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 10, fontWeight: '800', color: COLORS.goldInk },
  confirmWrap: { flex: 1, justifyContent: 'center', padding: 20 },
  confirmCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  confirmTitle: { fontSize: 24, fontWeight: '800', color: COLORS.white },
  confirmSub: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
  confirmBox: {
    width: '100%',
    backgroundColor: COLORS.charcoal,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 4,
  },
  confirmMeta: { fontSize: 13, color: COLORS.text, fontWeight: '600' },
});
