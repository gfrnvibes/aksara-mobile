import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { DatePickerField } from '@/src/components/DatePickerField';
import { useAuth } from '@/src/context/AuthContext';
import {
  apiRequest,
  JurnalListResponse,
  PertemuanItem,
  PresensiKelasSummary,
} from '@/src/lib/api';

interface JurnalSiswaRow {
  siswa_id: number;
  nis: string | null;
  nama: string;
  status: string;
}

const STATUS_KODE: { key: string; label: string; color: string }[] = [
  { key: 'hadir', label: 'H', color: '#065f46' },
  { key: 'terlambat', label: 'T', color: '#0d9488' },
  { key: 'pulang_awal', label: 'P', color: '#7c3aed' },
  { key: 'sakit', label: 'S', color: '#d97706' },
  { key: 'izin', label: 'I', color: '#0284c7' },
  { key: 'alpa', label: 'A', color: '#dc2626' },
];

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function JurnalMengajarPanel({ onSavedPresensi }: { onSavedPresensi?: () => void }) {
  const router = useRouter();
  const { user } = useAuth();
  const [tanggal, setTanggal] = useState(todayIso);
  const [pertemuan, setPertemuan] = useState<PertemuanItem[]>([]);
  const [presensiMap, setPresensiMap] = useState<Record<string, PresensiKelasSummary>>({});
  const [butuhPresensiGtk, setButuhPresensiGtk] = useState(false);
  const [statusOpsi, setStatusOpsi] = useState<Record<string, string>>({
    terlaksana: 'Terlaksana',
    kegiatan_pengganti: 'Kegiatan pengganti',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<PertemuanItem | null>(null);
  const [geminiAktif, setGeminiAktif] = useState(false);
  const [catatanAsli, setCatatanAsli] = useState('');
  const [dibantuAi, setDibantuAi] = useState(false);
  const [rapikanLoading, setRapikanLoading] = useState(false);
  const [status, setStatus] = useState('terlaksana');
  const [materi, setMateri] = useState('');
  const [kegiatan, setKegiatan] = useState('');
  const [refleksi, setRefleksi] = useState('');
  const [alasan, setAlasan] = useState('');

  // Integrated class attendance inside journal modal
  const [isiPresensi, setIsiPresensi] = useState(false);
  const [siswaRows, setSiswaRows] = useState<JurnalSiswaRow[]>([]);
  const [siswaLoading, setSiswaLoading] = useState(false);

  const loadJurnal = useCallback(async () => {
    setLoading(true);
    try {
      setError(null);
      const res = await apiRequest<JurnalListResponse>(
        `/guru/jurnal?tanggal=${encodeURIComponent(tanggal)}`,
      );
      setPertemuan(res.pertemuan);
      setPresensiMap(res.presensi_kelas ?? {});
      setButuhPresensiGtk(Boolean(res.butuh_presensi_gtk));
      setStatusOpsi(res.status_opsi);
      setGeminiAktif(Boolean(res.gemini_aktif));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat jurnal mengajar.');
    } finally {
      setLoading(false);
    }
  }, [tanggal]);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        void loadJurnal();
      }, 0);
      return () => clearTimeout(timer);
    }, [loadJurnal]),
  );

  function promptPresensiGtk(): boolean {
    if (!butuhPresensiGtk) {
      return false;
    }

    Alert.alert(
      'Presensi GTK Diperlukan',
      'Anda belum melakukan Presensi GTK hari ini. Silakan lakukan presensi lokasi & selfie terlebih dahulu.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Presensi Sekarang',
          onPress: () => router.push('/presensi-lokasi'),
        },
      ],
    );
    return true;
  }

  async function handleHadir(item: PertemuanItem) {
    if (promptPresensiGtk()) {
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>('/guru/jurnal/hadir', {
        method: 'POST',
        body: { tanggal, sumber_jadwal: item.sumber_jadwal },
      });
      Alert.alert('Berhasil', res.message);
      await loadJurnal();
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal mencatat kehadiran.');
    } finally {
      setSaving(false);
    }
  }

  async function openEditor(item: PertemuanItem) {
    if (item.guru_id === user?.gtk?.id && promptPresensiGtk()) {
      return;
    }
    setEditing(item);
    setStatus(
      item.status === 'belum_dicatat' || item.status === 'hadir' ? 'terlaksana' : item.status,
    );
    setCatatanAsli('');
    setDibantuAi(false);
    setMateri(item.materi ?? '');
    setKegiatan(item.kegiatan ?? '');
    setRefleksi(item.refleksi ?? '');
    setAlasan(item.alasan ?? '');

    setIsiPresensi(true);
    setSiswaLoading(true);
    try {
      const res = await apiRequest<{ terisi: boolean; siswa: JurnalSiswaRow[] }>(
        `/guru/jurnal/siswa?kelas_id=${item.kelas_id}&tanggal=${encodeURIComponent(tanggal)}&sumber_jadwal=${encodeURIComponent(item.sumber_jadwal)}`,
      );
      setSiswaRows(res.siswa ?? []);
    } catch {
      setSiswaRows([]);
    } finally {
      setSiswaLoading(false);
    }
  }

  function updateSiswaStatus(siswaId: number, nextStatus: string) {
    setSiswaRows((prev) =>
      prev.map((row) => (row.siswa_id === siswaId ? { ...row, status: nextStatus } : row)),
    );
  }

  async function handleRapikanAi() {
    if (!editing || !catatanAsli.trim()) {
      Alert.alert('Perhatian', 'Isi catatan singkat Anda terlebih dahulu.');
      return;
    }
    setRapikanLoading(true);
    try {
      const res = await apiRequest<{
        draf: { materi?: string; kegiatan?: string; refleksi?: string; tindak_lanjut?: string };
      }>('/guru/jurnal/rapikan', {
        method: 'POST',
        body: {
          tanggal,
          sumber_jadwal: editing.sumber_jadwal,
          catatan_asli: catatanAsli.trim(),
        },
      });
      if (res.draf.materi) setMateri(res.draf.materi);
      if (res.draf.kegiatan) setKegiatan(res.draf.kegiatan);
      if (res.draf.refleksi) setRefleksi(res.draf.refleksi);
      setDibantuAi(true);
      Alert.alert('Draf AI Siap', 'Periksa dan sesuaikan isi jurnal sebelum menyimpan.');
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal merapikan dengan Gemini.');
    } finally {
      setRapikanLoading(false);
    }
  }

  async function handleSaveJurnal() {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>('/guru/jurnal', {
        method: 'POST',
        body: {
          tanggal,
          sumber_jadwal: editing.sumber_jadwal,
          status,
          catatan_asli: catatanAsli.trim() || null,
          materi: materi.trim() || null,
          kegiatan: kegiatan.trim() || null,
          refleksi: refleksi.trim() || null,
          alasan: alasan.trim() || null,
          dibantu_ai: dibantuAi,
          presensi_baris:
            isiPresensi && siswaRows.length > 0
              ? siswaRows.map((r) => ({ siswa_id: r.siswa_id, status: r.status }))
              : undefined,
        },
      });
      setEditing(null);
      Alert.alert('Berhasil', res.message);
      await loadJurnal();
      if (isiPresensi && siswaRows.length > 0) {
        onSavedPresensi?.();
      }
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal menyimpan jurnal.');
    } finally {
      setSaving(false);
    }
  }

  const editingSummary = editing ? presensiMap[String(editing.kelas_id)] : undefined;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadJurnal} />}
    >
      <View style={styles.filterCard}>
        <Text style={styles.label}>Tanggal Pertemuan</Text>
        <View style={styles.dateRow}>
          <DatePickerField value={tanggal} maximumDate={new Date()} onChange={setTanggal} />
        </View>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#0f766e" style={styles.loader} />
      ) : pertemuan.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Tidak Ada Jadwal Mengajar</Text>
          <Text style={styles.emptyText}>
            Tidak ada jadwal mengajar pada tanggal ini, sehingga Anda tidak perlu mengisi jurnal maupun presensi GTK.
          </Text>
        </View>
      ) : (
        pertemuan.map((item) => {
          const pSum = presensiMap[String(item.kelas_id)];
          return (
            <View key={item.sumber_jadwal} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.jpBadge}>
                  JP {item.jp_mulai}–{item.jp_selesai}
                </Text>
                <Text style={styles.statusTag}>{item.status.replace('_', ' ')}</Text>
              </View>
              <Text style={styles.mapelTitle}>{item.nama_mapel}</Text>
              <Text style={styles.metaText}>
                Kelas {item.nama_kelas} · {item.waktu ?? 'Jam belum diatur'}
              </Text>
              {pSum?.terisi ? (
                <Text style={styles.presensiInfoOk}>
                  Presensi kelas: {pSum.hadir} Hadir, {pSum.sakit} Sakit, {pSum.izin} Izin,{' '}
                  {pSum.alpa} Alpa
                </Text>
              ) : (
                <Text style={styles.presensiInfoPending}>
                  Presensi harian kelas belum diisi (bisa sekalian diisi saat simpan jurnal)
                </Text>
              )}
              {item.materi && <Text style={styles.materiText}>Materi: {item.materi}</Text>}

              <View style={styles.actionRow}>
                {item.status === 'belum_dicatat' && item.guru_id === user?.gtk?.id && (
                  <Pressable
                    style={styles.secondaryBtn}
                    onPress={() => handleHadir(item)}
                    disabled={saving}
                  >
                    <Text style={styles.secondaryBtnText}>Hadir Mengajar</Text>
                  </Pressable>
                )}
                <Pressable style={styles.primaryBtn} onPress={() => openEditor(item)}>
                  <Text style={styles.primaryBtnText}>Isi / Koreksi Jurnal</Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}

      <Modal visible={editing !== null} animationType="slide" onRequestClose={() => setEditing(null)}>
        <ScrollView style={styles.modalContainer} contentContainerStyle={styles.modalContent}>
          <Text style={styles.modalTitle}>
            {editing?.nama_mapel} · Kelas {editing?.nama_kelas}
          </Text>

          {editingSummary?.terisi ? (
            <View style={styles.inheritedBox}>
              <Text style={styles.inheritedTitle}>
                Presensi Harian Sudah Diisi ({editingSummary.hadir} H · {editingSummary.sakit} S ·{' '}
                {editingSummary.izin} I · {editingSummary.alpa} A)
              </Text>
              <Text style={styles.inheritedSub}>
                Perubahan di bawah khusus untuk administrasi pertemuan ini (Terlambat / Pulang Awal / Bolos).
              </Text>
            </View>
          ) : null}

          <View style={styles.presensiSection}>
            <View style={styles.presensiHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.presensiTitle}>Presensi Pertemuan Mapel</Text>
                <Text style={styles.presensiLegend}>
                  H: Hadir · T: Terlambat · P: Pulang Awal · S: Sakit · I: Izin · A: Alpa
                </Text>
              </View>
              <Pressable onPress={() => setIsiPresensi((v) => !v)}>
                <Text style={styles.presensiToggleText}>
                  {isiPresensi ? 'Sembunyikan' : 'Tampilkan'}
                </Text>
              </Pressable>
            </View>
            {isiPresensi ? (
              siswaLoading ? (
                <ActivityIndicator size="small" color="#065f46" />
              ) : (
                <View style={styles.siswaList}>
                  {siswaRows.map((s) => (
                    <View key={s.siswa_id} style={styles.siswaRow}>
                      <Text style={styles.siswaNama} numberOfLines={1}>
                        {s.nama}
                      </Text>
                      <View style={styles.kodeRow}>
                        {STATUS_KODE.map((st) => {
                          const active = s.status === st.key;
                          return (
                            <Pressable
                              key={st.key}
                              style={[
                                styles.kodeBtn,
                                active && { backgroundColor: st.color, borderColor: st.color },
                              ]}
                              onPress={() => updateSiswaStatus(s.siswa_id, st.key)}
                            >
                              <Text style={[styles.kodeText, active && styles.kodeTextActive]}>
                                {st.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                </View>
              )
            ) : null}
          </View>

          <Text style={styles.label}>Status</Text>
          <View style={styles.statusRow}>
            {Object.entries(statusOpsi).map(([key, label]) => {
              const active = status === key;
              return (
                <Pressable
                  key={key}
                  style={[styles.statusPill, active && styles.statusPillActive]}
                  onPress={() => setStatus(key)}
                >
                  <Text style={[styles.statusPillText, active && styles.statusPillTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Catatan Singkat Anda</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={catatanAsli}
            onChangeText={setCatatanAsli}
            multiline
            placeholder="Tuliskan yang benar-benar dilaksanakan di kelas"
          />
          {geminiAktif && (
            <Pressable style={styles.aiBtn} onPress={handleRapikanAi} disabled={rapikanLoading}>
              <Ionicons name="sparkles" size={16} color="#ffffff" />
              <Text style={styles.aiBtnText}>
                {rapikanLoading ? 'Merapikan dengan Gemini...' : 'Rapikan dengan Gemini'}
              </Text>
            </Pressable>
          )}

          <Text style={styles.label}>Materi</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={materi}
            onChangeText={setMateri}
            multiline
            placeholder="Tuliskan materi pokok yang diajarkan"
          />

          <Text style={styles.label}>Kegiatan Pembelajaran</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={kegiatan}
            onChangeText={setKegiatan}
            multiline
            placeholder="Ringkasan kegiatan di kelas"
          />

          <Text style={styles.label}>Refleksi</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={refleksi}
            onChangeText={setRefleksi}
            multiline
            placeholder="Catatan refleksi (opsional)"
          />

          <Text style={styles.label}>Alasan koreksi / tanggal lampau</Text>
          <TextInput
            style={styles.input}
            value={alasan}
            onChangeText={setAlasan}
            placeholder="Wajib jika tanggal lampau atau kegiatan pengganti"
          />

          <View style={styles.modalActions}>
            <Pressable style={styles.cancelBtn} onPress={() => setEditing(null)}>
              <Text style={styles.cancelBtnText}>Batal</Text>
            </Pressable>
            <Pressable style={styles.saveBtn} onPress={handleSaveJurnal} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? 'Menyimpan...' : 'Simpan Jurnal'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  content: { padding: 16, paddingBottom: 32 },
  filterCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dateRow: { flexDirection: 'row', gap: 8 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: '#b91c1c', fontSize: 13 },
  loader: { marginTop: 32 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  emptyText: { fontSize: 13, color: '#64748b', marginTop: 4 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  jpBadge: {
    backgroundColor: '#ecfdf5',
    color: '#065f46',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusTag: { fontSize: 12, fontWeight: '600', color: '#475569', textTransform: 'capitalize' },
  mapelTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  metaText: { fontSize: 13, color: '#64748b', marginTop: 2 },
  presensiInfoOk: { fontSize: 12, color: '#065f46', fontWeight: '600', marginTop: 6 },
  presensiInfoPending: { fontSize: 12, color: '#b45309', fontWeight: '600', marginTop: 6 },
  materiText: { fontSize: 13, color: '#334155', marginTop: 8 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#0f766e',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#0f766e', fontWeight: '700', fontSize: 13 },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#0f766e',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  modalContainer: { flex: 1, backgroundColor: '#ffffff' },
  modalContent: { padding: 20, paddingBottom: 40 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a', marginBottom: 14 },
  inheritedBox: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  inheritedTitle: { fontSize: 12, fontWeight: '700', color: '#065f46' },
  inheritedSub: { fontSize: 12, color: '#047857', marginTop: 3 },
  presensiSection: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  presensiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  presensiTitle: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  presensiLegend: { fontSize: 10, color: '#64748b', marginTop: 2 },
  presensiToggleText: { fontSize: 12, fontWeight: '700', color: '#0f766e' },
  siswaList: { gap: 6 },
  siswaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  siswaNama: { flex: 1, fontSize: 13, fontWeight: '600', color: '#0f172a' },
  kodeRow: { flexDirection: 'row', gap: 4 },
  kodeBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kodeText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  kodeTextActive: { color: '#ffffff' },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  statusPillActive: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  statusPillText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  statusPillTextActive: { color: '#ffffff' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    marginBottom: 14,
  },
  textArea: { minHeight: 84, textAlignVertical: 'top' },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#d97706',
    borderRadius: 10,
    paddingVertical: 10,
    marginBottom: 14,
  },
  aiBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelBtnText: { color: '#334155', fontWeight: '700', fontSize: 15 },
  saveBtn: {
    flex: 1,
    backgroundColor: '#0f766e',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
});
