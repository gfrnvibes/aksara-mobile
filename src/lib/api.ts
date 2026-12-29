import { Platform } from 'react-native';

import { deleteStoredItem, getStoredItem, setStoredItem } from './storage';

const TOKEN_KEY = 'aksara_auth_token';
const API_URL_KEY = 'aksara_api_url';

export interface GtkInfo {
  id: number;
  nama: string;
  nip: string | null;
  nuptk: string | null;
  jenis_gtk: string;
  jabatan_list?: string[];
}

export interface SiswaInfo {
  id: number;
  nis: string;
  nisn: string | null;
  nik?: string | null;
  nama: string;
  jenis_kelamin?: string | null;
  tempat_lahir?: string | null;
  tanggal_lahir?: string | null;
  agama?: string | null;
  kelas: string | null;
  wali_kelas: string | null;
  status?: string | null;
}

export interface UserAksesFlags {
  wali_kelas: boolean;
  piket: boolean;
  pembina_ekskul: boolean;
}

export interface UserProfile {
  id: number;
  role: 'guru' | 'siswa';
  roles?: string[];
  akses?: UserAksesFlags;
  name: string;
  email: string | null;
  gtk: GtkInfo | null;
  siswa: SiswaInfo | null;
}

export interface SiswaBerandaResponse {
  siswa: SiswaInfo;
  tahun_ajaran: string | null;
  semester: string;
  ringkasan: {
    presensi_bulan_ini: { hadir: number; sakit: number; izin: number; alpa: number };
    rata_rata: number | null;
    peringkat: number | null;
    total_tagihan_sisa: number;
    saldo_tabungan: number;
    poin_pelanggaran: number;
    jumlah_prestasi: number;
  };
}

export interface SiswaPresensiIbadahItem {
  id: number;
  tanggal: string;
  jenis: string;
  jenis_label: string;
  status?: string;
  status_label?: string;
  waktu_tap?: string | null;
  jumlah_siswa: number;
  jumlah_ikut: number;
  alasan_ketidakikutsertaan: string | null;
}

export interface SiswaPresensiResponse {
  semester: string;
  rekap: { hadir: number; sakit: number; izin: number; alpa: number };
  riwayat: {
    id: number;
    tanggal: string;
    status: string;
    status_label: string;
    jam_masuk?: string | null;
    jam_pulang?: string | null;
    terlambat_menit: number;
    catatan: string | null;
  }[];
  ibadah?: SiswaPresensiIbadahItem[];
}

export interface SiswaSumatifItem {
  nomor: number;
  label: string;
  materi: string | null;
  kktp: number | null;
  nilai: number | null;
}

export interface SiswaNilaiResponse {
  semester_aktif: number;
  semester_opsi: Record<string, string>;
  pakai_sumatif_sas?: boolean;
  label_sas?: 'SAS' | 'SAT';
  bobot_sumatif?: number;
  bobot_sas?: number;
  peringkat: number | null;
  jumlah_siswa_kelas: number;
  jumlah: number;
  rata_rata: number | null;
  catatan_wali_kelas: string | null;
  catatan_orang_tua: string | null;
  keputusan: string | null;
  mapel: {
    id: number;
    mata_pelajaran_id?: number;
    mapel: string;
    kkm: number | null;
    nilai_pengetahuan: number | null;
    nilai_keterampilan: number | null;
    rata_sumatif?: number | null;
    nilai_sas?: number | null;
    sas_materi?: string | null;
    sumatif?: SiswaSumatifItem[];
    nilai_akhir: number | null;
    sikap: string | null;
    capaian_kompetensi: string | null;
  }[];
}

export interface SiswaEkskulResponse {
  ekskul: {
    id: number;
    nama: string;
    pembina: string | null;
    jabatan: string;
    nilai: string | null;
    keterangan: string | null;
  }[];
}

export interface SiswaCatatanResponse {
  total_poin_pelanggaran: number;
  pelanggaran: {
    id: number;
    tanggal: string;
    kategori: string;
    pelanggaran: string;
    poin: number;
    tindak_lanjut: string | null;
    status: string;
  }[];
  prestasi: {
    id: number;
    tanggal: string;
    nama_prestasi: string;
    tingkat: string;
    peringkat: string | null;
    penyelenggara: string | null;
    keterangan: string | null;
  }[];
}

export interface SiswaKeuanganResponse {
  total_sisa_tagihan: number;
  tagihan: {
    id: number;
    nama: string;
    periode: string;
    nominal: number;
    terbayar: number;
    sisa: number;
    status: string;
    jatuh_tempo: string;
  }[];
  saldo_tabungan: number;
  tabungan: {
    id: number;
    tanggal: string;
    jenis: 'setor' | 'tarik';
    nominal: number;
    keterangan: string | null;
  }[];
}

