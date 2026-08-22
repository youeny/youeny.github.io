import { motion } from 'framer-motion'
import { SOCIAL_ICONS } from './SocialIcons'
import { FOCUS_POINTS } from '../data/focusPoints'
import type { Lang } from '../App'

// 轻量 **粗体** 解析：履历文案是纯字符串数据，不走 markdown 渲染管线，
// 但偶尔需要强调专有名词（校名/项目名），按 ** 成对切分即可，不需要引入完整 markdown。
function renderRich(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  )
}

// 履历数据（双语）。英文为译稿，可按需润色。
interface ResumeGroup {
  heading?: string
  logoImg?: string
  sub?: string
  link?: string
  items?: string[]
  links?: { id: string; label: string; href: string }[]
}
interface ResumeEntry {
  period: string
  place: string
  role?: string
  logo?: { src: string; alt: string }
  points?: string[]
  groups?: ResumeGroup[]
}
// TODO: 换成你自己的履历。条目数量必须和 data/focusPoints.ts 的 FOCUS_POINTS 长度一致
// （当前 5 条 ↔ focus-1…5），改条数时两处一起改。entry.logo 需要一张图片时放到
// public/images/ 下再在这里引用；不需要就整段省略（可选字段）。
const RESUME: Record<Lang, { title: string; entries: ResumeEntry[] }> = {
  zh: {
    title: 'Résumé',
    entries: [
      {
        period: '1998 – 2026',
        place: '从魔都，到田里',
        groups: [
          {
            heading: '1998–2016 · 上海',
            items: ['出生于上海，毕业于**上海市上海中学**。（其实是高中）'],
          },
          {
            heading: '2016–2026 · つくば',
            items: [
              '来到筑波，一晃就是10年。',
              '筑波大学 **生命环境学群 生物资源学类** 本科毕业，随后进入 **Human Biology 学位项目**，完成5年一贯制博士课程。',
              '我爱筑波',
            ],
          },
        ],
      },
      {
        period: '',
        place: '兴趣爱好',
        role: '**研究之外，也挺忙。**',
        groups: [
          {
            heading: '游戏',
            items: [
              '**怪物猎人｜系列 2000h+**',
              '**街霸 6｜钻石段位**',
              '最近年纪大了，在 **Pokémon Pokopia、たまごっち** 里疗养。',
            ],
          },
          {
            heading: 'BANDAI 的玩具',
            items: ['**高达 / S.H.Figuarts / 奥特曼 …**', '好玩的理财产品（万达xxx退钱！）'],
          },
          {
            heading: '3D Modeling',
            items: ['**Blender / DAZ 3D**', '为了提高我为数不多的想象力...'],
          },
        ],
      },
      {
        period: '',
        place: '',
        groups: [
          { heading: '钢琴', items: ['从幼儿园开始，会弹一点。'] },
          { heading: '篮球', items: ['会打一点。'] },
          { heading: '开车旅行', items: ['最近老婆的家人来日本，开车带大家去了京都和琵琶湖。'] },
        ],
      },
      {
        period: '',
        place: '从 Wet，到 Data，再到 Design',
        groups: [
          { heading: 'Wet Lab', items: ['细胞、小鼠实验，以及各种分子生物学分析。'] },
          { heading: 'Bioinformatics', items: ['用 RNA-seq 从大数据里寻找线索。'] },
          { heading: 'Protein Design', items: ['尝试用计算和 AI 设计、优化蛋白质。'] },
        ],
      },
      {
        period: '',
        place: '抗体，攀登中。',
        role: '**知行合一：知识与实践本为一体，唯有付诸行动，才能形成真正的理解。**',
        points: [
          '从设计到湿实验，我重视将自己的想法真正落地，并通过实验加以验证。',
          '之前几乎没有抗体研究经验。',
          '现在从零开始，一步一步往上爬。',
        ],
      },
    ],
  },
  en: {
    title: 'Résumé',
    entries: [
      {
        period: '1998 – 2026',
        place: 'From Skyscrapers to Rice Fields',
        groups: [
          {
            heading: '1998–2016 · Shanghai',
            items: ['Born and raised in Shanghai, I graduated from **Shanghai High School**.'],
          },
          {
            heading: '2016–2026 · Tsukuba',
            items: [
              'I moved to Tsukuba for university—and somehow stayed for ten years.',
              'I completed my undergraduate studies at the **University of Tsukuba**, followed by the **five-year doctoral program in Human Biology**.',
            ],
          },
        ],
      },
      {
        period: '',
        place: 'Hobbies',
        role: '**Somehow, I stay pretty busy outside the lab too.**',
        groups: [
          {
            heading: 'Gaming',
            items: [
              '**Monster Hunter｜2,000+ hours across the series**',
              '**Street Fighter 6｜Diamond**',
              'I used to hunt monsters and fight people.',
              'Now that I’m getting older, I’ve started recovering in cute worlds like **Pokémon Pokopia and Tamagotchi**.',
            ],
          },
          {
            heading: 'BANDAI Toys',
            items: ['**Gundam / S.H.Figuarts / Ultraman …**', 'A playable investment.'],
          },
          {
            heading: '3D Modeling',
            items: ['**Blender / DAZ 3D**', 'Making things is fun！'],
          },
        ],
      },
      {
        period: '',
        place: '',
        groups: [
          { heading: 'Piano', items: ['Since kindergarten. I can play a little.'] },
          { heading: 'Basketball', items: ['I can play a little.'] },
          { heading: 'Road Trip', items: ["Recently, my wife's family visited Japan, so we took a road trip to Kyoto and Lake Biwa."] },
        ],
      },
      {
        period: '',
        place: 'From Wet to Data, and then to Design',
        groups: [
          { heading: 'Wet Lab', items: ['Cell-based assays, mouse experiments, and molecular biology.'] },
          { heading: 'Bioinformatics', items: ['Using RNA-seq to find clues hidden in the data.'] },
          { heading: 'Protein Design', items: ['Exploring protein design and optimization with computation and AI.'] },
        ],
      },
      {
        period: '',
        place: 'Climbing into Antibodies',
        role: '**Unity of Knowledge and Action: Knowledge and practice are inseparable, and true understanding comes through action.**',
        points: [
          'From design to wet-lab experiments, I value turning ideas into reality and testing them through experimentation.',
          'I started with almost no experience in antibody research.',
          "Now I'm learning, one step at a time.",
        ],
      },
    ],
  },
  ja: {
    title: 'Résumé',
    entries: [
      {
        period: '1998 – 2026',
        place: '摩天楼から、田んぼへ',
        groups: [
          {
            heading: '1998–2016 · 上海',
            items: ['上海生まれ。**上海市上海中学**を卒業しました。（実は高校です）'],
          },
          {
            heading: '2016–2026 · つくば',
            items: [
              '大学進学をきっかけにつくばへ。気づけば10年間住んでいました。',
              '筑波大学 **生命環境学群 生物資源学類**を卒業後、**ヒューマンバイオロジー学位プログラム**の5年一貫制博士課程を修了しました。',
            ],
          },
        ],
      },
      {
        period: '',
        place: '趣味',
        role: '**研究以外も、けっこう忙しい。**',
        groups: [
          {
            heading: 'ゲーム',
            items: [
              '**モンスターハンター｜シリーズ 2,000時間+**',
              '**ストリートファイター6｜ダイヤモンド**',
              '昔は狩って、戦って。',
              '最近は年齢のせいか、**Pokémon Pokopiaやたまごっち**のような、かわいい世界に癒やされています。',
            ],
          },
          {
            heading: 'BANDAIのおもちゃ',
            items: ['**ガンダム / S.H.Figuarts / ウルトラマン …**', '遊べる投資商品'],
          },
          {
            heading: '3D Modeling',
            items: ['**Blender / DAZ 3D**', 'モノづくりが楽しい！'],
          },
        ],
      },
      {
        period: '',
        place: '',
        groups: [
          { heading: 'ピアノ', items: ['幼稚園から。少しだけ弾けます。'] },
          { heading: 'バスケ', items: ['少しだけできます。'] },
          { heading: 'ドライブ', items: ['最近、妻の家族が日本に来たので、みんなで京都・琵琶湖までドライブ。'] },
        ],
      },
      {
        period: '',
        place: 'WetからDataへ、そしてDesignへ',
        groups: [
          { heading: 'Wet Lab', items: ['マウス実験を中心に、分子生物学的な解析。'] },
          { heading: 'Bioinformatics', items: ['RNA-seqを使って、データからヒントを探す。'] },
          { heading: 'Protein Design', items: ['計算とAIを使って、タンパク質の設計・改良に挑戦。'] },
        ],
      },
      {
        period: '',
        place: '抗体、登ってます。',
        role: '**知行合一：知識と実践は一つであり、行動してこそ本当の理解につながる。**',
        points: [
          '設計からウェット実験まで、自分のアイデアを実際に形にし、検証することを大切にしている。',
          'これまで抗体研究の経験はほぼゼロ。',
          'ゼロから、一歩ずつ登っていきます。',
        ],
      },
    ],
  },
}

