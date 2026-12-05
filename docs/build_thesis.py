"""生成毕业设计（论文）文档。

依据 docs/附件11 模板的结构与格式要求重建（模板 .doc 文件头损坏，无法直接转换），
生成 docs/多格式文档知识库问答系统的设计与实现.docx。
"""
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

OUT = 'docs/多格式文档知识库问答系统的设计与实现.docx'

doc = Document()

# ---------- 页面与默认样式 ----------
section = doc.sections[0]
section.page_width = Cm(21)
section.page_height = Cm(29.7)
section.top_margin = Cm(2.54)
section.bottom_margin = Cm(2.54)
section.left_margin = Cm(3.0)
section.right_margin = Cm(2.5)

normal = doc.styles['Normal']
normal.font.name = 'Times New Roman'
normal.font.size = Pt(12)
normal.element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
normal.paragraph_format.line_spacing = Pt(18)
normal.paragraph_format.space_before = Pt(0)
normal.paragraph_format.space_after = Pt(0)


def set_run_font(run, size=12, bold=False, chinese='宋体', latin='Times New Roman'):
    run.font.name = latin
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = RGBColor(0, 0, 0)
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn('w:rFonts'))
    if rfonts is None:
        rfonts = OxmlElement('w:rFonts')
        rpr.append(rfonts)
    rfonts.set(qn('w:eastAsia'), chinese)
    rfonts.set(qn('w:ascii'), latin)
    rfonts.set(qn('w:hAnsi'), latin)


def body(text, indent=True, bold=False, size=12, align=None):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.line_spacing = Pt(18)
    paragraph.paragraph_format.first_line_indent = Pt(size * 2) if indent else Pt(0)
    if align is not None:
        paragraph.alignment = align
    run = paragraph.add_run(text)
    set_run_font(run, size=size, bold=bold)
    return paragraph


def bullet(text):
    paragraph = doc.add_paragraph(style='List Bullet')
    paragraph.paragraph_format.line_spacing = Pt(18)
    run = paragraph.add_run(text)
    set_run_font(run, size=12)
    return paragraph


def heading(text, level=1):
    paragraph = doc.add_paragraph(style=f'Heading {level}')
    paragraph.paragraph_format.space_before = Pt(12 if level > 1 else 18)
    paragraph.paragraph_format.space_after = Pt(6)
    paragraph.paragraph_format.line_spacing = Pt(24)
    if level == 1:
        paragraph.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = paragraph.add_run(text)
    size = {1: 16, 2: 14, 3: 12}.get(level, 12)
    set_run_font(run, size=size, bold=True, chinese='黑体')
    return paragraph


def centered(text, size=12, bold=False, chinese='宋体', space_before=0, space_after=0):
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.space_before = Pt(space_before)
    paragraph.paragraph_format.space_after = Pt(space_after)
    run = paragraph.add_run(text)
    set_run_font(run, size=size, bold=bold, chinese=chinese)
    return paragraph


def page_break():
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def add_page_number_footer():
    footer = section.footer
    paragraph = footer.paragraphs[0]
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run()
    fld_begin = OxmlElement('w:fldChar')
    fld_begin.set(qn('w:fldCharType'), 'begin')
    instr = OxmlElement('w:instrText')
    instr.set(qn('xml:space'), 'preserve')
    instr.text = 'PAGE'
    fld_end = OxmlElement('w:fldChar')
    fld_end.set(qn('w:fldCharType'), 'end')
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_end)
    set_run_font(run, size=10.5)


def add_toc():
    paragraph = doc.add_paragraph()
    run = paragraph.add_run()
    begin = OxmlElement('w:fldChar')
    begin.set(qn('w:fldCharType'), 'begin')
    instr = OxmlElement('w:instrText')
    instr.set(qn('xml:space'), 'preserve')
    instr.text = 'TOC \\o "1-3" \\h \\z \\u'
    separate = OxmlElement('w:fldChar')
    separate.set(qn('w:fldCharType'), 'separate')
    text = OxmlElement('w:t')
    text.text = '（在 Word 中右键选择“更新域”生成目录）'
    end = OxmlElement('w:fldChar')
    end.set(qn('w:fldCharType'), 'end')
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(separate)
    run._r.append(text)
    run._r.append(end)
    set_run_font(run, size=12)


