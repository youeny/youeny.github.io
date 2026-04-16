import * as THREE from 'three'
import gsap from 'gsap'
import { marked } from 'marked'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

RectAreaLightUniformsLib.init()

// ================================================================
//  基础场景设置
// ================================================================

const canvas = document.querySelector('#canvas')

const scene = new THREE.Scene()
scene.background = new THREE.Color('#0a0a12')

const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
}

// 相机
const camera = new THREE.PerspectiveCamera(45, sizes.width / sizes.height, 0.1, 200)
camera.position.set(30, 30, 30)

// 渲染器
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.7
// ① 开启阴影
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

// ② 环境贴图（让金属/玻璃有真实反射）
const pmremGenerator = new THREE.PMREMGenerator(renderer)
scene.environment = pmremGenerator.fromScene(new RoomEnvironment()).texture
scene.environmentIntensity = 0.08   // 只保留微弱反射，不贡献全局照明
pmremGenerator.dispose()

// 轨道控制器
const controls = new OrbitControls(camera, renderer.domElement)
controls.enableDamping = true
controls.dampingFactor = 0.05
controls.target.set(0, 1.5, 0)
controls.enabled = false

// ③ Bloom 后处理
const composer = new EffectComposer(renderer)
composer.addPass(new RenderPass(scene, camera))

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(sizes.width, sizes.height),
  0.15,   // strength：Bloom 强度
  0.5,    // radius：光晕扩散半径
  0.9     // threshold：亮度阈值，只有超过此值的区域才会发光晕
)
composer.addPass(bloomPass)
composer.addPass(new OutputPass())

// 窗口大小变化
window.addEventListener('resize', () => {
  sizes.width = window.innerWidth
  sizes.height = window.innerHeight
  camera.aspect = sizes.width / sizes.height
  camera.updateProjectionMatrix()
  renderer.setSize(sizes.width, sizes.height)
  composer.setSize(sizes.width, sizes.height)   // Bloom 也要更新尺寸
})

// ================================================================
//  灯光
// ================================================================

// 极弱环境光，防止完全死黑
const ambientLight = new THREE.AmbientLight(0x111122, 0.8)
scene.add(ambientLight)

// 面光源 1
const rectLight1 = new THREE.RectAreaLight(0xffcc95, 1, 20, 20)
rectLight1.position.set(-10, 25, 0)
rectLight1.rotation.x = -Math.PI / 2
scene.add(rectLight1)

// 面光源 2
const rectLight2 = new THREE.RectAreaLight(0xffcc95, 1, 20, 20)
rectLight2.position.set(10, 25, 0)
rectLight2.rotation.x = -Math.PI / 2
scene.add(rectLight2)

// 投影方向光（专门用于产生阴影，RectAreaLight 不支持阴影）
const shadowLight = new THREE.DirectionalLight(0xffcc95, 0.8)
shadowLight.position.set(5, 18, 5)
shadowLight.castShadow = true
shadowLight.shadow.mapSize.width = 2048
shadowLight.shadow.mapSize.height = 2048
shadowLight.shadow.camera.near = 0.5
shadowLight.shadow.camera.far = 80
shadowLight.shadow.camera.left = -20
shadowLight.shadow.camera.right = 20
shadowLight.shadow.camera.top = 20
shadowLight.shadow.camera.bottom = -20
shadowLight.shadow.bias = -0.001   // 防止阴影条纹
scene.add(shadowLight)

// ================================================================
//  贴图加载
// ================================================================

const textureLoader = new THREE.TextureLoader()

function loadTex(path, isSRGB = false) {
  const tex = textureLoader.load(path)
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace
  tex.flipY = false
  return tex
}

const textures01 = {
  map:          loadTex('/textures/home2_main_texture_01_BaseColor.webp', true),
  normalMap:    loadTex('/textures/home2_main_texture_01_Normal.webp'),
  roughnessMap: loadTex('/textures/home2_main_texture_01_Roughness.webp'),
  metalnessMap: loadTex('/textures/home2_main_texture_01_Metallic.webp'),
}

