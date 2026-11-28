import React from 'react';
import { Text, View } from 'react-native';
import { AnimatedCard } from '@/src/components/AnimatedCard';
import {
  MonitoringShell,
  monitoringStyles as s,
  StatPill,
  useMonitoringData,
} from '@/src/components/MonitoringShell';
import { MonitoringKesiswaanResponse } from '@/src/lib/api';

export default function MonitoringKesiswaanScreen() {
  const { data, loading, refreshing, onRefresh } =
    useMonitoringData<MonitoringKesiswaanResponse>('/monitoring/kesiswaan');

  const p = data?.presensi_bulan_ini;
  const ib = data?.ibadah_bulan_ini;

  return (
    <MonitoringShell loading={loading} refreshing={refreshing} onRefresh={onRefresh} hasData={!!data}>
      <AnimatedCard index={0} style={s.card}>
        <Text style={s.cardTitle}>Rekap Presensi Siswa Bulan Ini</Text>
        <View style={s.gridRow}>
          <StatPill label="Hadir" value={p?.hadir ?? 0} bg="#dcfce7" fg="#166534" />
          <StatPill label="Sakit" value={p?.sakit ?? 0} bg="#fef9c3" fg="#854d0e" />
          <StatPill label="Izin" value={p?.izin ?? 0} bg="#dbeafe" fg="#1e40af" />
          <StatPill label="Alpa" value={p?.alpa ?? 0} bg="#fee2e2" fg="#991b1b" />
        </View>
      </AnimatedCard>

      <AnimatedCard index={1} style={s.card}>
        <Text style={s.cardTitle}>Pembiasaan Ibadah & Kedisiplinan</Text>
        <View style={s.gridRow}>
          <StatPill
            label="Kegiatan Ibadah"
            value={ib?.jumlah_kegiatan ?? 0}
            bg="#ecfdf5"
            fg="#065f46"
          />
          <StatPill
            label="Rata-rata Ikut"
            value={`${ib?.persen_rata_rata ?? 0}%`}
            bg="#eff6ff"
            fg="#1d4ed8"
          />
          <StatPill
            label="Pelanggaran Bln Ini"
            value={data?.total_pelanggaran_bulan_ini ?? 0}
            bg="#fef2f2"
            fg="#b91c1c"
          />
        </View>
      </AnimatedCard>

      <Text style={s.sectionLabel}>Catatan Pelanggaran Terbaru</Text>
      {(data?.pelanggaran_terbaru?.length ?? 0) === 0 ? (
        <AnimatedCard index={2} style={s.card}>
          <Text style={s.emptyText}>Belum ada catatan pelanggaran.</Text>
        </AnimatedCard>
      ) : (
        data?.pelanggaran_terbaru.map((item, idx) => (
          <AnimatedCard key={item.id} index={idx + 2} style={s.card}>
            <View style={s.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>
                  {item.siswa} ({item.kelas})
                </Text>
                <Text style={s.rowSub}>
                  {item.tanggal} • {item.kategori}
                </Text>
                <Text style={s.rowSub} numberOfLines={2}>
                  {item.uraian}
                </Text>
              </View>
              <View style={[s.badge, { backgroundColor: '#fee2e2' }]}>
                <Text style={[s.badgeText, { color: '#991b1b' }]}>+{item.poin} poin</Text>
              </View>
            </View>
          </AnimatedCard>
        ))
      )}
    </MonitoringShell>
  );
}
