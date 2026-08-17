import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AnimatePresence, motion } from 'framer-motion'
import * as THREE from 'three'
import Scene from './scene/Scene'
import NoiseOverlay from './ui/NoiseOverlay'
import Resume from './ui/Resume'
import LoadingScreen from './ui/LoadingScreen'
import { useStore } from './store'

const EASE = [0.22, 1, 0.36, 1]

function Backdrop() {
  // 点击空白处收起详情
  const setActive = useStore((s) => s.setActive)
  return (
    <mesh position={[0, 0, -40]} onClick={() => setActive(null)}>
      <planeGeometry args={[600, 300]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

export type Lang = 'zh' | 'en' | 'ja'
const LANGS: Lang[] = ['zh', 'en', 'ja']

const COPY: Record<Lang, { title: string; paragraphs: string[] }> = {
  zh: {
    title: '关于 «YY»',
    paragraphs: ['来自上海，现在在日本做创药研究。对生命科学一直保持好奇，喜欢动手做实验，也喜欢用计算寻找答案。'],
  },
  en: {
    title: 'About «YY»',
    paragraphs: ['Originally from Shanghai, I now work in drug discovery in Japan. Curious about life science, I enjoy exploring it through both experiments and computation.'],
  },
  ja: {
    title: '«YY» について',
    paragraphs: ['上海出身で、現在は日本で創薬研究をしています。生命科学への好奇心を大切に、実験にも計算にも楽しく取り組んでいます。'],
  },
}

// TODO: 头衔/所在地/标签还没定，name 先用 YY（跟 yydrawing/My Tools 的署名一致）
const HERO_META: Record<Lang, { name: string; title: string; year: string; tags: string; basedIn: string }> = {
  zh: { name: 'YY', title: 'TODO：头衔', year: 'Portfolio — 2026', tags: 'TODO · 标签 · 这里', basedIn: 'TODO：所在地' },
  en: { name: 'YY', title: 'TODO: Your Title', year: 'Portfolio — 2026', tags: 'TODO · Tags · Here', basedIn: 'TODO: Based in ...' },
  ja: { name: 'YY', title: 'TODO：肩書き', year: 'Portfolio — 2026', tags: 'TODO · タグ · ここ', basedIn: 'TODO：拠点' },
}

// 界面固定文案（非内容，跟组件走，三语都要有）
const UI: Record<Lang, {
  scroll: string
  beginStory: string
  enterHint: string
  back: string
  deploying: string
}> = {
  zh: { scroll: '向下滚动', beginStory: '我的标签', enterHint: '或按 Enter 键 ↵', back: '返回', deploying: '部署中' },
  en: { scroll: 'SCROLL', beginStory: 'My Tags', enterHint: 'or press Enter ↵', back: 'Back', deploying: 'deploying' },
  ja: { scroll: 'スクロール', beginStory: '私のタグ', enterHint: 'または Enter キー ↵', back: '戻る', deploying: '準備中' },
}

// My Room / My Tools：各自独立部署的项目，新标签页跳转，不并入这个 bundle。
const ROOM_URL = 'https://youeny.github.io/room/'
const TOOLS_URL = 'https://youeny.github.io/tools/'

function ScrollCue({ lang }: { lang: Lang }) {
  return (
    <div className="scroll-cue" aria-hidden="true">
      <span className="scroll-cue-label">{UI[lang].scroll}</span>
      <span className="scroll-cue-track">
        <span className="scroll-cue-dot" />
      </span>
    </div>
  )
}

// Hub：待命态——角色静止在第 0 帧，标题/自我介绍 + 三个入口。
// "开始故事"解锁滚轮，一条滚下去依次播完履历 + 作品（和以前一样）；My Room / My Tools 是站外新标签页。
function Hub({
  lang,
  onStartStory,
}: {
  lang: Lang
  onStartStory: () => void
}) {
  const { title, paragraphs } = COPY[lang]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onStartStory()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStartStory])

  return (
    <motion.section
      className="hero"
      lang={lang}
      initial={{ opacity: 0, filter: 'blur(12px)' }}
      animate={{ opacity: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, filter: 'blur(12px)' }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <div className="about">
        <div className="about-intro">
          <h1 className="about-title">{title}</h1>
          {paragraphs.map((p, i) => (
            <p key={i} className="about-body">
              {p}
            </p>
          ))}
        </div>
      </div>

      <div className="hub-actions">
        <button className="hub-cta" onClick={onStartStory}>
          {UI[lang].beginStory}
        </button>
        <span className="hub-cta-hint">{UI[lang].enterHint}</span>

        <div className="hub-links">
          <a className="hub-link" href={ROOM_URL} target="_blank" rel="noopener noreferrer">
            My Room <span className="hub-link-arrow">↗</span>
          </a>
          {TOOLS_URL ? (
            <a className="hub-link" href={TOOLS_URL} target="_blank" rel="noopener noreferrer">
              My Tools <span className="hub-link-arrow">↗</span>
            </a>
          ) : (
            <span className="hub-link is-disabled" aria-disabled="true">
              My Tools <span className="hub-link-tag">{UI[lang].deploying}</span>
            </span>
          )}
        </div>
      </div>
    </motion.section>
  )
}

// 返回按钮：story 态常驻左上角，点击回到 Hub 待命态
function BackButton({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  return (
    <button className="back-btn" onClick={onBack}>
      <span className="back-btn-arrow">←</span> {UI[lang].back}
    </button>
  )
}

const LANG_LABEL: Record<Lang, string> = { zh: '中文', en: 'EN', ja: '日本語' }

function LangSwitch({ lang, onSelect }: { lang: Lang; onSelect: (l: Lang) => void }) {
  return (
    <div className="lang-switch" role="group" aria-label="切换语言 / Switch language / 言語切替">
      {LANGS.map((l) => (
        <button
          key={l}
          className={`lang-switch-btn${l === lang ? ' is-active' : ''}`}
          onClick={() => onSelect(l)}
          aria-pressed={l === lang}
        >
          {LANG_LABEL[l]}
        </button>
      ))}
    </div>
  )
}

function readStoredLang(): Lang {
  if (typeof window === 'undefined') return 'zh'
  const stored = window.localStorage.getItem('lang')
  return stored === 'zh' || stored === 'en' || stored === 'ja' ? stored : 'zh'
}

export default function App() {
  const [lang, setLang] = useState<Lang>(readStoredLang)

  useEffect(() => {
    window.localStorage.setItem('lang', lang)
  }, [lang])
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)

  // 模式切换后滚动归零：story 的镜头映射是从 scrollY=0 起算的相对坐标，
  // 上一个态残留的滚动位置会让新内容一进来就对不上。
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [mode])

  // hub 态不能随意滚动（改用按钮/按键推进）；story 态解锁原生滚动。
  useEffect(() => {
    document.body.style.overflow = mode === 'hub' ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mode])

  const goHub = () => setMode('hub')
  const goStory = () => setMode('story')

  return (
    <>
      {/* 加载遮罩：模型全部加载完成前覆盖全屏，完成后淡出 */}
      <LoadingScreen />

      {/* 固定的 3D 背景 */}
      <div className="scene-bg">
        <Canvas
          shadows={{ type: THREE.PCFShadowMap }}
          dpr={[1, 1.5]}
          camera={{ position: [0, 5, 19], fov: 39, near: 0.1, far: 500 }}
          gl={{ antialias: false, stencil: false, depth: true, toneMapping: THREE.ACESFilmicToneMapping }}
        >
          <color attach="background" args={['#0a0e16']} />
          <Suspense fallback={null}>
            <Backdrop />
            <Scene />
          </Suspense>
        </Canvas>
      </div>

      {/* 离开 hub 后压暗场景保证文字可读；story 态额外叠一层磨砂右轨给时间轴用 */}
      <div className={`scrim${mode !== 'hub' ? ' is-visible' : ''}`} aria-hidden="true" />
      <div className={`glass-rail${mode === 'story' ? ' is-visible' : ''}`} aria-hidden="true" />

      {/* Hub 底部压暗：场景偏浅时白字对比度不够，只压暗标题/按钮所在的下半屏 */}
      <div className={`hero-gradient${mode === 'hub' ? ' is-visible' : ''}`} aria-hidden="true" />

      <LangSwitch lang={lang} onSelect={setLang} />

      {/* Hub 装饰：发丝内框 + 四角定位标 + 角标元数据，只在待命态显示 */}
      <div className={`hero-chrome${mode === 'hub' ? ' is-visible' : ''}`} aria-hidden="true">
        <div className="hero-frame" />
        <span className="hero-mark tl">+</span>
        <span className="hero-mark tr">+</span>
        <span className="hero-mark bl">+</span>
        <span className="hero-mark br">+</span>
        {/* TODO: 换成你自己的姓名/头衔/年份/定位一句话/所在地 */}
        <div className="hero-meta hm-tl">
          <span className="hm-name">{HERO_META[lang].name}</span>
          <span>{HERO_META[lang].title}</span>
        </div>
        <div className="hero-meta hm-tr">{HERO_META[lang].year}</div>
        <div className="hero-meta hm-bl">{HERO_META[lang].tags}</div>
        <div className="hero-meta hm-right">{HERO_META[lang].basedIn}</div>
      </div>

      {/* 全屏胶片噪点蒙层（multiply 混合） */}
      <NoiseOverlay />

      {mode !== 'hub' && <BackButton lang={lang} onBack={goHub} />}

      {/* 可滚动内容：hub / story 互斥渲染，切换时交叉淡出/淡入。
          story 是原来那条连续滚动：前导一屏 → 履历 5 节点 → 作品画廊，一路到底。 */}
      <main className="content">
        <AnimatePresence mode="wait">
          {mode === 'hub' && <Hub key="hub" lang={lang} onStartStory={goStory} />}

          {mode === 'story' && (
            <motion.div
              key="story"
              initial={{ opacity: 0, filter: 'blur(12px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(12px)' }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <div className="mode-lead">
                <ScrollCue lang={lang} />
              </div>
              <Resume lang={lang} />
              {/* 履历滚完后的收尾：不做作品展示，但保留这个 wk-gallery 哨兵——
                  Scene.tsx 靠它的 DOM 位置把镜头从最后一条履历拉回全身（focus-works），
                  删掉这个 div 相机会卡在履历最后一帧，回不去全身姿态。 */}
              <div className="wk-gallery" style={{ height: '100vh' }} aria-hidden="true" />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </>
  )
}
