import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: true,   // 让局域网内其他设备也能访问
    port: 3000,
  }
})
