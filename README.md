# MDX Docs Starter

Write documentation in MDX and serve it with Vite. The sample site uses Fieldnote, a fictional workspace API.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Edit an MDX file to see the page update.

## Choose a layout

Set `layout` in [docs.json](docs.json) to `tabs` for top navigation with a separate sidebar for each tab, or `sidebar` for a shared sidebar. The sample uses `tabs`. Change `layout` to `sidebar` to show its groups in one sidebar in the same order. For a sidebar-only site, you can define `navigation.groups` directly. When `layout` is omitted, the site uses `sidebar`.

```json
{
  "$schema": "./docs.schema.json",
  "name": "Fieldnote",
  "layout": "tabs",
  "navigation": {
    "tabs": [
      {
        "tab": "Guides",
        "icon": "book-open",
        "groups": [{ "group": "Get started", "pages": ["index", "quickstart"] }]
      },
      {
        "tab": "API Reference",
        "icon": "code",
        "groups": [{ "group": "API reference", "pages": ["api/authentication", "api/list-projects"] }]
      }
    ]
  }
}
```

Give each tab a unique label and at least one page. Each tab opens its first listed page. Previous and next links stay within the current tab in the `tabs` layout and follow the full sidebar in the `sidebar` layout. The optional `icon` accepts `book-open`, `monitor`, `bot`, `credit-card`, `terminal`, or `code`.

## Add a page

Create `content/guides/setup.mdx` with a title and an optional description.

````mdx
---
title: Set up your workspace
description: Create a workspace and invite your team.
---

## Create a workspace

Open your dashboard and select **New workspace**.

<Note>Invite teammates after you create the workspace.</Note>
````

The page is available at `/guides/setup/`. Add `"guides/setup"` to a group's `pages` list in `docs.json` to include it in the sidebar and in the previous and next links. Pages outside the navigation are still available by URL and in search. The layout uses the frontmatter title as the H1. Start sections with H2 headings.

- Edit the site name, description, and navigation in `docs.json`.
- Use `content/index.mdx` for the home page. A folder's `index.mdx` maps to the folder URL.
- Link to pages with root-relative URLs such as `/guides/setup/`. Heading links use generated IDs such as `/guides/setup/#create-a-workspace`.
- Put static images and downloads in `public/`. For example, reference `public/images/setup.png` as `/images/setup.png`.
- Use `Card`, `CardGroup`, `Note`, `Tip`, `Warning`, `Steps`, and `Step` directly in MDX. Fenced code blocks support syntax highlighting and copying.

The starter uses a subset of Mintlify-style authoring conventions. For an existing project, bring over your MDX and adapt its navigation and any custom components. The API examples are authored in MDX. MDX can run JavaScript, so only build content you trust.

## Build and deploy

```sh
npm run build
npm run check
npm run preview
```

Build emits an HTML file for each route, a `404.html`, a search index, and bundled assets in `dist/`. The HTML contains the article and navigation. JavaScript enables the search, theme toggle, and copy buttons. The check verifies internal links, images, heading anchors, and search entries.

Publish `dist/` to a static host that serves directory indexes, such as Cloudflare Pages or GitHub Pages. Set the build command to `npm run build` and the output directory to `dist`. The site needs no Mintlify account or Node.js server in production.

For a deployment under a path such as `https://example.com/docs/`, set `DOCS_BASE=/docs/` in the build environment. Use the same value for local checks and previews.

```sh
DOCS_BASE=/docs/ npm run build
DOCS_BASE=/docs/ npm run check
DOCS_BASE=/docs/ npm run preview
```
