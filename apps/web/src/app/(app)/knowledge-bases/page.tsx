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
