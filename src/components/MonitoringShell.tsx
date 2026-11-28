import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { apiRequest } from '@/src/lib/api';

export function formatRupiah(value: number): string {
  return 'Rp ' + Math.round(value || 0).toLocaleString('id-ID');
}

export function useMonitoringData<T>(endpoint: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<T>(endpoint);
      setData(res);
    } catch (e) {
      Alert.alert('Gagal Memuat', e instanceof Error ? e.message : 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [endpoint]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);

  return { data, loading, refreshing, onRefresh };
}

export function MonitoringShell({
  loading,
  refreshing,
  onRefresh,
  hasData,
  children,
}: {
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  hasData: boolean;
  children: React.ReactNode;
}) {
  return (
    <ScrollView
      style={monitoringStyles.container}
      contentContainerStyle={monitoringStyles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#065f46" />
      }
    >
      {loading && !hasData ? (
        <View style={monitoringStyles.loaderBox}>
          <ActivityIndicator size="large" color="#065f46" />
        </View>
      ) : (
        children
      )}
    </ScrollView>
  );
}

export function StatPill({
  label,
  value,
  bg = '#ecfdf5',
  fg = '#065f46',
}: {
  label: string;
  value: string | number;
  bg?: string;
  fg?: string;
}) {
  return (
    <View style={[monitoringStyles.pill, { backgroundColor: bg }]}>
      <Text style={[monitoringStyles.pillNum, { color: fg }]}>{value}</Text>
      <Text style={monitoringStyles.pillLabel}>{label}</Text>
    </View>
  );
}

export const monitoringStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6f8f6' },
  content: { padding: 16, paddingBottom: 32 },
  loaderBox: { padding: 48, alignItems: 'center' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 10 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#475569', marginBottom: 8, marginTop: 4 },
  gridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { flex: 1, minWidth: '22%', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center' },
  pillNum: { fontSize: 18, fontWeight: '800' },
  pillLabel: { fontSize: 11, fontWeight: '600', color: '#475569', marginTop: 2, textAlign: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  rowSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  emptyText: { textAlign: 'center', color: '#64748b', fontSize: 13, paddingVertical: 10 },
});
