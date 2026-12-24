import React from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../api';
import { COLORS, RADIUS } from '../theme';
import { PrimaryButton } from '../components/UI';

interface CartScreenProps {
  onCheckout: () => void;
  onBrowse: () => void;
}

export const CartScreen: React.FC<CartScreenProps> = ({ onCheckout, onBrowse }) => {
  const { items, subtotal, totalItems, updateQuantity, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <View style={styles.emptyIcon}>
          <Ionicons name="bag-outline" size={34} color={COLORS.gold} />
        </View>
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <Text style={styles.emptySub}>Add products from the catalog to get started.</Text>
        <View style={{ width: '100%', marginTop: 8 }}>
          <PrimaryButton label="Browse Catalog" icon="arrow-forward" onPress={onBrowse} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Shopping Cart</Text>
        <Text style={styles.sub}>{totalItems} item{totalItems === 1 ? '' : 's'}</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => String(i.product.id)}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 16 }}
        renderItem={({ item: { product, quantity } }) => (
          <View style={styles.row}>
            {product.imageUrl ? (
              <Image source={{ uri: product.imageUrl }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbFallback]}>
                <Ionicons name="cube-outline" size={24} color={COLORS.subtle} />
              </View>
            )}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.name} numberOfLines={1}>
                {product.name}
              </Text>
              <Text style={styles.unit}>{formatCurrency(product.price)} each</Text>
              <View style={styles.controls}>
                <View style={styles.qtyPill}>
                  <TouchableOpacity
                    onPress={() => updateQuantity(product.id, quantity - 1)}
                    style={styles.qtyBtn}
                  >
                    <Ionicons name="remove" size={14} color={COLORS.text} />
                  </TouchableOpacity>
                  <Text style={styles.qtyText}>{quantity}</Text>
                  <TouchableOpacity
                    onPress={() => updateQuantity(product.id, quantity + 1)}
                    style={styles.qtyBtn}
                  >
                    <Ionicons name="add" size={14} color={COLORS.text} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.lineTotal}>{formatCurrency(product.price * quantity)}</Text>
                <TouchableOpacity onPress={() => removeItem(product.id)}>
                  <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Estimated Total</Text>
          <Text style={styles.totalValue}>{formatCurrency(subtotal)}</Text>
        </View>
        <PrimaryButton label="Proceed to Checkout" icon="arrow-forward" onPress={onCheckout} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.obsidian },
  header: { padding: 16, paddingBottom: 12 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.white },
  sub: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  row: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  thumb: { width: 78, height: 78, borderRadius: RADIUS.md, backgroundColor: COLORS.surfaceElevated },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.white },
  unit: { fontSize: 12, color: COLORS.gold, fontWeight: '600' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  qtyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 2,
  },
  qtyBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  qtyText: { width: 24, textAlign: 'center', fontSize: 13, fontWeight: '800', color: COLORS.white },
  lineTotal: { fontSize: 15, fontWeight: '800', color: COLORS.white },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.charcoal,
    padding: 16,
    gap: 12,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 14, color: COLORS.muted, fontWeight: '600' },
  totalValue: { fontSize: 22, fontWeight: '800', color: COLORS.gold },
  empty: {
    flex: 1,
    backgroundColor: COLORS.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 10,
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: COLORS.white },
  emptySub: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
});
