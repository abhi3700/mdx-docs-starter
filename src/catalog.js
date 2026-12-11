import siteConfig from '../docs.json'

const content = import.meta.glob('../content/**/*.mdx', { eager: true })
const pageName = /^[a-z0-9][a-z0-9_-]*(?:\/[a-z0-9][a-z0-9_-]*)*$/

function routeFor(name) {
  if (typeof name !== 'string' || !pageName.test(name)) throw new Error(`Invalid document path "${name}". Use lowercase slugs.`)
  if (name === 'index') return '/'
  if (name.endsWith('/index')) return `/${name.slice(0, -'index'.length)}`
  return `/${name}/`
}

const pages = new Map()
for (const [moduleKey, document] of Object.entries(content)) {
  const name = moduleKey.slice('../content/'.length, -'.mdx'.length)
  const path = routeFor(name)
  const { title, description = '', eyebrow } = document.frontmatter ?? {}
  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string') {
    throw new Error(`content/${name}.mdx needs a frontmatter title and an optional text description.`)
  }
  if (pages.has(path)) throw new Error(`Multiple MDX files resolve to "${path}".`)

  pages.set(path, {
    path,
    moduleKey,
    title,
    description,
    eyebrow: typeof eyebrow === 'string' ? eyebrow : undefined,
    headings: document.documentMetadata.headings,
    text: document.documentMetadata.text,
    Content: document.default,
    group: null,
    previous: null,
    next: null,
  })
}

if (!pages.has('/')) throw new Error('Add content/index.mdx for the docs home page.')

export const site = { name: siteConfig.name, description: siteConfig.description ?? '' }
if (typeof site.name !== 'string' || !site.name.trim() || typeof site.description !== 'string') {
  throw new Error('Set a site name and optional text description in docs.json.')
}
if (!Array.isArray(siteConfig.navigation?.groups)) {
  throw new Error('Set navigation.groups in docs.json.')
}

export const navigation = siteConfig.navigation.groups.map(({ group, pages: entries }) => {
  if (typeof group !== 'string' || !group.trim() || !Array.isArray(entries)) {
    throw new Error('Each navigation group in docs.json needs a label and a pages array.')
  }

  const links = entries.map((entry) => {
    const path = routeFor(entry)
    const page = pages.get(path)
    if (!page) throw new Error(`docs.json references missing document "${entry}".`)
    if (page.group !== null) throw new Error(`docs.json lists document "${entry}" more than once.`)
    page.group = group
    return { path, title: page.title }
  })
  return { label: group, pages: links }
})

const orderedPages = navigation.flatMap((group) => group.pages)
for (const [index, { path }] of orderedPages.entries()) {
  const page = pages.get(path)
  page.previous = orderedPages[index - 1] ?? null
  page.next = orderedPages[index + 1] ?? null
}

export const paths = [...new Set([...orderedPages.map(({ path }) => path), ...pages.keys()])]
export const searchIndex = paths.map((path) => {
  const { title, description, text } = pages.get(path)
  return { path, title, description, text }
})

export function findPage(path) {
  const route = path === '/index.html' ? '/' : path.replace(/\/+$/, '') + '/'
  return pages.get(route) ?? null
}
