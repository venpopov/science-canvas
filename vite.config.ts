import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { sciencePlugin } from './src/server/plugin'

export default defineConfig({
  plugins: [react(), sciencePlugin()],
})
