import { readFile, readdir } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load } from 'cheerio'
import { normalizeBase } from './base.mjs'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const origin = 'https://docs-starter.invalid'
const linkSelector = [
  'a[href]', 'img[src]', 'script[src]',
  'link[rel="stylesheet"][href]', 'link[rel="modulepreload"][href]', 'link[rel="icon"][href]',
].join(', ')
const issues = []

async function check() {
  const base = normalizeBase(process.env.DOCS_BASE).slice(0, -1)
  const entries = await readdir(dist, { recursive: true, withFileTypes: true })
  const files = new Set(entries.filter((entry) => entry.isFile()).map((entry) =>
    relative(dist, resolve(entry.parentPath, entry.name)).split(sep).join('/'),
  ))
  const pages = new Map()
  const routes = new Set()

  for (const file of files) {
    if (!file.endsWith('.html')) continue
    const $ = load(await readFile(resolve(dist, file), 'utf8'))
    const path = '/' + file.replace(/(^|\/)index\.html$/, '$1')
    const ids = new Set($('[id]').map((_, element) => $(element).attr('id')).get())
    const links = $(linkSelector).map((_, element) => element.attribs.href ?? element.attribs.src).get()
    pages.set(file, { path, ids, links })
    if (path.endsWith('/')) routes.add(path)
  }

  for (const file of ['index.html', '404.html']) {
    if (!pages.has(file)) issues.push(`Missing ${file}`)
  }

  for (const [file, { path, links }] of pages) {
    for (const url of links) {
      const problem = linkProblem(url, path, base, files, pages)
      if (problem) issues.push(`${file}: ${JSON.stringify(url)} — ${problem}`)
    }
  }

  const pageCount = routes.size
  const index = JSON.parse(await readFile(resolve(dist, 'search-index.json'), 'utf8'))
  if (!Array.isArray(index)) {
    issues.push('search-index.json must contain an array of pages')
  } else {
    for (const item of index) {
      const { path, title, description, text } = item ?? {}
      if (!routes.delete(path)) issues.push(`search-index.json: unexpected or repeated path ${JSON.stringify(path)}`)
      if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || typeof text !== 'string') {
        issues.push(`search-index.json: invalid page metadata for ${JSON.stringify(path)}`)
      }
    }
    for (const path of routes) issues.push(`search-index.json: missing ${path}`)
  }

  if (issues.length) throw new Error(issues.join('\n'))
  console.log(`Checked ${pageCount} docs pages, local links, assets, anchors, and search entries.`)
}

function linkProblem(href, pagePath, base, files, pages) {
  let path
  let id
  try {
    const url = new URL(href, origin + base + pagePath)
    if (url.origin !== origin || url.protocol !== 'https:') return
    path = decodeURIComponent(url.pathname)
    id = decodeURIComponent(url.hash.slice(1)).split(':~:')[0]
  } catch {
    return 'invalid URL or percent encoding'
  }

  if (path !== base && !path.startsWith(base + '/')) return 'outside DOCS_BASE'
  const file = path.slice(base.length).replace(/^\//, '')
  const indexFile = file && !file.endsWith('/') ? file + '/index.html' : file + 'index.html'
  const target = files.has(file) ? file : indexFile

  if (!files.has(target)) return 'target does not exist'
  const page = pages.get(target)
  if (page && id && !page.ids.has(id)) return `missing anchor #${id}`
}

try {
  await check()
} catch (error) {
  console.error(error.code === 'ENOENT' ? `${error.message}\nRun npm run build first.` : error.message)
  process.exitCode = 1
}
