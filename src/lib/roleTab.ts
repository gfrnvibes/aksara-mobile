import Ionicons from '@expo/vector-icons/Ionicons';
import { UserProfile } from '@/src/lib/api';

export type UrgentTabKey =
  | 'piket'
  | 'eksekutif'
  | 'keuangan'
  | 'kurikulum'
  | 'kesiswaan'
  | 'tata-usaha'
  | 'akreditasi'
  | 'rapor'
  | 'nilai';

export interface UrgentTabConfig {
  key: UrgentTabKey;
  title: string;
  headerTitle: string;
  headerSubtitle: string;
  iconFocused: keyof typeof Ionicons.glyphMap;
  iconOutline: keyof typeof Ionicons.glyphMap;
}

export function resolveUrgentTab(user: UserProfile | null): UrgentTabConfig {
  const roles = user?.roles ?? [];

  if (user?.akses?.piket) {
    return {
      key: 'piket',
      title: 'Piket',
      headerTitle: 'Kehadiran GTK & Piket',
      headerSubtitle: 'Catat kehadiran GTK dan kejadian piket hari ini',
      iconFocused: 'shield-checkmark',
      iconOutline: 'shield-checkmark-outline',
    };
  }

  if (roles.includes('kepala_madrasah') || roles.includes('super_admin') || roles.includes('operator')) {
    return {
      key: 'eksekutif',
      title: 'Monitoring',
      headerTitle: 'Monitoring Eksekutif',
      headerSubtitle: 'Ringkasan kehadiran, jurnal, & kas madrasah',
      iconFocused: 'speedometer',
      iconOutline: 'speedometer-outline',
    };
  }

  if (roles.includes('bendahara')) {
    return {
      key: 'keuangan',
      title: 'Keuangan',
      headerTitle: 'Monitoring Keuangan',
      headerSubtitle: 'Kas madrasah, tunggakan tagihan, & tabungan',
      iconFocused: 'cash',
      iconOutline: 'cash-outline',
    };
  }

  if (roles.includes('wk_kurikulum')) {
    return {
      key: 'kurikulum',
      title: 'Kurikulum',
      headerTitle: 'Monitoring Kurikulum',
      headerSubtitle: 'Jurnal mengajar, perangkat ajar, & kunci rapor',
      iconFocused: 'book',
      iconOutline: 'book-outline',
    };
  }

  if (roles.includes('wk_kesiswaan')) {
    return {
      key: 'kesiswaan',
      title: 'Kesiswaan',
      headerTitle: 'Monitoring Kesiswaan',
      headerSubtitle: 'Rekap presensi, pelanggaran, & ibadah siswa',
      iconFocused: 'school',
      iconOutline: 'school-outline',
    };
  }

  if (roles.includes('tata_usaha')) {
    return {
      key: 'tata-usaha',
      title: 'Tata Usaha',
      headerTitle: 'Monitoring Tata Usaha',
      headerSubtitle: 'Data pokok, arsip surat, & info SPMB',
      iconFocused: 'folder-open',
      iconOutline: 'folder-open-outline',
    };
  }

  if (roles.includes('tim_akreditasi')) {
    return {
      key: 'akreditasi',
      title: 'Akreditasi',
      headerTitle: 'Monitoring Akreditasi',
      headerSubtitle: 'Skor EDM & kelengkapan dokumen BAN-PDM',
      iconFocused: 'checkmark-done-circle',
      iconOutline: 'checkmark-done-circle-outline',
    };
  }

  if (user?.akses?.wali_kelas || roles.includes('wali_kelas')) {
    return {
      key: 'rapor',
      title: 'Rapor',
      headerTitle: 'Rapor Kelas Saya',
      headerSubtitle: 'Catatan wali kelas, S/I/A, & kenaikan kelas',
      iconFocused: 'ribbon',
      iconOutline: 'ribbon-outline',
    };
  }

  return {
    key: 'nilai',
    title: 'Nilai',
    headerTitle: 'Input Nilai',
    headerSubtitle: 'Isi nilai pengetahuan, keterampilan, & capaian',
    iconFocused: 'create',
    iconOutline: 'create-outline',
  };
}
