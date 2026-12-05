"""生成论文插图（系统架构图、处理流程）。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path('docs/figures')
OUT.mkdir(parents=True, exist_ok=True)

HEITI = '/System/Library/Fonts/STHeiti Medium.ttc'
SONGTI = '/System/Library/Fonts/Supplemental/Songti.ttc'
BLUE = (37, 99, 235)
CYAN = (6, 182, 212)
DARK = (15, 23, 42)
SLATE = (71, 85, 105)
LIGHT_BLUE = (239, 246, 255)
LIGHT_CYAN = (236, 254, 255)
BORDER = (203, 213, 225)


def font(size, bold=False):
    return ImageFont.truetype(HEITI if bold else SONGTI, size)


def rounded(draw, box, fill, outline, radius=16, width=2):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def center_text(draw, box, text, size=22, bold=False, color=DARK):
    f = font(size, bold)
    x0, y0, x1, y1 = box
    lines = text.split('\n')
    heights = [draw.textbbox((0, 0), line, font=f)[3] for line in lines]
    total = sum(heights) + (len(lines) - 1) * 8
    y = (y0 + y1 - total) / 2
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=f)
        w = bbox[2] - bbox[0]
        draw.text(((x0 + x1 - w) / 2, y), line, font=f, fill=color)
        y += (bbox[3] - bbox[1]) + 8


def arrow(draw, start, end, color=SLATE, width=3):
    draw.line([start, end], fill=color, width=width)
    import math
    angle = math.atan2(end[1] - start[1], end[0] - start[0])
    length = 12
    for delta in (0.5, -0.5):
        x = end[0] - length * math.cos(angle + delta)
        y = end[1] - length * math.sin(angle + delta)
        draw.line([end, (x, y)], fill=color, width=width)


def architecture():
    W, H = 1800, 1000
    img = Image.new('RGB', (W, H), 'white')
    d = ImageDraw.Draw(img)
    d.text((60, 40), '系统总体架构', font=font(34, True), fill=DARK)

    # external services
    rounded(d, (1280, 110, 1730, 300), LIGHT_CYAN, CYAN, 20)
    center_text(d, (1280, 110, 1730, 300), '外部 AI 服务\nEmbedding API  ·  LLM API\n（OpenAI 兼容接口）', 22, True, (14, 116, 144))

    # browser
    rounded(d, (70, 110, 560, 300), LIGHT_BLUE, BLUE, 20)
    center_text(d, (70, 110, 560, 300), '浏览器 / Next.js 16 前端\n登录 · 聊天 · 知识库\n文档管理 · 问答记录', 23, True, (30, 64, 175))

    # api gateway
    rounded(d, (620, 110, 1180, 300), (248, 250, 252), BORDER, 20)
    center_text(d, (620, 110, 1180, 300), 'NestJS 11 API 网关\n/api/v1  ·  JWT 守卫  ·  DTO 校验\n统一响应与异常处理', 23, True, DARK)

    arrow(d, (560, 205), (620, 205), BLUE)
    arrow(d, (1180, 205), (1280, 205), CYAN)

    # business modules
    d.text((70, 360), '业务模块', font=font(26, True), fill=DARK)
    modules = [
        ('认证与用户', '登录 / JWT\n角色与用户管理'),
        ('知识库', 'CRUD / 搜索\n归属校验'),
        ('文档与处理', '上传 / 解析\n分块 / 向量化'),
        ('RAG 问答', '会话 / 检索\nSSE / 引用'),
        ('反馈与统计', '点赞点踩\n统计概览'),
    ]
    x = 70
    for title, sub in modules:
        rounded(d, (x, 410, x + 320, 590), 'white', BORDER, 16)
        center_text(d, (x + 10, 420, x + 310, 580), f'{title}\n{sub}', 21, False, DARK)
        arrow(d, (x + 160, 300), (x + 160, 410), BORDER)
        x += 345

    # data layer
    d.text((70, 660), '数据与存储', font=font(26, True), fill=DARK)
    stores = [
        ('PostgreSQL 16 + pgvector', '业务数据 · 1024 维向量\nHNSW 余弦索引', (239, 246, 255), BLUE),
        ('Redis 7', '缓存 / 后续任务队列', (255, 247, 237), (234, 88, 12)),
        ('本地文件存储', 'storage/uploads\n原始文档', (240, 253, 244), (22, 163, 74)),
    ]
    x = 70
    for title, sub, fill, outline in stores:
        rounded(d, (x, 710, x + 520, 880), fill, outline, 16)
        center_text(d, (x + 10, 720, x + 510, 870), f'{title}\n{sub}', 21, True, DARK)
        x += 555

    d.text((70, 930), '说明：向量与业务数据同库存储，按 knowledge_base_id 强制隔离检索。',
           font=font(19), fill=SLATE)
    img.save(OUT / 'architecture.png')


def flow():
    W, H = 1800, 820
    img = Image.new('RGB', (W, H), 'white')
    d = ImageDraw.Draw(img)
    d.text((60, 40), '文档处理与 RAG 问答流程', font=font(34, True), fill=DARK)

    # offline lane
    d.text((60, 120), '离线入库', font=font(26, True), fill=BLUE)
    offline = ['上传文档', '格式校验', '解析/清洗', '分块', 'Embedding', '写入 pgvector']
    x = 60
    for i, text in enumerate(offline):
        rounded(d, (x, 170, x + 230, 290), LIGHT_BLUE, BLUE, 14)
        center_text(d, (x + 8, 178, x + 222, 282), text, 22, True, (30, 64, 175))
        if i < len(offline) - 1:
            arrow(d, (x + 230, 230), (x + 280, 230), BLUE)
        x += 280

    # online lane
    d.text((60, 390), '在线问答', font=font(26, True), fill=(8, 145, 178))
    online = ['用户提问', '权限校验', '记忆/改写', 'Top-3 检索', 'Prompt + LLM', 'SSE 输出', '引用过滤']
    x = 60
    for i, text in enumerate(online):
        rounded(d, (x, 440, x + 196, 560), LIGHT_CYAN, CYAN, 14)
        center_text(d, (x + 6, 448, x + 190, 552), text, 20, True, (14, 116, 144))
        if i < len(online) - 1:
            arrow(d, (x + 196, 500), (x + 236, 500), CYAN)
        x += 236

    # notes
    rounded(d, (60, 630, 850, 770), (248, 250, 252), BORDER, 14)
    center_text(d, (80, 640, 830, 760),
                '文档任务记录：PENDING → PROCESSING → COMPLETED / FAILED\n失败可重新处理，服务重启后恢复未完成任务', 20, False, SLATE)
    rounded(d, (900, 630, 1740, 770), (248, 250, 252), BORDER, 14)
    center_text(d, (920, 640, 1720, 760),
                '会话记忆：最近 10 条消息；追问结合上一轮问题检索\n历史类问题不检索；只保留回答中实际引用的 Top-3 来源', 20, False, SLATE)
    img.save(OUT / 'rag-flow.png')


architecture()
flow()
print('figures saved')
