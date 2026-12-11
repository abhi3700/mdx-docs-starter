import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import mdx from '@mdx-js/rollup'
import rehypeHighlight from 'rehype-highlight'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import { defineConfig } from 'vite'
import { normalizeBase } from './scripts/base.mjs'
import { collectMdxMetadata } from './scripts/mdx-metadata.mjs'

const template = new URL('./index.html', import.meta.url)
const cleanPath = /^\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]*$/

function docsServer() {
  return {
    name: 'docs-server',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const { pathname } = new URL(request.url, 'http://localhost')
        const base = server.config.base
        if (!['GET', 'HEAD'].includes(request.method) || !pathname.startsWith(base)) return next()

        const path = '/' + pathname.slice(base.length)
        const search = path === '/search-index.json'
        const pageRequest = cleanPath.test(path) || path === '/index.html'
        if (!search && !pageRequest) return next()

        try {
          const docs = await server.ssrLoadModule('/src/entry-server.jsx')
          response.setHeader('Cache-Control', 'no-store')
          if (search) {
            response.setHeader('Content-Type', 'application/json; charset=utf-8')
            return response.end(JSON.stringify(docs.searchIndex))
          }

          const source = await readFile(template, 'utf8')
          const { found, html } = docs.renderDocument(source, path)
          response.statusCode = found ? 200 : 404
          response.setHeader('Content-Type', 'text/html; charset=utf-8')
          response.end(await server.transformIndexHtml(request.url, html))
        } catch (error) {
          server.ssrFixStacktrace(error)
          next(error)
        }
      })
    },
    configurePreviewServer({ config, middlewares }) {
      const dist = resolve(config.root, config.build.outDir)

      return () => {
        middlewares.use(async (request, response, next) => {
          const { pathname, search } = new URL(request.originalUrl ?? request.url, 'http://localhost')
          if (!['GET', 'HEAD'].includes(request.method) || !pathname.startsWith(config.base)) return next()

          const path = '/' + pathname.slice(config.base.length)
          const rewritten = new URL(request.url, 'http://localhost').pathname
          if (!cleanPath.test(path) || rewritten.endsWith('/index.html')) return next()

          try {
            if (!path.endsWith('/')) {
              const file = resolve(dist, path.slice(1), 'index.html')
              const exists = await stat(file).then((entry) => entry.isFile(), () => false)
              if (exists) return response.writeHead(308, { Location: pathname + '/' + search }).end()
            }

            const html = await readFile(resolve(dist, '404.html'))
            response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(html)
          } catch (error) {
            next(error)
          }
        })
      }
    },
  }
}

export default defineConfig({
  base: normalizeBase(process.env.DOCS_BASE),
  appType: 'mpa',
  oxc: { jsx: { runtime: 'automatic' } },
  plugins: [
    {
      ...mdx({
        remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm],
        rehypePlugins: [collectMdxMetadata, [rehypeHighlight, { ignoreMissing: true }]],
      }),
      enforce: 'pre',
    },
    docsServer(),
  ],
})