export interface PengumumanItem {
  id: number;
  judul: string;
  isi: string;
  tujuan: 'guru' | 'siswa' | 'semua';
  tujuan_label: string;
  tanggal_mulai: string | null;
  tanggal_selesai: string | null;
  pembuat: string | null;
  created_at: string | null;
}

export interface PengumumanResponse {
  pengumuman: PengumumanItem[];
}

export interface PengumumanManageItem extends PengumumanItem {
  is_aktif: boolean;
}

export interface PengumumanManageResponse {
  gemini_aktif: boolean;
  tujuan_opsi: Record<string, string>;
  pengumuman: PengumumanManageItem[];
}

export interface SiswaNotifikasiItem {
  id: number;
  kategori: string;
  judul: string;
  isi: string;
  dibaca_at: string | null;
  created_at: string | null;
}

export interface SiswaNotifikasiResponse {
  unread_count: number;
  items: SiswaNotifikasiItem[];
}

export interface GuruKeuanganResponse {
  ringkasan: {
    total_diterima: number;
    total_belum_dibayar: number;
    jumlah_slip: number;
  };
  slip: {
    id: number;
    periode: string;
    gaji_pokok: number;
    tunjangan: number;
    potongan: number;
    bersih: number;
    sudah_dibayar: boolean;
    tanggal_bayar: string | null;
    catatan: string | null;
  }[];
}

export interface PerpustakaanBukuItem {
  id: number;
  judul: string;
  penulis: string | null;
  penerbit: string | null;
  tahun_terbit: number | null;
  isbn: string | null;
  kategori: string;
  kategori_label: string;
  tingkat: number | null;
  tingkat_label: string;
  mapel: string | null;
  deskripsi: string | null;
  sampul_url: string | null;
  jumlah_dibaca: number;
  baca_url: string;
}

export interface PerpustakaanResponse {
  kategori_opsi: Record<string, string>;
  tingkat_opsi: Record<string, string>;
  buku: PerpustakaanBukuItem[];
}

export interface TahunAjaranInfo {
  id: number;
  nama: string;
  semester: string;
}

export interface PelajaranItem {
  id: number;
  jp_ke: number;
  waktu: string | null;
  mulai?: string | null;
  selesai?: string | null;
  kelas: string;
  mapel: string;
  singkatan: string | null;
}

export interface PengaturanPresensiInfo {
  aktif: boolean;
  nama_lokasi: string;
  latitude: number | null;
  longitude: number | null;
  radius_meter: number;
  jam_mulai: string;
  jam_selesai: string;
  wajib_foto: boolean;
}

export interface BerandaResponse {
  tanggal: string;
  hari_ini: string;
  peran: {
    is_wali_kelas: boolean;
    is_piket: boolean;
    is_pembina_ekskul: boolean;
    kelas_perwalian: { id: number; nama: string }[];
    ekskul_binaan: { id: number; nama: string }[];
  };
  kehadiran_gtk_hari_ini: {
    status: string;
    label: string;
    dicatat_pada: string | null;
    jarak_meter?: number | null;
    punya_foto?: boolean;
    foto_url?: string | null;
  } | null;
  pengaturan_presensi?: PengaturanPresensiInfo;
  tugas: {
    total: number;
    selesai: number;
    belum: number;
    persen: number;
    items: {
      id: string;
      kategori: string;
      judul: string;
      ringkasan: string;
      status: 'selesai' | 'sebagian' | 'belum';
      labelStatus: string;
    }[];
  };
  jadwal_hari_ini: PelajaranItem[];
  agenda: {
    id: number;
    nama: string;
    rentang: string;
    jenis: string;
    keterangan: string | null;
  }[];
}

export interface JadwalHari {
  hari: number;
  label: string;
  pelajaran: PelajaranItem[];
}

export interface JadwalResponse {
  jadwal_terbit: boolean;
  hari_ini: { hari: number; label: string } | null;
  hari: JadwalHari[];
}

export interface KelasOption {
  id: number;
  nama: string;
  tingkat: number;
  sudah_presensi?: boolean;
  tercatat?: number;
  total_siswa?: number;
}

export interface PresensiOpsiResponse {
  tanggal: string;
  piket: boolean;
  boleh_kelas?: boolean;
  mode_presensi_kelas?: 'konvensional' | 'digital';
  status_opsi: Record<string, string>;
  kelas: KelasOption[];
}

