import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiRequest, formatCurrency } from '../api';
import type { Order, Payment, PaymentMethod, PaymentStatus } from '../types';
import { COLORS, RADIUS } from '../theme';
import { PrimaryButton } from '../components/UI';

interface CheckoutScreenProps {
  onBack: () => void;
  onComplete: (order: Order, payment: Payment) => void;
}

const METHODS: { id: PaymentMethod; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'UPI', label: 'UPI Instant', icon: 'phone-portrait-outline' },
  { id: 'CARD', label: 'Card (Demo)', icon: 'card-outline' },
  { id: 'NET_BANKING', label: 'Net Banking', icon: 'business-outline' },
  { id: 'COD', label: 'Cash on Delivery', icon: 'cash-outline' },
];

export const CheckoutScreen: React.FC<CheckoutScreenProps> = ({ onBack, onComplete }) => {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const [address, setAddress] = useState(user?.address || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [outcome, setOutcome] = useState<PaymentStatus>('SUCCESS');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!address.trim() || !phone.trim()) {
      setError('Please enter your delivery address and phone number.');
      return;
    }
    setSubmitting(true);
    try {
      const orderRes = await apiRequest<Order>('/api/orders', {
        method: 'POST',
        body: {
          items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
          shippingAddress: address.trim(),
          shippingPhone: phone.trim(),
        },
      });
      const order = orderRes.data;
      const payRes = await apiRequest<Payment>('/api/payments', {
        method: 'POST',
        body: {
          orderId: order.id,
          paymentMethod: method,
          simulateOutcome: method === 'COD' ? 'SUCCESS' : outcome,
        },
      });
      clearCart();
      onComplete(order, payRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.obsidian }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={COLORS.text} />
          <Text style={styles.backText}>Cart</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>Checkout</Text>
        <View style={{ width: 52 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Shipping Details</Text>
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          <Text style={styles.label}>Delivery Address</Text>
          <TextInput
            style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
            value={address}
            onChangeText={setAddress}
            multiline
            placeholder="House no., Street, City, PIN Code"
            placeholderTextColor={COLORS.muted}
          />
          <Text style={[styles.label, { marginTop: 12 }]}>Contact Phone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+91 9876543210"
            placeholderTextColor={COLORS.muted}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Simulated Payment Method</Text>
          <View style={styles.warnBox}>
            <Ionicons name="shield-outline" size={16} color={COLORS.warning} />
            <Text style={styles.warnText}>
              Demo mode only — never enter real card numbers or CVVs.
            </Text>
          </View>
          <View style={styles.methodGrid}>
            {METHODS.map((m) => {
              const active = method === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => setMethod(m.id)}
                  style={[styles.methodTile, active && styles.methodActive]}
                >
                  <Ionicons name={m.icon} size={20} color={active ? COLORS.gold : COLORS.muted} />
                  <Text style={[styles.methodLabel, active && { color: COLORS.white }]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {method !== 'COD' ? (
            <View style={styles.simRow}>
              <TouchableOpacity
                onPress={() => setOutcome('SUCCESS')}
                style={[styles.simBtn, outcome === 'SUCCESS' && styles.simGood]}
              >
                <Text style={[styles.simText, outcome === 'SUCCESS' && { color: COLORS.success }]}>
                  Simulate Success
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setOutcome('FAILED')}
                style={[styles.simBtn, outcome === 'FAILED' && styles.simBad]}
              >
                <Text style={[styles.simText, outcome === 'FAILED' && { color: COLORS.danger }]}>
                  Simulate Decline
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>{items.length} line item(s)</Text>
            <Text style={styles.sumTotal}>{formatCurrency(subtotal)}</Text>
          </View>
          <View style={{ marginTop: 14 }}>
            <PrimaryButton
              label={
                submitting
                  ? 'Placing order...'
                  : `Place Order & Pay ${formatCurrency(subtotal)}`
              }
              onPress={() => void handleSubmit()}
              disabled={submitting}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center' },
  backText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  topTitle: { fontSize: 17, fontWeight: '800', color: COLORS.white },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.white, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', color: '#CBD5E1', marginBottom: 6 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.white,
  },
  warnBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 12,
  },
  warnText: { flex: 1, fontSize: 11, color: COLORS.warning },
  methodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  methodTile: {
    width: '48%',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    padding: 13,
    gap: 6,
  },
  methodActive: { borderColor: COLORS.gold, backgroundColor: 'rgba(245,213,30,0.1)' },
  methodLabel: { fontSize: 12, fontWeight: '700', color: '#CBD5E1' },
  simRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  simBtn: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.charcoal,
    paddingVertical: 10,
    alignItems: 'center',
  },
  simGood: { borderColor: COLORS.successBorder, backgroundColor: COLORS.successBg },
  simBad: { borderColor: COLORS.dangerBorder, backgroundColor: COLORS.dangerBg },
  simText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sumLabel: { fontSize: 14, color: COLORS.muted },
  sumTotal: { fontSize: 22, fontWeight: '800', color: COLORS.gold },
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { fontSize: 12, color: COLORS.danger, fontWeight: '600' },
});