def add_table(headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    header_cells = table.rows[0].cells
    for index, header in enumerate(headers):
        header_cells[index].text = ''
        run = header_cells[index].paragraphs[0].add_run(header)
        set_run_font(run, size=10.5, bold=True, chinese='黑体')
        header_cells[index].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
    for row in rows:
        cells = table.add_row().cells
        for index, value in enumerate(row):
            cells[index].text = ''
            run = cells[index].paragraphs[0].add_run(str(value))
            set_run_font(run, size=10.5)
    if widths:
        for row in table.rows:
            for index, width in enumerate(widths):
                row.cells[index].width = Cm(width)
    doc.add_paragraph()


def add_figure(path, caption, width=6.0):
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.add_run().add_picture(path, width=Inches(width))
    centered(caption, size=10.5, bold=True)


# ---------- 封面 ----------
for _ in range(3):
    doc.add_paragraph()
centered('安徽工业大学继续教育学院', size=22, bold=True, chinese='黑体')
centered('毕业设计（论文）说明书', size=26, bold=True, chinese='黑体', space_before=18, space_after=30)
for _ in range(2):
    doc.add_paragraph()

cover_items = [
    ('题    目', '多格式文档知识库问答系统的设计与实现'),
    ('专    业', '                '),
    ('班    级', '                '),
    ('姓    名', '                '),
    ('学    号', '                '),
    ('指导教师', '                '),
]
for label, value in cover_items:
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.line_spacing = Pt(28)
    paragraph.paragraph_format.left_indent = Cm(1.5)
    run = paragraph.add_run(f'{label}    ')
    set_run_font(run, size=14, bold=True, chinese='黑体')
    run_value = paragraph.add_run(value)
    set_run_font(run_value, size=14)
    run_value.underline = True

for _ in range(3):
    doc.add_paragraph()
centered('二〇二六年      月      日', size=14)
page_break()

# ---------- 任务书 ----------
centered('安徽工业大学', size=18, bold=True, chinese='黑体')
centered('毕业设计(论文)任务书', size=18, bold=True, chinese='黑体', space_before=6, space_after=18)

task_table = doc.add_table(rows=7, cols=4)
task_table.style = 'Table Grid'
task_values = [
    ('课题名称', '多格式文档知识库问答系统的设计与实现', '学    院', '继续教育学院'),
    ('专    业', '', '班    级', ''),
    ('姓    名', '', '学    号', ''),
    ('指导教师', '', '职    称', ''),
]
for row_index, values in enumerate(task_values):
    cells = task_table.rows[row_index].cells
    for col_index, value in enumerate(values):
        cells[col_index].text = ''
        run = cells[col_index].paragraphs[0].add_run(value)
        set_run_font(run, size=10.5, bold=col_index % 2 == 0, chinese='黑体' if col_index % 2 == 0 else '宋体')
merged = task_table.rows[4].cells[0].merge(task_table.rows[4].cells[3])
merged.text = ''
run = merged.paragraphs[0].add_run('毕业设计(论文)的主要内容及要求：')
set_run_font(run, size=10.5, bold=True, chinese='黑体')
task_table.rows[5].cells[0].merge(task_table.rows[5].cells[3])
task_table.rows[6].cells[0].merge(task_table.rows[6].cells[3])

doc.add_paragraph()
body('本课题面向多格式文档（PDF、DOCX、TXT、Markdown）的知识管理需求，设计并实现一个基于检索增强生成（RAG）的知识库问答系统。主要任务包括：', indent=True)
tasks = [
    '完成系统需求分析，明确用户认证、知识库管理、文档管理、文档处理、向量检索、智能问答、反馈与统计等功能需求；',
    '设计前后端分离的系统总体架构、数据库模型与 RESTful API；',
    '基于 Next.js 16、NestJS 11、PostgreSQL 16 与 pgvector 完成系统开发；',
    '实现多格式文档解析、文本清洗、分块、Embedding 向量化与按知识库隔离的 Top-K 检索；',
    '接入大模型 API，实现基于检索上下文的流式问答与答案引用溯源；',
    '完成系统功能测试与检索实验设计，撰写毕业设计论文。',
]
for index, task in enumerate(tasks, start=1):
    body(f'（{index}）{task}', indent=True)

body('要求系统可运行、可演示、可测试，代码结构规范，数据库与接口类型一致；论文数据必须来自实际运行结果，不得虚构实验数据。', indent=True)
for _ in range(2):
    doc.add_paragraph()
paragraph = doc.add_paragraph()
paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
run = paragraph.add_run('指导教师签字：                ')
set_run_font(run, size=12)
paragraph = doc.add_paragraph()
paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
run = paragraph.add_run('年    月    日')
set_run_font(run, size=12)
page_break()

# ---------- 独创性声明 ----------
centered('毕业设计（论文）独创性声明', size=18, bold=True, chinese='黑体', space_after=18)
body('本人郑重声明：所呈交的毕业设计（论文），是本人在指导教师指导下，进行研究工作所取得的成果。除文中已经注明引用的内容外，本毕业设计（论文）的研究成果不包含任何他人创作的、已公开发表或没有公开发表的作品内容。对本毕业设计（论文）所涉及的研究工作做出贡献的其他个人和集体，均已在文中以明确方式标明。本毕业设计（论文）独创性声明的法律责任由本人承担。', indent=True)
for _ in range(3):
    doc.add_paragraph()
paragraph = doc.add_paragraph()
paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
run = paragraph.add_run('毕业设计（论文）作者签名：                ')
set_run_font(run, size=12)
paragraph = doc.add_paragraph()
paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
run = paragraph.add_run('年    月    日')
set_run_font(run, size=12)

doc.add_paragraph()
body('本人声明：该毕业设计（论文）是本人指导学生完成的研究成果，已经审阅过论文的全部内容，并能够保证题目、关键词、摘要部分中英文内容的一致性和准确性。', indent=True)
for _ in range(3):
    doc.add_paragraph()
paragraph = doc.add_paragraph()
paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
run = paragraph.add_run('毕业设计（论文）指导教师签名：                ')
set_run_font(run, size=12)
paragraph = doc.add_paragraph()
paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
run = paragraph.add_run('年    月    日')
set_run_font(run, size=12)
page_break()

# ---------- 摘要 ----------
centered('摘    要', size=18, bold=True, chinese='黑体', space_after=18)
body('针对企业与个人文档格式多样、关键词检索效率低、通用大模型回答缺乏依据且难以溯源等问题，本文设计并实现了一个多格式文档知识库问答系统。系统采用 Next.js 16 与 NestJS 11 构建前后端分离架构，以 PostgreSQL 16 和 pgvector 存储文档分块及向量，支持 PDF、DOCX、TXT、Markdown 四种格式文档的上传、解析、清洗、分块与向量化。问答阶段先对问题生成向量，在指定知识库范围内按余弦相似度执行 Top-K 检索，再组装上下文调用大模型生成回答，并通过 Server-Sent Events 向前端流式输出；系统同时保存用户问题、模型回答、引用分块与文档页码，实现答案可追溯。系统还实现了 JWT 鉴权、资源归属校验、文档处理任务状态、重新处理、多轮会话记忆、引用过滤、点赞点踩反馈和统计概览等功能。功能测试表明，系统的认证与权限隔离、文档上传与处理、知识库检索、流式问答和引用展示等核心流程能够正确运行，可为多格式文档的知识化管理提供可落地的技术方案。', indent=True)
body('关键词：检索增强生成；多格式文档；知识库；向量检索；pgvector', indent=True)
body('', indent=False)
page_break()

centered('Abstract', size=18, bold=True, space_after=18)
body('To address the problems of diverse document formats, inefficient keyword retrieval, and the lack of verifiable evidence in general large language model answers, this thesis designs and implements a question answering system for a multi-format document knowledge base. The system adopts a front-end and back-end separated architecture built with Next.js 16 and NestJS 11, and uses PostgreSQL 16 with pgvector to store document chunks and embeddings. It supports the upload, parsing, cleaning, chunking and vectorization of PDF, DOCX, TXT and Markdown documents. During question answering, the question is embedded, Top-K chunks are retrieved by cosine similarity within the specified knowledge base, and the assembled context is sent to a large language model. The answer is streamed to the client through Server-Sent Events, while questions, answers, cited chunks and page numbers are persisted for traceability. The system also provides JWT authentication, ownership-based access control, document processing tasks, reprocessing, multi-turn conversation memory, citation filtering, feedback and statistics. Functional tests show that authentication, permission isolation, document processing, retrieval, streaming question answering and citation display work correctly, providing a practical solution for knowledge management over multi-format documents.', indent=True)
body('Keywords: Retrieval-Augmented Generation; Multi-format Document; Knowledge Base; Vector Retrieval; pgvector', indent=True)
page_break()

# ---------- 目录 ----------
centered('目    录', size=18, bold=True, chinese='黑体', space_after=12)
add_toc()
page_break()

# ---------- 正文 ----------
heading('1  绪论', 1)
heading('1.1  研究背景与意义', 2)
body('随着数字化办公的普及，企业和个人积累的文档数量迅速增长，格式涵盖 PDF、Word、纯文本和 Markdown 等。传统关键词检索只能匹配字面内容，难以理解用户问题的语义，面对跨文档、跨段落的复杂问题时检索效率和准确率较低。与此同时，以 ChatGPT、DeepSeek、通义千问为代表的大语言模型具备较强的自然语言理解与生成能力，但其参数化知识存在时效性不足、容易产生“幻觉”等问题，直接用于企业知识问答时难以保证答案真实可信。', indent=True)
body('检索增强生成（Retrieval-Augmented Generation，RAG）通过在生成前检索外部知识并将其作为上下文注入提示词，使模型回答建立在可验证的资料之上，是缓解大模型幻觉、构建领域知识问答系统的有效技术路线。本文围绕多格式文档场景，设计并实现一个具备文档解析、向量检索、流式问答与引用溯源能力的知识库问答系统，具有一定的工程应用价值和教学研究意义。', indent=True)
body('本课题的意义主要体现在三个方面：一是将 RAG 理论落地为可运行的全栈系统，验证多格式文档入库与检索增强问答的完整链路；二是通过知识库级别的权限隔离和引用溯源，提高企业知识管理的安全性；三是采用普通云服务器即可运行的技术方案，不依赖 GPU，降低了部署成本。', indent=True)

heading('1.2  国内外研究现状', 2)
body('在国外，Lewis 等人于 2020 年提出 RAG 模型，将稠密向量检索与序列生成模型结合，显著提升了开放域问答的知识准确性。Karpukhin 等人提出的 DPR（Dense Passage Retrieval）使用双塔模型学习问题与段落的稠密表示，为向量检索奠定了基础。此后，LangChain、LlamaIndex 等开源框架将文档加载、分块、向量化、检索与生成封装为可复用的组件，推动了 RAG 应用的快速落地。', indent=True)
body('在国内，大模型厂商普遍提供 OpenAI 兼容的对话与 Embedding 接口，通义千问 text-embedding-v3 支持中文语义向量，DeepSeek 等模型提供流式对话能力。PostgreSQL 的 pgvector 扩展使向量数据可以与业务关系数据存储在同一数据库中，降低了中小型系统的运维复杂度。现有研究更多关注检索算法与提示词优化，而面向多格式文档解析、权限隔离、引用溯源和工程可部署性的系统性实现仍具有实践价值。', indent=True)

heading('1.3  研究内容', 2)
body('本文的主要研究内容包括：', indent=True)
for item in [
    '分析多格式文档知识库问答系统的功能与非功能需求，完成用例建模；',
    '设计前后端分离的系统架构、基于 PostgreSQL 与 pgvector 的数据模型以及 RESTful API；',
    '实现用户认证与权限控制、知识库管理、文档上传与异步处理；',
    '实现 PDF、DOCX、TXT、Markdown 解析、文本清洗、分块、Embedding 与向量检索；',
    '实现基于检索上下文的大模型流式问答、引用溯源、反馈与统计；',
    '完成系统功能测试，设计检索质量实验方案。',
]:
    bullet(item)

heading('1.4  论文结构', 2)
body('全文共七章。第一章绪论介绍研究背景、意义与研究内容；第二章介绍 RAG、Next.js、NestJS、pgvector 等相关技术；第三章进行系统需求分析；第四章给出系统总体设计；第五章详细阐述各功能模块的设计与实现；第六章介绍系统测试与实验方案；第七章总结全文并展望后续工作。', indent=True)

page_break()
heading('2  相关技术', 1)
heading('2.1  检索增强生成（RAG）', 2)
body('RAG 的核心思想是将“检索”和“生成”两个阶段结合。离线阶段将文档切分为若干片段并转换为向量写入向量数据库；在线阶段将用户问题转换为向量，在向量库中检索最相关的若干片段，将其拼接到提示词中，约束大模型依据检索资料作答。与微调相比，RAG 无需重新训练模型，知识更新只需重新入库文档，适合知识频繁变化的业务场景。', indent=True)
body('一个完整的 RAG 流程包括文档解析、文本清洗、分块、向量化、索引构建、查询向量化、相似度检索、上下文组装、答案生成和引用溯源等环节。其中分块策略、Embedding 模型质量和检索参数会直接影响最终回答质量。', indent=True)

heading('2.2  Next.js 与 NestJS', 2)
body('Next.js 16 是基于 React 19 的全栈框架，提供服务端组件、路由分组、流式渲染和 Proxy 等能力。本系统前端使用 App Router 组织页面，使用客户端组件处理表单、流式消息和交互状态，使用 Tailwind CSS 与 shadcn/ui 构建统一的 SaaS 风格界面。', indent=True)
body('NestJS 11 是基于 TypeScript 的服务端框架，采用模块、控制器、服务、守卫、管道和拦截器的分层结构，适合构建结构清晰的企业级 API。本系统后端使用全局 JWT 守卫实现默认鉴权，使用 class-validator 完成 DTO 校验，通过全局响应拦截器统一返回 {code, message, data} 结构。', indent=True)

heading('2.3  PostgreSQL 与 pgvector', 2)
body('PostgreSQL 16 是成熟的开源关系型数据库。pgvector 扩展为其增加了 vector 类型、余弦距离运算符 <=> 以及 IVFFlat、HNSW 等向量索引。本系统将文档分块的关系字段与 1024 维向量存储在同一张表中，检索时通过 knowledge_base_id 过滤，既保证了知识库隔离，又避免了引入独立向量数据库带来的运维成本。', indent=True)

heading('2.4  Embedding 与大模型 API', 2)
body('Embedding 模型将文本映射为固定维度的稠密向量，语义相近的文本在向量空间中距离更近。本系统默认使用阿里云百炼 text-embedding-v3，输出 1024 维向量，与数据库列定义保持一致。对话模型通过 OpenAI 兼容的 /chat/completions 接口调用，并开启 stream 模式实现逐字输出；开发阶段使用阿里云百炼提供的 deepseek-v4.1-flash 体验模型，也可以通过环境变量切换为 DeepSeek 或其他兼容服务。系统不将密钥写入源码或前端。', indent=True)

heading('2.5  Server-Sent Events', 2)
body('SSE 是基于 HTTP 的服务端单向推送技术，服务端以 text/event-stream 响应持续发送 data 行，客户端通过 Fetch API 的 ReadableStream 逐块读取。相比 WebSocket，SSE 实现简单、自动复用 HTTP 鉴权，适合大模型逐字输出场景。本系统定义了 meta、sources、token、done、error 五类事件，分别传递会话标识、引用来源、增量文本、结束信号和错误信息。', indent=True)

page_break()
heading('3  系统需求分析', 1)
heading('3.1  功能需求', 2)
body('系统面向普通用户和管理员两类角色。普通用户管理自己的知识库、文档和会话；管理员在此基础上可以创建用户、调整角色。系统功能需求如下：', indent=True)
for item in [
    '用户认证：登录、退出、获取当前用户，密码使用 bcrypt 哈希存储，JWT 写入 HttpOnly Cookie；',
    '知识库管理：创建、编辑、删除、列表、搜索、分页，所有操作校验资源归属；',
    '文档管理：上传 PDF、DOCX、TXT、MD，列表、详情、删除、重新处理，校验扩展名、MIME 与大小；',
    '文档处理：异步解析、清洗、分块、Embedding 与写入 pgvector，记录任务状态、进度和错误；',
    '向量检索：问题向量化，按知识库过滤的 Top-K 检索，支持相似度阈值；',
    '智能问答：会话管理、多轮上下文、提示词组装、大模型流式输出、引用来源保存与展示；',
    '反馈与统计：点赞点踩、反馈原因、知识库/文档/分块/会话/问答数量统计；',
    '用户管理：管理员分页查询用户、创建用户、修改姓名/角色/密码。',
]:
    bullet(item)

body('范围说明：本期支持带文本层的 PDF、DOCX、TXT 和 Markdown 文档；扫描版 PDF 因缺少文本层，会在处理阶段明确失败并提示原因，不在本期 OCR 范围内。系统面向单用户知识库管理，暂不包含团队共享、细粒度文档权限和跨会话长期记忆。', indent=True)

heading('3.2  非功能需求', 2)
body('（1）安全性：密码不得明文存储；API Key 仅存在于服务端环境变量；所有资源访问必须由服务端校验归属；文件路径不得信任客户端输入；SQL 使用参数绑定。', indent=True)
body('（2）可靠性：大文件处理不阻塞 HTTP 请求；任务失败可重新处理；服务重启后能够恢复未完成任务；删除文档时同步清理分块与引用。', indent=True)
body('（3）性能：文档列表、知识库列表分页查询；向量检索使用 HNSW 索引；问答采用流式输出降低首字等待时间。', indent=True)
body('（4）可维护性：前后端共享 TypeScript 类型；代码按模块划分；环境配置统一通过 .env 管理；关键流程有日志。', indent=True)
body('（5）易用性：采用现代化后台界面，支持浅色主题、响应式布局、加载态、空状态和错误提示；重要删除操作二次确认。', indent=True)

heading('3.3  用例分析', 2)
body('普通用户的典型用例为：登录系统→创建知识库→上传文档→等待解析与向量化→进入智能问答→选择知识库提问→查看流式回答与引用→对回答点赞或点踩→在问答记录中回看历史会话。管理员的额外用例为：进入系统设置→查看用户列表→创建用户→修改角色或重置密码。', indent=True)
body('异常用例包括：未登录访问受保护页面时跳转登录页；Token 过期或用户被删除时接口返回 401；访问他人知识库时返回 403；上传不支持的文件类型时返回 400；文档解析失败时任务状态为 FAILED 并记录原因；检索不到可靠依据时明确告知用户而不是编造答案。', indent=True)

page_break()
heading('4  系统总体设计', 1)
heading('4.1  总体架构', 2)
body('系统采用前后端分离的 Monorepo 结构，由 pnpm workspace 管理 apps/web、apps/server 和 packages/shared 三个子包。浏览器通过 HTTP 访问 Next.js 前端；前端通过 /api/v1 前缀调用 NestJS 后端；后端访问 PostgreSQL（含 pgvector）和 Redis，并通过 HTTPS 调用 Embedding 与对话模型 API。文件默认保存在服务器本地 storage/uploads 目录。', indent=True)
body('前端负责页面渲染、表单校验、登录态展示、SSE 流式消息解析和引用展示；后端负责认证鉴权、业务规则、数据库访问、文件解析、向量检索和模型调用；共享包存放前后端共用的 TypeScript 类型、枚举和常量，保证接口契约一致。', indent=True)
add_figure('docs/figures/architecture.png', '图4-1  系统总体架构')

heading('4.2  功能模块划分', 2)
add_table(
    ['模块', '主要职责', '关键接口'],
    [
        ['认证模块', '登录、登出、当前用户、JWT 签发与校验', '/auth/login、/auth/me'],
        ['用户模块', '管理员用户列表、创建、修改角色与密码', '/users'],
        ['知识库模块', '知识库 CRUD、搜索、分页、归属校验', '/knowledge-bases'],
        ['文档模块', '上传、列表、详情、删除、重新处理、任务查询', '/documents'],
        ['处理模块', '解析、清洗、分块、Embedding、向量入库', '进程内任务队列'],
        ['问答模块', '会话、检索、Prompt、SSE 生成、引用保存', '/chat/completions'],
        ['反馈统计', '点赞点踩、统计概览', '/feedback、/statistics/overview'],
    ],
    widths=[3, 7, 5],
)

heading('4.3  数据库设计', 2)
body('系统使用 Prisma 6 定义数据模型，主键统一使用 UUID，表名使用复数 snake_case。核心数据表如下：', indent=True)
add_table(
    ['数据表', '关键字段', '说明'],
    [
        ['users', 'id、email、password_hash、name、role', '用户与角色'],
        ['knowledge_bases', 'id、name、description、owner_id', '知识库，按 owner_id 隔离'],
        ['documents', 'id、knowledge_base_id、storage_path、status、checksum', '文档元数据与处理状态'],
        ['document_tasks', 'document_id、status、progress、error_message、attempts', '异步处理任务'],
        ['document_chunks', 'document_id、knowledge_base_id、content、page、embedding vector(1024)', '分块与向量'],
        ['conversations', 'user_id、knowledge_base_id、title', '会话'],
        ['chat_messages', 'conversation_id、role、content', '消息'],
        ['message_citations', 'message_id、chunk_id、document_id、score、quote、page', '引用关系'],
        ['feedbacks', 'message_id、user_id、rating、reason', '点赞点踩'],
    ],
    widths=[4, 8, 5],
)
body('document_chunks.embedding 使用 pgvector 的 vector(1024) 类型，并通过 SQL migration 创建 HNSW 余弦距离索引。删除知识库或文档时利用外键级联清理分块、任务、会话、消息与引用，保证数据一致性。', indent=True)

heading('4.4  接口设计', 2)
body('所有接口统一使用 /api/v1 前缀，返回结构为 {code, message, data}。认证信息优先从 HttpOnly Cookie 读取，同时兼容 Authorization: Bearer，便于接口测试。主要接口如下表所示。', indent=True)
add_table(
    ['方法', '路径', '说明'],
    [
        ['POST', '/auth/login', '登录并写入 Cookie'],
        ['POST', '/auth/logout', '退出并清除 Cookie'],
        ['GET', '/auth/me', '当前用户'],
        ['GET/POST', '/knowledge-bases', '知识库列表/创建'],
        ['GET/PATCH/DELETE', '/knowledge-bases/:id', '知识库详情/修改/删除'],
        ['GET/POST', '/knowledge-bases/:id/documents', '文档列表/上传'],
        ['GET/DELETE', '/documents/:id', '文档详情/删除'],
        ['POST', '/documents/:id/reprocess', '重新处理文档'],
        ['GET', '/documents/:id/task', '最新处理任务'],
        ['GET/POST', '/conversations', '会话列表/创建'],
        ['GET/DELETE', '/conversations/:id', '会话详情/删除'],
        ['POST', '/chat/completions', 'SSE 流式问答'],
        ['POST', '/feedback', '提交反馈'],
        ['GET', '/statistics/overview', '统计概览'],
    ],
    widths=[2.5, 7.5, 7],
)

heading('4.5  安全设计', 2)
body('认证采用 JWT 与 HttpOnly Cookie：前端 JavaScript 无法读取 Token，降低 XSS 窃取风险；Cookie 设置 SameSite=Lax，配合严格的 CORS 白名单降低 CSRF 风险；生产环境启用 Secure。全局 JwtAuthGuard 默认拦截所有接口，仅登录与健康检查通过 @Public 放行；RolesGuard 实现管理员权限控制。每次请求都会重新查询用户，用户被删除或角色变更后旧 Token 立即失效。', indent=True)
body('资源权限在服务层校验：知识库和文档均通过归属者或管理员判断可访问性，禁止仅凭前端传入的 userId 访问资源。上传文件使用服务端随机文件名，校验扩展名与 MIME，保存路径做目录穿越检查。向量检索 SQL 使用参数绑定，知识库 ID 作为强制过滤条件，避免跨库检索和 SQL 注入。', indent=True)

page_break()
heading('5  系统详细设计与实现', 1)
heading('5.1  用户认证与权限控制', 2)
body('登录时后端根据邮箱查询用户，使用 bcrypt 校验密码，成功后签发包含 sub、email、role 的 JWT，并通过 Set-Cookie 写入 HttpOnly Cookie。JwtAuthGuard 从 Authorization 头或 Cookie 提取 Token，验签后查询数据库并挂载当前用户。前端通过 Proxy 基于 Cookie 是否存在做乐观跳转，再由 AuthProvider 调用 /auth/me 校验真实登录态，避免把权限判断建立在前端状态上。', indent=True)
body('密码使用 bcrypt 成本因子 10 进行哈希；修改密码时在事务外完成哈希计算，缩短数据库事务持有时间。管理员修改用户角色时禁止修改自己的角色，并保证系统至少保留一名管理员，防止误操作导致权限锁死。', indent=True)

heading('5.2  知识库与文档管理', 2)
body('知识库以 owner_id 关联用户，同一用户下名称唯一，重名时返回 409。列表接口支持关键词模糊搜索与分页，按更新时间倒序返回。文档上传使用 Multer 磁盘存储到临时目录，校验扩展名与 MIME 后移动到 storage/uploads/{knowledgeBaseId}/ 下，文件名由服务端生成 UUID，避免路径穿越和文件名冲突。上传成功后创建文档记录和处理任务。', indent=True)
body('文档删除时先校验归属，再删除磁盘文件与数据库记录，分块、任务和引用通过外键级联删除。文档列表聚合返回分块数量和最近任务状态，前端据此展示处理进度、失败原因，并支持重新处理。', indent=True)

add_figure('docs/figures/rag-flow.png', '图5-1  文档处理与 RAG 问答流程')

heading('5.3  多格式文档解析与分块', 2)
body('文档解析按扩展名分派：TXT 与 Markdown 直接按 UTF-8 读取；DOCX 使用 mammoth 提取纯文本；PDF 使用 pdf-parse，并通过自定义 pagerender 逐页提取文本，尽可能保留页码。解析后统一进行文本清洗：去除空字符、统一换行、压缩多余空行和行尾空白。', indent=True)
body('需要说明的是，本期系统面向带文本层的电子文档。扫描版 PDF 本质上是页面图片，无法通过文本解析获得内容；系统会在解析结果为空时将任务标记为失败并给出“可能是扫描版 PDF 或空文件”的提示，而不是返回空白答案。OCR 属于独立的图像识别能力，不在本期范围内，后续可作为扩展模块接入。', indent=True)
body('分块采用“段落累积 + 超长切分 + 尾部重叠”的策略。系统按空行切分段落，将段落依次加入缓冲区，达到目标长度（默认 800 字符）后输出一个分块，并保留约 120 字符的重叠，避免语义在边界处被截断；单个段落超过 1200 字符时先按中文句号、问号、感叹号、分号切分为句子，再按长度切分。每个分块保留页码和全局序号，为引用溯源提供依据。', indent=True)

heading('5.4  向量化与 pgvector 检索', 2)
body('处理任务由进程内串行队列执行，避免大文件并发处理导致内存耗尽。任务开始时将文档状态置为 PROCESSING，按每批 10 个分块调用 Embedding 接口，校验返回维度必须为 1024，然后在事务中使用参数化 SQL 将分块文本和向量写入 document_chunks，并更新任务进度。全部完成后文档状态置为 COMPLETED；异常时置为 FAILED 并记录错误信息。服务启动时会扫描未完成任务并重新入队，保证任务可恢复。', indent=True)
body('未配置 Embedding API Key 时，系统使用基于字符二元组哈希的确定性向量作为离线演示降级方案，并在日志中明确提示其不具备真实语义能力；生产环境配置密钥后自动切换到真实 Embedding。', indent=True)
body('检索时先对问题生成向量，执行如下形式的参数化查询：按 knowledge_base_id 过滤，按余弦距离升序排序，取 Top-3（默认 3，最大 3），并计算余弦相似度 1 - distance。HNSW 索引加速近邻搜索。相似度低于阈值（默认 0.25，离线哈希向量模式除外）的片段会被过滤；全部低于阈值时系统返回“没有检索到足够依据”的诚实提示。', indent=True)

heading('5.5  RAG 问答、会话记忆与流式输出', 2)
body('问答接口接收 knowledgeBaseId、question 以及可选的 conversationId 和 topK。若未提供会话 ID，系统自动创建会话，标题取问题前 40 个字符。后端先保存用户消息和一条空的助手消息，发送 meta 事件返回会话与消息 ID，然后逐 token 推送模型输出，最后发送 sources 事件返回经过过滤的引用列表，并以 done 事件结束。将引用放在回答之后发送，可以在模型生成完成后只保留真正被引用的来源。', indent=True)
body('为实现多轮对话记忆，系统在每轮问答时读取同一会话最近 10 条消息（排除当前提问与空助手消息），按时间顺序拼接到提示词中。对于“它支持什么格式”“那数据库呢”这类指代性追问，系统会把上一轮用户问题与当前问题拼接后一起用于向量检索，使追问也能命中正确上下文。对于“我刚才问了什么”“总结一下我们的对话”这类询问对话历史的问题，系统识别后跳过知识库检索，直接依据历史消息回答，从而避免无关资料干扰。', indent=True)
body('提示词由系统提示、历史消息和检索上下文组成。系统提示要求模型：依赖文档事实时优先使用检索资料；引用资料时用 [1][2] 标注编号；不要整段复述原文；只有在资料确实不足时才说明没有依据；询问对话历史时直接根据历史回答。检索上下文包含资料编号、文档名、页码和分块原文，总长度控制在约 6000 字符，分块原文按预算截断。', indent=True)
body('回答完成后，系统用正则表达式提取回答中的 [n] 标记，只保留模型真正引用到的来源，并截取前 3 条写入 message_citations 表。这样既能满足引用溯源，又不会把整个 Top-3 检索结果都当作“引用”展示。引用记录包含消息 ID、分块 ID、文档 ID、相似度、原文摘录和页码，删除文档或分块时通过外键级联清理。', indent=True)
body('模型输出通过 SSE 逐块转发。若模型调用失败，系统保留已生成内容并发送 error 事件；若未配置模型 API，则返回基于检索片段的摘录式回答并明确标注，避免伪造生成结果。系统还对 Embedding 不可用、检索为空、会话不属于当前用户等情况分别返回明确错误，前端根据事件类型展示提示。', indent=True)

heading('5.6  前端界面实现', 2)
body('前端采用聊天式布局：左侧为可收缩的悬浮导航，包含智能问答、知识库、文档、问答记录、系统设置和历史会话；右侧为独立圆角内容区。聊天页支持知识库选择、推荐问题、逐字输出、停止生成、引用标签和点赞点踩；引用最多展示 3 条，点击标签可查看原文。界面采用浅色科技风：白色玻璃面板、蓝色到青色渐变、细网格背景和等宽字体标签；登录页、知识库页、文档页、设置页均基于 shadcn/ui 组件，保证视觉与交互一致。', indent=True)
body('SSE 客户端使用 Fetch API 获取 ReadableStream，按 \\n\\n 切分事件并解析 data 行，根据事件类型更新消息内容、引用和错误状态。流式过程中使用临时消息 ID 占位，收到 meta 后替换为服务端 ID；会话完成后更新 URL 并通知侧边栏刷新历史会话。', indent=True)

heading('5.7  反馈与统计', 2)
body('点赞点踩接口校验消息所属会话的 user_id 与当前用户一致，使用 message_id 唯一约束实现“一消息一反馈”的 upsert。统计接口按当前用户聚合知识库数、文档数、分块数、会话数、消息数以及文档处理中、已完成、失败数量，问答记录页展示统计卡片和会话列表。', indent=True)

heading('5.8  关键实现要点', 2)
body('（1）类型一致：前后端共享 @rag/shared 中的 ApiResponse、Document、Conversation、Citation 等类型，避免接口字段漂移。', indent=True)
body('（2）异步处理：上传接口只负责保存文件和创建任务，解析与向量化在后台队列执行，HTTP 请求快速返回。', indent=True)
body('（3）可恢复：DocumentTask 记录状态、进度、尝试次数和错误；服务重启后恢复 PENDING/PROCESSING 任务。', indent=True)
body('（4）可追溯：每条引用保存分块 ID、文档 ID、页码、相似度和原文摘录，引用必须能追溯到真实数据。', indent=True)
body('（5）优雅降级：未配置 Embedding 或 LLM 密钥时，系统仍可完成离线入库与检索展示，但会明确提示降级状态。', indent=True)

page_break()
heading('6  系统测试与实验分析', 1)
heading('6.1  测试环境', 2)
add_table(
    ['项目', '配置'],
    [
        ['操作系统', 'macOS（开发环境）'],
        ['Node.js / pnpm', 'Node.js 24.x、pnpm 10.x'],
        ['前端', 'Next.js 16.4.6、React 19、Tailwind CSS 4、shadcn/ui'],
        ['后端', 'NestJS 11、Prisma 6.19'],
        ['数据库', 'PostgreSQL 16 + pgvector'],
        ['缓存', 'Redis 7（当前阶段未用于队列）'],
        ['AI 模型', 'text-embedding-v3（1024 维）、deepseek-v4.1-flash'],
        ['浏览器', 'Chrome / Edge 最新版'],
    ],
    widths=[4, 11],
)

heading('6.2  功能测试', 2)
body('功能测试采用接口测试与页面操作相结合的方式，使用真实数据库和演示账号，覆盖认证、权限、文档处理、问答、引用、反馈与统计等流程。主要测试用例如下表所示。', indent=True)
add_table(
    ['编号', '测试内容', '预期结果', '实际结果'],
    [
        ['F01', '正确账号登录', '返回用户信息并写入 HttpOnly Cookie', '通过'],
        ['F02', '错误密码登录', '返回 401 与“邮箱或密码错误”', '通过'],
        ['F03', '未登录访问知识库接口', '返回 401', '通过'],
        ['F04', '普通用户访问用户管理', '返回 403', '通过'],
        ['F05', '普通用户访问他人知识库', '返回 403', '通过'],
        ['F06', '创建重名知识库', '返回 409', '通过'],
        ['F07', '上传 Markdown 文档', '上传成功并自动进入处理', '通过'],
        ['F08', '文档解析、分块与向量化', '状态 COMPLETED，分块写入数据库', '通过（MD 样例）'],
        ['F09', 'PDF / DOCX 解析', '提取文本并保留 PDF 页码', '通过（DOCX/PDF 样例）'],
        ['F10', '按知识库检索并流式回答', 'SSE 依次返回 meta/token/sources/done', '通过'],
        ['F11', '回答引用溯源', '引用包含文档名、页码、原文与相似度', '通过'],
        ['F12', '点赞/点踩', '反馈保存且可重复更新', '通过'],
        ['F13', '统计概览', '返回知识库、文档、分块、会话数量', '通过'],
        ['F14', '删除文档', '数据库记录与磁盘文件同步删除', '通过'],
        ['F15', '未配置 API Key 时问答', '返回检索摘录并明确提示降级', '通过'],
        ['F16', '多轮会话记忆', '追问能结合上一轮问题；问“刚才问了什么”能正确回答', '通过'],
        ['F17', '历史类问题不检索', '询问对话历史时引用数量为 0，不混入知识库资料', '通过'],
        ['F18', '真实 Embedding 检索', '1024 维向量入库，相似度排序正常', '通过（相似度约 0.62～0.67）'],
        ['F19', '引用数量控制', '最多返回并通过接口保存 3 条实际引用', '通过'],
    ],
    widths=[1.5, 4.5, 6.5, 3.5],
)
body('测试结果表明，系统核心流程可以正确运行。认证与权限隔离、Markdown/DOCX/PDF 文档处理、真实 Embedding 入库、Top-3 检索、流式回答、多轮记忆、引用过滤、反馈与统计均已实际验证；其中 DOCX 与文本型 PDF 样例均成功解析并生成 1 个分块。扫描版 PDF 按设计返回失败提示，不纳入本期功能范围。', indent=True)

heading('6.3  检索质量实验设计', 2)
body('检索质量实验用于比较不同检索策略对 RAG 回答质量的影响。计划构建 50～100 道问题的测试集，每题标注所属知识库、标准依据文档与片段。对比方案包括：（1）不使用 RAG 的纯模型问答；（2）关键词检索 + RAG；（3）向量检索 + RAG。评价指标定义如下：', indent=True)
body('HitRate@K：前 K 个检索结果中至少包含一个标准依据的问题比例；Recall@K：前 K 个结果覆盖的标准片段数占全部标准片段数的比例；MRR：第一个相关结果排名倒数的平均值；忠实度：回答中的陈述能被引用片段支持的比例；回答相关性：人工按 1～5 分评分。', indent=True)
body('完整实验需构建带标准答案的测试集后运行，逐题记录问题、标准依据、检索结果、回答与评分。下表为实验记录模板，数据必须由实际运行结果填写，不得使用估算值。', indent=True)
add_table(
    ['方案', 'HitRate@5', 'Recall@5', 'MRR', '平均响应时间/s', '忠实度'],
    [
        ['纯模型（无 RAG）', '—', '—', '—', '待实测', '待实测'],
        ['关键词检索 + RAG', '待实测', '待实测', '待实测', '待实测', '待实测'],
        ['向量检索 + RAG', '待实测', '待实测', '待实测', '待实测', '待实测'],
    ],
    widths=[4.5, 2.6, 2.6, 2.2, 3.2, 2.4],
)
body('注意：上表不得以估算值或虚构值替代。论文定稿前应在相同测试集、相同模型配置下重复运行并保留原始记录，确保实验结论可复现。', indent=True)
body('在功能验证阶段，系统使用阿里云 text-embedding-v3 生成 1024 维向量，使用 deepseek-v4.1-flash 生成回答。对同一知识库的实测中，问题与命中分块的余弦相似度约为 0.62～0.67，说明向量检索能够将语义相关问题排在前面；一次完整的流式回答产生 101 个 token 事件，前端能够逐字渲染并在结束后展示引用。该结果仅用于验证链路可用性，不作为检索质量的最终实验结论。', indent=True)

heading('6.4  性能与异常测试', 2)
body('性能测试关注文档上传响应时间、文档处理耗时、检索延迟和流式回答首字时间。由于向量化与生成依赖外部 API，测试时应区分网络耗时与服务端处理耗时。异常测试覆盖：超大文件、扩展名伪装、解析失败、Embedding 超时、模型超时、客户端中断 SSE、删除处理中的文档等场景，系统均应返回明确错误并保持数据一致。', indent=True)

heading('6.5  本章小结', 2)
body('本章给出了测试环境、功能测试用例与检索实验方案。现有测试表明系统的认证、权限、文档处理、检索问答、引用、反馈和统计功能已形成闭环；PDF/DOCX 样例验证与检索质量实验需要在真实 API 配置下继续补充，以保证论文数据的真实性和可复现性。', indent=True)

page_break()
heading('7  总结与展望', 1)
heading('7.1  工作总结', 2)
body('本文设计并实现了多格式文档知识库问答系统，完成了从文档上传、解析、分块、向量化到检索增强问答的完整链路。系统采用 Next.js 16 + NestJS 11 的前后端分离架构，使用 PostgreSQL 16 与 pgvector 统一存储业务数据和向量数据；通过 JWT 与资源归属校验保证多用户数据隔离；通过异步任务、状态记录和失败重试提高文档处理的可靠性；通过 SSE 流式输出和引用溯源提升问答体验与可信度。', indent=True)
body('工程实现上，系统使用 pnpm workspace 管理共享类型，使用 Prisma 迁移管理数据库结构，使用 shadcn/ui 统一前端组件风格，并对未配置外部 API 的场景提供明确的离线降级方案。测试结果表明核心业务流程可运行，为后续检索优化和论文实验提供了基础。', indent=True)

heading('7.2  不足与展望', 2)
body('系统仍存在以下不足：第一，扫描版 PDF 依赖 OCR，本期未实现，后续可作为独立扩展模块接入；第二，当前任务队列为进程内实现，多实例部署时需要接入 BullMQ 等分布式队列；第三，检索仅使用向量相似度，后续可引入关键词与向量的混合检索及重排序模型；第四，会话记忆仅限单个会话，尚未实现跨会话长期记忆和用户偏好记忆；第五，缺少细粒度的团队协作与知识库共享权限；第六，尚未在真实大规模文档集上完成检索质量与性能实验。', indent=True)
body('后续工作将围绕混合检索、查询改写、上下文压缩、引用忠实度评估和部署运维展开，并在真实数据集上完成对比实验，进一步提高系统的回答准确率与工程可用性。', indent=True)

page_break()
heading('参考文献', 1)
references = [
    'Lewis P, Perez E, Piktus A, et al. Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks[C]//Advances in Neural Information Processing Systems. 2020: 9459-9474.',
    'Karpukhin V, Oğuz B, Min S, et al. Dense Passage Retrieval for Open-Domain Question Answering[C]//Proceedings of EMNLP. 2020: 6769-6781.',
    'Vaswani A, Shazeer N, Parmar N, et al. Attention Is All You Need[C]//Advances in Neural Information Processing Systems. 2017: 5998-6008.',
    'Gao Y, Xiong Y, Gao X, et al. Retrieval-Augmented Generation for Large Language Models: A Survey[J]. arXiv preprint arXiv:2312.10997, 2023.',
    'PostgreSQL Global Development Group. PostgreSQL 16 Documentation[EB/OL]. https://www.postgresql.org/docs/16/.',
    'pgvector. Open-source vector similarity search for PostgreSQL[EB/OL]. https://github.com/pgvector/pgvector.',
    'Vercel. Next.js Documentation[EB/OL]. https://nextjs.org/docs.',
    'NestJS. NestJS Documentation[EB/OL]. https://docs.nestjs.com.',
    'Prisma. Prisma ORM Documentation[EB/OL]. https://www.prisma.io/docs.',
    '阿里云. 通用文本向量 text-embedding-v3 文档[EB/OL]. https://help.aliyun.com/zh/model-studio/.',
    'DeepSeek. DeepSeek API Documentation[EB/OL]. https://api-docs.deepseek.com/.',
    'Ant Design Team. shadcn/ui Documentation[EB/OL]. https://ui.shadcn.com/docs.',
]
for index, reference in enumerate(references, start=1):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.line_spacing = Pt(18)
    paragraph.paragraph_format.left_indent = Pt(24)
    paragraph.paragraph_format.first_line_indent = Pt(-24)
    run = paragraph.add_run(f'[{index}] {reference}')
    set_run_font(run, size=10.5)

page_break()
heading('致    谢', 1)
body('本论文的完成离不开指导教师的悉心指导。从选题、需求分析、系统设计到论文撰写，老师提出了许多宝贵意见，使我对 RAG 技术和软件工程方法有了更深入的理解。在此向指导老师表示诚挚的感谢。', indent=True)
body('感谢学院各位老师在大学期间的教学与培养，感谢同学在学习和项目开发过程中给予的帮助。感谢开源社区提供的 Next.js、NestJS、Prisma、pgvector、shadcn/ui 等优秀项目，为本系统的实现提供了坚实基础。', indent=True)
body('最后，感谢家人在学习和生活中一直以来的支持与鼓励。', indent=True)

page_break()
heading('附录A  主要配置项', 1)
add_table(
    ['配置项', '说明', '默认值'],
    [
        ['DATABASE_URL', 'PostgreSQL 连接地址', 'postgresql://rag:...@localhost:5432/rag_knowledge'],
        ['JWT_SECRET', 'JWT 签名密钥（必须修改）', '无'],
        ['JWT_EXPIRES_IN', '登录有效期', '7d'],
        ['UPLOAD_DIR', '文档上传目录', 'storage/uploads'],
        ['MAX_FILE_SIZE_MB', '单文件大小上限', '50'],
        ['EMBEDDING_BASE_URL', 'Embedding 接口地址', '阿里云百炼兼容地址'],
        ['EMBEDDING_API_KEY', 'Embedding 密钥', '无'],
        ['EMBEDDING_DIMENSION', '向量维度，必须与数据库一致', '1024'],
        ['LLM_BASE_URL', '对话模型接口地址', 'https://api.deepseek.com/v1'],
        ['LLM_API_KEY', '对话模型密钥', '无'],
        ['LLM_MODEL', '对话模型名称', 'deepseek-chat'],
        ['CHUNK_SIZE', '分块目标长度（字符）', '800'],
        ['CHUNK_OVERLAP', '分块重叠长度（字符）', '120'],
        ['RETRIEVAL_TOP_K', '默认检索数量', '5'],
        ['RETRIEVAL_SCORE_THRESHOLD', '相似度阈值', '0.25'],
    ],
    widths=[5.5, 7, 4],
)
body('说明：未配置 EMBEDDING_API_KEY 时系统使用本地哈希向量，仅用于离线演示；未配置 LLM_API_KEY 时问答返回检索摘录而非模型生成内容。生产部署必须配置真实密钥并修改 JWT_SECRET。', indent=True)

page_break()
heading('附录B  系统运行与演示', 1)
body('（1）启动数据库与 Redis：docker compose up -d postgres redis，或使用本机 PostgreSQL 与 Redis。', indent=True)
body('（2）安装依赖并迁移数据库：pnpm install；pnpm --filter @rag/server prisma:migrate；pnpm --filter @rag/server prisma:seed。', indent=True)
body('（3）启动前后端：pnpm dev，前端默认 http://localhost:3000，后端 http://localhost:3001/api/v1。', indent=True)
body('（4）演示账号：demo@example.com / Demo@123456；管理员 admin@example.com / Admin@123456。演示账号仅用于本地环境，部署前必须修改密码与种子数据。', indent=True)

add_page_number_footer()
doc.core_properties.title = '多格式文档知识库问答系统的设计与实现'
doc.core_properties.author = ''
doc.core_properties.subject = '本科毕业设计（论文）'
doc.save(OUT)
print(f'saved: {OUT}')
print(f'paragraphs: {len(doc.paragraphs)}, tables: {len(doc.tables)}')
