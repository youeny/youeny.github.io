// 作品集数据（双语）。5 大板块 → 点击展开作品详情。
// 纯数据驱动：增删板块 / 作品只改本文件，Works.jsx 仅负责渲染。
//
// 板块字段：
//   id        唯一标识（用于 framer layoutId 共享元素动画）
//   no        编号 '01'…'05'
//   title     板块标题
//   tagline   索引行右侧一句话
//   items[]   扁平作品列表：{ name, meta?, tags?, link? }
//             点击 item 弹出全屏详情，可补充可选媒体/文案字段：
//             { image?, video?, year?, desc? }（缺省时媒体用占位、简介回退 meta/标签）
//   groups[]  分组作品（与 items 二选一）：{ heading, items: string[] }
//   awards[]  奖项 chip（可选）
//   footer    底部技术/备注一行（可选）

export interface WorkListItem {
  name: string
  meta?: string
  tags?: string[]
  link?: string
  slug?: string
}

export interface WorkGroup {
  heading: string
  items: string[]
}

export interface WorkSection {
  id: string
  no: string
  title: string
  tagline: string
  items?: WorkListItem[]
  groups?: WorkGroup[]
  awards?: string[]
  footer?: string
}

export interface WorksLang {
  title: string
  closeLabel: string
  openLabel: string
  hint: string
  awardsLabel: string
  visitLabel: string
  detailPlaceholder: string
  phImageLabel: string
  phButtonLabel: string
  countLabel: (n: number) => string
  sections: WorkSection[]
}

