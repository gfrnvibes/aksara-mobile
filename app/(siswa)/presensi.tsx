import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AnimatedCard } from '@/src/components/AnimatedCard';
import { TabHeader } from '@/src/components/TabHeader';
import { apiRequest, SiswaPresensiIbadahItem, SiswaPresensiResponse } from '@/src/lib/api';

type PresensiItem = SiswaPresensiResponse['riwayat'][number];
type SiswaPresensiTab = 'kelas' | 'ibadah';

interface StatusVisual {
  bg: string;
  border: string;
  fg: string;
  dot: string;
  label: string;
}

function statusStyle(status: string): StatusVisual {
  const s = status.toLowerCase();
  if (s === 'h' || s === 'hadir') {
    return { bg: '#dcfce7', border: '#22c55e', fg: '#166534', dot: '#16a34a', label: 'Hadir' };
  }
  if (s === 's' || s === 'sakit') {
    return { bg: '#fef9c3', border: '#eab308', fg: '#854d0e', dot: '#eab308', label: 'Sakit' };
  }
  if (s === 'i' || s === 'izin') {
    return { bg: '#dbeafe', border: '#3b82f6', fg: '#1e40af', dot: '#2563eb', label: 'Izin' };
  }
  return { bg: '#fee2e2', border: '#ef4444', fg: '#991b1b', dot: '#dc2626', label: 'Tanpa Keterangan' };
}

const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const IBADAH_LEGEND_ITEMS: { key: string; label: string; color: string; bg: string; border: string }[] = [
  { key: 'semua', label: 'Semua Ikut', color: '#16a34a', bg: '#dcfce7', border: '#22c55e' },
  { key: 'sebagian', label: 'Sebagian Ikut', color: '#eab308', bg: '#fef9c3', border: '#eab308' },
  { key: 'kosong', label: 'Tidak Ikut (0%)', color: '#dc2626', bg: '#fee2e2', border: '#ef4444' },
];

function ibadahDayStyle(items: SiswaPresensiIbadahItem[]): StatusVisual {
  const totalSiswa = items.reduce((sum, i) => sum + i.jumlah_siswa, 0);
  const totalIkut = items.reduce((sum, i) => sum + i.jumlah_ikut, 0);
  if (totalSiswa > 0 && totalIkut >= totalSiswa) {
    return { bg: '#dcfce7', border: '#22c55e', fg: '#166534', dot: '#16a34a', label: 'Semua Ikut' };
  }
  if (totalIkut === 0) {
    return { bg: '#fee2e2', border: '#ef4444', fg: '#991b1b', dot: '#dc2626', label: 'Tidak Ikut' };
  }
  return { bg: '#fef9c3', border: '#eab308', fg: '#854d0e', dot: '#eab308', label: 'Sebagian Ikut' };
}

const LEGEND_ITEMS: { key: string; label: string; color: string; bg: string; border: string }[] = [
  { key: 'hadir', label: 'Hadir', color: '#16a34a', bg: '#dcfce7', border: '#22c55e' },
  { key: 'alpa', label: 'Tanpa Keterangan', color: '#dc2626', bg: '#fee2e2', border: '#ef4444' },
  { key: 'izin', label: 'Izin', color: '#2563eb', bg: '#dbeafe', border: '#3b82f6' },
  { key: 'sakit', label: 'Sakit', color: '#eab308', bg: '#fef9c3', border: '#eab308' },
];

