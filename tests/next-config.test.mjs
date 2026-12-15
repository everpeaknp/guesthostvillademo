import assert from 'node:assert/strict'
import { isAbsolute } from 'node:path'
import { test } from 'node:test'
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants.js'
import nextConfig from '../next.config.mjs'

test('a production build cannot overwrite the running development server', () => {
  const previous = process.env.NEXT_DIST_DIR
  delete process.env.NEXT_DIST_DIR
  try {
    const development = nextConfig(PHASE_DEVELOPMENT_SERVER)
    const production = nextConfig(PHASE_PRODUCTION_BUILD)
    assert.notEqual(development.distDir, production.distDir)
    assert(isAbsolute(development.turbopack.root))
    assert.equal(development.turbopack.root, production.outputFileTracingRoot)
    assert.equal(production.output, 'export')

    process.env.NEXT_DIST_DIR = '.next-test'
    assert.equal(nextConfig(PHASE_PRODUCTION_BUILD).distDir, '.next-test')
  } finally {
    if (previous === undefined) delete process.env.NEXT_DIST_DIR
    else process.env.NEXT_DIST_DIR = previous
  }
})