const textures02 = {
  map:          loadTex('/textures/home2_main_texture_02_BaseColor.webp', true),
  normalMap:    loadTex('/textures/home2_main_texture_02_Normal.webp'),
  roughnessMap: loadTex('/textures/home2_main_texture_02_Roughness.webp'),
  metalnessMap: loadTex('/textures/home2_main_texture_02_Metallic.webp'),
}

const textures03 = {
  map:          loadTex('/textures/home2_main_texture_03_BaseColor.webp', true),
  normalMap:    loadTex('/textures/home2_main_texture_03_Normal.webp'),
  roughnessMap: loadTex('/textures/home2_main_texture_03_Roughness.webp'),
  metalnessMap: loadTex('/textures/home2_main_texture_03_Metallic.webp'),
}

// ================================================================
//  材质
// ================================================================

const mat_A = new THREE.MeshStandardMaterial(textures01)
const mat_D = new THREE.MeshStandardMaterial(textures02)
const mat_H = new THREE.MeshStandardMaterial(textures03)

// monitor：带自发光的屏幕材质
const mat_monitor = new THREE.MeshStandardMaterial({
  ...textures03,
  emissiveMap: textures03.map,
  emissive: new THREE.Color(0xffffff),
  emissiveIntensity: 0.8,
})

// E 组：默认暖黄发光
const mat_E = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  emissive: new THREE.Color(0xfff0cc),
  emissiveIntensity: 2,
  roughness: 0.3,
  metalness: 0,
})

// E 组：粉色发光
const mat_E_pink = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  emissive: new THREE.Color(0xff6eb4),
  emissiveIntensity: 5,
  roughness: 0.3,
  metalness: 0,
})

// E 组：浅蓝发光
const mat_E_blue = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  emissive: new THREE.Color(0x88ccff),
  emissiveIntensity: 2,
  roughness: 0.3,
  metalness: 0,
})



// 白色自发光（按钮/标签）
const mat_white_emissive = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  emissive: new THREE.Color(0xffffff),
  emissiveIntensity: 0.6,
  roughness: 0.3,
  metalness: 0,
})

// G 组：玻璃
const mat_G = new THREE.MeshPhysicalMaterial({
  transmission: 0.95,
  roughness: 0.05,
  metalness: 0,
  thickness: 0.5,
  ior: 1.5,
  transparent: true,
  opacity: 1,
})

// ================================================================
//  模型加载
// ================================================================

const dracoLoader = new DRACOLoader()
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/')

const gltfLoader = new GLTFLoader()
gltfLoader.setDRACOLoader(dracoLoader)

