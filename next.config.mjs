import { fileURLToPath } from 'node:url'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

/** Keep development files separate from builds so a build cannot break refresh/HMR. */
export default function nextConfig(phase) {
  return {
    output: 'export',
    distDir: process.env.NEXT_DIST_DIR || (phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'),
    outputFileTracingRoot: projectRoot,
    turbopack: { root: projectRoot },
    trailingSlash: false,
    images: { unoptimized: true },
  }
}
