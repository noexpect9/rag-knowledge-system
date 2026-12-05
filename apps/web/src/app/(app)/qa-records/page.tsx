// 页面内容依赖登录态与浏览器 API，不参与 instant-navigation 预渲染校验
export const instant = false;

import { AppTopbar } from '@/components/layout/app-topbar';
import { RecordsView } from '@/components/records/records-view';

export default function QaRecordsPage() {
  return (
    <>
      <AppTopbar breadcrumb={['问答记录']} />
      <RecordsView />
    </>
  );
}