gltfLoader.load(
  '/models/room.glb',

  (gltf) => {
    const model = gltf.scene
    scene.add(model)

    // lamp 点光源（遍历完后放置）
    let lampLight = null

    // 收集所有 mesh 引用，用于遍历后绑定 companion
    const meshByName = {}
    model.traverse((child) => {
      if (child.isMesh) meshByName[child.name] = child
    })

    model.traverse((child) => {
      if (!child.isMesh) return

      // 所有 mesh 开启阴影
      child.castShadow = true
      child.receiveShadow = true

      const name = child.name
      const parentName = child.parent?.name || ''
      const groupName = getGroup(name) || getGroup(parentName)


      // Aboutme / Blogs / Projects 白色自发光（优先赋材质，跳过 group 赋值）
      const lowerName = name.toLowerCase()
      const isLabel = lowerName.includes('aboutme') || lowerName.includes('blogs') || lowerName.includes('projects')
      if (isLabel) {
        child.material = mat_white_emissive
      }

      // 记录 lamp 位置，打白光
      if (name.toLowerCase().includes('lamp') && !lampLight) {
        const box = new THREE.Box3().setFromObject(child)
        const pos = box.getCenter(new THREE.Vector3())
        const top = box.max.y
        lampLight = new THREE.PointLight(0xffffff, 25, 12, 2)
        lampLight.position.set(pos.x, top + 0.3, pos.z)
        scene.add(lampLight)
      }

      if (!isLabel && groupName === 'A') {
        child.material = mat_A
      } else if (!isLabel && groupName === 'D') {
        child.material = mat_D
      } else if (!isLabel && groupName === 'H') {
        child.material = (name === 'monitor' || name === 'switch_monitor') ? mat_monitor : mat_H
      } else if (!isLabel && groupName === 'E') {
        if (name === 'polySurface431' || name === 'Text') {
          child.material = mat_E_pink
        } else if (name === '6NT2') {
          child.material = mat_E_blue
        } else {
          child.material = mat_E
        }
      } else if (!isLabel && groupName === 'G') {
        child.material = mat_G
        child.renderOrder = 1
      }

      // 注册可悬停对象 → 创建 hitbox
      if (isHoverable(name)) {
        child.userData.initScale = child.scale.clone()
        const hitbox = createHitbox(child)
        hitbox.userData.targetMesh = child
        scene.add(hitbox)
        hitboxes.push(hitbox)
        hitboxMap.set(hitbox, child)
      }
    })

    // 通过名字片段查找 mesh
    const findMesh = (keyword) => {
      const k = keyword.toLowerCase()
      return Object.values(meshByName).find(m => m.name.toLowerCase().includes(k)) || null
    }

    // 双向绑定 companion（互相触发缩放）
    const bindCompanions = (nameA, nameB) => {
      const a = findMesh(nameA)
      const b = findMesh(nameB)
      if (!a || !b) return
      if (!b.userData.initScale) b.userData.initScale = b.scale.clone()
      if (!a.userData.initScale) a.userData.initScale = a.scale.clone()
      a.userData.companions = [...(a.userData.companions || []), b]
      b.userData.companions = [...(b.userData.companions || []), a]
    }

    // nswitch ↔ switch_monitor（单向，屏幕不需要独立触发）
    const nsw = findMesh('nswitch')
    const sm  = findMesh('switch_monitor')
    if (nsw && sm) {
      if (!sm.userData.initScale) sm.userData.initScale = sm.scale.clone()
      nsw.userData.companions = [sm]
    }

    // 相框 ↔ 内容（双向）
    bindCompanions('paper',   'frame1')
    bindCompanions('wedding', 'frame3')
    bindCompanions('cat',     'frame2')

    onModelLoaded()
  },

  (progress) => {
    if (progress.total > 0) {
      const percent = Math.round((progress.loaded / progress.total) * 100)
      document.querySelector('#loading-text').textContent = `loading... ${percent}%`
    }
  },

  (error) => {
    console.error('模型加载失败:', error)
    document.querySelector('#loading-text').textContent = 'Failed to load model'
  }
)

// ================================================================
//  Hover 交互
// ================================================================

// 可悬停对象的名字匹配规则
function isHoverable(name) {
  const n = name.toLowerCase()
  return (
    name === 'Cylinder053' ||
    name === '6NT2' ||
    name === 'Text' ||
    n.includes('aboutme') ||
    n.includes('projects') ||
    n.includes('blogs') ||
    n.includes('nswitch') ||
    n.includes('kkc') ||
    n.includes('2e2cbdc8aa910a314156a571edc57d8c') ||
    n.includes('rightshoes') ||
    n.includes('leftshoes') ||
    n.includes('basketball') ||
    n.includes('paper') ||
    n.includes('wedding') ||
    n.includes('cat') ||
    n.includes('frame1') ||
    n.includes('frame2') ||
    n.includes('frame3') ||
    n.includes('beak')
  )
}

// hitbox → 原始 mesh 的映射
const hitboxMap = new Map()
const hitboxes = []

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2(-9999, -9999)
let currentHovered = null   // 原始 mesh
let sceneEntered = false

window.addEventListener('mousemove', (e) => {
  pointer.x =  (e.clientX / sizes.width)  * 2 - 1
  pointer.y = -(e.clientY / sizes.height) * 2 + 1
})

