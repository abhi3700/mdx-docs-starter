import { renderToString } from 'react-dom/server'
import { App } from './App.jsx'
import { findPage, navigationFor, site } from './catalog.js'

export { paths, searchIndex } from './catalog.js'

const escape = (value) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character])

export function renderDocument(template, path) {
  const page = findPage(path)
  const navigation = navigationFor(page)
  const title = page?.path === '/' ? site.name : `${page?.title ?? 'Page not found'} · ${site.name}`
  const description = page?.description || site.description
  const head = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    page ? '' : '<meta name="robots" content="noindex">',
  ].join('\n    ')
  const markup = renderToString(<App page={page} site={site} navigation={navigation} />)

  let clientPage = null
  if (page) {
    const { Content, text, ...metadata } = page
    clientPage = metadata
  }
  const data = JSON.stringify({ page: clientPage, site, navigation }).replaceAll('<', '\\u003c')

  return {
    found: Boolean(page),
    html: template
      .replace('<!--docs-head-->', () => head)
      .replace('<!--docs-content-->', () => markup)
      .replace('<!--docs-data-->', () => data),
  }
}
