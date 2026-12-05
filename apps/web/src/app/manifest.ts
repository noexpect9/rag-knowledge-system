import type { MetadataRoute } from 'next';

/** PWA 清单：桌面/移动端安装时使用新系统图标 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'RAG 智能知识库问答系统',
    short_name: '智能知识库',
    description: '基于检索增强生成（RAG）的智能知识库问答系统',
    start_url: '/chat',
    display: 'standalone',
    background_color: '#eef2f7',
    theme_color: '#2563eb',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
