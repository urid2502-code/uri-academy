import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { cpSync, createReadStream, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const PYODIDE = join(import.meta.dirname, 'node_modules/pyodide')
/** Python runtime files, with the type each needs when served by the dev server. */
const PYODIDE_FILES: Record<string, string> = {
  'pyodide.mjs': 'text/javascript',
  'pyodide.asm.mjs': 'text/javascript',
  'pyodide.asm.wasm': 'application/wasm',
  'python_stdlib.zip': 'application/zip',
  'pyodide-lock.json': 'application/json',
}

/** Ships the Python runtime with the site and generates a service worker that stores every file for offline use. */
function offline(): Plugin {
  let outDir = 'dist'
  return {
    name: 'academy-offline',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir)
    },
    configureServer(server) {
      server.middlewares.use('/pyodide', (req, res, next) => {
        const name = (req.url ?? '').slice(1).split('?')[0]
        if (!Object.hasOwn(PYODIDE_FILES, name)) return next()
        res.setHeader('Content-Type', PYODIDE_FILES[name])
        createReadStream(join(PYODIDE, name)).pipe(res)
      })
    },
    closeBundle() {
      mkdirSync(join(outDir, 'pyodide'), { recursive: true })
      for (const name of Object.keys(PYODIDE_FILES)) cpSync(join(PYODIDE, name), join(outDir, 'pyodide', name))
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => {
          const path = join(entry.parentPath, entry.name)
          return [relative(outDir, path).split(sep).join('/'), createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12)]
        })
        .sort(([a], [b]) => a.localeCompare(b))
      const template = readFileSync(join(import.meta.dirname, 'scripts/service-worker.js'), 'utf8')
      writeFileSync(join(outDir, 'sw.js'), template.replace('const FILES = __FILES__', () => `const FILES = ${JSON.stringify(files)}`))
    },
  }
}

export default defineConfig({
  // Relative asset paths so the build works from any sub-path (e.g. GitHub Pages /<repo>/).
  base: './',
  plugins: [react(), tailwindcss(), offline()],
  worker: { format: 'es' },
  build: {
    // The curriculum is bundled with the app so it works fully offline.
    chunkSizeWarningLimit: 2400,
  },
})
