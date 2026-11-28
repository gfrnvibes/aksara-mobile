import React from 'react';
import { Text, View } from 'react-native';
import { AnimatedCard } from '@/src/components/AnimatedCard';
import {
  MonitoringShell,
  monitoringStyles as s,
  StatPill,
  useMonitoringData,
} from '@/src/components/MonitoringShell';
import { MonitoringAkreditasiResponse } from '@/src/lib/api';

export default function MonitoringAkreditasiScreen() {
  const { data, loading, refreshing, onRefresh } =
    useMonitoringData<MonitoringAkreditasiResponse>('/monitoring/akreditasi');

  const edm = data?.edm;
  const rekap = data?.dokumen_rekap;

  return (
    <MonitoringShell loading={loading} refreshing={refreshing} onRefresh={onRefresh} hasData={!!data}>
      <AnimatedCard index={0} style={s.card}>
        <Text style={s.cardTitle}>Evaluasi Diri Madrasah (EDM)</Text>
        <Text style={s.rowTitle}>{edm?.judul ?? '-'}</Text>
        <Text style={[s.rowSub, { marginBottom: 10 }]}>Status: {edm?.status ?? '-'}</Text>
        <View style={s.gridRow}>
          <StatPill
            label="Indikator"
            value={edm?.total_indikator ?? 0}
            bg="#eff6ff"
            fg="#1d4ed8"
          />
          <StatPill
            label="Rata-rata Skor"
            value={edm?.rata_skor != null ? edm.rata_skor : '-'}
            bg="#ecfdf5"
            fg="#065f46"
          />
        </View>
      </AnimatedCard>

      <AnimatedCard index={1} style={s.card}>
        <Text style={s.cardTitle}>Kelengkapan Dokumen BAN-PDM</Text>
        <View style={s.gridRow}>
          <StatPill label="Final" value={rekap?.final ?? 0} bg="#dcfce7" fg="#166534" />
          <StatPill label="Draf" value={rekap?.draf ?? 0} bg="#fef9c3" fg="#854d0e" />
          <StatPill label="Belum" value={rekap?.belum ?? 0} bg="#fee2e2" fg="#991b1b" />
        </View>
      </AnimatedCard>

      <Text style={s.sectionLabel}>Daftar Dokumen & Butir</Text>
      {(data?.dokumen?.length ?? 0) === 0 ? (
        <AnimatedCard index={2} style={s.card}>
          <Text style={s.emptyText}>Belum ada dokumen akreditasi.</Text>
        </AnimatedCard>
      ) : (
        data?.dokumen.map((item, idx) => {
          const badgeStyle =
            item.status === 'final'
              ? { bg: '#dcfce7', fg: '#166534' }
              : item.status === 'draf'
                ? { bg: '#fef9c3', fg: '#854d0e' }
                : { bg: '#fee2e2', fg: '#991b1b' };
          return (
            <AnimatedCard key={item.id} index={idx + 2} style={s.card}>
              <View style={s.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle} numberOfLines={2}>
                    {item.judul}
                  </Text>
                  <Text style={s.rowSub}>
                    {item.kode} • {item.kategori}
                  </Text>
                </View>
                <View style={[s.badge, { backgroundColor: badgeStyle.bg }]}>
                  <Text style={[s.badgeText, { color: badgeStyle.fg }]}>
                    {item.status.toUpperCase()}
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
