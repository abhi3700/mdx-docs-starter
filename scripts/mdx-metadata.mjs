import { valueToEstree } from 'estree-util-value-to-estree'
import GithubSlugger, { slug } from 'github-slugger'
import { visit } from 'unist-util-visit'

function nodeText(node) {
  return node.value ?? node.children?.map(nodeText).join('') ?? ''
}

export function collectMdxMetadata() {
  return (tree) => {
    const slugger = new GithubSlugger()
    const headings = []
    const text = []

    visit(tree, 'element', (node) => {
      if (!/^h[2-6]$/.test(node.tagName)) return

      const label = nodeText(node)
      const id = slugger.slug(slug(label) ? label : 'section')
      const depth = Number(node.tagName[1])
      node.properties.id = id
      if (depth <= 3) headings.push({ depth, id, text: label })
    })
    visit(tree, ['text', 'mdxJsxFlowElement', 'mdxJsxTextElement'], (node) => {
      if (node.type === 'text') {
        text.push(node.value)
        return
      }
      for (const attribute of node.attributes ?? []) {
        if (attribute.name === 'title' && typeof attribute.value === 'string') text.push(attribute.value)
      }
    })

    // MDX preserves ESTree exports supplied by rehype plugins.
    const metadata = { headings, text: text.join(' ').replace(/\s+/g, ' ').trim() }
    tree.children.unshift({
      type: 'mdxjsEsm',
      value: '',
      data: {
        estree: {
          type: 'Program',
          sourceType: 'module',
          body: [{
            type: 'ExportNamedDeclaration',
            specifiers: [],
            source: null,
            declaration: {
              type: 'VariableDeclaration',
              kind: 'const',
              declarations: [{
                type: 'VariableDeclarator',
                id: { type: 'Identifier', name: 'documentMetadata' },
                init: valueToEstree(metadata),
              }],
            },
          }],
        },
      },
    })
  }
}
