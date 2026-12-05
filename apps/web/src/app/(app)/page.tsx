// 页面内容依赖登录态与浏览器 API，不参与 instant-navigation 预渲染校验
export const instant = false;

import { redirect } from 'next/navigation';

/** 不再提供工作台，登录后直接进入聊天式问答界面 */
export default function HomePage() {
  redirect('/chat');
}
