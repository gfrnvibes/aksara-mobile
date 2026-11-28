import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AnimatedCard } from '@/src/components/AnimatedCard';
import { DatePickerField } from '@/src/components/DatePickerField';
import {
  apiRequest,
  PengumumanManageItem,
  PengumumanManageResponse,
} from '@/src/lib/api';

export default function PengumumanManageScreen() {
  const [data, setData] = useState<PengumumanManageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<PengumumanManageItem | null>(null);

  const [promptAi, setPromptAi] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [tujuan, setTujuan] = useState('semua');
  const [isAktif, setIsAktif] = useState(true);
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalSelesai, setTanggalSelesai] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<PengumumanManageResponse>('/kelola-pengumuman');
      setData(res);
    } catch (e) {
      Alert.alert('Gagal Memuat', e instanceof Error ? e.message : 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  function openCreate() {
    setEditingItem(null);
    setPromptAi('');
    setJudul('');
    setIsi('');
    setTujuan('semua');
    setIsAktif(true);
    setTanggalMulai('');
    setTanggalSelesai('');
    setModalVisible(true);
  }

  function openEdit(item: PengumumanManageItem) {
    setEditingItem(item);
    setPromptAi('');
    setJudul(item.judul);
    setIsi(item.isi);
    setTujuan(item.tujuan);
    setIsAktif(item.is_aktif);
    setTanggalMulai(item.tanggal_mulai ?? '');
    setTanggalSelesai(item.tanggal_selesai ?? '');
    setModalVisible(true);
  }

  async function handleSusunAi() {
    if (!promptAi.trim()) {
      Alert.alert('Perhatian', 'Tuliskan prompt / poin pengumuman terlebih dahulu.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await apiRequest<{ draf: { judul: string; isi: string } }>(
        '/kelola-pengumuman/susun-ai',
        {
          method: 'POST',
          body: {
            prompt: promptAi.trim(),
            tujuan,
          },
        },
      );
      setJudul(res.draf.judul);
      setIsi(res.draf.isi);
      Alert.alert('Draf AI Siap', 'Silakan periksa dan edit judul/isi sebelum menyimpan.');
    } catch (e) {
      Alert.alert('Gagal AI', e instanceof Error ? e.message : 'Gagal menyusun dengan AI.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSave() {
    if (!judul.trim() || !isi.trim()) {
      Alert.alert('Validasi', 'Judul dan isi pengumuman wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        judul: judul.trim(),
        isi: isi.trim(),
        tujuan,
        is_aktif: isAktif,
        tanggal_mulai: tanggalMulai || null,
        tanggal_selesai: tanggalSelesai || null,
      };

      const res = editingItem
        ? await apiRequest<{ message: string }>(`/kelola-pengumuman/${editingItem.id}`, {
            method: 'PUT',
            body: payload,
          })
        : await apiRequest<{ message: string }>('/kelola-pengumuman', {
            method: 'POST',
            body: payload,
          });

      setModalVisible(false);
      Alert.alert('Berhasil', res.message);
      await loadData();
    } catch (e) {
      Alert.alert('Gagal', e instanceof Error ? e.message : 'Gagal menyimpan pengumuman.');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(item: PengumumanManageItem) {
    Alert.alert('Hapus Pengumuman', `Hapus pengumuman "${item.judul}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await apiRequest<{ message: string }>(`/kelola-pengumuman/${item.id}`, {
              method: 'DELETE',
            });
            Alert.alert('Berhasil', res.message);
            await loadData();
          } catch (e) {
            Alert.alert('Gagal', e instanceof Error ? e.message : 'Gagal menghapus pengumuman.');
          }
        },
      },
    ]);
  }

  const tujuanEntries = Object.entries(
    data?.tujuan_opsi ?? {
      semua: 'Guru & Siswa',
      siswa: 'Siswa / Orang Tua',
      guru: 'Guru / GTK',
    },
  );

  return (
    <View style={styles.container}>
      <View style={styles.topActionBar}>
        <Text style={styles.topCountText}>
          {data?.pengumuman.length ?? 0} pengumuman tersimpan
        </Text>
        <Pressable style={styles.createBtn} onPress={openCreate}>
          <Ionicons name="add" size={18} color="#ffffff" />
          <Text style={styles.createBtnText}>Buat Pengumuman</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
            tintColor="#065f46"
          />
        }
      >
        {loading && !data ? (
          <ActivityIndicator size="large" color="#065f46" style={{ marginTop: 32 }} />
        ) : (data?.pengumuman.length ?? 0) === 0 ? (
          <AnimatedCard index={0} style={styles.emptyCard}>
            <Ionicons name="megaphone-outline" size={28} color="#64748b" />
            <Text style={styles.emptyText}>Belum ada pengumuman yang dibuat.</Text>
          </AnimatedCard>
        ) : (
          data?.pengumuman.map((item, idx) => (
            <AnimatedCard key={item.id} index={idx} style={styles.card}>
              <View style={styles.cardTopRow}>
                <View style={styles.badgesRow}>
                  <View style={styles.tujuanBadge}>
                    <Text style={styles.tujuanBadgeText}>{item.tujuan_label}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: item.is_aktif ? '#dcfce7' : '#f1f5f9' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: item.is_aktif ? '#166534' : '#64748b' },
                      ]}
                    >
                      {item.is_aktif ? 'Aktif' : 'Nonaktif'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardActions}>
                  <Pressable style={styles.iconBtn} onPress={() => openEdit(item)}>
                    <Ionicons name="create-outline" size={18} color="#0284c7" />
                  </Pressable>
                  <Pressable style={styles.iconBtn} onPress={() => handleDelete(item)}>
                    <Ionicons name="trash-outline" size={18} color="#dc2626" />
                  </Pressable>
                </View>
              </View>

              <Text style={styles.cardTitle}>{item.judul}</Text>
              <Text style={styles.cardBody} numberOfLines={3}>
                {item.isi}
              </Text>
              <Text style={styles.cardMeta}>
                {item.created_at ?? '-'}
                {item.pembuat ? ` · ${item.pembuat}` : ''}
                {item.tanggal_mulai || item.tanggal_selesai
                  ? ` · Tayang ${item.tanggal_mulai ?? 'awal'} s.d. ${item.tanggal_selesai ?? 'seterusnya'}`
                  : ''}
              </Text>
            </AnimatedCard>
          ))
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <ScrollView style={styles.modalContainer} contentContainerStyle={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingItem ? 'Ubah Pengumuman' : 'Buat Pengumuman Baru'}
            </Text>
            <Pressable style={styles.closeBtn} onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={22} color="#334155" />
            </Pressable>
          </View>

          <View style={styles.aiBox}>
            <View style={styles.aiHeaderRow}>
              <Ionicons name="sparkles" size={16} color="#b45309" />
              <Text style={styles.aiBoxTitle}>Susun dengan AI</Text>
            </View>
            <Text style={styles.aiHint}>
              Tuliskan poin singkat pengumuman, lalu biarkan AI menyusun judul dan isi yang rapi.
            </Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: '#ffffff' }]}
              value={promptAi}
              onChangeText={setPromptAi}
              multiline
              placeholder="Contoh: Pengumuman libur Isra Mi'raj tanggal 27 Januari 2027, siswa masuk kembali hari berikutnya pukul 07.00 WIB..."
            />
            <Pressable
              style={[styles.aiBtn, (!data?.gemini_aktif || aiLoading) && { opacity: 0.65 }]}
              onPress={handleSusunAi}
              disabled={!data?.gemini_aktif || aiLoading}
            >
              <Ionicons name="sparkles" size={16} color="#ffffff" />
              <Text style={styles.aiBtnText}>
                {!data?.gemini_aktif
                  ? 'Gemini AI belum aktif di server'
                  : aiLoading
                    ? 'Menyusun draf...'
                    : 'Generate dengan AI'}
              </Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Tujuan Penerima</Text>
          <View style={styles.tujuanRow}>
            {tujuanEntries.map(([key, label]) => {
              const active = tujuan === key;
              return (
                <Pressable
                  key={key}
                  style={[styles.tujuanPill, active && styles.tujuanPillActive]}
                  onPress={() => setTujuan(key)}
                >
                  <Text style={[styles.tujuanPillText, active && styles.tujuanPillTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Judul Pengumuman (dapat diedit)</Text>
          <TextInput
            style={styles.input}
            value={judul}
            onChangeText={setJudul}
            placeholder="Masukkan judul pengumuman"
          />

          <Text style={styles.label}>Isi Pengumuman (dapat diedit)</Text>
          <TextInput
            style={[styles.input, styles.bodyArea]}
            value={isi}
            onChangeText={setIsi}
            multiline
            placeholder="Hasil AI atau ketikan manual dapat langsung diedit di sini..."
          />

          <View style={styles.dateGrid}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Mulai Tayang (opsional)</Text>
              <DatePickerField value={tanggalMulai} onChange={setTanggalMulai} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Selesai Tayang (opsional)</Text>
              <DatePickerField value={tanggalSelesai} onChange={setTanggalSelesai} />
            </View>
          </View>

          <View style={styles.switchRow}>
            <Text style={[styles.label, { marginBottom: 0 }]}>Tampilkan Pengumuman (Aktif)</Text>
            <Switch
              value={isAktif}
              onValueChange={setIsAktif}
              trackColor={{ false: '#cbd5e1', true: '#a7f3d0' }}
              thumbColor={isAktif ? '#065f46' : '#f8fafc'}
            />
          </View>

          <View style={styles.modalActions}>
            <Pressable style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.cancelText}>Batal</Text>
            </Pressable>
            <Pressable style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveText}>{saving ? 'Menyimpan...' : 'Simpan'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6f8f6' },
  topActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  topCountText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#065f46',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  createBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  content: { padding: 16, paddingBottom: 32 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: { fontSize: 13, color: '#64748b' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgesRow: { flexDirection: 'row', gap: 6 },
  tujuanBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tujuanBadgeText: { fontSize: 11, fontWeight: '700', color: '#1d4ed8' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  cardActions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  cardBody: { fontSize: 13, color: '#475569', marginTop: 4, lineHeight: 19 },
  cardMeta: { fontSize: 11, color: '#94a3b8', marginTop: 8 },
  modalContainer: { flex: 1, backgroundColor: '#ffffff' },
  modalContent: { padding: 20, paddingBottom: 44 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBox: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  aiHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  aiBoxTitle: { fontSize: 14, fontWeight: '700', color: '#92400e' },
  aiHint: { fontSize: 12, color: '#b45309', marginBottom: 8 },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#d97706',
    borderRadius: 10,
    paddingVertical: 10,
  },
  aiBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6 },
  tujuanRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  tujuanPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  tujuanPillActive: { backgroundColor: '#065f46', borderColor: '#065f46' },
  tujuanPillText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  tujuanPillTextActive: { color: '#ffffff' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    marginBottom: 12,
  },
  textArea: { minHeight: 78, textAlignVertical: 'top' },
  bodyArea: { minHeight: 140, textAlignVertical: 'top' },
  dateGrid: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 18,
  },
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
});
