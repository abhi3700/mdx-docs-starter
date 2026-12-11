export function normalizeBase(base = '/') {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*$/.test(base)) {
    throw new Error('DOCS_BASE must be an absolute URL path, such as / or /docs/.')
  }
  return base.endsWith('/') ? base : `${base}/`
}
