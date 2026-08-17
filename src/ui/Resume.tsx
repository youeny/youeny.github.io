import { motion } from 'framer-motion'
import { SOCIAL_ICONS } from './SocialIcons'
import { FOCUS_POINTS } from '../data/focusPoints'
import type { Lang } from '../App'

// TODO: 换成你自己的社交主页；id 需对应 SOCIAL_ICONS 里现成的图标（douyin/bilibili/xiaohongshu），
// 没有匹配平台的话新增一个 Icon 组件到 SocialIcons.tsx 再在这里引用。
const SOCIAL_LINKS: { id: keyof typeof SOCIAL_ICONS; label: string; href: string }[] = []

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
        period: 'TODO – TODO',
        place: 'TODO：学校 / 第一段经历',
        role: 'TODO：学位或职位',
      },
      {
        period: 'TODO – TODO',
        place: 'TODO：第二段经历',
        role: 'TODO：职位',
        points: ['TODO：做了什么', 'TODO：主要客户/项目', 'TODO：负责范围'],
      },
      {
        period: 'TODO – TODO',
        place: 'TODO：第三段经历',
        role: 'TODO：职位',
        points: ['TODO：做了什么', 'TODO：主要客户/项目', 'TODO：负责范围'],
      },
      {
        period: 'TODO – TODO',
        place: 'TODO：第四段经历',
        role: 'TODO：职位',
      },
      {
        period: 'TODO – 至今',
        place: 'TODO：第五段经历',
        groups: [{ heading: 'TODO：项目名', sub: 'TODO：一句话描述', links: SOCIAL_LINKS }],
      },
    ],
  },
  en: {
    title: 'Résumé',
    entries: [
      {
        period: 'TODO – TODO',
        place: 'TODO: school / employer #1',
        role: 'TODO: degree or role',
      },
      {
        period: 'TODO – TODO',
        place: 'TODO: employer #2',
        role: 'TODO: role',
        points: ['TODO: what you did', 'TODO: notable clients / projects', 'TODO: scope of work'],
      },
      {
        period: 'TODO – TODO',
        place: 'TODO: employer #3',
        role: 'TODO: role',
        points: ['TODO: what you did', 'TODO: notable clients / projects', 'TODO: scope of work'],
      },
      {
        period: 'TODO – TODO',
        place: 'TODO: employer #4',
        role: 'TODO: role',
      },
      {
        period: 'TODO – Now',
        place: 'TODO: employer #5',
        groups: [{ heading: 'TODO: project name', sub: 'TODO: one-line description', links: SOCIAL_LINKS }],
      },
    ],
  },
  ja: {
    title: 'Résumé',
    entries: [
      {
        period: 'TODO – TODO',
        place: 'TODO：学校 / 経歴1',
        role: 'TODO：学位・役職',
      },
      {
        period: 'TODO – TODO',
        place: 'TODO：経歴2',
        role: 'TODO：役職',
        points: ['TODO：担当業務', 'TODO：主なクライアント/プロジェクト', 'TODO：担当範囲'],
      },
      {
        period: 'TODO – TODO',
        place: 'TODO：経歴3',
        role: 'TODO：役職',
        points: ['TODO：担当業務', 'TODO：主なクライアント/プロジェクト', 'TODO：担当範囲'],
      },
      {
        period: 'TODO – TODO',
        place: 'TODO：経歴4',
        role: 'TODO：役職',
      },
      {
        period: 'TODO – 現在',
        place: 'TODO：経歴5',
        groups: [{ heading: 'TODO：プロジェクト名', sub: 'TODO：一言説明', links: SOCIAL_LINKS }],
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
            <li key={i}>{it}</li>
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
        <motion.div className="tl-period" variants={itemV}>
          {entry.period}
        </motion.div>
        <motion.div className="tl-head" variants={itemV}>
          {entry.logo && (
            <span className="tl-logo-chip">
              <img src={entry.logo.src} alt={entry.logo.alt} loading="lazy" />
            </span>
          )}
          <h3 className="tl-place">{entry.place}</h3>
        </motion.div>
        {entry.role && (
          <motion.div className="tl-role" variants={itemV}>
            {entry.role}
          </motion.div>
        )}
        {entry.points && (
          <motion.ul className="tl-points" variants={itemV}>
            {entry.points.map((p, i) => (
              <li key={i}>{p}</li>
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