// 为 mesh 创建稍大的不可见 hitbox，加入场景
const MIN_HITBOX = 0.5   // 最小厚度，防止扁平 mesh 射不到
function createHitbox(mesh) {
  mesh.updateWorldMatrix(true, false)
  const box = new THREE.Box3().setFromObject(mesh)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())

  console.log(`[hitbox] ${mesh.name}  center=(${center.x.toFixed(2)},${center.y.toFixed(2)},${center.z.toFixed(2)})  size=(${size.x.toFixed(2)},${size.y.toFixed(2)},${size.z.toFixed(2)})`)

  const sx = Math.max(size.x * 1.3, MIN_HITBOX)
  const sy = Math.max(size.y * 1.3, MIN_HITBOX)
  const sz = Math.max(size.z * 1.3, MIN_HITBOX)

  const geo = new THREE.BoxGeometry(sx, sy, sz)
  const mat = new THREE.MeshBasicMaterial({ visible: false })
  const hitbox = new THREE.Mesh(geo, mat)
  hitbox.position.copy(center)
  return hitbox
}

function animateScale(mesh, scale, duration, ease) {
  gsap.killTweensOf(mesh.scale)
  gsap.to(mesh.scale, {
    x: mesh.userData.initScale.x * scale,
    y: mesh.userData.initScale.y * scale,
    z: mesh.userData.initScale.z * scale,
    duration,
    ease,
  })
}

function hoverIn(mesh) {
  animateScale(mesh, 1.35, 0.35, 'back.out(2)')
  mesh.userData.companions?.forEach(c => animateScale(c, 1.35, 0.35, 'back.out(2)'))
  document.body.style.cursor = 'pointer'
}

function hoverOut(mesh) {
  animateScale(mesh, 1, 0.25, 'back.out(2)')
  mesh.userData.companions?.forEach(c => animateScale(c, 1, 0.25, 'back.out(2)'))
  document.body.style.cursor = 'default'
}

function getGroup(name) {
  if (!name) return null
  const upper = name.toUpperCase()
  if (upper === 'A') return 'A'
  if (upper === 'D') return 'D'
  if (upper === 'E') return 'E'
  if (upper === 'G') return 'G'
  if (upper === 'H') return 'H'
  if (upper === 'QIE' || upper === 'ROUNDCUBE001') return 'A'
  return null
}

// ================================================================
//  Modal 系统
// ================================================================

const overlay = document.querySelector('#overlay')

// 预加载 markdown 内容注入对应 modal
async function loadMarkdown(mdPath, targetSelector) {
  try {
    const res = await fetch(mdPath)
    const text = await res.text()
    document.querySelector(targetSelector).innerHTML = marked.parse(text)
  } catch (e) {
    console.warn('md load failed:', mdPath, e)
  }
}

loadMarkdown('/content/aboutme.md',  '#modal-about .modal-content-inner')
loadMarkdown('/content/projects.md', '#modal-projects .modal-content-inner')
loadMarkdown('/content/kirin.md',    '#modal-kirin .modal-content-inner')

// ---- Blogs：列表 + 详情 ----
const blogsBody = document.querySelector('#blogs-body')
const blogsTitle = document.querySelector('#blogs-title')

async function loadBlogList() {
  const res = await fetch('/content/blogs/index.json')
  const posts = await res.json()
  blogsTitle.textContent = '~ Blogs ~'

  const list = document.createElement('div')
  list.className = 'blog-list'

  posts.forEach(post => {
    const card = document.createElement('div')
    card.className = 'blog-card'
    card.innerHTML = `
      <div class="blog-card-title">${post.title}</div>
      <div class="blog-card-meta">${post.date}</div>
      <div class="blog-card-desc">${post.description}</div>
    `
    card.addEventListener('click', () => loadBlogPost(post))
    list.appendChild(card)
  })

  blogsBody.innerHTML = ''
  blogsBody.appendChild(list)
}

async function loadBlogPost(post) {
  const res = await fetch(`/content/blogs/${post.file}`)
  const text = await res.text()

  blogsTitle.textContent = '~ Blogs ~'
  blogsBody.innerHTML = `
    <button class="blog-back" id="blog-back">← Back</button>
    <div class="blog-detail">${marked.parse(text)}</div>
  `
  blogsBody.scrollTop = 0
  document.querySelector('#blog-back').addEventListener('click', loadBlogList)
}

// 打开 Blogs modal 时加载列表
document.querySelector('#modal-blogs').addEventListener('modal-open', loadBlogList)

