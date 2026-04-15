import * as THREE from 'three'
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
camera.position.set(15, 10, 15)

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
const rectLight1 = new THREE.RectAreaLight(0xffcc95, 2, 20, 20)
rectLight1.position.set(-10, 25, 0)
rectLight1.rotation.x = -Math.PI / 2
scene.add(rectLight1)

// 面光源 2
const rectLight2 = new THREE.RectAreaLight(0xffcc95, 2, 20, 20)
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
  emissiveIntensity: 2,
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

    model.traverse((child) => {
      if (!child.isMesh) return

      // 所有 mesh 开启阴影
      child.castShadow = true
      child.receiveShadow = true

      const name = child.name
      const parentName = child.parent?.name || ''
      const groupName = getGroup(name) || getGroup(parentName)

      if (groupName === 'A') {
        child.material = mat_A
      } else if (groupName === 'D') {
        child.material = mat_D
      } else if (groupName === 'H') {
        child.material = name === 'monitor' ? mat_monitor : mat_H
      } else if (groupName === 'E') {
        if (name === 'polySurface431' || name === 'Text') {
          child.material = mat_E_pink
        } else if (name === '6NT2') {
          child.material = mat_E_blue
        } else {
          child.material = mat_E
        }
      } else if (groupName === 'G') {
        child.material = mat_G
        child.renderOrder = 1
      }
    })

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
  }, 800)
})

// ================================================================
//  动画循环（用 composer 替换 renderer，激活 Bloom）
// ================================================================

function animate() {
  requestAnimationFrame(animate)
  controls.update()
  composer.render()   // ← Bloom 后处理在这里生效
}

animate()
