import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { DatePickerField } from '@/src/components/DatePickerField';
import { JurnalMengajarPanel } from '@/src/components/JurnalMengajarPanel';
import { SwipeTabScreen } from '@/src/components/SwipeTabScreen';
import { TabHeader } from '@/src/components/TabHeader';
import {
  apiRequest,
  KelasOption,
  PresensiIbadahItem,
  PresensiIbadahKelas,
  PresensiIbadahResponse,
  PresensiOpsiResponse,
  PresensiSheetResponse,
  PresensiSiswaRow,
} from '@/src/lib/api';

type PresensiTab = 'kelas' | 'jurnal' | 'ibadah';

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function PresensiScreen() {
  const [activeTab, setActiveTab] = useState<PresensiTab>('kelas');

  // --- Presensi Kelas state ---
  const [tanggal, setTanggal] = useState(todayIso);
  const [bolehKelas, setBolehKelas] = useState(false);
  const [isPiket, setIsPiket] = useState(false);
  const [modeKelas, setModeKelas] = useState<'konvensional' | 'digital'>('konvensional');
  const [kelasList, setKelasList] = useState<KelasOption[]>([]);
  const [statusOpsi, setStatusOpsi] = useState<Record<string, string>>({
    hadir: 'Hadir',
    sakit: 'Sakit',
    izin: 'Izin',
    alpa: 'Alpa',
  });
  const [selectedKelasId, setSelectedKelasId] = useState<number | null>(null);
  const selectedKelasRef = useRef<number | null>(null);
  const sheetReqSeq = useRef(0);
  const [versi, setVersi] = useState('');
  const [rows, setRows] = useState<PresensiSiswaRow[]>([]);
  const [alasan, setAlasan] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Presensi Ibadah state ---
  const [ibadahTanggal, setIbadahTanggal] = useState(todayIso);
  const [bolehIbadah, setBolehIbadah] = useState(false);
  const [modeIbadah, setModeIbadah] = useState<'konvensional' | 'digital'>('konvensional');
  const [sesiDzuhur, setSesiDzuhur] = useState<{ aktif: boolean; alasan: string | null } | null>(null);
  const [sesiDuha, setSesiDuha] = useState<{ aktif: boolean; alasan: string | null } | null>(null);
  const [ibadahKelasList, setIbadahKelasList] = useState<PresensiIbadahKelas[]>([]);
  const [ibadahJenisOpsi, setIbadahJenisOpsi] = useState<Record<string, string>>({
    sholat_berjamaah: 'Sholat Berjamaah',
    tadarus: 'Tadarus Bersama',
    infaq_mingguan: 'Infaq Mingguan',
    ibadah_lain: 'Ibadah Rutin Lainnya',
  });
  const [ibadahSelectedKelasId, setIbadahSelectedKelasId] = useState<number | null>(null);
  const ibadahSelectedKelasRef = useRef<number | null>(null);
  const [ibadahJenis, setIbadahJenis] = useState<string>('sholat_berjamaah');
  const [jumlahSiswa, setJumlahSiswa] = useState('');
  const [jumlahIkut, setJumlahIkut] = useState('');
  const [alasanIbadah, setAlasanIbadah] = useState('');
  const [ibadahRiwayat, setIbadahRiwayat] = useState<PresensiIbadahItem[]>([]);
  const [ibadahLoading, setIbadahLoading] = useState(false);
  const [ibadahSaving, setIbadahSaving] = useState(false);
  const [ibadahError, setIbadahError] = useState<string | null>(null);

  selectedKelasRef.current = selectedKelasId;
  ibadahSelectedKelasRef.current = ibadahSelectedKelasId;

  const loadSheet = useCallback(async (kelasId: number, tgl: string) => {
    const seq = ++sheetReqSeq.current;
    try {
      setError(null);
      const sheet = await apiRequest<PresensiSheetResponse>(
        `/guru/presensi?kelas_id=${kelasId}&tanggal=${encodeURIComponent(tgl)}`,
      );
      if (seq !== sheetReqSeq.current) return;
      setVersi(sheet.versi);
      setRows(
        sheet.siswa.map((s) => ({
          ...s,
          status: s.status ?? 'hadir',
        })),
      );
    } catch (err) {
      if (seq !== sheetReqSeq.current) return;
      setRows([]);
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar siswa.');
    }
  }, []);

  const loadOpsi = useCallback(
    async (tgl: string) => {
      setLoading(true);
      try {
        setError(null);
        const opsi = await apiRequest<PresensiOpsiResponse>(
          `/guru/presensi/opsi?tanggal=${encodeURIComponent(tgl)}`,
        );
        const canClass = Boolean(opsi.boleh_kelas ?? (opsi.piket || opsi.kelas.length > 0));
        setBolehKelas(canClass);
        setIsPiket(Boolean(opsi.piket));
        if (!canClass) {
          setActiveTab((prev) => (prev === 'kelas' ? 'jurnal' : prev));
        }
        setModeKelas(opsi.mode_presensi_kelas ?? 'konvensional');
        setKelasList(opsi.kelas);
        setStatusOpsi(opsi.status_opsi);
        const currentKelas = selectedKelasRef.current;
        const nextKelas =
          opsi.kelas.find((k) => k.id === currentKelas)?.id ?? opsi.kelas[0]?.id ?? null;
        setSelectedKelasId(nextKelas);
        if (nextKelas !== null) {
          await loadSheet(nextKelas, tgl);
        } else {
          setRows([]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat opsi kelas.');
      } finally {
        setLoading(false);
      }
    },
    [loadSheet],
  );

  const loadIbadah = useCallback(async (tgl: string) => {
    setIbadahLoading(true);
    try {
      setIbadahError(null);
      const res = await apiRequest<PresensiIbadahResponse>(
        `/guru/presensi-ibadah?tanggal=${encodeURIComponent(tgl)}`,
      );
      const allowed = Boolean(res.boleh_ibadah ?? res.kelas.length > 0);
      setBolehIbadah(allowed);
      if (!allowed) {
        setActiveTab('kelas');
      }
      setModeIbadah(res.mode_presensi_ibadah ?? 'konvensional');
      setSesiDzuhur(res.sesi_dzuhur ?? null);
      setSesiDuha(res.sesi_duha ?? null);
      setIbadahKelasList(res.kelas);
      setIbadahJenisOpsi(res.jenis_opsi);
      setIbadahRiwayat(res.riwayat);

      const currentId = ibadahSelectedKelasRef.current;
      const nextKelas = res.kelas.find((k) => k.id === currentId) ?? res.kelas[0] ?? null;
      setIbadahSelectedKelasId(nextKelas?.id ?? null);
      if (nextKelas && nextKelas.jumlah_siswa > 0) {
        const jmlStr = String(nextKelas.jumlah_siswa);
        setJumlahSiswa((prev) => prev || jmlStr);
        setJumlahIkut((prev) => prev || jmlStr);
      }
    } catch (err) {
      setIbadahError(err instanceof Error ? err.message : 'Gagal memuat data presensi ibadah.');
    } finally {
      setIbadahLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOpsi(todayIso());
      void loadIbadah(todayIso());
    }, 0);
    return () => clearTimeout(timer);
  }, [loadOpsi, loadIbadah]);

  function updateStatus(siswaId: number, status: string) {
    setRows((prev) =>
      prev.map((row) =>
        row.siswa_id === siswaId
          ? { ...row, status, terlambat_menit: status === 'hadir' ? row.terlambat_menit : 0 }
          : row,
      ),
    );
  }

  function markAllHadir() {
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        status: 'hadir',
        terlambat_menit: 0,
      })),
    );
  }

  async function handleSave() {
    if (selectedKelasId === null || rows.length === 0) return;

    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ message: string; versi: string }>('/guru/presensi', {
        method: 'POST',
        body: {
          kelas_id: selectedKelasId,
          tanggal,
          versi,
          alasan: alasan.trim() || null,
          baris: rows.map((r) => ({
            siswa_id: r.siswa_id,
            status: r.status ?? 'hadir',
            terlambat_menit: r.terlambat_menit ?? 0,
            catatan: r.catatan ?? null,
          })),
        },
      });
      setVersi(res.versi);
      setAlasan('');
      Alert.alert('Berhasil', res.message);
      void loadOpsi(tanggal);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan presensi.');
    } finally {
      setSaving(false);
    }
  }

  function handleSelectIbadahKelas(kelas: PresensiIbadahKelas) {
    setIbadahSelectedKelasId(kelas.id);
    const total = Math.max(kelas.jumlah_siswa, 0);
    if (total > 0) {
      setJumlahSiswa(String(total));
      setJumlahIkut(String(total));
    }
  }

  async function handleSaveIbadah() {
    if (ibadahSelectedKelasId === null) {
      setIbadahError('Pilih kelas terlebih dahulu.');
      return;
    }

    const total = Number.parseInt(jumlahSiswa, 10);
    const ikut = Number.parseInt(jumlahIkut, 10);
    if (!Number.isFinite(total) || total < 1) {
      setIbadahError('Jumlah siswa di kelas harus minimal 1.');
      return;
    }
    if (!Number.isFinite(ikut) || ikut < 0 || ikut > total) {
      setIbadahError('Jumlah siswa yang mengikuti harus antara 0 dan jumlah siswa.');
      return;
    }

    setIbadahSaving(true);
    setIbadahError(null);
    try {
      const res = await apiRequest<{ message: string; item: PresensiIbadahItem }>(
        '/guru/presensi-ibadah',
        {
          method: 'POST',
          body: {
            kelas_id: ibadahSelectedKelasId,
            tanggal: ibadahTanggal,
            jenis: ibadahJenis,
            jumlah_siswa: total,
            jumlah_ikut: ikut,
            alasan_ketidakikutsertaan: alasanIbadah.trim() || null,
          },
        },
      );
      setAlasanIbadah('');
      Alert.alert('Berhasil', res.message);
      await loadIbadah(ibadahTanggal);
    } catch (err) {
      setIbadahError(err instanceof Error ? err.message : 'Gagal menyimpan presensi ibadah.');
    } finally {
      setIbadahSaving(false);
    }
  }

  function handleTiadakanIbadah() {
    Alert.alert(
      'Tiadakan Ibadah Hari Ini',
      `Tandai ${ibadahJenisOpsi[ibadahJenis] ?? ibadahJenis} ditiadakan pada ${ibadahTanggal} (misal pulang lebih awal)? Siswa tidak akan di-alfa-kan.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Tiadakan',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest<{ message: string }>('/guru/presensi-ibadah/tiadakan', {
                method: 'POST',
                body: {
                  tanggal: ibadahTanggal,
                  jenis: ibadahJenis,
                  keterangan: 'Pulang lebih awal / ditiadakan oleh petugas.',
                },
              });
              Alert.alert('Berhasil', res.message);
              await loadIbadah(ibadahTanggal);
            } catch (err) {
              Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal meniadakan sesi.');
            }
          },
        },
      ],
    );
  }

  async function handleAktifkanIbadah() {
    try {
      const res = await apiRequest<{ message: string }>('/guru/presensi-ibadah/aktifkan', {
        method: 'POST',
        body: { tanggal: ibadahTanggal, jenis: ibadahJenis },
      });
      Alert.alert('Berhasil', res.message);
      await loadIbadah(ibadahTanggal);
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal mengaktifkan sesi.');
    }
  }

  function handleDeleteIbadah(item: PresensiIbadahItem) {
    Alert.alert(
      'Hapus Catatan Ibadah',
      `Hapus catatan ${item.jenis_label} kelas ${item.kelas_nama} (${item.tanggal})?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiRequest(`/guru/presensi-ibadah/${item.id}`, { method: 'DELETE' });
              setIbadahRiwayat((prev) => prev.filter((r) => r.id !== item.id));
            } catch (err) {
              Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal menghapus catatan.');
            }
          },
        },
      ],
    );
  }

  const showTabs = bolehKelas || bolehIbadah;

  return (
    <SwipeTabScreen current="presensi">
      <TabHeader
        title={showTabs ? 'Presensi & Jurnal' : 'Jurnal Mengajar'}
        subtitle={
          !showTabs || activeTab === 'jurnal'
            ? 'Catat kehadiran mengajar, materi, & presensi pertemuan'
            : activeTab === 'kelas'
              ? 'Catat kehadiran harian siswa per kelas'
              : 'Catat pembiasaan ibadah siswa per kelas'
        }
      />

      {showTabs ? (
        <View style={styles.tabBar}>
          {bolehKelas ? (
            <Pressable
              style={[styles.tabBtn, activeTab === 'kelas' && styles.tabBtnActive]}
              onPress={() => setActiveTab('kelas')}
            >
              <Ionicons
                name="people-outline"
                size={15}
                color={activeTab === 'kelas' ? '#ffffff' : '#475569'}
              />
              <Text style={[styles.tabBtnText, activeTab === 'kelas' && styles.tabBtnTextActive]}>
                Kelas
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            style={[styles.tabBtn, activeTab === 'jurnal' && styles.tabBtnActive]}
            onPress={() => setActiveTab('jurnal')}
          >
            <Ionicons
              name="book-outline"
              size={15}
              color={activeTab === 'jurnal' ? '#ffffff' : '#475569'}
            />
            <Text style={[styles.tabBtnText, activeTab === 'jurnal' && styles.tabBtnTextActive]}>
              Jurnal
            </Text>
          </Pressable>

          {bolehIbadah ? (
            <Pressable
              style={[styles.tabBtn, activeTab === 'ibadah' && styles.tabBtnActive]}
              onPress={() => setActiveTab('ibadah')}
            >
              <Ionicons
                name="heart-outline"
                size={15}
                color={activeTab === 'ibadah' ? '#ffffff' : '#475569'}
              />
              <Text style={[styles.tabBtnText, activeTab === 'ibadah' && styles.tabBtnTextActive]}>
                Ibadah
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {activeTab === 'jurnal' ? (
        <JurnalMengajarPanel onSavedPresensi={() => void loadOpsi(tanggal)} />
      ) : activeTab === 'kelas' ? (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={() => loadOpsi(tanggal)} />}
        >
          <View style={styles.filterCard}>
            <View style={styles.modeRow}>
              <Text style={styles.label}>Tanggal</Text>
              <View style={styles.modeBadge}>
                <Text style={styles.modeBadgeText}>
                  {modeKelas === 'digital' ? 'Mode Digital (Mesin)' : 'Mode Konvensional'}
                </Text>
              </View>
            </View>
            <View style={styles.dateRow}>
              <DatePickerField
                value={tanggal}
                maximumDate={new Date()}
                onChange={(nextDate) => {
                  setTanggal(nextDate);
                  loadOpsi(nextDate);
                }}
              />
            </View>

            <Text style={styles.label}>
              {isPiket ? 'Monitoring & Pilih Kelas (Petugas Piket)' : 'Pilih Kelas'}
            </Text>
            {kelasList.length === 0 ? (
              <Text style={styles.helperText}>
                Anda bukan wali kelas atau petugas piket pada tanggal ini.
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {kelasList.map((k) => {
                  const active = k.id === selectedKelasId;
                  return (
                    <Pressable
                      key={k.id}
                      style={[styles.kelasPill, active && styles.kelasPillActive]}
                      onPress={() => {
                        setSelectedKelasId(k.id);
                        loadSheet(k.id, tanggal);
                      }}
                    >
                      <View style={styles.kelasPillInner}>
                        {isPiket && typeof k.sudah_presensi === 'boolean' ? (
                          <View
                            style={[
                              styles.kelasDot,
                              { backgroundColor: k.sudah_presensi ? '#22c55e' : '#ef4444' },
                            ]}
                          />
                        ) : null}
                        <Text style={[styles.kelasPillText, active && styles.kelasPillTextActive]}>
                          {k.nama}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {loading ? (
            <ActivityIndicator size="large" color="#065f46" style={styles.loader} />
          ) : (
            <>
              {rows.length > 0 && (
                <View style={styles.actionHeader}>
                  <Text style={styles.countText}>{rows.length} siswa</Text>
                  <Pressable style={styles.markAllBtn} onPress={markAllHadir}>
                    <Ionicons name="checkmark-done-outline" size={16} color="#065f46" />
                    <Text style={styles.markAllText}>Tandai Semua Hadir</Text>
                  </Pressable>
                </View>
              )}

              <View style={styles.studentGrid}>
                {rows.map((row) => (
                  <View key={row.siswa_id} style={styles.studentCard}>
                    <Text style={styles.studentName} numberOfLines={1}>
                      {row.nama}
                    </Text>
                    <Text style={styles.studentNis} numberOfLines={1}>
                      {row.nis ? `NIS ${row.nis}` : '—'}
                    </Text>
                    {row.jam_masuk || row.jam_pulang ? (
                      <Text style={styles.studentTime} numberOfLines={1}>
                        {row.jam_masuk ? `M ${row.jam_masuk}` : ''}
                        {row.jam_masuk ? ' • ' : ''}
                        {row.jam_pulang ? `P ${row.jam_pulang}` : 'Belum pulang'}
                      </Text>
                    ) : null}
                    <View style={styles.statusRow}>
                      {Object.entries(statusOpsi).map(([key, label]) => {
                        const active = row.status === key;
                        const shortLabel = label.charAt(0).toUpperCase();
                        const activeColor =
                          key === 'hadir'
                            ? '#065f46'
                            : key === 'sakit'
                              ? '#d97706'
                              : key === 'izin'
                                ? '#0284c7'
                                : '#dc2626';
                        return (
                          <Pressable
                            key={key}
                            style={[
                              styles.statusBtn,
                              active && { backgroundColor: activeColor, borderColor: activeColor },
                            ]}
                            onPress={() => updateStatus(row.siswa_id, key)}
                          >
                            <Text style={[styles.statusBtnText, active && styles.statusBtnTextActive]}>
                              {shortLabel}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}

          {rows.length > 0 && (
            <View style={styles.saveCard}>
              <Text style={styles.label}>Alasan koreksi / tanggal lampau (jika ada)</Text>
              <TextInput
                style={styles.input}
                value={alasan}
                onChangeText={setAlasan}
                placeholder="Opsional untuk presensi baru hari ini"
              />
              <Pressable
                style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.saveBtnText}>Simpan Presensi ({rows.length} siswa)</Text>
                )}
              </Pressable>
            </View>
          )}
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={ibadahLoading} onRefresh={() => loadIbadah(ibadahTanggal)} />
          }
        >
          <View style={styles.filterCard}>
            <View style={styles.modeRow}>
              <Text style={styles.label}>Tanggal Kegiatan</Text>
              <View style={styles.modeBadge}>
                <Text style={styles.modeBadgeText}>
                  {modeIbadah === 'digital' ? 'Mode Digital (Mesin)' : 'Mode Konvensional'}
                </Text>
              </View>
            </View>
            <View style={styles.dateRow}>
              <DatePickerField
                value={ibadahTanggal}
                maximumDate={new Date()}
                onChange={(nextDate) => {
                  setIbadahTanggal(nextDate);
                  loadIbadah(nextDate);
                }}
              />
            </View>

            {(() => {
              const sesiInfo =
                ibadahJenis === 'sholat_berjamaah'
                  ? sesiDzuhur
                  : ibadahJenis === 'sholat_duha'
                    ? sesiDuha
                    : null;
              if (!sesiInfo) return null;
              if (!sesiInfo.aktif) {
                return (
                  <View style={styles.sesiOffBox}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.sesiOffTitle}>Sesi Ibadah Tidak Aktif</Text>
                      <Text style={styles.sesiOffDesc}>{sesiInfo.alasan}</Text>
                    </View>
                    <Pressable style={styles.sesiRestoreBtn} onPress={handleAktifkanIbadah}>
                      <Text style={styles.sesiRestoreText}>Aktifkan</Text>
                    </Pressable>
                  </View>
                );
              }
              return (
                <View style={styles.sesiOnRow}>
                  <Text style={styles.sesiOnText}>Sesi aktif pada tanggal ini</Text>
                  <Pressable style={styles.tiadakanBtn} onPress={handleTiadakanIbadah}>
                    <Ionicons name="close-circle-outline" size={14} color="#b91c1c" />
                    <Text style={styles.tiadakanText}>Tiadakan (Pulang Awal)</Text>
                  </Pressable>
                </View>
              );
            })()}

            <Text style={styles.label}>Pilih Kelas</Text>
            {ibadahKelasList.length === 0 ? (
              <Text style={styles.helperText}>Belum ada data kelas aktif.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {ibadahKelasList.map((k) => {
                  const active = k.id === ibadahSelectedKelasId;
                  return (
                    <Pressable
                      key={k.id}
                      style={[styles.kelasPill, active && styles.kelasPillActive]}
                      onPress={() => handleSelectIbadahKelas(k)}
                    >
                      <Text style={[styles.kelasPillText, active && styles.kelasPillTextActive]}>
                        {k.nama}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <Text style={styles.label}>Jenis Kegiatan Ibadah</Text>
            <View style={styles.jenisWrap}>
              {Object.entries(ibadahJenisOpsi).map(([key, label]) => {
                const active = ibadahJenis === key;
                return (
                  <Pressable
                    key={key}
                    style={[styles.jenisPill, active && styles.jenisPillActive]}
                    onPress={() => setIbadahJenis(key)}
                  >
                    <Text style={[styles.jenisPillText, active && styles.jenisPillTextActive]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.countHeaderRow}>
              <Text style={[styles.label, { marginBottom: 0 }]}>Keikutsertaan Siswa</Text>
              {jumlahSiswa ? (
                <Pressable
                  style={styles.semuaIkutBtn}
                  onPress={() => setJumlahIkut(jumlahSiswa)}
                >
                  <Ionicons name="checkmark-done-outline" size={14} color="#065f46" />
                  <Text style={styles.semuaIkutText}>Semua Ikut</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.numRow}>
              <View style={styles.numField}>
                <Text style={styles.subLabel}>Jumlah Siswa</Text>
                <TextInput
                  style={styles.input}
                  value={jumlahSiswa}
                  onChangeText={setJumlahSiswa}
                  keyboardType="number-pad"
                  placeholder="0"
                />
              </View>
              <View style={styles.numField}>
                <Text style={styles.subLabel}>Jumlah Ikut</Text>
                <TextInput
                  style={styles.input}
                  value={jumlahIkut}
                  onChangeText={setJumlahIkut}
                  keyboardType="number-pad"
                  placeholder="0"
                />
              </View>
            </View>

            <Text style={[styles.label, { marginTop: 12 }]}>Alasan Tidak Ikut (opsional)</Text>
            <TextInput
              style={styles.input}
              value={alasanIbadah}
              onChangeText={setAlasanIbadah}
              placeholder="Contoh: 2 siswa sakit, 1 siswi berhalangan"
            />

            {ibadahError && (
              <View style={[styles.errorBox, { marginTop: 12, marginBottom: 0 }]}>
                <Text style={styles.errorText}>{ibadahError}</Text>
              </View>
            )}

            <Pressable
              style={[styles.saveBtn, ibadahSaving && styles.saveBtnDisabled]}
              onPress={handleSaveIbadah}
              disabled={ibadahSaving}
            >
              {ibadahSaving ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.saveBtnText}>Simpan Presensi Ibadah</Text>
              )}
            </Pressable>
          </View>

          <Text style={styles.historyTitle}>Riwayat Presensi Ibadah</Text>

          {ibadahLoading && ibadahRiwayat.length === 0 ? (
            <ActivityIndicator size="large" color="#065f46" style={styles.loader} />
          ) : ibadahRiwayat.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.helperText}>Belum ada catatan presensi ibadah.</Text>
            </View>
          ) : (
            ibadahRiwayat.map((item) => (
              <View key={item.id} style={styles.historyCard}>
                <View style={styles.historyTopRow}>
                  <View style={styles.historyBadge}>
                    <Text style={styles.historyBadgeText}>{item.jenis_label}</Text>
                  </View>
                  <Pressable
                    onPress={() => handleDeleteIbadah(item)}
                    hitSlop={8}
                    accessibilityLabel="Hapus catatan ibadah"
                  >
                    <Ionicons name="trash-outline" size={17} color="#dc2626" />
                  </Pressable>
                </View>
                <Text style={styles.historyMain}>
                  {item.kelas_nama} • {item.jumlah_ikut} / {item.jumlah_siswa} siswa ikut
                </Text>
                <Text style={styles.historyDate}>{item.tanggal}</Text>
                {item.alasan_ketidakikutsertaan ? (
                  <Text style={styles.historyReason}>
                    Alasan: {item.alasan_ketidakikutsertaan}
                  </Text>
                ) : null}
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SwipeTabScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  content: { padding: 16, paddingBottom: 32 },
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
    backgroundColor: '#0f766e',
    borderColor: '#0f766e',
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  tabBtnTextActive: {
    color: '#ffffff',
  },
  filterCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  subLabel: { fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 },
  dateRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    backgroundColor: '#f8fafc',
    color: '#0f172a',
  },
  helperText: { fontSize: 13, color: '#64748b' },
  kelasPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
    marginRight: 8,
  },
  kelasPillActive: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  kelasPillInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kelasDot: { width: 8, height: 8, borderRadius: 999 },
  kelasPillText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  kelasPillTextActive: { color: '#ffffff' },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modeBadge: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  modeBadgeText: { fontSize: 11, fontWeight: '700', color: '#065f46' },
  studentTime: { fontSize: 10, color: '#0f766e', fontWeight: '600', marginBottom: 4 },
  sesiOffBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  sesiOffTitle: { fontSize: 12, fontWeight: '700', color: '#991b1b' },
  sesiOffDesc: { fontSize: 11, color: '#b91c1c', marginTop: 2 },
  sesiRestoreBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sesiRestoreText: { fontSize: 11, fontWeight: '700', color: '#991b1b' },
  sesiOnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sesiOnText: { fontSize: 12, color: '#065f46', fontWeight: '600' },
  tiadakanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tiadakanText: { fontSize: 11, fontWeight: '700', color: '#b91c1c' },
  jenisWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  jenisPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  jenisPillActive: {
    backgroundColor: '#ecfdf5',
    borderColor: '#065f46',
  },
  jenisPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  jenisPillTextActive: {
    color: '#065f46',
    fontWeight: '700',
  },
  countHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  semuaIkutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  semuaIkutText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065f46',
  },
  numRow: {
    flexDirection: 'row',
    gap: 10,
  },
  numField: {
    flex: 1,
  },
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
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  countText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  markAllText: { fontSize: 12, fontWeight: '700', color: '#065f46' },
  studentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  studentCard: {
    width: '48.5%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  studentName: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  studentNis: { fontSize: 11, color: '#64748b', marginTop: 2, marginBottom: 8 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4, marginTop: 4 },
  statusBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
  },
  statusBtnText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  statusBtnTextActive: { color: '#ffffff' },
  saveCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  saveBtn: {
    backgroundColor: '#0f766e',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  historyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  historyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  historyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  historyBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  historyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065f46',
  },
  historyMain: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  historyDate: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  historyReason: {
    fontSize: 12,
    color: '#475569',
    marginTop: 6,
  },
});
