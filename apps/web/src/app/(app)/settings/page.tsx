// 页面内容依赖登录态与浏览器 API，不参与 instant-navigation 预渲染校验
export const instant = false;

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
