import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  FileText,
  List,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react'
import { mdxComponents } from './mdx-components.jsx'
import { tabIcons } from './navigation-icons.js'
import { withBase } from './urls.js'

const themeKey = 'docs-theme'

function SectionTabs({ tabs, active }) {
  const nav = useRef(null)

  useEffect(() => {
    const scroller = nav.current
    const current = scroller.querySelector('[aria-current="true"]')
    if (!current) return

    const { left, right } = current.getBoundingClientRect()
    const bounds = scroller.getBoundingClientRect()
    if (left < bounds.left) scroller.scrollLeft += left - bounds.left
    else if (right > bounds.right) scroller.scrollLeft += right - bounds.right
  }, [active])

  return (
    <nav className="docs-tabs" aria-label="Documentation sections" ref={nav}>
      <ul>
        {tabs.map(({ label, path, icon }) => {
          const Icon = tabIcons[icon]
          return (
            <li key={label}>
              <a href={withBase(path)} aria-current={label === active ? 'true' : undefined}>
                {Icon && <Icon aria-hidden="true" />}
                {label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function Navigation({ groups, page, open }) {
  return (
    <nav className="docs-nav" id="docs-navigation" aria-label="Documentation" data-open={open}>
      {groups.map(({ label, pages }, index) => (
        <div className="nav-group" key={`${label}-${index}`}>
          <p className="nav-label">{label}</p>
          <ul>
            {pages.map(({ path, title }) => (
              <li key={path}>
                <a href={withBase(path)} aria-current={path === page?.path ? 'page' : undefined}>
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function ThemeButton() {
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(themeKey)
      if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved
    } catch {
      // Use the system preference when browser storage is unavailable.
    }
  }, [])

  function toggleTheme() {
    const { dataset } = document.documentElement
    const isDark = dataset.theme
      ? dataset.theme === 'dark'
      : window.matchMedia('(prefers-color-scheme: dark)').matches
    dataset.theme = isDark ? 'light' : 'dark'
    try {
      window.localStorage.setItem(themeKey, dataset.theme)
    } catch {
      // The toggle still works for the current page.
    }
  }

  return (
    <button className="icon-button theme-button" type="button" aria-label="Toggle color theme" onClick={toggleTheme}>
      <Moon className="theme-moon" aria-hidden="true" />
      <Sun className="theme-sun" aria-hidden="true" />
    </button>
  )
}

function findPages(index, query) {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return index.slice(0, 6)

  return index
    .map((entry) => {
      const title = entry.title.toLocaleLowerCase()
      const description = entry.description.toLocaleLowerCase()
      const text = entry.text.toLocaleLowerCase()
      const score = words.reduce((total, word) => {
        if (title.includes(word)) return total + 8
        if (description.includes(word)) return total + 3
        if (text.includes(word)) return total + 1
        return Number.NEGATIVE_INFINITY
      }, 0)
      return { entry, score }
    })
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 12)
    .map(({ entry }) => entry)
}

function DocsSearch() {
  const [index, setIndex] = useState(null)
  const [searchError, setSearchError] = useState(false)
  const [query, setQuery] = useState('')
  const dialog = useRef(null)
  const input = useRef(null)
  const indexRequest = useRef(null)
  const results = index ? findPages(index, query) : []

  function loadIndex() {
    if (indexRequest.current) return

    setSearchError(false)
    indexRequest.current = fetch(withBase('/search-index.json'))
      .then((response) => {
        if (!response.ok) throw new Error('Search index request failed')
        return response.json()
      })
      .then((entries) => {
        if (!Array.isArray(entries)) throw new Error('Invalid search index')
        setIndex(entries)
      })
      .catch(() => {
        indexRequest.current = null
        setSearchError(true)
      })
  }

  function openSearch() {
    loadIndex()
    if (!dialog.current.open) dialog.current.showModal()
    input.current.focus()
  }

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openSearch()
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  function moveFocus(event) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

    const options = Array.from(dialog.current.querySelectorAll('.search-result'))
    if (!options.length) return

    event.preventDefault()
    const focusable = [input.current, ...options]
    const current = focusable.indexOf(document.activeElement)
    const direction = event.key === 'ArrowDown' ? 1 : -1
    const next = current === -1
      ? (direction > 0 ? 0 : focusable.length - 1)
      : (current + direction + focusable.length) % focusable.length
    focusable[next].focus()
  }

  return (
    <>
      <button
        className="search-trigger"
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+k Meta+k"
        aria-label="Search documentation"
        onClick={openSearch}
      >
        <Search aria-hidden="true" />
        <span>Search documentation</span>
        <kbd aria-hidden="true">Ctrl K</kbd>
      </button>
      <dialog
        className="search-dialog"
        aria-label="Search documentation"
        ref={dialog}
        onClose={() => setQuery('')}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close()
        }}
        onKeyDown={moveFocus}
      >
        <div className="search-panel">
          <div className="search-field">
            <Search aria-hidden="true" />
            <input
              ref={input}
              type="search"
              aria-label="Search pages"
              placeholder="Search pages…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && results.length) window.location.assign(withBase(results[0].path))
              }}
            />
            <button className="icon-button" type="button" aria-label="Close search" onClick={() => dialog.current.close()}>
              <X aria-hidden="true" />
            </button>
          </div>
          {searchError && (
            <p className="search-empty" role="status">
              Search couldn’t load. <button type="button" onClick={loadIndex}>Retry</button>
            </p>
          )}
          {!index && !searchError && <p className="search-empty" role="status">Loading pages…</p>}
          {results.length > 0 && (
            <ul className="search-results" aria-label="Matching pages">
              {results.map(({ path, title, description }) => (
                <li key={path}>
                  <a className="search-result" href={withBase(path)}>
                    <FileText aria-hidden="true" />
                    <span>
                      <strong>{title}</strong>
                      <span>{description}</span>
                    </span>
                    <ArrowRight aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {index && results.length === 0 && (
            <p className="search-empty" role="status">No pages match your search.</p>
          )}
          <div className="search-help">
            <span><kbd>↑</kbd> <kbd>↓</kbd> Move</span>
            <span><kbd>Esc</kbd> Close</span>
          </div>
        </div>
      </dialog>
    </>
  )
}

function PageLinks({ previous, next }) {
  if (!previous && !next) return null

  return (
    <nav className="page-links" aria-label="Page navigation">
      {previous && (
        <a className="page-link page-link-previous" href={withBase(previous.path)} rel="prev">
          <ArrowLeft aria-hidden="true" />
          <span><small>Previous</small>{previous.title}</span>
        </a>
      )}
      {next && (
        <a className="page-link page-link-next" href={withBase(next.path)} rel="next">
          <span><small>Next</small>{next.title}</span>
          <ArrowRight aria-hidden="true" />
        </a>
      )}
    </nav>
  )
}

function OutlineLinks({ headings }) {
  return (
    <ul className="outline-links">
      {headings.map(({ depth, id, text }) => (
        <li key={id} data-depth={depth}><a href={`#${encodeURIComponent(id)}`}>{text}</a></li>
      ))}
    </ul>
  )
}

function PageOutline({ headings, compact = false }) {
  if (!headings?.length) return null

  if (compact) {
    return (
      <details className="compact-outline">
        <summary><List aria-hidden="true" /> On this page <ChevronDown aria-hidden="true" /></summary>
        <nav aria-label="On this page"><OutlineLinks headings={headings} /></nav>
      </details>
    )
  }

  return (
    <nav className="page-outline" aria-label="On this page">
      <p><List aria-hidden="true" /> On this page</p>
      <OutlineLinks headings={headings} />
    </nav>
  )
}

function Article({ page }) {
  if (!page) {
    return (
      <div className="docs-article">
        <header className="article-header">
          <p className="article-group">404</p>
          <h1>Page not found</h1>
          <p className="article-description">Open a page from the navigation or return to the docs home.</p>
        </header>
        <a className="home-link" href={withBase('/')}><ArrowLeft aria-hidden="true" /> Docs home</a>
      </div>
    )
  }

  const { Content, group, eyebrow, title, description, headings, previous, next } = page
  const label = eyebrow || group
  return (
    <article className="docs-article">
      <header className="article-header">
        {label && <p className="article-group">{label}</p>}
        <h1>{title}</h1>
        {description && <p className="article-description">{description}</p>}
      </header>
      <PageOutline headings={headings} compact />
      <div className="mdx-content">
        <Content components={mdxComponents} />
      </div>
      <PageLinks previous={previous} next={next} />
    </article>
  )
}

export function App({ page, site, navigation }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { tabs, groups } = navigation

  return (
    <div className="docs-shell" data-layout={site.layout}>
      <a className="skip-link" href="#main-content">Skip to content <ArrowDown aria-hidden="true" /></a>
      <header className="site-header">
        <div className="header-inner">
          <a className="site-brand" href={withBase('/')}>
            <span className="brand-mark"><BookOpen aria-hidden="true" /></span>
            <span>{site.name}</span>
          </a>
          <DocsSearch />
          <div className="header-actions">
            <ThemeButton />
            <button
              className="icon-button mobile-nav-toggle"
              type="button"
              aria-controls="docs-navigation"
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
            >
              {mobileNavOpen ? <X aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
            </button>
          </div>
        </div>
        {tabs.length > 0 && <SectionTabs tabs={tabs} active={page?.tab} />}
      </header>
      <div className="docs-layout">
        <Navigation groups={groups} page={page} open={mobileNavOpen} />
        <main className="docs-main" id="main-content" tabIndex={-1}>
          <Article page={page} />
          <PageOutline headings={page?.headings} />
        </main>
      </div>
    </div>
  )
}