function parseDateParts(value: string): { year: number; month: number; day: number } | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function toDateKey(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function formatTanggalIndonesia(value: string): string {
  const parts = parseDateParts(value);
  if (!parts) return value;
  const date = new Date(parts.year, parts.month - 1, parts.day);
  if (Number.isNaN(date.getTime())) return value;
  const hari = NAMA_HARI[date.getDay()] ?? '';
  const bulan = NAMA_BULAN[parts.month - 1] ?? '';
  return `${hari}, ${parts.day} ${bulan} ${parts.year}`;
}

function buildCalendarWeeks(year: number, monthIndex: number): (number | null)[][] {
  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (number | null)[] = [];

  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(day);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

export default function SiswaPresensiScreen() {
  const now = useMemo(() => new Date(), []);
  const todayKey = useMemo(
    () => toDateKey(now.getFullYear(), now.getMonth(), now.getDate()),
    [now],
  );

  const [activeTab, setActiveTab] = useState<SiswaPresensiTab>('kelas');
  const [data, setData] = useState<SiswaPresensiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentMonth, setCurrentMonth] = useState<{ year: number; month: number }>({
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [ibadahMonth, setIbadahMonth] = useState<{ year: number; month: number }>({
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [selectedIbadahDate, setSelectedIbadahDate] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<SiswaPresensiResponse>('/siswa/presensi');
      setData(res);

      if (res.riwayat.length > 0) {
        const currentPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const hasCurrentMonth = res.riwayat.some((item) => item.tanggal.startsWith(currentPrefix));
        if (!hasCurrentMonth) {
          const latest = parseDateParts(res.riwayat[0].tanggal);
          if (latest) {
            setCurrentMonth({ year: latest.year, month: latest.month - 1 });
          }
        }
      }

      const ibadahRows = res.ibadah ?? [];
      if (ibadahRows.length > 0) {
        const currentPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const hasCurrentMonth = ibadahRows.some((item) => item.tanggal.startsWith(currentPrefix));
        if (!hasCurrentMonth) {
          const latest = parseDateParts(ibadahRows[0].tanggal);
          if (latest) {
            setIbadahMonth({ year: latest.year, month: latest.month - 1 });
          }
        }
      }
    } catch (e) {
      Alert.alert('Gagal Memuat', e instanceof Error ? e.message : 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [now]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const riwayatByDate = useMemo(() => {
    const map: Record<string, PresensiItem> = {};
    for (const item of data?.riwayat ?? []) {
      const key = item.tanggal.slice(0, 10);
      map[key] = item;
    }
    return map;
  }, [data?.riwayat]);

  const weeks = useMemo(
    () => buildCalendarWeeks(currentMonth.year, currentMonth.month),
    [currentMonth.year, currentMonth.month],
  );

  const handleChangeMonth = useCallback((delta: number) => {
    setCurrentMonth((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      return { year: nextDate.getFullYear(), month: nextDate.getMonth() };
    });
  }, []);

  const ibadahList = useMemo(() => data?.ibadah ?? [], [data?.ibadah]);

  const ibadahByDate = useMemo(() => {
    const map: Record<string, SiswaPresensiIbadahItem[]> = {};
    for (const item of ibadahList) {
      const key = item.tanggal.slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    return map;
  }, [ibadahList]);

  const ibadahRekap = useMemo(() => {
    const counts = { sholat_berjamaah: 0, tadarus: 0, infaq_mingguan: 0, ibadah_lain: 0 };
    for (const item of ibadahList) {
      if (item.jenis in counts) {
        counts[item.jenis as keyof typeof counts] += 1;
      } else {
        counts.ibadah_lain += 1;
      }
    }
    return counts;
  }, [ibadahList]);

  const ibadahWeeks = useMemo(
    () => buildCalendarWeeks(ibadahMonth.year, ibadahMonth.month),
    [ibadahMonth.year, ibadahMonth.month],
  );

  const handleChangeIbadahMonth = useCallback((delta: number) => {
    setIbadahMonth((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      return { year: nextDate.getFullYear(), month: nextDate.getMonth() };
    });
  }, []);

  const rekap = data?.rekap;
  const selectedIbadahRecords = selectedIbadahDate ? ibadahByDate[selectedIbadahDate] ?? [] : [];
  const selectedRecord = selectedDate ? riwayatByDate[selectedDate] : undefined;
  const selectedVisual = selectedRecord ? statusStyle(selectedRecord.status) : null;

  return (
    <View style={styles.container}>
      <TabHeader
        title="Presensi Siswa"
        subtitle={
          data?.semester
            ? `${activeTab === 'kelas' ? 'Rekap kehadiran' : 'Pembiasaan ibadah'} — Semester ${data.semester}`
            : 'Rekap & riwayat kehadiran harian'
        }
      />

      <View style={styles.tabBar}>
        <Pressable
          style={[styles.tabBtn, activeTab === 'kelas' && styles.tabBtnActive]}
          onPress={() => setActiveTab('kelas')}
        >
          <Ionicons
            name="calendar-outline"
            size={16}
            color={activeTab === 'kelas' ? '#ffffff' : '#475569'}
          />
          <Text style={[styles.tabBtnText, activeTab === 'kelas' && styles.tabBtnTextActive]}>
            Presensi Kelas
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabBtn, activeTab === 'ibadah' && styles.tabBtnActive]}
          onPress={() => setActiveTab('ibadah')}
        >
          <Ionicons
            name="heart-outline"
            size={16}
            color={activeTab === 'ibadah' ? '#ffffff' : '#475569'}
          />
          <Text style={[styles.tabBtnText, activeTab === 'ibadah' && styles.tabBtnTextActive]}>
            Presensi Ibadah
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            tintColor="#065f46"
          />
        }
      >
        {loading && !data ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color="#065f46" />
          </View>
        ) : activeTab === 'ibadah' ? (
          <>
            <AnimatedCard index={0} style={[styles.card, { marginBottom: 14 }]}>
              <Text style={styles.cardHeading}>Rekap Pembiasaan Ibadah</Text>
              <View style={styles.rekapRow}>
                <View style={[styles.rekapBox, { backgroundColor: '#dcfce7' }]}>
                  <Text style={[styles.rekapNum, { color: '#166534' }]}>
                    {ibadahRekap.sholat_berjamaah}
                  </Text>
                  <Text style={styles.rekapLabel}>Sholat</Text>
                </View>
                <View style={[styles.rekapBox, { backgroundColor: '#dbeafe' }]}>
                  <Text style={[styles.rekapNum, { color: '#1e40af' }]}>
                    {ibadahRekap.tadarus}
                  </Text>
                  <Text style={styles.rekapLabel}>Tadarus</Text>
                </View>
                <View style={[styles.rekapBox, { backgroundColor: '#fef9c3' }]}>
                  <Text style={[styles.rekapNum, { color: '#854d0e' }]}>
                    {ibadahRekap.infaq_mingguan}
                  </Text>
                  <Text style={styles.rekapLabel}>Infaq</Text>
                </View>
                <View style={[styles.rekapBox, { backgroundColor: '#f1f5f9' }]}>
                  <Text style={[styles.rekapNum, { color: '#334155' }]}>
                    {ibadahRekap.ibadah_lain}
                  </Text>
                  <Text style={styles.rekapLabel}>Lainnya</Text>
                </View>
              </View>
            </AnimatedCard>

            <Text style={styles.sectionLabel}>Kalender Riwayat Ibadah</Text>

            <AnimatedCard index={1} style={[styles.card, { marginBottom: 12 }]}>
              <View style={styles.monthHeader}>
                <Pressable
                  onPress={() => handleChangeIbadahMonth(-1)}
                  style={styles.monthNavBtn}
                  accessibilityLabel="Bulan sebelumnya"
                >
                  <Ionicons name="chevron-back" size={20} color="#0f172a" />
                </Pressable>

                <Text style={styles.monthTitle}>
                  {NAMA_BULAN[ibadahMonth.month]} {ibadahMonth.year}
                </Text>

                <Pressable
                  onPress={() => handleChangeIbadahMonth(1)}
                  style={styles.monthNavBtn}
                  accessibilityLabel="Bulan berikutnya"
                >
                  <Ionicons name="chevron-forward" size={20} color="#0f172a" />
                </Pressable>
              </View>

              <View style={styles.weekRow}>
                {HARI_SINGKAT.map((hari, idx) => (
                  <View key={hari} style={styles.weekdayCell}>
                    <Text style={[styles.weekdayText, idx === 0 && styles.sundayText]}>
                      {hari}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.calendarGrid}>
                {ibadahWeeks.map((week, weekIdx) => (
                  <View key={`ibadah-week-${weekIdx}`} style={styles.weekRow}>
                    {week.map((day, dayIdx) => {
                      if (day === null) {
                        return (
                          <View
                            key={`ibadah-empty-${weekIdx}-${dayIdx}`}
                            style={styles.dayCellWrapper}
                          />
                        );
                      }

                      const dateKey = toDateKey(ibadahMonth.year, ibadahMonth.month, day);
                      const items = ibadahByDate[dateKey];
                      const visual = items && items.length > 0 ? ibadahDayStyle(items) : null;
                      const isToday = dateKey === todayKey;
                      const isSelected = dateKey === selectedIbadahDate;

                      return (
                        <View key={`ibadah-${dateKey}`} style={styles.dayCellWrapper}>
                          <Pressable
                            onPress={() => setSelectedIbadahDate(dateKey)}
                            style={[
                              styles.dayCell,
                              visual
                                ? {
                                    backgroundColor: visual.bg,
                                    borderColor: isSelected ? '#0f172a' : visual.border,
                                    borderWidth: isSelected ? 2 : 1.5,
                                  }
                                : isSelected
                                  ? styles.dayCellSelectedEmpty
                                  : isToday
                                    ? styles.dayCellToday
                                    : null,
                            ]}
                          >
                            <Text
                              style={[
                                styles.dayNumber,
                                visual
                                  ? { color: visual.fg, fontWeight: '800' }
                                  : dayIdx === 0
                                    ? styles.sundayText
                                    : null,
                                isToday && !visual ? styles.todayNumber : null,
                              ]}
                            >
                              {day}
                            </Text>
                            {visual ? (
                              <View style={[styles.statusDot, { backgroundColor: visual.dot }]} />
                            ) : isToday ? (
                              <View style={styles.todayDot} />
                            ) : null}
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>

              <View style={styles.legendDivider} />
              <View style={styles.legendRow}>
                {IBADAH_LEGEND_ITEMS.map((item) => (
                  <View key={item.key} style={styles.legendItem}>
                    <View
                      style={[
                        styles.legendSwatch,
                        { backgroundColor: item.bg, borderColor: item.border },
                      ]}
                    >
                      <View style={[styles.legendInnerDot, { backgroundColor: item.color }]} />
                    </View>
                    <Text style={styles.legendText}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </AnimatedCard>

            {ibadahList.length === 0 ? (
              <AnimatedCard index={2} style={styles.card}>
                <Text style={styles.emptyText}>Belum ada catatan presensi ibadah tercatat.</Text>
              </AnimatedCard>
            ) : selectedIbadahDate && selectedIbadahRecords.length > 0 ? (
              selectedIbadahRecords.map((item, idx) => {
                const persen =
                  item.jumlah_siswa > 0
                    ? Math.round((item.jumlah_ikut / item.jumlah_siswa) * 100)
                    : 0;
                const visual = ibadahDayStyle([item]);
                return (
                  <AnimatedCard key={item.id} index={idx + 2} style={[styles.card, { marginBottom: 10 }]}>
                    <View style={styles.ibadahTopRow}>
                      <View style={[styles.ibadahBadge, { backgroundColor: visual.bg }]}>
                        <Text style={[styles.ibadahBadgeText, { color: visual.fg }]}>
                          {item.jenis_label}
                        </Text>
                      </View>
                      <Text style={[styles.ibadahPercent, { color: visual.fg }]}>
                        {persen}% ikut
                      </Text>
                    </View>
                    <Text style={styles.dateText}>{formatTanggalIndonesia(item.tanggal)}</Text>
                    {item.status_label ? (
                      <Text style={styles.ibadahCount}>
                        Status: {item.status_label}
                        {item.waktu_tap ? ` (${item.waktu_tap})` : ''}
                      </Text>
                    ) : (
                      <Text style={styles.ibadahCount}>
                        Keikutsertaan: {item.jumlah_ikut} dari {item.jumlah_siswa} siswa
                      </Text>
                    )}
                    {item.alasan_ketidakikutsertaan ? (
                      <Text style={styles.subText}>
                        Keterangan: {item.alasan_ketidakikutsertaan}
                      </Text>
                    ) : null}
                  </AnimatedCard>
                );
              })
            ) : selectedIbadahDate ? (
              <AnimatedCard index={2} style={styles.card}>
                <Text style={styles.emptyText}>
                  Tidak ada catatan presensi ibadah pada {formatTanggalIndonesia(selectedIbadahDate)}.
                </Text>
              </AnimatedCard>
            ) : (
              <AnimatedCard index={2} style={styles.card}>
                <Text style={styles.emptyText}>
                  Ketuk tanggal pada kalender untuk melihat detail presensi ibadah.
                </Text>
              </AnimatedCard>
            )}
          </>
        ) : (
          <>
            <AnimatedCard index={0} style={[styles.card, { marginBottom: 14 }]}>
              <Text style={styles.cardHeading}>Rekap Kehadiran</Text>
              <View style={styles.rekapRow}>
                <View style={[styles.rekapBox, { backgroundColor: '#dcfce7' }]}>
                  <Text style={[styles.rekapNum, { color: '#166534' }]}>{rekap?.hadir ?? 0}</Text>
                  <Text style={styles.rekapLabel}>Hadir</Text>
                </View>
                <View style={[styles.rekapBox, { backgroundColor: '#fef9c3' }]}>
                  <Text style={[styles.rekapNum, { color: '#854d0e' }]}>{rekap?.sakit ?? 0}</Text>
                  <Text style={styles.rekapLabel}>Sakit</Text>
                </View>
                <View style={[styles.rekapBox, { backgroundColor: '#dbeafe' }]}>
                  <Text style={[styles.rekapNum, { color: '#1e40af' }]}>{rekap?.izin ?? 0}</Text>
                  <Text style={styles.rekapLabel}>Izin</Text>
                </View>
                <View style={[styles.rekapBox, { backgroundColor: '#fee2e2' }]}>
                  <Text style={[styles.rekapNum, { color: '#991b1b' }]}>{rekap?.alpa ?? 0}</Text>
                  <Text style={styles.rekapLabel}>Alfa</Text>
                </View>
              </View>
            </AnimatedCard>

            <Text style={styles.sectionLabel}>Kalender Riwayat Kehadiran</Text>

            <AnimatedCard index={1} style={[styles.card, { marginBottom: 12 }]}>
              <View style={styles.monthHeader}>
                <Pressable
                  onPress={() => handleChangeMonth(-1)}
                  style={styles.monthNavBtn}
                  accessibilityLabel="Bulan sebelumnya"
                >
                  <Ionicons name="chevron-back" size={20} color="#0f172a" />
                </Pressable>

                <Text style={styles.monthTitle}>
                  {NAMA_BULAN[currentMonth.month]} {currentMonth.year}
                </Text>

                <Pressable
                  onPress={() => handleChangeMonth(1)}
                  style={styles.monthNavBtn}
                  accessibilityLabel="Bulan berikutnya"
                >
                  <Ionicons name="chevron-forward" size={20} color="#0f172a" />
                </Pressable>
              </View>

              <View style={styles.weekRow}>
                {HARI_SINGKAT.map((hari, idx) => (
                  <View key={hari} style={styles.weekdayCell}>
                    <Text style={[styles.weekdayText, idx === 0 && styles.sundayText]}>
                      {hari}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.calendarGrid}>
                {weeks.map((week, weekIdx) => (
                  <View key={`week-${weekIdx}`} style={styles.weekRow}>
                    {week.map((day, dayIdx) => {
                      if (day === null) {
                        return <View key={`empty-${weekIdx}-${dayIdx}`} style={styles.dayCellWrapper} />;
                      }

                      const dateKey = toDateKey(currentMonth.year, currentMonth.month, day);
                      const record = riwayatByDate[dateKey];
                      const visual = record ? statusStyle(record.status) : null;
                      const isToday = dateKey === todayKey;
                      const isSelected = dateKey === selectedDate;

                      return (
                        <View key={dateKey} style={styles.dayCellWrapper}>
                          <Pressable
                            onPress={() => setSelectedDate(dateKey)}
                            style={[
                              styles.dayCell,
                              visual
                                ? {
                                    backgroundColor: visual.bg,
                                    borderColor: isSelected ? '#0f172a' : visual.border,
                                    borderWidth: isSelected ? 2 : 1.5,
                                  }
                                : isSelected
                                  ? styles.dayCellSelectedEmpty
                                  : isToday
                                    ? styles.dayCellToday
                                    : null,
                            ]}
                          >
                            <Text
                              style={[
                                styles.dayNumber,
                                visual
                                  ? { color: visual.fg, fontWeight: '800' }
                                  : dayIdx === 0
                                    ? styles.sundayText
                                    : null,
                                isToday && !visual ? styles.todayNumber : null,
                              ]}
                            >
                              {day}
                            </Text>
                            {visual ? (
                              <View style={[styles.statusDot, { backgroundColor: visual.dot }]} />
                            ) : isToday ? (
                              <View style={styles.todayDot} />
                            ) : null}
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>

              <View style={styles.legendDivider} />
              <View style={styles.legendRow}>
                {LEGEND_ITEMS.map((item) => (
                  <View key={item.key} style={styles.legendItem}>
                    <View
                      style={[
                        styles.legendSwatch,
                        { backgroundColor: item.bg, borderColor: item.border },
                      ]}
                    >
                      <View style={[styles.legendInnerDot, { backgroundColor: item.color }]} />
                    </View>
                    <Text style={styles.legendText}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </AnimatedCard>

            {(data?.riwayat?.length ?? 0) === 0 ? (
              <AnimatedCard index={2} style={styles.card}>
                <Text style={styles.emptyText}>Belum ada riwayat presensi tercatat.</Text>
              </AnimatedCard>
            ) : selectedDate && selectedRecord && selectedVisual ? (
              <AnimatedCard index={2} style={styles.card}>
                <View style={styles.row}>
                  <View style={[styles.dateIcon, { backgroundColor: selectedVisual.bg }]}>
                    <Ionicons name="calendar-outline" size={18} color={selectedVisual.fg} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dateText}>{formatTanggalIndonesia(selectedRecord.tanggal)}</Text>
                    {selectedRecord.jam_masuk || selectedRecord.jam_pulang ? (
                      <Text style={styles.subText}>
                        Masuk: {selectedRecord.jam_masuk || '—'} • Pulang:{' '}
                        {selectedRecord.jam_pulang || 'Belum tap pulang'}
                      </Text>
                    ) : null}
                    {selectedRecord.terlambat_menit ? (
                      <Text style={styles.subText}>
                        Terlambat {selectedRecord.terlambat_menit} menit
                      </Text>
                    ) : null}
                    {selectedRecord.catatan ? (
                      <Text style={styles.subText}>{selectedRecord.catatan}</Text>
                    ) : null}
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: selectedVisual.bg }]}>
                    <Text style={[styles.statusText, { color: selectedVisual.fg }]}>
                      {selectedRecord.status_label || selectedVisual.label}
                    </Text>
                  </View>
                </View>
              </AnimatedCard>
            ) : selectedDate ? (
              <AnimatedCard index={2} style={styles.card}>
                <Text style={styles.emptyText}>
                  Tidak ada catatan presensi pada {formatTanggalIndonesia(selectedDate)}.
                </Text>
              </AnimatedCard>
            ) : (
              <AnimatedCard index={2} style={styles.card}>
                <Text style={styles.emptyText}>
                  Ketuk tanggal pada kalender untuk melihat detail kehadiran.
                </Text>
              </AnimatedCard>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6f8f6' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tabBtnActive: {
    backgroundColor: '#065f46',
    borderColor: '#065f46',
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  tabBtnTextActive: {
    color: '#ffffff',
  },
  scrollContent: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#064e3b',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  loaderBox: { padding: 40, alignItems: 'center' },
  cardHeading: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 12 },
  rekapRow: { flexDirection: 'row', gap: 8 },
  rekapBox: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  rekapNum: { fontSize: 20, fontWeight: '800' },
  rekapLabel: { fontSize: 11, fontWeight: '600', color: '#475569', marginTop: 2 },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 10,
    marginLeft: 2,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
  },
  sundayText: {
    color: '#dc2626',
  },
  calendarGrid: {
    gap: 6,
    marginTop: 4,
  },
  dayCellWrapper: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  dayCell: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  dayCellToday: {
    borderColor: '#065f46',
    borderWidth: 1.5,
    backgroundColor: '#f8fafc',
  },
  dayCellSelectedEmpty: {
    borderColor: '#0f172a',
    borderWidth: 1.5,
    backgroundColor: '#f1f5f9',
  },
  dayNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  todayNumber: {
    color: '#065f46',
    fontWeight: '800',
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 999,
    marginTop: 2,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#065f46',
    marginTop: 2,
  },
  legendDivider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginTop: 14,
    marginBottom: 10,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 16,
    height: 16,
    borderRadius: 5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendInnerDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dateIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  subText: { fontSize: 12, color: '#64748b', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  statusText: { fontSize: 12, fontWeight: '700' },
  ibadahTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  ibadahBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ibadahBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065f46',
  },
  ibadahPercent: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f766e',
  },
  ibadahCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginTop: 4,
  },
  emptyText: { textAlign: 'center', color: '#64748b', fontSize: 13, paddingVertical: 8 },
});
