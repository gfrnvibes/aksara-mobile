import React from 'react';
import { Text, View } from 'react-native';
import { AnimatedCard } from '@/src/components/AnimatedCard';
import {
  formatRupiah,
  MonitoringShell,
  monitoringStyles as s,
  StatPill,
  useMonitoringData,
} from '@/src/components/MonitoringShell';
import { MonitoringEksekutifResponse } from '@/src/lib/api';

export default function MonitoringEksekutifScreen() {
  const { data, loading, refreshing, onRefresh } =
    useMonitoringData<MonitoringEksekutifResponse>('/monitoring/eksekutif');

  const r = data?.ringkasan;
  const ps = data?.presensi_siswa;
  const pg = data?.presensi_gtk;

  return (
    <MonitoringShell loading={loading} refreshing={refreshing} onRefresh={onRefresh} hasData={!!data}>
      <AnimatedCard index={0} style={s.card}>
        <Text style={s.cardTitle}>Ringkasan Sekolah ({data?.tanggal ?? '-'})</Text>
        <View style={s.gridRow}>
          <StatPill label="Siswa Aktif" value={r?.siswa_aktif ?? 0} bg="#ecfdf5" fg="#065f46" />
          <StatPill label="GTK Aktif" value={r?.gtk_aktif ?? 0} bg="#eff6ff" fg="#1d4ed8" />
          <StatPill
            label="Jurnal Mengajar"
            value={`${r?.jurnal_selesai ?? 0}/${r?.jurnal_total ?? 0}`}
            bg="#fef3c7"
            fg="#b45309"
          />
        </View>
      </AnimatedCard>

      <AnimatedCard index={1} style={s.card}>
        <Text style={s.cardTitle}>Presensi Siswa Hari Ini</Text>
        <View style={s.gridRow}>
          <StatPill label="Hadir" value={ps?.hadir ?? 0} bg="#dcfce7" fg="#166534" />
          <StatPill label="Sakit" value={ps?.sakit ?? 0} bg="#fef9c3" fg="#854d0e" />
          <StatPill label="Izin" value={ps?.izin ?? 0} bg="#dbeafe" fg="#1e40af" />
          <StatPill label="Alpa" value={ps?.alpa ?? 0} bg="#fee2e2" fg="#991b1b" />
        </View>
      </AnimatedCard>

      <AnimatedCard index={2} style={s.card}>
        <Text style={s.cardTitle}>Kehadiran GTK Hari Ini</Text>
        <View style={s.gridRow}>
          <StatPill label="Hadir" value={pg?.hadir ?? 0} bg="#dcfce7" fg="#166534" />
          <StatPill label="Sakit" value={pg?.sakit ?? 0} bg="#fef9c3" fg="#854d0e" />
          <StatPill label="Izin" value={pg?.izin ?? 0} bg="#dbeafe" fg="#1e40af" />
          <StatPill label="Alpa" value={pg?.alpa ?? 0} bg="#fee2e2" fg="#991b1b" />
        </View>
      </AnimatedCard>

      <AnimatedCard index={3} style={s.card}>
        <Text style={s.cardTitle}>Arus Kas Bulan Ini</Text>
        <View style={s.gridRow}>
          <StatPill
            label="Pemasukan"
            value={formatRupiah(r?.pemasukan_bulan_ini ?? 0)}
            bg="#ecfdf5"
            fg="#065f46"
          />
          <StatPill
            label="Pengeluaran"
            value={formatRupiah(r?.pengeluaran_bulan_ini ?? 0)}
            bg="#fef2f2"
            fg="#b91c1c"
          />
        </View>
      </AnimatedCard>
    </MonitoringShell>
  );
}
