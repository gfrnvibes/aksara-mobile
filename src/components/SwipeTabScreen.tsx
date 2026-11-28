import React from 'react';
import { StyleSheet, View } from 'react-native';

export type TabKey = 'index' | 'jadwal' | 'presensi' | 'jurnal' | 'lainnya';

export function SwipeTabScreen({
  children,
}: {
  current?: TabKey;
  children: React.ReactNode;
}) {
  return <View style={styles.flex}>{children}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#f6f8f6' },
});
