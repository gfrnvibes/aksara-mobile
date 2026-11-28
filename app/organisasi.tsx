import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AnimatedCard } from '@/src/components/AnimatedCard';
import {
  apiRequest,
  OrganisasiAnggotaItem,
  OrganisasiResponse,
  OrganisasiSiswaOption,
} from '@/src/lib/api';

const JABATAN_PRESET = ['Anggota', 'Ketua', 'Wakil Ketua', 'Sekretaris', 'Bendahara'];

export default function OrganisasiScreen() {
  const [data, setData] = useState<OrganisasiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeEkskulId, setActiveEkskulId] = useState<number | null>(null);
  const [materi, setMateri] = useState('');
  const [jumlahHadir, setJumlahHadir] = useState('0');
  const [catatan, setCatatan] = useState('');
  const [saving, setSaving] = useState(false);

  // Anggota CRUD modal state
  const [anggotaModalEkskulId, setAnggotaModalEkskulId] = useState<number | null>(null);
  const [editingAnggota, setEditingAnggota] = useState<OrganisasiAnggotaItem | null>(null);
  const [selectedSiswa, setSelectedSiswa] = useState<OrganisasiSiswaOption | null>(null);
  const [siswaSearch, setSiswaSearch] = useState('');
  const [jabatan, setJabatan] = useState('Anggota');
  const [anggotaCatatan, setAnggotaCatatan] = useState('');
  const [anggotaSaving, setAnggotaSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<OrganisasiResponse>('/guru/organisasi');
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const activeAnggotaEkskul = useMemo(
    () => data?.ekskul.find((e) => e.id === anggotaModalEkskulId) ?? null,
    [data?.ekskul, anggotaModalEkskulId],
  );

  const availableSiswa = useMemo(() => {
    const existingIds = new Set((activeAnggotaEkskul?.anggota ?? []).map((a) => a.siswa_id));
    const q = siswaSearch.trim().toLowerCase();
    return (data?.siswa_opsi ?? [])
      .filter((s) => !existingIds.has(s.id))
      .filter((s) => {
        if (!q) return true;
        return (
          s.nama.toLowerCase().includes(q) ||
          (s.nis ?? '').toLowerCase().includes(q) ||
          s.kelas.toLowerCase().includes(q)
        );
      })
      .slice(0, 20);
  }, [data?.siswa_opsi, activeAnggotaEkskul?.anggota, siswaSearch]);

  function resetAnggotaForm() {
    setEditingAnggota(null);
    setSelectedSiswa(null);
    setSiswaSearch('');
    setJabatan('Anggota');
    setAnggotaCatatan('');
  }

  function openAnggotaModal(ekskulId: number) {
    resetAnggotaForm();
    setAnggotaModalEkskulId(ekskulId);
  }

  function startEditAnggota(item: OrganisasiAnggotaItem) {
    setEditingAnggota(item);
    setSelectedSiswa(null);
    setJabatan(item.jabatan || 'Anggota');
    setAnggotaCatatan(item.catatan ?? '');
  }

  async function handleSave() {
    if (!activeEkskulId || !materi.trim()) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>('/guru/organisasi/kegiatan', {
        method: 'POST',
        body: {
          ekstrakurikuler_id: activeEkskulId,
          tanggal: data?.tanggal,
          materi: materi.trim(),
          jumlah_hadir: Number(jumlahHadir) || 0,
          catatan: catatan.trim() || null,
        },
      });
      setActiveEkskulId(null);
      setMateri('');
      setCatatan('');
      Alert.alert('Berhasil', res.message);
      await loadData();
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal menyimpan kegiatan.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAnggota() {
    if (!anggotaModalEkskulId) return;

    if (editingAnggota) {
      setAnggotaSaving(true);
      try {
        const res = await apiRequest<{ message: string }>(
          `/guru/organisasi/anggota/${editingAnggota.id}`,
          {
            method: 'PUT',
            body: {
              jabatan: jabatan.trim() || 'Anggota',
              catatan: anggotaCatatan.trim() || null,
            },
          },
        );
        resetAnggotaForm();
        Alert.alert('Berhasil', res.message);
        await loadData();
      } catch (err) {
        Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal memperbarui anggota.');
      } finally {
        setAnggotaSaving(false);
      }
      return;
    }

    if (!selectedSiswa) {
      Alert.alert('Pilih Siswa', 'Silakan pilih siswa yang akan ditambahkan.');
      return;
    }

    setAnggotaSaving(true);
    try {
      const res = await apiRequest<{ message: string }>('/guru/organisasi/anggota', {
        method: 'POST',
        body: {
          ekstrakurikuler_id: anggotaModalEkskulId,
          siswa_id: selectedSiswa.id,
          jabatan: jabatan.trim() || 'Anggota',
          catatan: anggotaCatatan.trim() || null,
        },
      });
      resetAnggotaForm();
      Alert.alert('Berhasil', res.message);
      await loadData();
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal menambahkan anggota.');
    } finally {
      setAnggotaSaving(false);
    }
  }

  function handleDeleteAnggota(item: OrganisasiAnggotaItem) {
    Alert.alert('Keluarkan Anggota', `Hapus ${item.nama} dari daftar anggota?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await apiRequest<{ message: string }>(
              `/guru/organisasi/anggota/${item.id}`,
              { method: 'DELETE' },
            );
            if (editingAnggota?.id === item.id) {
              resetAnggotaForm();
            }
            Alert.alert('Berhasil', res.message);
            await loadData();
          } catch (err) {
            Alert.alert('Gagal', err instanceof Error ? err.message : 'Gagal menghapus anggota.');
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {loading ? (
        <ActivityIndicator size="large" color="#065f46" style={{ marginTop: 32 }} />
      ) : data && data.ekskul.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="people-outline" size={28} color="#d97706" />
          <Text style={styles.emptyText}>Anda belum ditugaskan sebagai pembina ekstrakurikuler.</Text>
        </View>
      ) : (
        data?.ekskul.map((ek, idx) => (
          <AnimatedCard key={ek.id} index={idx} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{ek.nama}</Text>
                <Text style={styles.sub}>{ek.anggota_count} anggota aktif</Text>
              </View>
              <View style={styles.headerActions}>
                <Pressable style={styles.anggotaBtn} onPress={() => openAnggotaModal(ek.id)}>
                  <Ionicons name="people-outline" size={16} color="#065f46" />
                  <Text style={styles.anggotaBtnText}>Anggota</Text>
                </Pressable>
                <Pressable style={styles.addBtn} onPress={() => setActiveEkskulId(ek.id)}>
                  <Ionicons name="add" size={18} color="#ffffff" />
                  <Text style={styles.addBtnText}>Catat</Text>
                </Pressable>
              </View>
            </View>

            {ek.kegiatan.length === 0 ? (
              <Text style={styles.emptySub}>Belum ada catatan kegiatan.</Text>
            ) : (
              ek.kegiatan.map((k) => (
                <View key={k.id} style={styles.kegiatanItem}>
                  <Text style={styles.kegiatanDate}>
                    {k.tanggal} · Hadir {k.jumlah_hadir} siswa
                  </Text>
                  <Text style={styles.kegiatanMateri}>{k.materi}</Text>
                </View>
              ))
            )}
          </AnimatedCard>
        ))
      )}

      {/* Modal Catat Kegiatan */}
      <Modal
        visible={activeEkskulId !== null}
        animationType="slide"
        onRequestClose={() => setActiveEkskulId(null)}
      >
        <ScrollView style={styles.modalContainer} contentContainerStyle={styles.modalContent}>
          <Text style={styles.modalTitle}>Catat Kegiatan Ekstrakurikuler</Text>
          <Text style={styles.label}>Materi / Kegiatan</Text>
          <TextInput
            style={styles.input}
            value={materi}
            onChangeText={setMateri}
            placeholder="Contoh: Latihan PBB"
          />
          <Text style={styles.label}>Jumlah Hadir</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={jumlahHadir}
            onChangeText={setJumlahHadir}
          />
          <Text style={styles.label}>Catatan (opsional)</Text>
          <TextInput
            style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
            multiline
            value={catatan}
            onChangeText={setCatatan}
          />
          <View style={styles.modalActions}>
            <Pressable style={styles.cancelBtn} onPress={() => setActiveEkskulId(null)}>
              <Text style={styles.cancelText}>Batal</Text>
            </Pressable>
            <Pressable style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveText}>{saving ? 'Menyimpan...' : 'Simpan'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </Modal>

      {/* Modal CRUD Anggota Ekskul */}
      <Modal
        visible={anggotaModalEkskulId !== null}
        animationType="slide"
        onRequestClose={() => setAnggotaModalEkskulId(null)}
      >
        <ScrollView style={styles.modalContainer} contentContainerStyle={styles.modalContent}>
          <View style={styles.modalTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>
                Anggota {activeAnggotaEkskul?.nama ?? 'Ekstrakurikuler'}
              </Text>
              <Text style={styles.sub}>
                {activeAnggotaEkskul?.anggota_count ?? 0} anggota terdaftar
              </Text>
            </View>
            <Pressable
              style={styles.closeIconBtn}
              onPress={() => setAnggotaModalEkskulId(null)}
            >
              <Ionicons name="close" size={22} color="#334155" />
            </Pressable>
          </View>

          <View style={styles.formBox}>
            <Text style={styles.formBoxTitle}>
              {editingAnggota ? `Ubah Jabatan: ${editingAnggota.nama}` : 'Tambah Anggota Baru'}
            </Text>

            {!editingAnggota ? (
              <>
                <Text style={styles.label}>Pilih Siswa</Text>
                {selectedSiswa ? (
                  <View style={styles.selectedSiswaPill}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.selectedSiswaName}>{selectedSiswa.nama}</Text>
                      <Text style={styles.selectedSiswaSub}>
                        {selectedSiswa.kelas} {selectedSiswa.nis ? `· NIS ${selectedSiswa.nis}` : ''}
                      </Text>
                    </View>
                    <Pressable onPress={() => setSelectedSiswa(null)}>
                      <Ionicons name="close-circle" size={20} color="#065f46" />
                    </Pressable>
                  </View>
                ) : (
                  <>
                    <TextInput
                      style={styles.input}
                      value={siswaSearch}
                      onChangeText={setSiswaSearch}
                      placeholder="Cari nama, NIS, atau kelas..."
                    />
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={{ marginBottom: 12 }}
                    >
                      {availableSiswa.map((s) => (
                        <Pressable
                          key={s.id}
                          style={styles.siswaChip}
                          onPress={() => setSelectedSiswa(s)}
                        >
                          <Text style={styles.siswaChipName}>{s.nama}</Text>
                          <Text style={styles.siswaChipKelas}>{s.kelas}</Text>
                        </Pressable>
                      ))}
                      {availableSiswa.length === 0 ? (
                        <Text style={styles.emptySub}>Tidak ada siswa yang cocok.</Text>
                      ) : null}
                    </ScrollView>
                  </>
                )}
              </>
            ) : null}

            <Text style={styles.label}>Jabatan</Text>
            <View style={styles.presetRow}>
              {JABATAN_PRESET.map((preset) => {
                const active = jabatan === preset;
                return (
                  <Pressable
                    key={preset}
                    style={[styles.presetPill, active && styles.presetPillActive]}
                    onPress={() => setJabatan(preset)}
                  >
                    <Text style={[styles.presetText, active && styles.presetTextActive]}>
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              style={styles.input}
              value={jabatan}
              onChangeText={setJabatan}
              placeholder="Jabatan (misal: Anggota, Ketua)"
            />

            <Text style={styles.label}>Catatan (opsional)</Text>
            <TextInput
              style={styles.input}
              value={anggotaCatatan}
              onChangeText={setAnggotaCatatan}
              placeholder="Catatan pembina (opsional)"
            />

            <View style={styles.modalActions}>
              {editingAnggota ? (
                <Pressable style={styles.cancelBtn} onPress={resetAnggotaForm}>
                  <Text style={styles.cancelText}>Batal Ubah</Text>
                </Pressable>
              ) : null}
              <Pressable
                style={styles.saveBtn}
                onPress={handleSaveAnggota}
                disabled={anggotaSaving}
              >
                <Text style={styles.saveText}>
                  {anggotaSaving
                    ? 'Menyimpan...'
                    : editingAnggota
                      ? 'Simpan Perubahan'
                      : 'Tambah Anggota'}
                </Text>
              </Pressable>
            </View>
          </View>

          <Text style={[styles.label, { marginTop: 16, marginBottom: 8 }]}>
            Daftar Anggota
          </Text>

          {(activeAnggotaEkskul?.anggota?.length ?? 0) === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Belum ada anggota di ekstrakurikuler ini.</Text>
            </View>
          ) : (
            activeAnggotaEkskul?.anggota?.map((item) => (
              <View key={item.id} style={styles.memberCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{item.nama}</Text>
                  <Text style={styles.memberSub}>
                    {item.kelas}
                    {item.nis ? ` · NIS ${item.nis}` : ''}
                  </Text>
                  <View style={styles.jabatanBadge}>
                    <Text style={styles.jabatanBadgeText}>{item.jabatan}</Text>
                  </View>
                  {item.catatan ? <Text style={styles.memberNote}>{item.catatan}</Text> : null}
                </View>
                <View style={styles.memberActions}>
                  <Pressable
                    style={styles.iconActionBtn}
                    onPress={() => startEditAnggota(item)}
                    accessibilityLabel="Ubah anggota"
                  >
                    <Ionicons name="create-outline" size={18} color="#0284c7" />
                  </Pressable>
                  <Pressable
                    style={styles.iconActionBtn}
                    onPress={() => handleDeleteAnggota(item)}
                    accessibilityLabel="Hapus anggota"
                  >
                    <Ionicons name="trash-outline" size={18} color="#dc2626" />
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6f8f6' },
  content: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  anggotaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  anggotaBtnText: { color: '#065f46', fontWeight: '700', fontSize: 12 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#065f46',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  emptySub: { fontSize: 13, color: '#94a3b8' },
  kegiatanItem: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
    marginTop: 8,
  },
  kegiatanDate: { fontSize: 12, color: '#0f766e', fontWeight: '600' },
  kegiatanMateri: { fontSize: 14, color: '#0f172a', marginTop: 2 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { fontSize: 13, color: '#64748b', textAlign: 'center' },
  modalContainer: { flex: 1, backgroundColor: '#ffffff' },
  modalContent: { padding: 20, paddingBottom: 40 },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  closeIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  formBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  formBoxTitle: { fontSize: 14, fontWeight: '700', color: '#065f46', marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    marginBottom: 12,
  },
  selectedSiswaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  selectedSiswaName: { fontSize: 14, fontWeight: '700', color: '#065f46' },
  selectedSiswaSub: { fontSize: 12, color: '#047857', marginTop: 1 },
  siswaChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  siswaChipName: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  siswaChipKelas: { fontSize: 11, color: '#64748b', marginTop: 1 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  presetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  presetPillActive: { backgroundColor: '#065f46', borderColor: '#065f46' },
  presetText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  presetTextActive: { color: '#ffffff' },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText: { fontWeight: '700', color: '#334155' },
  saveBtn: {
    flex: 1,
    backgroundColor: '#065f46',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveText: { fontWeight: '700', color: '#ffffff' },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  memberName: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  memberSub: { fontSize: 12, color: '#64748b', marginTop: 1 },
  jabatanBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginTop: 5,
  },
  jabatanBadgeText: { fontSize: 11, fontWeight: '700', color: '#065f46' },
  memberNote: { fontSize: 12, color: '#475569', marginTop: 4 },
  memberActions: { flexDirection: 'row', gap: 6 },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
