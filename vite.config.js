import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const port = Number(process.env.PORT) || 5173

export default defineConfig({
  plugins: [react()],
  base: './', // 相对路径，便于部署到任意子路径（GitHub Pages / 静态托管）
  server: {
    host: '0.0.0.0',
    port,
    allowedHosts: true, // 允许部署沙箱的反向代理域名
  },
  preview: {
    host: '0.0.0.0',
    port,
    allowedHosts: true,
  },
})
