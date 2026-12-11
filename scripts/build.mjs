import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const staging = await mkdtemp(join(root, '.docs-build-'))
const output = join(staging, 'public')
const server = join(staging, 'server')
const dist = join(root, 'dist')

try {
  await build({
    root,
    build: {
      ssr: 'src/entry-server.jsx',
      outDir: server,
      copyPublicDir: false,
      reportCompressedSize: false,
    },
  })
  await build({ root, build: { outDir: output } })

  const { renderDocument, paths, searchIndex } = await import(pathToFileURL(join(server, 'entry-server.js')))
  const template = await readFile(join(output, 'index.html'), 'utf8')

  for (const path of paths) {
    const file = join(output, path.slice(1), 'index.html')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, renderDocument(template, path).html, { flag: path === '/' ? 'w' : 'wx' })
  }
  await writeFile(join(output, '404.html'), renderDocument(template, '/404.html').html, { flag: 'wx' })
  await writeFile(join(output, 'search-index.json'), JSON.stringify(searchIndex) + '\n', { flag: 'wx' })

  // Publish only after every document has rendered successfully.
  await rm(dist, { recursive: true, force: true })
  await rename(output, dist)
  console.log(`Rendered ${paths.length} docs pages to dist/.`)
} finally {
  await rm(staging, { recursive: true, force: true })
}
