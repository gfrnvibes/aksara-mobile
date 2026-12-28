import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AnimatedCard } from '@/src/components/AnimatedCard';
import { SwipeTabScreen } from '@/src/components/SwipeTabScreen';
import { TabHeader } from '@/src/components/TabHeader';
import { useAuth } from '@/src/context/AuthContext';

type CategoryKey = 'guru' | 'wali_kelas' | 'piket' | 'pembinaan' | 'monitoring' | 'umum';

interface MenuItem {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: [string, string];
  route: string;
  roles?: string[];
}

interface MenuGroup {
  key: CategoryKey;
  chipLabel: string;
  heading: string;
  items: MenuItem[];
}

export default function LainnyaScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<'semua' | CategoryKey>('semua');

  const userRoles = useMemo(() => user?.roles ?? [], [user?.roles]);
  const isSuperAdmin = userRoles.includes('super_admin');
  const isGuru =
    isSuperAdmin ||
    user?.gtk?.jenis_gtk?.toLowerCase() === 'guru' ||
    userRoles.includes('guru');

  const hasStrictRole = (allowed: string[]): boolean => {
    if (isSuperAdmin) return true;
    return allowed.some((r) => userRoles.includes(r));
  };

  const visibleGroups = useMemo<MenuGroup[]>(() => {
    const groups: MenuGroup[] = [];

    if (isGuru) {
      groups.push({
        key: 'guru',
        chipLabel: 'Guru',
        heading: 'Guru & Pengajaran',
        items: [
          {
            title: 'Input Nilai',
            subtitle: 'Isi nilai pengetahuan, keterampilan, atau nilai akhir & capaian',
            icon: 'create-outline',
            colors: ['#d97706', '#b45309'],
            route: '/nilai',
          },
          {
            title: 'Pelanggaran Siswa',
            subtitle: 'Lapor pelanggaran saat KBM & lihat riwayat kedisiplinan siswa',
            icon: 'warning-outline',
            colors: ['#dc2626', '#b91c1c'],
            route: '/pelanggaran',
          },
          {
            title: 'Perangkat & Tugas Guru',
            subtitle: 'Progres ATP, Prota, Prosem, Perangkat Ajar, & checklist tugas',
            icon: 'document-text-outline',
            colors: ['#0284c7', '#0369a1'],
            route: '/perangkat',
          },
          {
            title: 'Permintaan Jadwal',
            subtitle: 'Atur preferensi jam mengajar & hari tidak bisa',
            icon: 'options-outline',
            colors: ['#0f766e', '#115e59'],
            route: '/permintaan-jadwal',
          },
        ],
      });
    }

    const isWaliKelas =
      isSuperAdmin || Boolean(user?.akses?.wali_kelas) || userRoles.includes('wali_kelas');
    if (isWaliKelas) {
      groups.push({
        key: 'wali_kelas',
        chipLabel: 'Wali Kelas',
        heading: 'Wali Kelas',
        items: [
          {
            title: 'Leger Kelas Saya',
            subtitle: 'Rekap nilai, rata-rata, dan peringkat siswa kelas perwalian',
            icon: 'stats-chart-outline',
            colors: ['#7c3aed', '#6d28d9'],
            route: '/leger',
          },
          {
            title: 'Rapor Kelas Saya',
            subtitle: 'Catatan wali kelas, rekap S/I/A, dan keputusan kenaikan',
            icon: 'ribbon-outline',
            colors: ['#be185d', '#9d174d'],
            route: '/rapor',
          },
        ],
      });
    }

    const isPiket = isSuperAdmin || Boolean(user?.akses?.piket);
    if (isPiket) {
      groups.push({
        key: 'piket',
        chipLabel: 'Piket',
        heading: 'Petugas Piket',
        items: [
          {
            title: 'Kehadiran GTK & Buku Piket',
            subtitle: 'Catat kehadiran GTK dan kejadian piket harian',
            icon: 'shield-checkmark-outline',
            colors: ['#059669', '#047857'],
            route: '/piket',
          },
        ],
      });
    }

    const isPembina =
      isSuperAdmin ||
      Boolean(user?.akses?.pembina_ekskul) ||
      userRoles.includes('pembina_organisasi');
    if (isPembina) {
      groups.push({
        key: 'pembinaan',
        chipLabel: 'Pembina',
        heading: 'Pembina Ekskul & Organisasi',
        items: [
          {
            title: 'Organisasi & Ekskul',
            subtitle: 'Kelola anggota & kegiatan ekstrakurikuler binaan',
            icon: 'people-outline',
            colors: ['#ea580c', '#c2410c'],
            route: '/organisasi',
          },
        ],
      });
    }

    const monitoringCandidates: MenuItem[] = [
      {
        title: 'Monitoring Eksekutif',
        subtitle: 'Ringkasan kehadiran siswa & GTK, jurnal, dan kas sekolah',
        icon: 'speedometer-outline',
        colors: ['#0f766e', '#115e59'],
        route: '/monitoring/eksekutif',
        roles: ['kepala_madrasah', 'operator'],
      },
      {
        title: 'Monitoring Keuangan',
        subtitle: 'Pemasukan, pengeluaran, tunggakan tagihan, & saldo tabungan',
        icon: 'cash-outline',
        colors: ['#15803d', '#14532d'],
        route: '/monitoring/keuangan',
        roles: ['bendahara'],
      },
      {
        title: 'Monitoring Kurikulum',
        subtitle: 'Progres perangkat ajar, jurnal mengajar, & kunci rapor',
        icon: 'book-outline',
        colors: ['#1d4ed8', '#1e40af'],
        route: '/monitoring/kurikulum',
        roles: ['wk_kurikulum'],
      },
      {
        title: 'Monitoring Kesiswaan',
        subtitle: 'Rekap presensi S/I/A, poin pelanggaran, & pembiasaan ibadah',
        icon: 'school-outline',
        colors: ['#b45309', '#92400e'],
        route: '/monitoring/kesiswaan',
        roles: ['wk_kesiswaan'],
      },
      {
        title: 'Monitoring Tata Usaha',
        subtitle: 'Statistik siswa/GTK, log surat masuk-keluar, & info SPMB',
        icon: 'folder-open-outline',
        colors: ['#4338ca', '#3730a3'],
        route: '/monitoring/tata-usaha',
        roles: ['tata_usaha'],
      },
      {
        title: 'Monitoring Akreditasi & EDM',
        subtitle: 'Skor evaluasi diri madrasah (EDM) & status dokumen BAN-PDM',
        icon: 'checkmark-done-circle-outline',
        colors: ['#0369a1', '#075985'],
        route: '/monitoring/akreditasi',
        roles: ['tim_akreditasi'],
      },
    ];

    const monitoringItems = monitoringCandidates.filter(
      (item) => item.roles && hasStrictRole(item.roles),
    );
    if (monitoringItems.length > 0) {
      groups.push({
        key: 'monitoring',
        chipLabel: 'Monitoring',
        heading: 'Monitoring Sesuai Peran',
        items: monitoringItems,
      });
    }

    const bolehPengumuman =
      isSuperAdmin ||
      userRoles.includes('kepala_madrasah') ||
      userRoles.includes('tata_usaha') ||
      userRoles.includes('operator') ||
      Boolean(user?.akses?.wali_kelas) ||
      userRoles.includes('wali_kelas');

    const umumItems: MenuItem[] = [
      ...(bolehPengumuman
        ? [
            {
              title: 'Kelola Pengumuman',
              subtitle: 'Buat, ubah, dan susun pengumuman madrasah dengan bantuan AI',
              icon: 'megaphone-outline' as const,
              colors: ['#0f766e', '#065f46'] as [string, string],
              route: '/pengumuman',
            },
          ]
        : []),
      {
        title: 'Keuangan & Gaji Pribadi',
        subtitle: 'Pantau rincian slip gaji, tunjangan, dan status pembayaran',
        icon: 'wallet-outline',
        colors: ['#15803d', '#166534'],
        route: '/keuangan-guru',
      },
      {
        title: 'Perpustakaan Digital',
        subtitle: 'Baca e-book pelajaran, PAI, dan literasi madrasah',
        icon: 'library-outline',
        colors: ['#047857', '#065f46'],
        route: '/perpustakaan',
      },
      {
        title: 'Profil & Pengaturan Server',
        subtitle: 'Informasi GTK, tahun ajaran aktif, URL API, dan keluar',
        icon: 'person-circle-outline',
        colors: ['#334155', '#1e293b'],
        route: '/profil',
      },
    ];

    groups.push({
      key: 'umum',
      chipLabel: 'Umum & Akun',
      heading: 'Umum & Akun',
      items: umumItems,
    });

    return groups;
  }, [user, userRoles, isSuperAdmin, isGuru]);

  const filteredGroups = useMemo(() => {
    if (selectedCategory === 'semua') return visibleGroups;
    return visibleGroups.filter((g) => g.key === selectedCategory);
  }, [visibleGroups, selectedCategory]);

  return (
    <SwipeTabScreen current="lainnya">
      <TabHeader title="Menu Panel" subtitle="Hanya menampilkan menu sesuai peran Anda" />

      {visibleGroups.length > 1 ? (
        <View style={styles.chipBarWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipBar}
          >
            <Pressable
              style={[styles.chip, selectedCategory === 'semua' && styles.chipActive]}
              onPress={() => setSelectedCategory('semua')}
            >
              <Text style={[styles.chipText, selectedCategory === 'semua' && styles.chipTextActive]}>
                Semua
              </Text>
            </Pressable>
            {visibleGroups.map((g) => {
              const active = selectedCategory === g.key;
              return (
                <Pressable
                  key={g.key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedCategory(g.key)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {g.chipLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {filteredGroups.map((group) => (
          <View key={group.key} style={styles.group}>
            <Text style={styles.heading}>{group.heading}</Text>
            {group.items.map((item, idx) => (
              <AnimatedCard
                key={item.route}
                index={idx}
                style={styles.card}
                contentStyle={styles.cardContent}
                onPress={() => router.push(item.route as never)}
              >
                <LinearGradient colors={item.colors} style={styles.iconBox}>
                  <Ionicons name={item.icon} size={22} color="#ffffff" />
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.subtitle}>{item.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              </AnimatedCard>
            ))}
          </View>
        ))}
      </ScrollView>
    </SwipeTabScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6f8f6' },
  chipBarWrap: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  chipBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  chipActive: {
    backgroundColor: '#065f46',
    borderColor: '#065f46',
  },
  chipText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#ffffff' },
  content: { padding: 16, paddingBottom: 32 },
  group: { marginBottom: 18 },
  heading: { fontSize: 14, fontWeight: '700', color: '#475569', marginBottom: 10 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  subtitle: { fontSize: 12, color: '#64748b', marginTop: 2 },
});
