import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { cpSync, createReadStream, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join, relative, sep } from 'node:path'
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

const JAVA = join(import.meta.dirname, 'node_modules/@live-codes/java-wasm')
const JAVA_FILES: Record<string, string> = {
  'dist/teavm/compiler.wasm': 'application/wasm',
  'dist/teavm/compiler.wasm-runtime.js': 'text/javascript',
  'dist/teavm/compile-classlib-teavm.bin': 'application/octet-stream',
  'dist/teavm/runtime-classlib-teavm.bin': 'application/octet-stream',
  // The compiler is built from OpenJDK; its licence texts travel with it.
  'THIRD-PARTY-NOTICES.md': 'text/markdown',
  LICENSE: 'text/plain',
}
const LLM = join(import.meta.dirname, 'node_modules/@wllama')
const LLM_VERSION = (JSON.parse(readFileSync(join(LLM, 'wllama/package.json'), 'utf8')) as { version: string }).version
/** Folder in the site → file name → source path and type. */
const RUNTIMES: Record<string, Record<string, { from: string; type: string }>> = {
  pyodide: Object.fromEntries(Object.entries(PYODIDE_FILES).map(([name, type]) => [name, { from: join(PYODIDE, name), type }])),
  java: Object.fromEntries(Object.entries(JAVA_FILES).map(([name, type]) => [basename(name), { from: join(JAVA, name), type }])),
  // Optional on-device model engine: downloaded only by learners who turn it on (src/lab/phone-model.ts).
  llm: {
    [`wllama-${LLM_VERSION}.wasm`]: { from: join(LLM, 'wllama/esm/wasm/wllama.wasm'), type: 'application/wasm' },
    [`wllama-compat-${LLM_VERSION}.wasm`]: { from: join(LLM, 'wllama-compat/wasm/wllama.wasm'), type: 'application/wasm' },
  },
}

/** Ships the Python and Java runtimes with the site and generates a service worker that stores every file for offline use. */
function offline(): Plugin {
  let outDir = 'dist'
  return {
    name: 'academy-offline',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir)
    },
    configureServer(server) {
      for (const [folder, files] of Object.entries(RUNTIMES)) {
        server.middlewares.use(`/${folder}`, (req, res, next) => {
          const name = (req.url ?? '').slice(1).split('?')[0]
          if (!Object.hasOwn(files, name)) return next()
          res.setHeader('Content-Type', files[name].type)
          createReadStream(files[name].from).pipe(res)
        })
      }
    },
    closeBundle() {
      for (const [folder, files] of Object.entries(RUNTIMES)) {
        mkdirSync(join(outDir, folder), { recursive: true })
        for (const [name, { from }] of Object.entries(files)) cpSync(from, join(outDir, folder, name))
      }
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => {
          const path = join(entry.parentPath, entry.name)
          return [relative(outDir, path).split(sep).join('/'), createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12)]
        })
        .filter(([path]) => !path.startsWith('llm/'))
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
