import { preview } from 'vite'
import { createRunnerMiddleware } from './csharp-runner.mjs'

const host = '127.0.0.1'
const port = 4174
const server = await preview({
  preview: { host, port, strictPort: true, cors: false },
  plugins: [{
    name: 'examcode-local-runner',
    configurePreviewServer(server) {
      const prefix = server.config.base + 'api/csharp/'
      const runner = createRunnerMiddleware(prefix, `http://${host}:${port}`)
      server.middlewares.use(runner.handle)
      server.httpServer.once('close', runner.stop)
    },
  }],
})

function close() {
  server.httpServer.close()
}

process.once('SIGINT', close)
process.once('SIGTERM', close)
server.printUrls()
