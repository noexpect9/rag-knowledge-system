import { AppTopbar } from '@/components/layout/app-topbar';
import { StagePlaceholder } from '@/components/layout/stage-placeholder';
import { History } from 'lucide-react';

export default function QaRecordsPage() {
  return (
    <>
      <AppTopbar breadcrumb={['问答记录']} />
      <StagePlaceholder
        title="问答记录"
        stage="第 7 周"
        description="查看历史问答、引用片段与用户反馈，形成「提问—检索—回答—评价」的业务闭环。"
        icon={<History className="size-5" />}
        features={[
          '问答记录分页、筛选与详情',
          '点赞/点踩与反馈原因',
          '文档数、问答次数、任务状态统计',
          '引用关系与文档删除后的数据一致性',
        ]}
      />
    </>
  );
}
