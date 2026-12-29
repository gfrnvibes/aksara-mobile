import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AnimatedCard } from '@/src/components/AnimatedCard';
import { IslamicPattern } from '@/src/components/IslamicPattern';
import { SwipeTabScreen } from '@/src/components/SwipeTabScreen';
import { useAuth } from '@/src/context/AuthContext';
import { apiRequest, BerandaResponse, PengumumanItem, PengumumanResponse } from '@/src/lib/api';

interface QuickMenuItem {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: [string, string];
  route: string;
  visible?: boolean;
}

export default function BerandaScreen() {
  const router = useRouter();
  const { user, tahunAjaran } = useAuth();
  const [data, setData] = useState<BerandaResponse | null>(null);
  const [pengumuman, setPengumuman] = useState<PengumumanItem[]>([]);
  const [selectedPengumuman, setSelectedPengumuman] = useState<PengumumanItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [markingHadir, setMarkingHadir] = useState(false);

  const loadBeranda = useCallback(async () => {
    try {
      const [res, pengumumanRes] = await Promise.all([
        apiRequest<BerandaResponse>('/guru/beranda'),
        apiRequest<PengumumanResponse>('/pengumuman').catch(() => ({ pengumuman: [] })),
      ]);
      setData(res);
      setPengumuman(pengumumanRes.pengumuman ?? []);
    } catch {
      // Handled by empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBeranda();
  }, [loadBeranda]);

  async function handleSayaHadir() {
    setMarkingHadir(true);
    try {
      const res = await apiRequest<{ message: string }>('/guru/kehadiran-gtk/hadir', {
        method: 'POST',
      });
      Alert.alert('Alhamdulillah', res.message);
      await loadBeranda();
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal mencatat kehadiran.');
    } finally {
      setMarkingHadir(false);
    }
  }

  const userRoles = user?.roles ?? [];
  const bolehPengumuman =
    userRoles.includes('super_admin') ||
    userRoles.includes('kepala_madrasah') ||
    userRoles.includes('tata_usaha') ||
    userRoles.includes('operator') ||
    userRoles.includes('wali_kelas') ||
    Boolean(user?.akses?.wali_kelas) ||
    Boolean(data?.peran.is_wali_kelas);

  const bolehPresensiSiswa =
    Boolean(user?.akses?.wali_kelas || user?.akses?.piket || data?.peran.is_wali_kelas) ||
    userRoles.some((r) => ['super_admin', 'tata_usaha', 'operator', 'kepala_madrasah', 'wali_kelas'].includes(r));

  const rawJabatanBadges = Array.from(
    new Set(
      [user?.gtk?.jenis_gtk, ...(user?.gtk?.jabatan_list ?? [])].filter(
        (v): v is string => Boolean(v && v.trim() !== ''),
      ),
    ),
  );
  const hasSpecificGuru = rawJabatanBadges.some(
    (b) => b.toLowerCase().startsWith('guru ') && b.toLowerCase() !== 'guru',
  );
  const jabatanBadges = hasSpecificGuru
    ? rawJabatanBadges.filter((b) => b.toLowerCase() !== 'guru')
    : rawJabatanBadges;

  const allQuickMenus: QuickMenuItem[] = [
    {
      label: bolehPresensiSiswa ? 'Presensi' : 'Jurnal',
      icon: bolehPresensiSiswa ? 'checkbox-outline' : 'book-outline',
      colors: ['#059669', '#047857'],
      route: '/(tabs)/presensi',
    },
    {
      label: 'Pengumuman',
      icon: 'megaphone-outline',
      colors: ['#0d9488', '#0f766e'],
      route: '/pengumuman',
      visible: bolehPengumuman,
    },
    { label: 'Input Nilai', icon: 'create-outline', colors: ['#d97706', '#b45309'], route: '/nilai' },
    { label: 'Pelanggaran', icon: 'warning-outline', colors: ['#dc2626', '#b91c1c'], route: '/pelanggaran' },
    { label: 'Perangkat', icon: 'document-text-outline', colors: ['#0284c7', '#0369a1'], route: '/perangkat' },
    {
      label: 'Leger Kelas',
      icon: 'stats-chart-outline',
      colors: ['#7c3aed', '#6d28d9'],
      route: '/leger',
      visible: data?.peran.is_wali_kelas ?? true,
    },
    {
      label: 'Rapor Kelas',
      icon: 'ribbon-outline',
      colors: ['#be185d', '#9d174d'],
      route: '/rapor',
      visible: data?.peran.is_wali_kelas ?? true,
    },
    { label: 'Keuangan', icon: 'wallet-outline', colors: ['#15803d', '#166534'], route: '/keuangan-guru' },
    {
      label: 'Ekskul',
      icon: 'people-outline',
      colors: ['#ea580c', '#c2410c'],
      route: '/organisasi',
      visible: data?.peran.is_pembina_ekskul ?? true,
    },
    { label: 'Selengkapnya', icon: 'grid-outline', colors: ['#334155', '#1e293b'], route: '/(tabs)/lainnya' },
  ];
  const quickMenus = allQuickMenus.filter((item) => item.visible !== false);

  return (
    <SwipeTabScreen current="index">
      <ScrollView
        style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadBeranda} />}
    >
      <LinearGradient colors={['#064e3b', '#065f46', '#0f766e']} style={styles.hero}>
        <IslamicPattern opacity={0.18} />
        <View style={styles.heroTop}>
          <View style={styles.heroTextWrap}>
            <Text style={styles.salam}>Assalamu&apos;alaikum,</Text>
            <Text style={styles.teacherName}>{user?.gtk?.nama ?? user?.name}</Text>
            {jabatanBadges.length > 0 ? (
              <View style={styles.jabatanRow}>
                {jabatanBadges.map((jab) => (
                  <View key={jab} style={styles.jabatanPill}>
                    <Text style={styles.jabatanText}>{jab}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <Text style={styles.heroMeta}>
              {data?.hari_ini ?? 'Hari ini'} · {tahunAjaran ? `${tahunAjaran.nama} (${tahunAjaran.semester})` : 'Aksara'}
            </Text>
          </View>
          <Pressable style={styles.profileBtn} onPress={() => router.push('/profil')}>
            <Ionicons name="person-circle-outline" size={32} color="#fde68a" />
          </Pressable>
        </View>

        <View style={styles.hadirCard}>
          <View style={styles.hadirLeft}>
            <Ionicons
              name={data?.kehadiran_gtk_hari_ini ? 'checkmark-circle' : 'time-outline'}
              size={22}
              color={data?.kehadiran_gtk_hari_ini ? '#34d399' : '#fde68a'}
            />
            <View>
              <Text style={styles.hadirTitle}>
                {data?.kehadiran_gtk_hari_ini
                  ? `Status Hari Ini: ${data.kehadiran_gtk_hari_ini.label}`
                  : 'Kehadiran GTK Hari Ini'}
              </Text>
              <Text style={styles.hadirSub}>
                {data?.kehadiran_gtk_hari_ini?.dicatat_pada
                  ? `Tercatat pukul ${data.kehadiran_gtk_hari_ini.dicatat_pada} WIB`
                  : 'Belum tercatat hari ini'}
              </Text>
            </View>
          </View>

          {!data?.kehadiran_gtk_hari_ini && (
            <Pressable
              style={styles.hadirBtn}
              onPress={() => router.push('/presensi-lokasi')}
            >
              <Text style={styles.hadirBtnText}>Saya Hadir</Text>
            </Pressable>
          )}
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {pengumuman.length > 0 && (
          <AnimatedCard index={0} style={styles.pengumumanGlassCard}>
            <View style={styles.pengumumanHeaderRow}>
              <View style={styles.pengumumanBadge}>
                <Ionicons name="megaphone" size={12} color="#ffffff" />
              </View>
              <Text style={styles.pengumumanSectionTitle}>Pengumuman</Text>
            </View>
            {pengumuman.map((item, idx) => (
              <View key={item.id}>
                {idx > 0 && <View style={styles.pengumumanDivider} />}
                <Pressable
                  style={styles.pengumumanItem}
                  onPress={() => setSelectedPengumuman(item)}
                >
                  <View style={styles.pengumumanTitleRow}>
                    <Text style={styles.pengumumanTitle} numberOfLines={1}>
                      {item.judul}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color="#1d4ed8" />
                  </View>
                  <Text style={styles.pengumumanBody} numberOfLines={2}>
                    {item.isi}
                  </Text>
                </Pressable>
              </View>
            ))}
          </AnimatedCard>
        )}

        {data && (
          <AnimatedCard index={1} style={styles.progressCard} onPress={() => router.push('/perangkat')}>
            <View style={styles.progressHeader}>
              <View style={styles.rowGap}>
                <Ionicons name="checkmark-done-circle" size={20} color="#065f46" />
                <Text style={styles.sectionTitle}>Tugas Administrasi Guru</Text>
              </View>
              <Text style={styles.percentBadge}>{data.tugas.persen}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${data.tugas.persen}%` }]} />
            </View>
            <Text style={styles.progressSub}>
              {data.tugas.selesai} dari {data.tugas.total} tugas selesai · Ketuk untuk detail
            </Text>
          </AnimatedCard>
        )}

        <Text style={styles.blockLabel}>Layanan Panel Guru</Text>
        <View style={styles.grid}>
          {quickMenus.map((item, idx) => (
            <AnimatedCard
              key={item.label}
              index={idx + 1}
              style={styles.gridItem}
              contentStyle={styles.gridItemContent}
              onPress={() => router.push(item.route as never)}
            >
              <LinearGradient colors={item.colors} style={styles.gridIconBox}>
                <Ionicons name={item.icon} size={22} color="#ffffff" />
              </LinearGradient>
              <Text style={styles.gridLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </AnimatedCard>
          ))}
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.blockLabel}>Jadwal Mengajar Hari Ini</Text>
          <Pressable onPress={() => router.push('/(tabs)/jadwal')}>
            <Text style={styles.linkText}>Lihat Semua</Text>
          </Pressable>
        </View>

        {loading && !data ? (
          <ActivityIndicator color="#065f46" style={{ marginVertical: 20 }} />
        ) : data && data.jadwal_hari_ini.length > 0 ? (
          data.jadwal_hari_ini.map((item, idx) => (
            <AnimatedCard key={item.id} index={idx + 3} style={styles.lessonCard}>
              <View style={styles.jpPill}>
                <Text style={styles.jpText}>JP {item.jp_ke}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.lessonTitle}>{item.mapel}</Text>
                <Text style={styles.lessonSub}>
                  Kelas {item.kelas} · {item.waktu ?? 'Jam belum diatur'}
                </Text>
              </View>
            </AnimatedCard>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons name="sunny-outline" size={24} color="#d97706" />
            <Text style={styles.emptyText}>Tidak ada jadwal mengajar pada hari ini.</Text>
          </View>
        )}

        <Text style={[styles.blockLabel, { marginTop: 18 }]}>Agenda Madrasah (30 Hari)</Text>
        {data && data.agenda.length > 0 ? (
          data.agenda.map((ag, idx) => (
            <AnimatedCard key={ag.id} index={idx + 5} style={styles.agendaCard}>
              <View style={styles.agendaDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.agendaTitle}>{ag.nama}</Text>
                <Text style={styles.agendaMeta}>
                  {ag.rentang} · {ag.jenis}
                </Text>
              </View>
            </AnimatedCard>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Belum ada agenda madrasah dalam 30 hari ke depan.</Text>
          </View>
        )}
      </View>
    </ScrollView>

    <Modal
      visible={selectedPengumuman !== null}
      animationType="slide"
      transparent
      onRequestClose={() => setSelectedPengumuman(null)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Detail Pengumuman</Text>
            <Pressable onPress={() => setSelectedPengumuman(null)}>
              <Ionicons name="close" size={24} color="#64748b" />
            </Pressable>
          </View>
          {selectedPengumuman && (
            <ScrollView style={{ maxHeight: 420 }}>
              <Text style={styles.detailTitle}>{selectedPengumuman.judul}</Text>
              <Text style={styles.detailMeta}>
                {selectedPengumuman.created_at ?? '-'}
                {selectedPengumuman.pembuat ? ` · ${selectedPengumuman.pembuat}` : ''}
              </Text>
              <Text style={styles.detailBody}>{selectedPengumuman.isi}</Text>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
    </SwipeTabScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6f8f6' },
  content: { paddingBottom: 32 },
  hero: {
    paddingTop: 52,
    paddingBottom: 22,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroTextWrap: { flex: 1, paddingRight: 10 },
  salam: { color: '#fde68a', fontSize: 13, fontWeight: '600' },
  teacherName: { color: '#ffffff', fontSize: 22, fontWeight: '800', marginTop: 2 },
  jabatanRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6, marginBottom: 2 },
  jabatanPill: {
    backgroundColor: 'rgba(253, 230, 138, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.38)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  jabatanText: { fontSize: 11, fontWeight: '700', color: '#fde68a' },
  heroMeta: { color: '#d1fae5', fontSize: 12, marginTop: 4 },
  profileBtn: { padding: 4 },
  hadirCard: {
    marginTop: 16,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(253,230,138,0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  hadirLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  hadirTitle: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  hadirSub: { color: '#d1fae5', fontSize: 11, marginTop: 2 },
  hadirBtn: {
    backgroundColor: '#fbbf24',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  hadirBtnText: { color: '#064e3b', fontWeight: '800', fontSize: 12 },
  body: { padding: 16 },
  progressCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 18,
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  percentBadge: { fontSize: 14, fontWeight: '800', color: '#065f46' },
  progressTrack: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 999,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 999 },
  progressSub: { fontSize: 12, color: '#64748b', marginTop: 8 },
  blockLabel: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 10 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    columnGap: '2%',
    rowGap: 10,
    marginBottom: 18,
  },
  gridItem: {
    width: '23.5%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  gridItemContent: {
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  gridIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  gridLabel: { fontSize: 11, fontWeight: '600', color: '#1e293b', textAlign: 'center' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkText: { fontSize: 13, fontWeight: '700', color: '#0f766e', marginBottom: 10 },
  pengumumanGlassCard: {
    backgroundColor: 'rgba(219, 234, 254, 0.45)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: '#2563eb',
    marginBottom: 14,
  },
  pengumumanHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 4 },
  pengumumanBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pengumumanSectionTitle: { fontSize: 13, fontWeight: '800', color: '#1e3a8a' },
  pengumumanDivider: { height: 1, backgroundColor: 'rgba(37, 99, 235, 0.2)' },
  pengumumanItem: { paddingVertical: 6 },
  pengumumanTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pengumumanTitle: { flex: 1, fontSize: 13, fontWeight: '800', color: '#0f172a' },
  pengumumanBody: { fontSize: 12, color: '#1e293b', marginTop: 2, lineHeight: 17 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  detailTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  detailMeta: { fontSize: 12, color: '#2563eb', fontWeight: '600', marginTop: 4, marginBottom: 10 },
  detailBody: { fontSize: 14, color: '#334155', lineHeight: 21 },
  lessonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  jpPill: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  jpText: { color: '#065f46', fontWeight: '800', fontSize: 12 },
  lessonTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  lessonSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { fontSize: 13, color: '#64748b', textAlign: 'center' },
  agendaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  agendaDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#d97706' },
  agendaTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  agendaMeta: { fontSize: 12, color: '#64748b', marginTop: 2 },
});
