import React from 'react';
import { Text, View } from 'react-native';
import { AnimatedCard } from '@/src/components/AnimatedCard';
import {
  MonitoringShell,
  monitoringStyles as s,
  StatPill,
  useMonitoringData,
} from '@/src/components/MonitoringShell';
import { MonitoringTataUsahaResponse } from '@/src/lib/api';

export default function MonitoringTataUsahaScreen() {
  const { data, loading, refreshing, onRefresh } =
    useMonitoringData<MonitoringTataUsahaResponse>('/monitoring/tata-usaha');

  const r = data?.ringkasan;

  return (
    <MonitoringShell loading={loading} refreshing={refreshing} onRefresh={onRefresh} hasData={!!data}>
      <AnimatedCard index={0} style={s.card}>
        <Text style={s.cardTitle}>Data Pokok & Layanan TU</Text>
        <View style={s.gridRow}>
          <StatPill label="Siswa Aktif" value={r?.siswa_aktif ?? 0} bg="#ecfdf5" fg="#065f46" />
          <StatPill label="GTK Aktif" value={r?.gtk_aktif ?? 0} bg="#eff6ff" fg="#1d4ed8" />
          <StatPill
            label="SPMB Diterima"
            value={`${r?.ppdb_diterima ?? 0}/${r?.ppdb_total ?? 0}`}
            bg="#fef3c7"
            fg="#b45309"
          />
        </View>
        <View style={[s.gridRow, { marginTop: 8 }]}>
          <StatPill
            label="Surat Masuk Bln Ini"
            value={r?.surat_masuk_bulan_ini ?? 0}
            bg="#f0fdf4"
            fg="#15803d"
          />
          <StatPill
            label="Surat Keluar Bln Ini"
            value={r?.surat_keluar_bulan_ini ?? 0}
            bg="#eef2ff"
            fg="#4338ca"
          />
        </View>
      </AnimatedCard>

      <Text style={s.sectionLabel}>Arsip Surat Terbaru</Text>
      {(data?.surat_terbaru?.length ?? 0) === 0 ? (
        <AnimatedCard index={1} style={s.card}>
          <Text style={s.emptyText}>Belum ada catatan surat masuk/keluar.</Text>
        </AnimatedCard>
      ) : (
        data?.surat_terbaru.map((item, idx) => {
          const isMasuk = item.arah === 'Masuk';
          return (
            <AnimatedCard key={`${item.arah}-${item.id}`} index={idx + 1} style={s.card}>
              <View style={s.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle} numberOfLines={1}>
                    {item.perihal}
                  </Text>
                  <Text style={s.rowSub}>
                    {item.nomor} • {item.tanggal}
                  </Text>
                </View>
                <View
                  style={[
                    s.badge,
                    { backgroundColor: isMasuk ? '#dcfce7' : '#dbeafe' },
                  ]}
                >
                  <Text style={[s.badgeText, { color: isMasuk ? '#166534' : '#1e40af' }]}>
                    {item.arah}
                  </Text>
                </View>
              </View>
            </AnimatedCard>
          );
        })
      )}
    </MonitoringShell>
  );
}