// 履历条目依次对应 glb 里的聚焦锚点（相机停靠点），顺序须与 entries 一致。
// 名单是唯一真源，见 data/focusPoints.ts（Scene.tsx 也从那里取）。
const POINT_ORDER = FOCUS_POINTS

const EASE = [0.22, 1, 0.36, 1]
const containerV = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.04 } },
}
const itemV = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE } },
}

function Group({ group }: { group: ResumeGroup }) {
  const heading =
    group.link ? (
      <a className="about-link" href={group.link} target="_blank" rel="noopener noreferrer">
        {group.heading}
      </a>
    ) : (
      <span>{group.heading}</span>
    )

  return (
    <motion.div className="tl-group" variants={itemV}>
      <div className="tl-group-head">
        {group.logoImg && (
          <span className="tl-group-logo">
            <img src={group.logoImg} alt={group.heading || ''} loading="lazy" />
          </span>
        )}
        {heading}
        {group.sub && <span className="tl-group-sub">{group.sub}</span>}
      </div>
      {group.items && (
        <ul className="tl-points">
          {group.items.map((it, i) => (
            <li key={i}>{renderRich(it)}</li>
          ))}
        </ul>
      )}
      {group.links && (
        <div className="tl-logos">
          {group.links.map((l) => {
            const Icon = SOCIAL_ICONS[l.id as keyof typeof SOCIAL_ICONS]
            return (
              <a
                key={l.id}
                className="tl-logo"
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={l.label}
                title={l.label}
              >
                <Icon />
              </a>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}

function Entry({ entry, index }: { entry: ResumeEntry; index: number }) {
  return (
    <motion.div
      className="tl-entry"
      data-point={POINT_ORDER[index]}
      variants={containerV}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-12% 0px -12% 0px' }}
    >
      <motion.span className="tl-dot" variants={itemV} aria-hidden="true" />
      {/* tl-body 包住文字内容（点保持在外做时间轴标记）：移动端可给它加卡片衬底，
          且它紧贴内容高度，不含 tl-entry 用于排布的大 padding。
          用普通 div（非 motion）：framer 变体经 React context 穿透它，叶子元素仍是
          tl-entry 的直接 stagger 子级，入场动画与包裹前完全一致。 */}
      <div className="tl-body">
        {entry.period && (
          <motion.div className="tl-period" variants={itemV}>
            {entry.period}
          </motion.div>
        )}
        {entry.place && (
          <motion.div className="tl-head" variants={itemV}>
            {entry.logo && (
              <span className="tl-logo-chip">
                <img src={entry.logo.src} alt={entry.logo.alt} loading="lazy" />
              </span>
            )}
            <h3 className="tl-place">{entry.place}</h3>
          </motion.div>
        )}
        {entry.role && (
          <motion.div className="tl-role" variants={itemV}>
            {renderRich(entry.role)}
          </motion.div>
        )}
        {entry.points && (
          <motion.ul className="tl-points" variants={itemV}>
            {entry.points.map((p, i) => (
              <li key={i}>{renderRich(p)}</li>
            ))}
          </motion.ul>
        )}
        {entry.groups && entry.groups.map((g, i) => <Group key={i} group={g} />)}
      </div>
    </motion.div>
  )
}

export default function Resume({ lang }: { lang: Lang }) {
  const data = RESUME[lang]
  return (
    <section className="resume" lang={lang}>
      <motion.h2
        className="resume-title"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        {data.title}
      </motion.h2>
      <div className="timeline">
        {data.entries.map((e, i) => (
          <Entry key={i} entry={e} index={i} />
        ))}
      </div>
    </section>
  )
}
