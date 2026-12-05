// 页面内容依赖登录态与浏览器 API，不参与 instant-navigation 预渲染校验
export const instant = false;

import { DocumentView } from '@/components/documents/document-view';
import { AppTopbar } from '@/components/layout/app-topbar';

export default function DocumentsPage() {
  return (
    <>
      <AppTopbar breadcrumb={['文档']} />
      <DocumentView />
    </>
  );
}