// TODO: 换成你自己的作品集板块与作品。板块数量/id 可自由增减（id 用于 SECTION_COVERS 关联封面图
// 和 framer layoutId），items 里的 slug 对应 src/content/works/<slug>.md（没有 md 时自动走占位详情）。
export const WORKS: Record<'zh' | 'en' | 'ja', WorksLang> = {
  zh: {
    title: 'Works',
    closeLabel: '返回',
    openLabel: '展开作品',
    hint: '继续下滑',
    awardsLabel: '获奖',
    visitLabel: '访问作品',
    detailPlaceholder: '你的作品介绍',
    phImageLabel: '图片 / 视频',
    phButtonLabel: '跳转按钮',
    countLabel: (n) => `${n} 件作品`,
    sections: [
      {
        id: 'section-1',
        no: '01',
        title: 'TODO：板块一标题',
        tagline: 'TODO：一句话说明',
        items: [
          { name: 'TODO：作品一', meta: 'TODO：类型', slug: 'work-1' },
          { name: 'TODO：作品二', meta: 'TODO：类型', slug: 'work-2' },
        ],
      },
      {
        id: 'section-2',
        no: '02',
        title: 'TODO：板块二标题',
        tagline: 'TODO：一句话说明',
        items: [
          { name: 'TODO：作品一', meta: 'TODO：数据/标签', slug: 'work-3' },
          { name: 'TODO：作品二', slug: 'work-4' },
        ],
      },
      {
        id: 'section-3',
        no: '03',
        title: 'TODO：板块三标题',
        tagline: 'TODO：一句话说明',
        items: [{ name: 'TODO：作品名', meta: 'TODO：说明', link: 'https://example.com/', slug: 'work-5' }],
      },
      {
        id: 'section-4',
        no: '04',
        title: 'TODO：板块四标题',
        tagline: 'TODO：一句话说明',
        items: [
          { name: 'TODO：作品一', slug: 'work-6' },
          { name: 'TODO：作品二', slug: 'work-7' },
        ],
      },
    ],
  },
  en: {
    title: 'Works',
    closeLabel: 'Back',
    openLabel: 'Explore',
    hint: 'Keep scrolling',
    awardsLabel: 'Awards',
    visitLabel: 'Visit site',
    detailPlaceholder: 'Your work description',
    phImageLabel: 'Image / Video',
    phButtonLabel: 'Link button',
    countLabel: (n) => `${n} works`,
    sections: [
      {
        id: 'section-1',
        no: '01',
        title: 'TODO: Section 1 title',
        tagline: 'TODO: one-line note',
        items: [
          { name: 'TODO: Work 1', meta: 'TODO: type', slug: 'work-1' },
          { name: 'TODO: Work 2', meta: 'TODO: type', slug: 'work-2' },
        ],
      },
      {
        id: 'section-2',
        no: '02',
        title: 'TODO: Section 2 title',
        tagline: 'TODO: one-line note',
        items: [
          { name: 'TODO: Work 1', meta: 'TODO: stat / tag', slug: 'work-3' },
          { name: 'TODO: Work 2', slug: 'work-4' },
        ],
      },
      {
        id: 'section-3',
        no: '03',
        title: 'TODO: Section 3 title',
        tagline: 'TODO: one-line note',
        items: [{ name: 'TODO: Work name', meta: 'TODO: note', link: 'https://example.com/', slug: 'work-5' }],
      },
      {
        id: 'section-4',
        no: '04',
        title: 'TODO: Section 4 title',
        tagline: 'TODO: one-line note',
        items: [
          { name: 'TODO: Work 1', slug: 'work-6' },
          { name: 'TODO: Work 2', slug: 'work-7' },
        ],
      },
    ],
  },
  ja: {
    title: 'Works',
    closeLabel: '戻る',
    openLabel: '詳しく見る',
    hint: 'スクロールを続ける',
    awardsLabel: '受賞',
    visitLabel: 'サイトを見る',
    detailPlaceholder: '作品の説明',
    phImageLabel: '画像 / 動画',
    phButtonLabel: 'リンクボタン',
    countLabel: (n) => `${n} 件`,
    sections: [
      {
        id: 'section-1',
        no: '01',
        title: 'TODO：セクション1のタイトル',
        tagline: 'TODO：一言説明',
        items: [
          { name: 'TODO：作品1', meta: 'TODO：種類', slug: 'work-1' },
          { name: 'TODO：作品2', meta: 'TODO：種類', slug: 'work-2' },
        ],
      },
      {
        id: 'section-2',
        no: '02',
        title: 'TODO：セクション2のタイトル',
        tagline: 'TODO：一言説明',
        items: [
          { name: 'TODO：作品1', meta: 'TODO：データ/タグ', slug: 'work-3' },
          { name: 'TODO：作品2', slug: 'work-4' },
        ],
      },
      {
        id: 'section-3',
        no: '03',
        title: 'TODO：セクション3のタイトル',
        tagline: 'TODO：一言説明',
        items: [{ name: 'TODO：作品名', meta: 'TODO：説明', link: 'https://example.com/', slug: 'work-5' }],
      },
      {
        id: 'section-4',
        no: '04',
        title: 'TODO：セクション4のタイトル',
        tagline: 'TODO：一言説明',
        items: [
          { name: 'TODO：作品1', slug: 'work-6' },
          { name: 'TODO：作品2', slug: 'work-7' },
        ],
      },
    ],
  },
}

// 板块配图（横向画廊每张卡片左侧的整高封面）。放到 public/works/covers/ 下。
// 缺图时左栏用大编号渐变占位，放入图片后自动点亮。
export const SECTION_COVERS: Record<string, string> = {
  'section-1': `${import.meta.env.BASE_URL}works/covers/section-1.jpg`,
  'section-2': `${import.meta.env.BASE_URL}works/covers/section-2.jpg`,
  'section-3': `${import.meta.env.BASE_URL}works/covers/section-3.jpg`,
  'section-4': `${import.meta.env.BASE_URL}works/covers/section-4.jpg`,
}

// 统计一个板块的作品数（items 或 groups 求和），用于索引行 hover 显示
export function sectionCount(section: WorkSection): number {
  if (section.items) return section.items.length
  if (section.groups) return section.groups.reduce((n, g) => n + g.items.length, 0)
  return 0
}