export interface PresensiSiswaRow {
  siswa_id: number;
  nis: string | null;
  nama: string;
  status: string | null;
  jam_masuk?: string | null;
  jam_pulang?: string | null;
  terlambat_menit: number;
  catatan: string | null;
}

export interface PresensiSheetResponse {
  tanggal: string;
  kelas: { id: number; nama: string };
  versi: string;
  siswa: PresensiSiswaRow[];
}

export interface PresensiIbadahKelas {
  id: number;
  nama: string;
  tingkat: number;
  jumlah_siswa: number;
}

export interface PresensiIbadahItem {
  id: number;
  tanggal: string;
  kelas_id: number;
  kelas_nama: string;
  jenis: string;
  jenis_label: string;
  jumlah_siswa: number;
  jumlah_ikut: number;
  alasan_ketidakikutsertaan: string | null;
}

export interface PresensiIbadahResponse {
  tanggal: string;
  piket?: boolean;
  boleh_ibadah?: boolean;
  mode_presensi_ibadah?: 'konvensional' | 'digital';
  sesi_dzuhur?: { aktif: boolean; alasan: string | null };
  sesi_duha?: { aktif: boolean; alasan: string | null };
  jenis_opsi: Record<string, string>;
  kelas: PresensiIbadahKelas[];
  riwayat: PresensiIbadahItem[];
}

export interface PertemuanItem {
  sumber_jadwal: string;
  guru_id: number;
  kelas_id: number;
  nama_guru: string;
  nama_kelas: string;
  nama_mapel: string;
  jp_mulai: number;
  jp_selesai: number;
  waktu: string | null;
  status: string;
  materi: string | null;
  kegiatan: string | null;
  refleksi: string | null;
  tindak_lanjut: string | null;
  alasan: string | null;
  pelaksana_id: number | null;
}

export interface PresensiKelasSummary {
  terisi: boolean;
  hadir: number;
  sakit: number;
  izin: number;
  alpa: number;
  tidak_hadir: { nama: string; status_label: string }[];
}

export interface JurnalListResponse {
  tanggal: string;
  piket: boolean;
  butuh_presensi_gtk?: boolean;
  gemini_aktif?: boolean;
  status_opsi: Record<string, string>;
  guru_opsi: { id: number; nama: string }[];
  presensi_kelas?: Record<string, PresensiKelasSummary>;
  pertemuan: PertemuanItem[];
}

export interface KehadiranGtkResponse {
  tanggal: string;
  bisa_catat_piket: boolean;
  pengaturan_presensi?: PengaturanPresensiInfo;
  status_opsi: Record<string, string>;
  gtk_opsi: { id: number; nama: string }[];
  riwayat: {
    id: number;
    tanggal: string;
    gtk_id: number;
    gtk_nama: string;
    status: string;
    status_label: string;
    catatan: string | null;
    jarak_meter?: number | null;
    punya_foto?: boolean;
    foto_url?: string | null;
    waktu: string | null;
  }[];
}

export interface PiketResponse {
  tanggal: string;
  jenis_opsi: Record<string, string>;
  kelas_opsi: { id: number; nama: string }[];
  gtk_opsi: { id: number; nama: string }[];
  catatan: {
    id: number;
    tanggal: string;
    jenis: string;
    jenis_label: string;
    kelas: string | null;
    siswa: string | null;
    gtk: string | null;
    kejadian: string;
    tindak_lanjut: string | null;
    terlambat_menit: number;
    jam_pelajaran: string | null;
  }[];
}

export interface PermintaanJadwalResponse {
  jenis_opsi: Record<string, string>;
  sifat_opsi: Record<string, string>;
  hari_opsi: Record<string, string>;
  mapel_opsi: Record<string, string>;
  items: {
    id: number;
    jenis: string;
    jenis_label: string;
    sifat: string;
    sifat_label: string;
    hari: number[];
    jp_mulai: number | null;
    jp_selesai: number | null;
    mapel: string | null;
    keterangan: string | null;
    is_aktif: boolean;
  }[];
}

export interface NilaiOpsiResponse {
  tahun_ajaran_aktif_id: number | null;
  semester_aktif: number;
  semester_opsi: Record<string, string>;
  penugasan: {
    tahun_ajaran_id: number;
    tahun_ajaran: string;
    kelas_id: number;
    kelas: string;
    mata_pelajaran_id: number;
    mapel: string;
    kkm: number;
  }[];
  kelas_perwalian: { id: number; nama: string }[];
}

export interface SumatifSlotPayload {
  nomor: number;
  materi: string;
  kktp: number;
  nilai: Record<string, number | null>;
}

