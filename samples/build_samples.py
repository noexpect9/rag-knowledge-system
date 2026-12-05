"""生成四种格式的演示文档：MD、TXT、DOCX、PDF。"""
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor

OUT = Path('samples')
OUT.mkdir(exist_ok=True)


def set_font(run, size=12, bold=False, chinese='宋体'):
    run.font.name = 'Times New Roman'
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = RGBColor(0, 0, 0)
    run._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'), chinese)


def build_docx(path, title, subtitle, sections, table=None):
    doc = Document()
    normal = doc.styles['Normal']
    normal.font.name = 'Times New Roman'
    normal.font.size = Pt(12)
    normal.element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    normal.paragraph_format.line_spacing = Pt(20)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_font(p.add_run(title), 20, True, '黑体')
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_font(p.add_run(subtitle), 10.5, False, '宋体')

    for heading, paragraphs in sections:
        h = doc.add_paragraph()
        set_font(h.add_run(heading), 14, True, '黑体')
        for text in paragraphs:
            para = doc.add_paragraph()
            para.paragraph_format.first_line_indent = Pt(24)
            set_font(para.add_run(text), 12)

    if table:
        headers, rows = table
        doc_table = doc.add_table(rows=1, cols=len(headers))
        doc_table.style = 'Table Grid'
        for index, header in enumerate(headers):
            cell = doc_table.rows[0].cells[index]
            cell.text = ''
            set_font(cell.paragraphs[0].add_run(header), 10.5, True, '黑体')
        for row in rows:
            cells = doc_table.add_row().cells
            for index, value in enumerate(row):
                cells[index].text = ''
                set_font(cells[index].paragraphs[0].add_run(value), 10.5)

    doc.save(path)


# ---------------- Markdown ----------------
markdown = """# 多格式文档知识库问答系统 · 产品与技术架构

版本：v1.0  
更新时间：2026 年 12 月  
文档类型：产品说明

## 1. 产品定位

多格式文档知识库问答系统是一套面向个人和中小团队的检索增强生成（RAG）知识管理工具。用户将 PDF、DOCX、TXT、Markdown 文档上传到知识库后，系统自动完成解析、分块、向量化，并支持基于文档内容的流式问答与引用溯源。

系统解决的问题是：传统关键词搜索无法理解语义，通用大模型又容易编造答案。本系统先检索真实文档片段，再让大模型依据片段回答，并在答案下方标注来源。

## 2. 核心功能

1. 用户认证：邮箱密码登录、JWT、HttpOnly Cookie、角色权限。
2. 知识库管理：创建、编辑、删除、搜索、分页，按用户隔离。
3. 文档管理：上传、列表、详情、删除、重新处理、处理进度。
4. 文档处理：解析、清洗、分块、Embedding、写入 pgvector。
5. 智能问答：多轮会话、Top-3 检索、流式输出、引用溯源。
6. 反馈统计：点赞点踩、文档数、分块数、会话数、问答次数统计。

## 3. 技术架构

- 前端：Next.js 16、React 19、TypeScript、Tailwind CSS 4、shadcn/ui。
- 后端：NestJS 11、Prisma 6、JWT、class-validator。
- 数据库：PostgreSQL 16，向量扩展 pgvector。
- 缓存：Redis 7，后续接入 BullMQ。
- 文件存储：本地 storage/uploads 目录。
- AI 服务：text-embedding-v3 生成 1024 维向量，deepseek-v4.1-flash 生成回答。

前端通过 /api/v1 调用后端，后端负责业务规则、权限校验和模型调用。浏览器不直接访问数据库，也不保存模型 API Key。

## 4. 文档与检索

系统支持四种文档格式：PDF、DOCX、TXT、Markdown。单文件默认上限为 50MB。PDF 只支持带文本层的电子文档；扫描版 PDF 不含文本层，处理时会明确失败，需要 OCR 才能识别。

分块目标长度为 800 字符，重叠 120 字符。每个分块保留所属文档、页码和序号。检索时按知识库 ID 强制过滤，使用余弦相似度排序，取最相关的 3 个分块。

## 5. 问答流程

用户提问后，系统先判断是否为“询问对话历史”的问题。若用户问“我刚才问了什么”，系统直接根据最近 10 条会话消息回答，不检索知识库。普通问题则生成问题向量，检索 Top-3 片段，组装提示词并调用大模型，通过 SSE 流式返回。

回答中的 [1][2] 标记用于关联检索片段。系统只保留回答实际引用的来源，最多展示 3 条，避免把无关资料都当作引用。

## 6. 适用场景

- 个人毕业设计资料管理与问答
- 企业产品手册、制度文件问答
- 课程资料复习与检索
- 多格式文档的统一知识管理
"""
(OUT / '01-产品与技术架构.md').write_text(markdown, encoding='utf-8')

