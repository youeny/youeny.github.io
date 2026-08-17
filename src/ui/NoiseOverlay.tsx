import { useMemo } from 'react'

// 静态胶片颗粒 + 边缘暗角：纯 CSS/SVG，无逐帧刷新、无 WebGL Canvas，
// 换掉参考项目里那版会"一闪一闪"的噪点（原实现每秒刷新一次 uTime 制造闪动感）。
const CONFIG = { zIndex: 100, grainOpacity: 0.05, tileSize: 120, vignetteOpacity: 0.32 }

function buildGrainDataUri(size: number) {
  // feTurbulence 生成灰度颗粒，feColorMatrix 把彩色噪点压成纯白+透明度，避免出现彩色雪花点
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'>
    <filter id='n'>
      <feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch' />
      <feColorMatrix type='matrix' values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0' />
    </filter>
    <rect width='100%' height='100%' filter='url(#n)' />
  </svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export default function NoiseOverlay() {
  const grainUrl = useMemo(() => buildGrainDataUri(CONFIG.tileSize), [])

  return (
    <div
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: CONFIG.zIndex }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${grainUrl}")`,
          backgroundSize: `${CONFIG.tileSize}px ${CONFIG.tileSize}px`,
          opacity: CONFIG.grainOpacity,
          mixBlendMode: 'overlay',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at center, transparent 55%, rgba(10, 12, 16, ${CONFIG.vignetteOpacity}) 100%)`,
        }}
      />
    </div>
  )
}
