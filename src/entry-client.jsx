import { hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import './styles.css'
import { App } from './App.jsx'

const data = JSON.parse(document.getElementById('docs-data').textContent)
const content = import.meta.glob('../content/**/*.mdx')

if (data.page) {
  const { default: Content } = await content[data.page.moduleKey]()
  data.page.Content = Content
}

hydrateRoot(document.getElementById('root'), <App {...data} />)
