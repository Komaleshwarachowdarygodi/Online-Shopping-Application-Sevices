import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest, formatCurrency } from '../api';
import type { Product } from '../types';
import { useCart } from '../context/CartContext';
import { COLORS, RADIUS } from '../theme';
import { BrandHeader } from '../components/UI';

interface CatalogScreenProps {
  onSelectProduct: (product: Product) => void;
}

export const CatalogScreen: React.FC<CatalogScreenProps> = ({ onSelectProduct }) => {
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<number | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (selectedCategory) qs.set('category', selectedCategory);
      qs.set('sortBy', 'createdAt');
      qs.set('sortDir', 'desc');

      const [prodRes, catRes] = await Promise.all([
        apiRequest<Product[]>(`/api/products?${qs.toString()}`, { auth: false }),
        apiRequest<string[]>('/api/products/categories', { auth: false }),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, selectedCategory]);

  useEffect(() => {
    const t = setTimeout(() => void loadData(false), 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleAdd = (product: Product) => {
    addItem(product, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId((cur) => (cur === product.id ? null : cur)), 1100);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <BrandHeader subtitle="Live catalog via API Gateway" />
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.muted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search products..."
          placeholderTextColor={COLORS.muted}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')} style={styles.clearBtn}>
            <Ionicons name="close-circle" size={18} color={COLORS.muted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        style={{ flexGrow: 0 }}
      >
        {['', ...categories].map((cat) => {
          const active = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat || '__all__'}
              onPress={() => setSelectedCategory(cat)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {cat || 'All'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.gold} />
          <Text style={styles.mutedText}>Loading live catalog...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorCard}>
          <Ionicons name="cloud-offline-outline" size={32} color={COLORS.danger} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => void loadData(false)} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadData(true)}
              tintColor={COLORS.gold}
            />
          }
          ListHeaderComponent={
            <Text style={styles.countText}>
              Showing <Text style={{ color: COLORS.white, fontWeight: '700' }}>{products.length}</Text>{' '}
              product{products.length === 1 ? '' : 's'}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.mutedText}>No products match your filter.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => onSelectProduct(item)}
              style={styles.card}
            >
              <View style={styles.imageWrap}>
                {item.imageUrl ? (
                  <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
                ) : (
                  <View style={styles.imageFallback}>
                    <Ionicons name="cube-outline" size={36} color={COLORS.subtle} />
                  </View>
                )}
                <View style={styles.catBadge}>
                  <Text style={styles.catBadgeText}>{item.category}</Text>
                </View>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.cardDesc} numberOfLines={2}>
                  {item.description || 'Curated CartSphere essential.'}
                </Text>
                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.price}>{formatCurrency(item.price)}</Text>
                    <Text style={styles.stock}>
                      {item.inStock ? `${item.quantity} in stock` : 'Out of stock'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    disabled={!item.inStock}
                    onPress={() => handleAdd(item)}
                    style={[
                      styles.addBtn,
                      !item.inStock && { backgroundColor: COLORS.border },
                    ]}
                  >
                    <Ionicons
                      name={addedId === item.id ? 'checkmark' : 'cart-outline'}
                      size={16}
                      color={item.inStock ? COLORS.goldInk : COLORS.muted}
                    />
                    <Text
                      style={[
                        styles.addBtnText,
                        !item.inStock && { color: COLORS.muted },
                      ]}
                    >
                      {addedId === item.id ? 'Added' : 'Add'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.obsidian },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
  searchWrap: {
    marginHorizontal: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14, color: COLORS.white },
  clearBtn: { padding: 4 },
  chipRow: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  chip: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  chipText: { fontSize: 12, fontWeight: '700', color: '#CBD5E1' },
  chipTextActive: { color: COLORS.goldInk },
  listContent: { paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  countText: { fontSize: 12, color: COLORS.muted, marginBottom: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  imageWrap: { width: '100%', height: 190, backgroundColor: COLORS.surfaceElevated },
  image: { width: '100%', height: '100%' },
  imageFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  catBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(18,21,27,0.82)',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  catBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  cardBody: { padding: 14 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.white },
  cardDesc: { fontSize: 12, color: COLORS.muted, marginTop: 4, lineHeight: 17 },
  cardFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: { fontSize: 19, fontWeight: '800', color: COLORS.white },
  stock: { fontSize: 11, color: COLORS.muted },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.gold,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  addBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.goldInk },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32 },
  mutedText: { fontSize: 13, color: COLORS.muted },
  errorCard: {
    margin: 16,
    padding: 20,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerBg,
    alignItems: 'center',
    gap: 10,
  },
  errorText: { fontSize: 13, color: COLORS.danger, textAlign: 'center', lineHeight: 19 },
  retryBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  retryText: { fontSize: 13, fontWeight: '800', color: COLORS.goldInk },
});
