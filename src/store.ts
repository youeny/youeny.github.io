import { create } from 'zustand'

// 全站交互状态：当前展开的领域 / 悬停的领域 / 主页所处的态
interface StoreState {
  active: string | null // 当前展开的 domain id（null = 总览）
  hovered: string | null // 悬停的 domain id
  mode: 'hub' | 'story' // 主页两态：hub 待命 / story 滚轮播放（履历 + 作品，连续一条）
  setActive: (id: string | null) => void
  setHovered: (id: string | null) => void
  setMode: (m: 'hub' | 'story') => void
}

export const useStore = create<StoreState>((set) => ({
  active: null,
  hovered: null,
  mode: 'hub',
  setActive: (id) => set({ active: id }),
  setHovered: (id) => set({ hovered: id }),
  setMode: (m) => set({ mode: m }),
}))

// 开发期调试钩子：可在 console 用 __store.getState().setActive('ads')
declare global {
  interface Window {
    __store?: typeof useStore
  }
}
if (import.meta.env.DEV) window.__store = useStore