# ---------------- TXT ----------------
txt = """多格式文档知识库问答系统 · 部署与运维手册
版本：v1.0
更新时间：2026 年 12 月

一、环境要求
1. Node.js 22 及以上版本，推荐 Node.js 24。
2. pnpm 10.x。
3. PostgreSQL 16，并安装 pgvector 扩展。
4. Redis 7，当前主要用于健康检查和后续任务队列。
5. 可访问 Embedding 与对话模型 API 的网络环境。

二、安装步骤
1. 在项目根目录执行 pnpm install。
2. 复制 .env.example 为 .env，填写 DATABASE_URL、JWT_SECRET、EMBEDDING_API_KEY、LLM_API_KEY。
3. 执行 pnpm --filter @rag/server prisma:migrate 创建数据库表。
4. 执行 pnpm --filter @rag/server prisma:seed 写入演示账号。
5. 执行 pnpm dev 启动前后端。

三、默认地址
前端：http://localhost:3000
后端：http://localhost:3001/api/v1
健康检查：GET http://localhost:3001/api/v1/health

四、演示账号
管理员：admin@example.com / Admin@123456
普通用户：demo@example.com / Demo@123456
生产环境必须修改默认密码和 JWT_SECRET。

五、关键配置
DATABASE_URL：PostgreSQL 连接地址。
JWT_SECRET：JWT 签名密钥，不能为空。
EMBEDDING_BASE_URL：OpenAI 兼容的 Embedding 接口地址。
EMBEDDING_MODEL：默认 text-embedding-v3。
EMBEDDING_DIMENSION：默认 1024，必须与数据库 vector(1024) 一致。
LLM_BASE_URL：对话模型接口地址。
LLM_MODEL：默认 deepseek-v4.1-flash。
CHUNK_SIZE：分块目标长度，默认 800。
CHUNK_OVERLAP：分块重叠长度，默认 120。
RETRIEVAL_TOP_K：默认检索数量，当前为 3。
RETRIEVAL_SCORE_THRESHOLD：相似度阈值，默认 0.25。

六、常见问题
1. 文档状态为 FAILED，提示未能提取文本：通常是扫描版 PDF，需要 OCR 或换带文本层的文件。
2. Embedding 接口返回 404：Base URL 配置错误，应使用 https://dashscope.aliyuncs.com/compatible-mode/v1。
3. Embedding 维度不一致：更换模型后需同步修改 EMBEDDING_DIMENSION 并重新向量化。
4. 登录后立即跳回登录页：检查 JWT_SECRET 是否变化，或后端是否重启导致 Cookie 失效。
5. 端口被占用：执行 bash stop.sh 停止 3000 和 3001 端口。
6. Redis 未运行：健康检查会显示 Redis down，但不影响前 6 周功能。

七、停止服务
执行 bash stop.sh 停止前后端。
执行 bash stop.sh --all 同时停止 PostgreSQL 和 Redis。

八、数据备份
业务数据位于 PostgreSQL 数据库 rag_knowledge，上传文件位于 storage/uploads。备份时应同时备份数据库和该目录，避免文档记录与文件不一致。
"""
(OUT / '02-部署与运维手册.txt').write_text(txt, encoding='utf-8')

# ---------------- DOCX ----------------
rag_sections = [
    ('1. 什么是 RAG', [
        '检索增强生成（Retrieval-Augmented Generation，RAG）是一种把外部知识检索与大模型生成结合的技术。它先根据用户问题从知识库中找出相关文档片段，再把片段作为上下文交给大模型，让模型基于真实资料回答。',
        'RAG 的优势是不需要重新训练模型，知识更新只需重新入库文档；同时可以通过引用片段追溯答案来源，降低大模型幻觉。',
    ]),
    ('2. 离线入库流程', [
        '第一步是文档上传与格式校验。系统校验扩展名、MIME 类型和文件大小，将文件保存到本地存储，并创建文档记录和处理任务。',
        '第二步是解析与清洗。TXT 和 Markdown 直接读取文本，DOCX 使用 mammoth 提取文字，PDF 使用 pdf-parse 逐页提取并保留页码。清洗阶段会去除空字符、统一换行、压缩多余空白。',
        '第三步是分块。系统按段落累积文本，目标长度 800 字符，相邻分块保留 120 字符重叠；超长段落先按句号、问号、分号切分，再按长度切分。每个分块保留页码和序号。',
        '第四步是向量化。系统每批最多 10 个分块调用 text-embedding-v3，得到 1024 维向量。维度必须与数据库 vector(1024) 完全一致。',
        '第五步是入库。分块文本和向量写入 document_chunks 表，pgvector 使用 HNSW 索引加速余弦相似度检索。任务进度、状态和错误写入 document_tasks 表。',
    ]),
    ('3. 在线问答流程', [
        '用户提问后，系统先校验会话与知识库归属。接着对问题生成向量，在指定知识库范围内按余弦距离排序，取 Top-3 分块。',
        '系统把分块编号、文档名、页码和原文组装到提示词中，要求模型只依据资料回答，并用 [1][2] 标注引用。模型通过 SSE 流式返回，前端逐字显示。',
        '回答完成后，系统解析回答中的引用编号，只保存真正被引用的来源，最多 3 条。引用记录包括分块 ID、文档 ID、相似度、原文摘录和页码。',
    ]),
    ('4. 会话记忆', [
        '系统为同一会话保留最近 10 条消息。追问如“它支持什么格式”时，会把上一轮问题和当前问题一起用于检索，避免指代不明。',
        '对于“我刚才问了什么”“总结我们的对话”等问题，系统识别为历史类问题，跳过知识库检索，直接根据会话历史回答。这样不会把无关文档内容带进回答。',
        '会话记忆只存在于单个会话内，新建对话后不会继承之前内容。系统暂未实现跨会话长期记忆。',
    ]),
    ('5. 提示词与引用规则', [
        '系统提示要求：依赖文档事实时优先使用检索资料；引用资料时标注编号；不要整段复述原文；资料不足时明确说明；询问对话历史时直接依据历史回答。',
        '检索上下文总长度控制在约 6000 字符，每个分块按预算截断。历史消息最多 10 条，每条内容截断到 1200 字符。',
        '引用必须能追溯到真实分块和文档，禁止伪造文件名、页码或引用文本。',
    ]),
    ('6. 边界与限制', [
        '当前只支持带文本层的 PDF、DOCX、TXT、MD。扫描版 PDF 因没有文本层，会在解析阶段失败。',
        '文档处理队列运行在单个进程内，服务重启后会恢复未完成任务；多实例部署时应改用 BullMQ 等分布式队列。',
        '检索目前只使用向量相似度，没有混合检索和重排序。后续可以加入关键词召回、查询改写和重排序模型。',
    ]),
]
build_docx(OUT / '03-RAG技术说明.docx', '检索增强生成（RAG）技术说明', '多格式文档知识库问答系统 · 技术文档', rag_sections)

