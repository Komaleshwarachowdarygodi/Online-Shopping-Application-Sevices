import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDate, getApiBaseUrl, setApiBaseUrl } from '../api';
import type { Product } from '../types';
import { COLORS, RADIUS } from '../theme';
import { PrimaryButton, SecondaryButton } from '../components/UI';

interface ProfileScreenProps {
  onRequireAuth: () => void;
}

const ServerConnectionCard: React.FC = () => {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    void getApiBaseUrl().then(setUrl);
  }, []);

  const handleSaveAndTest = async (override?: string) => {
    const target = override ?? url;
    setStatus(null);
    setTesting(true);
    try {
      const saved = await setApiBaseUrl(target);
      setUrl(saved);
      const res = await apiRequest<Product[]>('/api/products', { auth: false });
      setStatus({ ok: true, msg: `Connected — ${res.data.length} products live.` });
    } catch (err) {
      setStatus({ ok: false, msg: err instanceof Error ? err.message : 'Connection failed' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <View style={styles.cardLeft}>
      <Text style={styles.sectionTitle}>Server Connection</Text>
      <Text style={styles.helper}>
        Switch gateway URL anytime without reinstalling the APK.
      </Text>
      <TextInput
        style={styles.input}
        value={url}
        onChangeText={setUrl}
        placeholder="http://10.2.12.222:8080"
        placeholderTextColor={COLORS.muted}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <View style={styles.presetRow}>
        <TouchableOpacity
          style={styles.presetChip}
          onPress={() => void handleSaveAndTest('http://10.2.12.222:8080')}
        >
          <Text style={styles.presetText}>Wi-Fi</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.presetChip}
          onPress={() => void handleSaveAndTest('http://localhost:8080')}
        >
          <Text style={styles.presetText}>USB (adb)</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.presetChip}
          onPress={() => void handleSaveAndTest('http://10.0.2.2:8080')}
        >
          <Text style={styles.presetText}>Emulator</Text>
        </TouchableOpacity>
      </View>
      <View style={{ marginTop: 10 }}>
        <SecondaryButton
          label={testing ? 'Testing...' : 'Save & Test Connection'}
          disabled={testing}
          onPress={() => void handleSaveAndTest()}
        />
      </View>
      {status ? (
        <Text
          style={[
            styles.statusMsg,
            { color: status.ok ? COLORS.success : COLORS.danger },
          ]}
        >
          {status.msg}
        </Text>
      ) : null}
    </View>
  );
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onRequireAuth }) => {
  const { user, isAuthenticated, logout } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: COLORS.obsidian }}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
      >
        <View style={styles.guestCard}>
          <Ionicons name="person-circle-outline" size={64} color={COLORS.gold} />
          <Text style={styles.title}>Your CartSphere Account</Text>
          <Text style={styles.sub}>
            Sign in or create an account to sync orders across web &amp; mobile.
          </Text>
          <View style={{ width: '100%', marginTop: 10 }}>
            <PrimaryButton label="Sign In / Sign Up" onPress={onRequireAuth} />
          </View>
        </View>
        <ServerConnectionCard />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.obsidian }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
    >
      <Text style={styles.heading}>Account</Text>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={28} color={COLORS.gold} />
        </View>
        <Text style={styles.name}>{user.fullName}</Text>
        <Text style={styles.email}>{user.email}</Text>
        <View style={styles.rolePill}>
          <Text style={styles.roleText}>{user.role}</Text>
        </View>
      </View>

      <View style={styles.cardLeft}>
        <Text style={styles.rowLabel}>Phone</Text>
        <Text style={styles.rowValue}>{user.phone || 'Not added'}</Text>
        <Text style={[styles.rowLabel, { marginTop: 12 }]}>Address</Text>
        <Text style={styles.rowValue}>{user.address || 'Not saved yet'}</Text>
        <Text style={[styles.rowLabel, { marginTop: 12 }]}>Member Since</Text>
        <Text style={styles.rowValue}>{formatDate(user.createdAt)}</Text>
      </View>

      <ServerConnectionCard />

      <SecondaryButton label="Sign Out" danger onPress={() => void logout()} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  heading: { fontSize: 26, fontWeight: '800', color: COLORS.white },
  guestCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  cardLeft: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.white },
  helper: { fontSize: 12, color: COLORS.muted, marginTop: 2, marginBottom: 10 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    color: COLORS.white,
  },
  presetRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  presetChip: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  presetText: { fontSize: 11, fontWeight: '700', color: COLORS.gold },
  statusMsg: { fontSize: 12, fontWeight: '600', marginTop: 10 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: 'rgba(245,213,30,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.white },
  email: { fontSize: 13, color: COLORS.muted },
  rolePill: {
    marginTop: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(245,213,30,0.45)',
    backgroundColor: 'rgba(245,213,30,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  roleText: { fontSize: 11, fontWeight: '800', color: COLORS.gold },
  rowLabel: { fontSize: 11, fontWeight: '700', color: COLORS.subtle, textTransform: 'uppercase' },
  rowValue: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginTop: 2 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.white },
  sub: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
});
