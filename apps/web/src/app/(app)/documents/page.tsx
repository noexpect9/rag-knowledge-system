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
