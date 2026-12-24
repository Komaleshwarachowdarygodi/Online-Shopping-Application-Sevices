import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../theme';
import type { OrderStatus, PaymentStatus } from '../types';

export const BrandHeader: React.FC<{ subtitle?: string }> = ({ subtitle }) => (
  <View style={styles.brandRow}>
    <View style={styles.logoBox}>
      <Ionicons name="bag-handle" size={20} color={COLORS.goldInk} />
    </View>
    <View>
      <Text style={styles.brandTitle}>
        Cart<Text style={{ color: COLORS.gold }}>Sphere</Text>
      </Text>
      {subtitle ? <Text style={styles.brandSub}>{subtitle}</Text> : null}
    </View>
  </View>
);

export const StatusPill: React.FC<{ status: OrderStatus | PaymentStatus }> = ({ status }) => {
  const isGood = status === 'SUCCESS' || status === 'DELIVERED' || status === 'CONFIRMED';
  const isBad = status === 'FAILED' || status === 'CANCELLED';
  const color = isGood ? COLORS.success : isBad ? COLORS.danger : COLORS.warning;
  const bg = isGood ? COLORS.successBg : isBad ? COLORS.dangerBg : COLORS.warningBg;
  const border = isGood ? COLORS.successBorder : isBad ? COLORS.dangerBorder : COLORS.warningBorder;
  return (
    <View style={[styles.pill, { backgroundColor: bg, borderColor: border }]}>
      <Text style={[styles.pillText, { color }]}>{status}</Text>
    </View>
  );
};

export const PrimaryButton: React.FC<{
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}> = ({ label, onPress, disabled, icon }) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    disabled={disabled}
    style={[styles.primaryBtn, disabled && { opacity: 0.5 }]}
  >
    {icon ? <Ionicons name={icon} size={18} color={COLORS.goldInk} /> : null}
    <Text style={styles.primaryBtnText}>{label}</Text>
  </TouchableOpacity>
);

export const SecondaryButton: React.FC<{
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}> = ({ label, onPress, disabled, danger }) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    disabled={disabled}
    style={[
      styles.secondaryBtn,
      danger && { borderColor: COLORS.dangerBorder, backgroundColor: COLORS.dangerBg },
      disabled && { opacity: 0.5 },
    ]}
  >
    <Text style={[styles.secondaryBtnText, danger && { color: COLORS.danger }]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 20, fontWeight: '800', color: COLORS.white, letterSpacing: -0.3 },
  brandSub: { fontSize: 11, color: COLORS.muted },
  pill: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  pillText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  primaryBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '800', color: COLORS.goldInk },
  secondaryBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
});
