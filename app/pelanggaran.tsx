import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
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

import { AnimatedCard } from '@/src/components/AnimatedCard';
import { DatePickerField } from '@/src/components/DatePickerField';
import { apiRequest, GuruPelanggaranResponse } from '@/src/lib/api';

type Kategori = 'ringan' | 'sedang' | 'berat';

const KATEGORI_META: Record<Kategori, { label: string; bg: string; fg: string; defaultPoin: string }> = {
  ringan: { label: 'Ringan', bg: '#fef3c7', fg: '#b45309', defaultPoin: '5' },
  sedang: { label: 'Sedang', bg: '#ffedd5', fg: '#c2410c', defaultPoin: '15' },
  berat: { label: 'Berat', bg: '#fee2e2', fg: '#b91c1c', defaultPoin: '30' },
};

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function PelanggaranGuruScreen() {
  const { kelas_id } = useLocalSearchParams<{ kelas_id?: string }>();
  const [data, setData] = useState<GuruPelanggaranResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [filterKelasId, setFilterKelasId] = useState<number | null>(() => {
    const parsed = kelas_id ? Number(kelas_id) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  });
  const [filterKategori, setFilterKategori] = useState<'semua' | Kategori>('semua');
  const [search, setSearch] = useState('');

  // Modal lapor pelanggaran
  const [modalOpen, setModalOpen] = useState(false);
  const [formKelasId, setFormKelasId] = useState<number | null>(null);
  const [siswaSearch, setSiswaSearch] = useState('');
  const [selectedSiswaId, setSelectedSiswaId] = useState<number | null>(null);
  const [tanggal, setTanggal] = useState(todayIso);
  const [kategori, setKategori] = useState<Kategori>('ringan');
  const [pelanggaran, setPelanggaran] = useState('');
  const [poin, setPoin] = useState('5');
  const [tindakLanjut, setTindakLanjut] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filterKelasId) params.set('kelas_id', String(filterKelasId));
      if (filterKategori !== 'semua') params.set('kategori', filterKategori);
      if (search.trim()) params.set('q', search.trim());
      const qs = params.toString();
      const res = await apiRequest<GuruPelanggaranResponse>(
        `/guru/pelanggaran${qs ? `?${qs}` : ''}`,
      );
      setData(res);
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal memuat riwayat pelanggaran.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterKelasId, filterKategori, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const filteredSiswaOpsi = useMemo(() => {
    const list = data?.siswa_opsi ?? [];
    return list.filter((s) => {
      if (formKelasId !== null && s.kelas_id !== formKelasId) return false;
      const q = siswaSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        s.nama.toLowerCase().includes(q) ||
        (s.nis ?? '').toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q)
      );
    });
  }, [data?.siswa_opsi, formKelasId, siswaSearch]);

  const selectedSiswa = useMemo(
    () => data?.siswa_opsi.find((s) => s.id === selectedSiswaId) ?? null,
    [data?.siswa_opsi, selectedSiswaId],
  );

  function openLaporModal() {
    setFormKelasId(filterKelasId);
    setSiswaSearch('');
    setSelectedSiswaId(null);
    setTanggal(todayIso());
    setKategori('ringan');
    setPoin('5');
    setPelanggaran('');
    setTindakLanjut('');
    setModalOpen(true);
  }

  async function handleSubmit() {
    if (!selectedSiswaId) {
      Alert.alert('Validasi', 'Pilih siswa terlebih dahulu.');
      return;
    }
    if (!pelanggaran.trim()) {
      Alert.alert('Validasi', 'Isi bentuk pelanggaran terlebih dahulu.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>('/guru/pelanggaran', {
        method: 'POST',
        body: {
          siswa_id: selectedSiswaId,
          tanggal,
          kategori,
          pelanggaran: pelanggaran.trim(),
          poin: Number(poin) || 0,
          tindak_lanjut: tindakLanjut.trim() || null,
        },
      });
      setModalOpen(false);
      Alert.alert('Berhasil', res.message);
      await loadData();
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal menyimpan laporan.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(id: number, siswaNama: string) {
    Alert.alert('Hapus Laporan', `Hapus laporan pelanggaran untuk ${siswaNama}?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/guru/pelanggaran/${id}`, { method: 'DELETE' });
            await loadData();
          } catch (err) {
            Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal menghapus laporan.');
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
          />
        }
      >
        <Pressable style={styles.laporBtn} onPress={openLaporModal}>
          <Ionicons name="add-circle-outline" size={20} color="#ffffff" />
          <Text style={styles.laporBtnText}>Lapor Pelanggaran Siswa</Text>
        </Pressable>

        <View style={styles.filterCard}>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color="#64748b" />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Cari nama siswa, NIS, atau pelanggaran..."
              placeholderTextColor="#94a3b8"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={16} color="#94a3b8" />
              </Pressable>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
            {(['semua', 'ringan', 'sedang', 'berat'] as const).map((k) => {
              const active = filterKategori === k;
              return (
                <Pressable
                  key={k}
                  style={[styles.pill, active && styles.pillActive]}
                  onPress={() => setFilterKategori(k)}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {k === 'semua' ? 'Semua Kategori' : KATEGORI_META[k].label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
            <Pressable
              style={[styles.pill, filterKelasId === null && styles.pillActive]}
              onPress={() => setFilterKelasId(null)}
            >
              <Text style={[styles.pillText, filterKelasId === null && styles.pillTextActive]}>
                Semua Kelas
              </Text>
            </Pressable>
            {(data?.kelas_opsi ?? []).map((k) => {
              const active = filterKelasId === k.id;
              return (
                <Pressable
                  key={k.id}
                  style={[styles.pill, active && styles.pillActive]}
                  onPress={() => setFilterKelasId(k.id)}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>{k.nama}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <Text style={styles.sectionTitle}>
          Riwayat Pelanggaran {data?.tahun_ajaran ? `(${data.tahun_ajaran})` : ''}
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color="#065f46" style={{ marginTop: 32 }} />
        ) : (data?.riwayat ?? []).length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="shield-checkmark-outline" size={30} color="#059669" />
            <Text style={styles.emptyText}>Belum ada catatan pelanggaran siswa yang cocok.</Text>
          </View>
        ) : (
          (data?.riwayat ?? []).map((item, idx) => {
            const meta = KATEGORI_META[item.kategori];
            return (
              <AnimatedCard key={item.id} index={idx} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.siswaNama}>{item.siswa_nama}</Text>
                    <Text style={styles.siswaMeta}>
                      Kelas {item.kelas} · {item.tanggal}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.badgeText, { color: meta.fg }]}>
                      {meta.label} · {item.poin} poin
                    </Text>
                  </View>
                </View>

                <Text style={styles.pelanggaranText}>{item.pelanggaran}</Text>

                {item.tindak_lanjut ? (
                  <Text style={styles.tindakText}>Catatan: {item.tindak_lanjut}</Text>
                ) : null}

                <View style={styles.cardFooter}>
                  <Text style={styles.pencatatText}>
                    Dicatat oleh {item.pencatat} ·{' '}
                    <Text style={{ fontWeight: '700', color: item.status === 'selesai' ? '#059669' : '#d97706' }}>
                      {item.status === 'selesai' ? 'Selesai' : 'Proses Pembinaan'}
                    </Text>
                  </Text>
                  {item.milik_sendiri && item.status === 'proses' && (
                    <Pressable onPress={() => confirmDelete(item.id, item.siswa_nama)}>
                      <Ionicons name="trash-outline" size={16} color="#dc2626" />
                    </Pressable>
                  )}
                </View>
              </AnimatedCard>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Lapor Pelanggaran Siswa</Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Filter Kelas</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                <Pressable
                  style={[styles.pill, formKelasId === null && styles.pillActive]}
                  onPress={() => setFormKelasId(null)}
                >
                  <Text style={[styles.pillText, formKelasId === null && styles.pillTextActive]}>
                    Semua
                  </Text>
                </Pressable>
                {(data?.kelas_opsi ?? []).map((k) => {
                  const active = formKelasId === k.id;
                  return (
                    <Pressable
                      key={k.id}
                      style={[styles.pill, active && styles.pillActive]}
                      onPress={() => setFormKelasId(k.id)}
                    >
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>{k.nama}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={styles.label}>Pilih Siswa</Text>
              {selectedSiswa ? (
                <View style={styles.selectedSiswaBox}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.siswaNama}>{selectedSiswa.nama}</Text>
                    <Text style={styles.siswaMeta}>
                      NIS {selectedSiswa.nis ?? '-'} · Kelas {selectedSiswa.kelas}
                    </Text>
                  </View>
                  <Pressable onPress={() => setSelectedSiswaId(null)}>
                    <Text style={styles.changeText}>Ganti</Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <TextInput
                    style={[styles.input, { marginBottom: 6 }]}
                    value={siswaSearch}
                    onChangeText={setSiswaSearch}
                    placeholder="Ketik nama atau NIS siswa..."
                  />
                  <View style={styles.siswaPickList}>
                    <ScrollView nestedScrollEnabled style={{ maxHeight: 150 }}>
                      {filteredSiswaOpsi.slice(0, 30).map((s) => (
                        <Pressable
                          key={s.id}
                          style={styles.siswaPickItem}
                          onPress={() => setSelectedSiswaId(s.id)}
                        >
                          <Text style={styles.siswaPickName}>{s.nama}</Text>
                          <Text style={styles.siswaPickSub}>
                            {s.kelas} · {s.nis ?? '-'}
                          </Text>
                        </Pressable>
                      ))}
                      {filteredSiswaOpsi.length === 0 && (
                        <Text style={styles.emptyPick}>Siswa tidak ditemukan.</Text>
                      )}
                    </ScrollView>
                  </View>
                </>
              )}

              <Text style={styles.label}>Tanggal</Text>
              <DatePickerField value={tanggal} onChange={setTanggal} maximumDate={new Date()} />

              <Text style={styles.label}>Kategori</Text>
              <View style={styles.katRow}>
                {(['ringan', 'sedang', 'berat'] as const).map((k) => {
                  const active = kategori === k;
                  return (
                    <Pressable
                      key={k}
                      style={[styles.katBtn, active && styles.katBtnActive]}
                      onPress={() => {
                        setKategori(k);
                        setPoin(KATEGORI_META[k].defaultPoin);
                      }}
                    >
                      <Text style={[styles.katBtnText, active && styles.katBtnTextActive]}>
                        {KATEGORI_META[k].label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Poin</Text>
              <TextInput
                style={[styles.input, { marginBottom: 10 }]}
                value={poin}
                onChangeText={setPoin}
                keyboardType="numeric"
              />

              <Text style={styles.label}>Bentuk Pelanggaran</Text>
              <TextInput
                style={[styles.input, { marginBottom: 10 }]}
                value={pelanggaran}
                onChangeText={setPelanggaran}
                placeholder="Contoh: Tidak memakai seragam lengkap / ribut saat KBM"
              />

              <Text style={styles.label}>Catatan / Tindak Lanjut (opsional)</Text>
              <TextInput
                style={[styles.input, { minHeight: 72, textAlignVertical: 'top', marginBottom: 16 }]}
                multiline
                value={tindakLanjut}
                onChangeText={setTindakLanjut}
                placeholder="Contoh: Sudah ditegur saat jam pelajaran"
              />

              <Pressable style={styles.submitBtn} onPress={handleSubmit} disabled={saving}>
                <Text style={styles.submitText}>
                  {saving ? 'Menyimpan...' : 'Kirim Laporan Pelanggaran'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  laporBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#b91c1c',
    borderRadius: 12,
    paddingVertical: 13,
    marginBottom: 12,
  },
  laporBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  filterCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0f172a', padding: 0 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    marginRight: 8,
  },
  pillActive: { backgroundColor: '#065f46' },
  pillText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  pillTextActive: { color: '#ffffff' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { fontSize: 13, color: '#64748b', textAlign: 'center' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  siswaNama: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  siswaMeta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  pelanggaranText: { fontSize: 13, color: '#1e293b', marginTop: 8, fontWeight: '500' },
  tindakText: { fontSize: 12, color: '#475569', marginTop: 4, fontStyle: 'italic' },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  pencatatText: { fontSize: 11, color: '#64748b', flex: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: '#f8fafc',
    color: '#0f172a',
  },
  selectedSiswaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  changeText: { fontSize: 12, fontWeight: '700', color: '#065f46' },
  siswaPickList: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    backgroundColor: '#ffffff',
    marginBottom: 10,
  },
  siswaPickItem: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  siswaPickName: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  siswaPickSub: { fontSize: 11, color: '#64748b' },
  emptyPick: { padding: 12, fontSize: 12, color: '#64748b', textAlign: 'center' },
  katRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  katBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
  },
  katBtnActive: { backgroundColor: '#065f46', borderColor: '#065f46' },
  katBtnText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  katBtnTextActive: { color: '#ffffff' },
  submitBtn: {
    backgroundColor: '#b91c1c',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  submitText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
});