# ---------------- PDF source DOCX ----------------
test_sections = [
    ('1. 测试目的', [
        '本报告用于验证多格式文档知识库问答系统的核心功能是否可用，覆盖认证权限、文档处理、向量检索、流式问答、会话记忆、引用溯源、反馈和统计。',
    ]),
    ('2. 测试环境', [
        '操作系统 macOS，Node.js 24，pnpm 10，Next.js 16.4.6，NestJS 11，PostgreSQL 16 + pgvector，Redis 7。Embedding 模型为 text-embedding-v3，向量维度 1024；对话模型为 deepseek-v4.1-flash。',
    ]),
    ('3. 功能测试结果', [
        '测试采用接口测试与页面操作结合的方式，使用真实数据库和演示账号执行。主要用例及结果如下表所示。',
    ]),
    ('4. 实际观察', [
        '加载真实文档后，分块成功写入 pgvector，问题与命中分块的余弦相似度约为 0.62 至 0.67。一次完整回答通过 SSE 返回 101 个 token 事件，前端可以逐字显示并展示引用。',
        '多轮测试中，追问“它支持哪些文档格式”可以正确结合上一轮问题检索；询问“我刚才问了什么”时引用数量为 0，系统直接根据会话历史回答。',
    ]),
    ('5. 已知问题', [
        '扫描版 PDF 没有文本层，解析会失败并提示原因，当前不支持 OCR。',
        '文档任务队列为进程内串行队列，重启后可恢复未完成任务，但不支持多实例并发。',
        '检索质量实验尚未在 50 至 100 题的标准测试集上运行，当前仅完成功能验证，不代表最终准确率。',
        '中文文件名在部分上传场景下可能出现编码显示异常，不影响文件解析和检索。',
    ]),
    ('6. 测试结论', [
        '系统核心链路已打通：登录、创建知识库、上传文档、解析分块、向量化、Top-3 检索、流式回答、会话记忆、引用过滤、反馈和统计均可运行。文本型 PDF、DOCX、TXT、Markdown 均可正常处理。',
    ]),
]
test_table = (
    ['编号', '测试内容', '结果'],
    [
        ['T01', '正确账号登录并写入 HttpOnly Cookie', '通过'],
        ['T02', '错误密码返回 401', '通过'],
        ['T03', '未登录访问知识库返回 401', '通过'],
        ['T04', '普通用户访问他人知识库返回 403', '通过'],
        ['T05', '创建重名知识库返回 409', '通过'],
        ['T06', 'Markdown 文档解析、分块、向量化', '通过'],
        ['T07', 'DOCX 与文本型 PDF 解析', '通过'],
        ['T08', 'Top-3 检索与 SSE 流式回答', '通过'],
        ['T09', '多轮记忆与历史问题零引用', '通过'],
        ['T10', '点赞点踩与统计概览', '通过'],
        ['T11', '删除文档并清理磁盘文件', '通过'],
        ['T12', '扫描版 PDF 明确失败提示', '通过（按设计）'],
    ],
)
build_docx(OUT / '04-系统测试报告.pdf.docx', '多格式文档知识库问答系统测试报告', '版本 v1.0 · 2026 年 12 月', test_sections, test_table)

print('generated markdown/txt/docx')
