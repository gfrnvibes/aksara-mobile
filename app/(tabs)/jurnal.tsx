import React from 'react';
import { SwipeTabScreen } from '@/src/components/SwipeTabScreen';
import { TabHeader } from '@/src/components/TabHeader';
import { useAuth } from '@/src/context/AuthContext';
import { resolveUrgentTab } from '@/src/lib/roleTab';

import MonitoringAkreditasiScreen from '../monitoring/akreditasi';
import MonitoringEksekutifScreen from '../monitoring/eksekutif';
import MonitoringKesiswaanScreen from '../monitoring/kesiswaan';
import MonitoringKeuanganScreen from '../monitoring/keuangan';
import MonitoringKurikulumScreen from '../monitoring/kurikulum';
import MonitoringTataUsahaScreen from '../monitoring/tata-usaha';
import NilaiScreen from '../nilai';
import PiketScreen from '../piket';
import RaporScreen from '../rapor';

export default function UrgentRoleTabScreen() {
  const { user } = useAuth();
  const urgent = resolveUrgentTab(user);

  function renderBody() {
    switch (urgent.key) {
      case 'piket':
        return <PiketScreen />;
      case 'eksekutif':
        return <MonitoringEksekutifScreen />;
      case 'keuangan':
        return <MonitoringKeuanganScreen />;
      case 'kurikulum':
        return <MonitoringKurikulumScreen />;
      case 'kesiswaan':
        return <MonitoringKesiswaanScreen />;
      case 'tata-usaha':
        return <MonitoringTataUsahaScreen />;
      case 'akreditasi':
        return <MonitoringAkreditasiScreen />;
      case 'rapor':
        return <RaporScreen />;
      case 'nilai':
      default:
        return <NilaiScreen />;
    }
  }

  return (
    <SwipeTabScreen current="jurnal">
      <TabHeader title={urgent.headerTitle} subtitle={urgent.headerSubtitle} />
      {renderBody()}
    </SwipeTabScreen>
  );
}
