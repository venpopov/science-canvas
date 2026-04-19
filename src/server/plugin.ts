import type { Plugin } from 'vite'
import { canvasRoutes } from './routes/canvases'

export function sciencePlugin(): Plugin {
  return {
    name: 'science-canvas-server',
    configureServer(server) {
      server.middlewares.use('/api/canvases', canvasRoutes())
    },
  }
}
