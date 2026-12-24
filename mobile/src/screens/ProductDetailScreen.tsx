import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Product } from '../types';
import { formatCurrency } from '../api';
import { useCart } from '../context/CartContext';
import { COLORS, RADIUS } from '../theme';
import { PrimaryButton, SecondaryButton } from '../components/UI';

interface ProductDetailProps {
  product: Product;
  onBack: () => void;
  onGoToCart: () => void;
}

export const ProductDetailScreen: React.FC<ProductDetailProps> = ({
  product,
  onBack,
  onGoToCart,
}) => {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={COLORS.text} />
          <Text style={styles.backText}>Catalog</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={styles.imageWrap}>
          {product.imageUrl ? (
            <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={styles.fallback}>
              <Ionicons name="cube-outline" size={56} color={COLORS.subtle} />
            </View>
          )}
        </View>

        <View style={styles.body}>
          <View style={styles.badgeRow}>
            <View style={styles.catBadge}>
              <Text style={styles.catBadgeText}>{product.category}</Text>
            </View>
            <View
              style={[
                styles.stockBadge,
                !product.inStock && {
                  backgroundColor: COLORS.dangerBg,
                  borderColor: COLORS.dangerBorder,
                },
              ]}
            >
              <Text
                style={[styles.stockText, !product.inStock && { color: COLORS.danger }]}
              >
                {product.inStock ? `${product.quantity} in stock` : 'Out of stock'}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.price}>{formatCurrency(product.price)}</Text>
          <Text style={styles.desc}>
            {product.description || 'Quality CartSphere curated essential.'}
          </Text>

          {product.inStock ? (
            <View style={styles.qtyRow}>
              <Text style={styles.qtyLabel}>QUANTITY</Text>
              <View style={styles.qtyBox}>
                <TouchableOpacity
                  onPress={() => setQty((q) => Math.max(1, q - 1))}
                  style={styles.qtyBtn}
                >
                  <Ionicons name="remove" size={18} color={COLORS.text} />
                </TouchableOpacity>
                <Text style={styles.qtyValue}>{qty}</Text>
                <TouchableOpacity
                  onPress={() => setQty((q) => Math.min(product.quantity, q + 1))}
                  style={styles.qtyBtn}
                >
                  <Ionicons name="add" size={18} color={COLORS.text} />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          <View style={styles.actions}>
            <PrimaryButton
              label={`Add ${qty} to Cart — ${formatCurrency(product.price * qty)}`}
              icon="cart"
              disabled={!product.inStock}
              onPress={() => {
                addItem(product, qty);
                onGoToCart();
              }}
            />
            <SecondaryButton label="Continue Browsing" onPress={onBack} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.obsidian },
  topBar: { paddingHorizontal: 14, paddingVertical: 10 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  backText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  imageWrap: { width: '100%', height: 280, backgroundColor: COLORS.surfaceElevated },
  image: { width: '100%', height: '100%' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 18, gap: 12 },
  badgeRow: { flexDirection: 'row', gap: 8 },
  catBadge: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(245,213,30,0.4)',
    backgroundColor: 'rgba(245,213,30,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  catBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.gold },
  stockBadge: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  stockText: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  title: { fontSize: 25, fontWeight: '800', color: COLORS.white, letterSpacing: -0.4 },
  price: { fontSize: 28, fontWeight: '800', color: COLORS.gold },
  desc: { fontSize: 14, color: '#CBD5E1', lineHeight: 21 },
  qtyRow: {
    marginTop: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyLabel: { fontSize: 12, fontWeight: '700', color: COLORS.muted, letterSpacing: 1 },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
  },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceElevated,
  },
  qtyValue: { width: 38, textAlign: 'center', fontSize: 15, fontWeight: '800', color: COLORS.white },
  actions: { marginTop: 10, gap: 10 },
});
