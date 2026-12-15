/** Serve media from public/, including URLs saved by the former backend. */
export function frontendMediaUrl(value) {
  if (typeof value !== 'string') return value
  const localPath = value.replace(/^(?:https?:)?\/\/[^/]+/i, '')
  return localPath.replace(/^\/media\/(?=(?:images|videos)\/)/, '/')
}
