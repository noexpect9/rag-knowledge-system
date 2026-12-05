import { redirect } from 'next/navigation';

/** 不再提供工作台，登录后直接进入聊天式问答界面 */
export default function HomePage() {
  redirect('/chat');
}
