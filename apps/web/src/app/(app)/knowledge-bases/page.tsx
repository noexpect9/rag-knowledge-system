// 页面内容依赖登录态与浏览器 API，不参与 instant-navigation 预渲染校验
export const instant = false;

import { AppTopbar } from '@/components/layout/app-topbar';
import { KnowledgeBaseView } from '@/components/knowledge-bases/knowledge-base-view';

export default function KnowledgeBasesPage() {
  return (
    <>
      <AppTopbar breadcrumb={['知识库']} />
      <KnowledgeBaseView />
    </>
  );
}
