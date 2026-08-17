import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AnimatePresence, motion } from 'framer-motion'
import * as THREE from 'three'
import Scene from './scene/Scene'
import NoiseOverlay from './ui/NoiseOverlay'
import Resume from './ui/Resume'
import Works from './ui/Works'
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

type Lang = 'en' | 'zh'

// TODO: 换成你自己的介绍文案
const COPY = {
  en: {
    title: 'About [Your Name]',
    paragraphs: ['TODO: a short first-person introduction.'],
  },
  zh: {
    title: '关于 [你的名字]',
    paragraphs: ['TODO：一段第一人称的自我介绍。'],
  },
}

// My Room / My Tools：各自独立部署的项目，新标签页跳转，不并入这个 bundle。
const ROOM_URL = 'https://youeny.github.io/room/'
const TOOLS_URL = 'https://youeny.github.io/tools/'

function ScrollCue({ lang }: { lang: Lang }) {
  return (
    <div className="scroll-cue" aria-hidden="true">
      <span className="scroll-cue-label">{lang === 'en' ? 'SCROLL' : '向下滚动'}</span>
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
          {lang === 'en' ? 'Begin the story' : '开始故事'}
        </button>
        <span className="hub-cta-hint">{lang === 'en' ? 'or press Enter ↵' : '或按 Enter 键 ↵'}</span>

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
              My Tools <span className="hub-link-tag">{lang === 'en' ? 'deploying' : '部署中'}</span>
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
      <span className="back-btn-arrow">←</span> {lang === 'en' ? 'Back' : '返回'}
    </button>
  )
}

function LangToggle({ lang, onToggle }: { lang: Lang; onToggle: () => void }) {
  return (
    <button className="lang-toggle" onClick={onToggle} aria-label="切换语言 / Switch language">
      {lang === 'en' ? '中文' : 'EN'}
    </button>
  )
}

export default function App() {
  const [lang, setLang] = useState<Lang>('zh')
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const worksRef = useRef<HTMLElement>(null)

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

      {/* 中英切换暂时隐藏，默认中文 */}
      {/* <LangToggle lang={lang} onToggle={() => setLang((l) => (l === 'en' ? 'zh' : 'en'))} /> */}

      {/* Hub 装饰：发丝内框 + 四角定位标 + 角标元数据，只在待命态显示 */}
      <div className={`hero-chrome${mode === 'hub' ? ' is-visible' : ''}`} aria-hidden="true">
        <div className="hero-frame" />
        <span className="hero-mark tl">+</span>
        <span className="hero-mark tr">+</span>
        <span className="hero-mark bl">+</span>
        <span className="hero-mark br">+</span>
        {/* TODO: 换成你自己的姓名/头衔/年份/定位一句话/所在地 */}
        <div className="hero-meta hm-tl">
          <span className="hm-name">TODO: Your Name</span>
          <span>TODO: Your Title</span>
        </div>
        <div className="hero-meta hm-tr">Portfolio — 2026</div>
        <div className="hero-meta hm-bl">TODO · Tags · Here</div>
        <div className="hero-meta hm-right">TODO: Based in ...</div>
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
              <Works lang={lang} innerRef={worksRef} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </>
  )
}