export interface SasPayload {
  materi: string;
  nilai: Record<string, number | null>;
}

export interface NilaiSheetResponse {
  kkm: number;
  kolom_nilai: Record<string, string>;
  pakai_predikat: boolean;
  pakai_capaian?: boolean;
  pakai_sumatif_sas?: boolean;
  predikat_sikap: string[];
  sumatif?: SumatifSlotPayload[];
  sas?: SasPayload;
  siswa: {
    siswa_id: number;
    nis: string | null;
    nama: string;
    terkunci: boolean;
    rata_sumatif?: number | null;
    nilai_sas?: number | null;
    nilai_pengetahuan: number | null;
    nilai_keterampilan: number | null;
    nilai_akhir: number | null;
    sikap: string | null;
    capaian_kompetensi: string | null;
  }[];
}

export interface GuruPelanggaranItem {
  id: number;
  siswa_id: number;
  siswa_nama: string;
  siswa_nis: string | null;
  kelas: string;
  tanggal: string;
  kategori: 'ringan' | 'sedang' | 'berat';
  pelanggaran: string;
  poin: number;
  status: 'proses' | 'selesai';
  tindak_lanjut: string | null;
  pencatat: string;
  milik_sendiri: boolean;
}

export interface GuruPelanggaranResponse {
  tahun_ajaran: string | null;
  kelas_opsi: { id: number; nama: string }[];
  siswa_opsi: {
    id: number;
    nis: string | null;
    nama: string;
    kelas_id: number | null;
    kelas: string;
  }[];
  riwayat: GuruPelanggaranItem[];
}

export interface LegerResponse {
  judul: string;
  keterangan_kolom: string;
  mapel: { id: number; nama: string; singkatan: string | null }[];
  baris: {
    siswa_id: number;
    nis: string | null;
    nama: string;
    jumlah: number;
    rata_rata: number | null;
    peringkat: number | null;
    nilai: { mapel_id: number; skor: Record<string, number | null>; kkm: number }[];
  }[];
}

export interface RaporResponse {
  keputusan_opsi: Record<string, string>;
  rapor: {
    id: number;
    siswa_id: number;
    nis: string | null;
    nama: string;
    sakit: number;
    izin: number;
    tanpa_keterangan: number;
    catatan: string | null;
    keputusan: string | null;
    keputusan_label: string | null;
  }[];
}

export interface PerangkatResponse {
  tahun_ajaran: string | null;
  ringkasan: BerandaResponse['tugas'];
  penugasan: { id: number; kelas: string; mapel: string; singkatan: string | null }[];
  dokumen: {
    atp: number;
    prota: number;
    prosem: number;
    perangkat_ajar: number;
  };
}

export interface OrganisasiAnggotaItem {
  id: number;
  siswa_id: number;
  nama: string;
  nis: string | null;
  kelas: string;
  jabatan: string;
  catatan: string | null;
}

export interface OrganisasiSiswaOption {
  id: number;
  nama: string;
  nis: string | null;
  kelas: string;
}

export interface OrganisasiResponse {
  tanggal: string;
  ekskul: {
    id: number;
    nama: string;
    anggota_count: number;
    anggota?: OrganisasiAnggotaItem[];
    kegiatan: {
      id: number;
      tanggal: string;
      materi: string;
      jumlah_hadir: number;
      catatan: string | null;
    }[];
  }[];
  siswa_opsi?: OrganisasiSiswaOption[];
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function defaultApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured && configured.trim() !== '') {
    return configured.replace(/\/+$/, '');
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api/v1'
    : 'http://127.0.0.1:8000/api/v1';
}

export interface MonitoringEksekutifResponse {
  tanggal: string;
  ringkasan: {
    siswa_aktif: number;
    gtk_aktif: number;
    jurnal_total: number;
    jurnal_selesai: number;
    pemasukan_bulan_ini: number;
    pengeluaran_bulan_ini: number;
  };
  presensi_siswa: { hadir: number; sakit: number; izin: number; alpa: number };
  presensi_gtk: { hadir: number; sakit: number; izin: number; alpa: number };
}

export interface MonitoringKeuanganResponse {
  ringkasan: {
    pemasukan_bulan_ini: number;
    pengeluaran_bulan_ini: number;
    saldo_kas: number;
    total_sisa_tagihan: number;
    total_saldo_tabungan: number;
  };
  transaksi_terbaru: {
    id: number;
    tanggal: string;
    jenis: string;
    kategori: string;
    uraian: string;
    nominal: number;
  }[];
}

