import siteConfig from '../docs.json'
import { tabIcons } from './navigation-icons.js'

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
    tab: null,
    previous: null,
    next: null,
  })
}

if (!pages.has('/')) throw new Error('Add content/index.mdx for the docs home page.')

const { layout = 'sidebar', navigation: navigationConfig } = siteConfig
export const site = { name: siteConfig.name, description: siteConfig.description ?? '', layout }
if (typeof site.name !== 'string' || !site.name.trim() || typeof site.description !== 'string') {
  throw new Error('Set a site name and optional text description in docs.json.')
}
if (layout !== 'sidebar' && layout !== 'tabs') {
  throw new Error('Set layout to "sidebar" or "tabs" in docs.json.')
}

function readGroups(groups, tab = null) {
  if (!Array.isArray(groups)) {
    throw new Error(tab ? `Set groups for tab "${tab}" in docs.json.` : 'Set navigation.groups in docs.json.')
  }

  return groups.map((config) => {
    const { group, pages: entries } = config ?? {}
    if (typeof group !== 'string' || !group.trim() || !Array.isArray(entries)) {
      throw new Error('Each navigation group in docs.json needs a label and a pages array.')
    }

    const links = entries.map((entry) => {
      const path = routeFor(entry)
      const page = pages.get(path)
      if (!page) throw new Error(`docs.json references missing document "${entry}".`)
      if (page.group !== null) throw new Error(`docs.json lists document "${entry}" more than once.`)
      page.group = group
      page.tab = tab
      return { path, title: page.title }
    })
    return { label: group, pages: links }
  })
}

function readTabs(tabs) {
  if (!Array.isArray(tabs) || !tabs.length) {
    throw new Error('Set at least one tab in navigation.tabs in docs.json.')
  }

  const labels = new Set()
  return tabs.map((config) => {
    const { tab, icon, groups } = config ?? {}
    if (typeof tab !== 'string' || !tab.trim()) {
      throw new Error('Each navigation tab in docs.json needs a label in its "tab" field.')
    }
    const label = tab.trim()
    if (labels.has(label)) throw new Error(`docs.json lists tab "${label}" more than once.`)
    labels.add(label)

    if (icon !== undefined && (typeof icon !== 'string' || !Object.hasOwn(tabIcons, icon))) {
      throw new Error(`Tab "${label}" needs one of these icons: ${Object.keys(tabIcons).join(', ')}.`)
    }

    const tabGroups = readGroups(groups, label)
    const firstPage = tabGroups.find((group) => group.pages.length)?.pages[0]
    if (!firstPage) throw new Error(`Tab "${label}" needs at least one page in docs.json.`)
    return { label, icon, path: firstPage.path, groups: tabGroups }
  })
}

function linkPages(groups) {
  const orderedPages = groups.flatMap((group) => group.pages)
  for (const [index, { path }] of orderedPages.entries()) {
    const page = pages.get(path)
    page.previous = orderedPages[index - 1] ?? null
    page.next = orderedPages[index + 1] ?? null
  }
  return orderedPages.map(({ path }) => path)
}

const useTabGroups = navigationConfig?.groups === undefined && navigationConfig?.tabs !== undefined
const tabs = layout === 'tabs' || useTabGroups ? readTabs(navigationConfig?.tabs) : []
const groups = layout === 'sidebar' && !useTabGroups ? readGroups(navigationConfig?.groups) : tabs.flatMap((tab) => tab.groups)
const tabLinks = layout === 'tabs' ? tabs.map(({ label, path, icon }) => ({ label, path, icon })) : []
const orderedPaths = layout === 'tabs' ? tabs.flatMap((tab) => linkPages(tab.groups)) : linkPages(groups)

export function navigationFor(page) {
  if (layout === 'sidebar') return { tabs: tabLinks, groups }
  const active = tabs.find(({ label }) => label === page?.tab)
  return { tabs: tabLinks, groups: (active ?? tabs[0]).groups }
}

export const paths = [...new Set([...orderedPaths, ...pages.keys()])]
export const searchIndex = paths.map((path) => {
  const { title, description, text } = pages.get(path)
  return { path, title, description, text }
})

export function findPage(path) {
  const route = path === '/index.html' ? '/' : path.replace(/\/+$/, '') + '/'
  return pages.get(route) ?? null
}