// modal 映射：mesh 名称片段 → modal 元素
const modalMap = {
  aboutme:    document.querySelector('#modal-about'),
  projects:   document.querySelector('#modal-projects'),
  blogs:      document.querySelector('#modal-blogs'),
  basketball: document.querySelector('#modal-basketball'),
  nswitch:    document.querySelector('#modal-nswitch'),
  '6nt2':     document.querySelector('#modal-6nt2'),
  kkc:        document.querySelector('#modal-kirin'),
}

let modalOpen = false   // modal 打开或过渡中时为 true

function showModal(el) {
  if (!el || modalOpen) return
  modalOpen = true
  controls.enabled = false

  el.style.display = 'block'
  overlay.style.display = 'block'
  el.dispatchEvent(new Event('modal-open'))

  gsap.fromTo(el,
    { opacity: 0, scale: 0.85 },
    { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }
  )
  gsap.fromTo(overlay,
    { opacity: 0 },
    { opacity: 1, duration: 0.35 }
  )
}

function hideModal(el) {
  if (!el) return
  modalOpen = true   // 关闭动画期间也屏蔽点击

  gsap.to(el, {
    opacity: 0, scale: 0.85, duration: 0.3, ease: 'back.in(2)',
    onComplete: () => { el.style.display = 'none' }
  })
  gsap.to(overlay, {
    opacity: 0, duration: 0.3,
    onComplete: () => {
      overlay.style.display = 'none'
      controls.enabled = true
      // 动画结束后延迟一帧再解锁，防止 click 事件冒泡触发新 modal
      setTimeout(() => { modalOpen = false }, 80)
    }
  })
}

// 关闭按钮
document.querySelector('#close-about').addEventListener('click',    () => hideModal(document.querySelector('#modal-about')))
document.querySelector('#close-projects').addEventListener('click', () => hideModal(document.querySelector('#modal-projects')))
document.querySelector('#close-blogs').addEventListener('click',       () => hideModal(document.querySelector('#modal-blogs')))
document.querySelector('#close-basketball').addEventListener('click', () => hideModal(document.querySelector('#modal-basketball')))
document.querySelector('#close-nswitch').addEventListener('click', () => hideModal(document.querySelector('#modal-nswitch')))
document.querySelector('#close-6nt2').addEventListener('click',   () => hideModal(document.querySelector('#modal-6nt2')))
document.querySelector('#close-kirin').addEventListener('click',  () => hideModal(document.querySelector('#modal-kirin')))

// 点击 overlay 关闭
overlay.addEventListener('click', () => {
  const open = document.querySelector('.modal[style*="block"]')
  if (open) hideModal(open)
})

// 点击 3D 物体触发 modal
window.addEventListener('click', () => {
  if (!sceneEntered || !currentHovered || modalOpen) return
  const name = currentHovered.name.toLowerCase()
  for (const [key, el] of Object.entries(modalMap)) {
    if (name.includes(key)) {
      showModal(el)
      return
    }
  }
})

// ================================================================
//  欢迎页
// ================================================================

const welcomeScreen = document.querySelector('#welcome-screen')
const enterBtn = document.querySelector('#enter-btn')

function onModelLoaded() {
  enterBtn.textContent = 'Enter'
  enterBtn.disabled = false
  document.querySelector('#loading-text').textContent = '~ ready ~'
}

enterBtn.addEventListener('click', () => {
  welcomeScreen.style.opacity = '0'
  setTimeout(() => {
    welcomeScreen.style.display = 'none'
    controls.enabled = true
    sceneEntered = true
  }, 800)
})

// ================================================================
//  动画循环（用 composer 替换 renderer，激活 Bloom）
// ================================================================

function animate() {
  requestAnimationFrame(animate)
  controls.update()

  // Hover 检测（用 hitbox，避免精确 mesh 抖动）
  if (sceneEntered && hitboxes.length > 0) {
    raycaster.setFromCamera(pointer, camera)
    const hits = raycaster.intersectObjects(hitboxes, false)
    const hitMesh = hits.length > 0 ? hitboxMap.get(hits[0].object) : null

    if (hitMesh !== currentHovered) {
      if (currentHovered) hoverOut(currentHovered)
      if (hitMesh) hoverIn(hitMesh)
      currentHovered = hitMesh
    }
  }

  composer.render()
}

animate()
