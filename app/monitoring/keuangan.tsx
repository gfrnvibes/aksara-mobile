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
import { MonitoringKeuanganResponse } from '@/src/lib/api';

export default function MonitoringKeuanganScreen() {
  const { data, loading, refreshing, onRefresh } =
    useMonitoringData<MonitoringKeuanganResponse>('/monitoring/keuangan');

  const r = data?.ringkasan;

  return (
    <MonitoringShell loading={loading} refreshing={refreshing} onRefresh={onRefresh} hasData={!!data}>
      <AnimatedCard index={0} style={s.card}>
        <Text style={s.cardTitle}>Ringkasan Kas & Keuangan</Text>
        <View style={s.gridRow}>
          <StatPill label="Saldo Kas" value={formatRupiah(r?.saldo_kas ?? 0)} bg="#ecfdf5" fg="#065f46" />
          <StatPill
            label="Masuk Bulan Ini"
            value={formatRupiah(r?.pemasukan_bulan_ini ?? 0)}
            bg="#eff6ff"
            fg="#1d4ed8"
          />
        </View>
        <View style={[s.gridRow, { marginTop: 8 }]}>
          <StatPill
            label="Keluar Bulan Ini"
            value={formatRupiah(r?.pengeluaran_bulan_ini ?? 0)}
            bg="#fef2f2"
            fg="#b91c1c"
          />
          <StatPill
            label="Tunggakan Siswa"
            value={formatRupiah(r?.total_sisa_tagihan ?? 0)}
            bg="#fef3c7"
            fg="#b45309"
          />
        </View>
        <View style={[s.gridRow, { marginTop: 8 }]}>
          <StatPill
            label="Total Tabungan Siswa"
            value={formatRupiah(r?.total_saldo_tabungan ?? 0)}
            bg="#f0fdf4"
            fg="#15803d"
          />
        </View>
      </AnimatedCard>

      <Text style={s.sectionLabel}>Transaksi Terbaru</Text>
      {(data?.transaksi_terbaru?.length ?? 0) === 0 ? (
        <AnimatedCard index={1} style={s.card}>
          <Text style={s.emptyText}>Belum ada transaksi tercatat.</Text>
        </AnimatedCard>
      ) : (
        data?.transaksi_terbaru.map((item, idx) => {
          const isMasuk = item.jenis === 'pemasukan';
          return (
            <AnimatedCard key={item.id} index={idx + 1} style={s.card}>
              <View style={s.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle} numberOfLines={1}>
                    {item.uraian}
                  </Text>
                  <Text style={s.rowSub}>
                    {item.tanggal} • {item.kategori}
                  </Text>
                </View>
                <View
                  style={[
                    s.badge,
                    { backgroundColor: isMasuk ? '#dcfce7' : '#fee2e2' },
                  ]}
                >
                  <Text style={[s.badgeText, { color: isMasuk ? '#166534' : '#991b1b' }]}>
                    {isMasuk ? '+' : '-'}
                    {formatRupiah(item.nominal)}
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
