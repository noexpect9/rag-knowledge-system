import { AppTopbar } from '@/components/layout/app-topbar';
import { SettingsView } from '@/components/settings/settings-view';

export default function SettingsPage() {
  return (
    <>
      <AppTopbar breadcrumb={['系统设置']} />
      <SettingsView />
    </>
  );
}
