import React from 'react';
import { Text, View } from 'react-native';
import { AnimatedCard } from '@/src/components/AnimatedCard';
import {
  MonitoringShell,
  monitoringStyles as s,
  StatPill,
  useMonitoringData,
} from '@/src/components/MonitoringShell';
import { MonitoringKurikulumResponse } from '@/src/lib/api';

export default function MonitoringKurikulumScreen() {
  const { data, loading, refreshing, onRefresh } =
    useMonitoringData<MonitoringKurikulumResponse>('/monitoring/kurikulum');

  const p = data?.perangkat;
  const j = data?.jurnal_hari_ini;
  const r = data?.rapor;

  return (
    <MonitoringShell loading={loading} refreshing={refreshing} onRefresh={onRefresh} hasData={!!data}>
      <AnimatedCard index={0} style={s.card}>
        <Text style={s.cardTitle}>
          Jurnal Mengajar Hari Ini ({data?.tanggal ?? '-'})
        </Text>
        <View style={s.gridRow}>
          <StatPill label="Terlaksana" value={j?.terlaksana ?? 0} bg="#dcfce7" fg="#166534" />
          <StatPill label="Digantikan" value={j?.digantikan ?? 0} bg="#dbeafe" fg="#1e40af" />
          <StatPill label="Kosong" value={j?.tidak_terlaksana ?? 0} bg="#fee2e2" fg="#991b1b" />
          <StatPill label="Belum Isi" value={j?.belum_dicatat ?? 0} bg="#fef9c3" fg="#854d0e" />
        </View>
      </AnimatedCard>

      <AnimatedCard index={1} style={s.card}>
        <Text style={s.cardTitle}>
          Perangkat Pembelajaran ({data?.tahun_ajaran ?? 'Aktif'})
        </Text>
        <View style={s.gridRow}>
          <StatPill label="ATP" value={p?.atp ?? 0} bg="#eff6ff" fg="#1d4ed8" />
          <StatPill label="Prota" value={p?.prota ?? 0} bg="#ecfdf5" fg="#065f46" />
          <StatPill label="Prosem" value={p?.prosem ?? 0} bg="#fef3c7" fg="#b45309" />
          <StatPill label="Modul/RPP" value={p?.perangkat_ajar ?? 0} bg="#f3e8ff" fg="#6d28d9" />
        </View>
      </AnimatedCard>

      <AnimatedCard index={2} style={s.card}>
        <Text style={s.cardTitle}>Progres Penguncian Rapor</Text>
        <View style={s.gridRow}>
          <StatPill label="Sudah Terkunci" value={r?.terkunci ?? 0} bg="#dcfce7" fg="#166534" />
          <StatPill label="Total Rapor" value={r?.total ?? 0} bg="#f1f5f9" fg="#334155" />
        </View>
      </AnimatedCard>
    </MonitoringShell>
  );
}