export interface MonitoringKurikulumResponse {
  tanggal: string;
  tahun_ajaran: string | null;
  perangkat: { atp: number; prota: number; prosem: number; perangkat_ajar: number };
  jurnal_hari_ini: {
    total: number;
    terlaksana: number;
    digantikan: number;
    tidak_terlaksana: number;
    belum_dicatat: number;
  };
  rapor: { total: number; terkunci: number };
}

export interface MonitoringKesiswaanResponse {
  presensi_bulan_ini: { hadir: number; sakit: number; izin: number; alpa: number };
  ibadah_bulan_ini: { jumlah_kegiatan: number; persen_rata_rata: number };
  total_pelanggaran_bulan_ini: number;
  pelanggaran_terbaru: {
    id: number;
    tanggal: string;
    siswa: string;
    kelas: string;
    kategori: string;
    uraian: string;
    poin: number;
  }[];
}

export interface MonitoringTataUsahaResponse {
  ringkasan: {
    siswa_aktif: number;
    gtk_aktif: number;
    surat_masuk_bulan_ini: number;
    surat_keluar_bulan_ini: number;
    ppdb_total: number;
    ppdb_diterima: number;
  };
  surat_terbaru: {
    id: number;
    arah: string;
    nomor: string;
    perihal: string;
    tanggal: string;
  }[];
}

export interface MonitoringAkreditasiResponse {
  edm: {
    judul: string;
    status: string;
    total_indikator: number;
    rata_skor: number | null;
  };
  dokumen_rekap: { final: number; draf: number; belum: number };
  dokumen: {
    id: number;
    kode: string;
    judul: string;
    kategori: string;
    status: string;
  }[];
}

export async function getApiUrl(): Promise<string> {
  const saved = await getStoredItem(API_URL_KEY);
  return saved && saved.trim() !== '' ? saved.replace(/\/+$/, '') : defaultApiUrl();
}

export function resolveMediaUrl(url: string, activeApiUrl: string): string {
  const apiIndex = url.indexOf('/api/v1');
  if (apiIndex !== -1) {
    return `${activeApiUrl.replace(/\/+$/, '')}${url.slice(apiIndex + '/api/v1'.length)}`;
  }
  return url;
}

export async function setApiUrl(url: string): Promise<void> {
  const normalized = url.trim().replace(/\/+$/, '');
  if (normalized === '') {
    await deleteStoredItem(API_URL_KEY);
    return;
  }
  await setStoredItem(API_URL_KEY, normalized);
}

export async function getToken(): Promise<string | null> {
  return getStoredItem(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  await setStoredItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await deleteStoredItem(TOKEN_KEY);
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    auth?: boolean;
  } = {},
): Promise<T> {
  const baseUrl = await getApiUrl();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (options.auth !== false) {
    const token = await getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = {};
    }
  }

  if (!response.ok) {
    const errors = json.errors as Record<string, string[]> | undefined;
    const firstError = errors ? Object.values(errors).flat()[0] : undefined;
    const message =
      firstError ||
      (typeof json.message === 'string' && json.message) ||
      `Permintaan gagal (${response.status})`;
    throw new ApiError(message, response.status, errors);
  }

  return json as T;
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  const baseUrl = await getApiUrl();
  const token = await getToken();

  if (Platform.OS === 'web') {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const text = await response.text();
    let json: Record<string, unknown> = {};
    if (text) {
      try {
        json = JSON.parse(text) as Record<string, unknown>;
      } catch {
        json = {};
      }
    }

    if (!response.ok) {
      const errors = json.errors as Record<string, string[]> | undefined;
      const firstError = errors ? Object.values(errors).flat()[0] : undefined;
      const message =
        firstError ||
        (typeof json.message === 'string' && json.message) ||
        `Unggahan gagal (${response.status})`;
      throw new ApiError(message, response.status, errors);
    }

    return json as T;
  }

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${baseUrl}${path}`);
    xhr.setRequestHeader('Accept', 'application/json');
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.onload = () => {
      let json: Record<string, unknown> = {};
      if (xhr.responseText) {
        try {
          json = JSON.parse(xhr.responseText) as Record<string, unknown>;
        } catch {
          json = {};
        }
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(json as T);
        return;
      }

      const errors = json.errors as Record<string, string[]> | undefined;
      const firstError = errors ? Object.values(errors).flat()[0] : undefined;
      const message =
        firstError ||
        (typeof json.message === 'string' && json.message) ||
        `Unggahan gagal (${xhr.status})`;
      reject(new ApiError(message, xhr.status, errors));
    };

    xhr.onerror = () => {
      reject(new ApiError('Koneksi ke server gagal saat mengunggah foto.', 0));
    };

    xhr.send(formData);
  });
}
