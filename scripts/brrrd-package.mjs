// @brrrd/adapter packages the build inside `next build`, while that process still
// holds the memory it compiled with (about 2 GB for an app with 340 screens). The
// deploy server ran out of memory there, so the package step runs on its own:
//
// 1. next.config's adapterPath points here. During `next build`, onBuildComplete only
//    saves what the adapter needs to .next/brrrd-build-context.bin.
// 2. `pnpm run build` then runs `node scripts/brrrd-package.mjs`, which reads that file
//    in a fresh process and runs the real adapter. The package is the same as before.
//
// To go back, set adapterPath to "@brrrd/adapter" and drop step 2 from package.json.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deserialize, serialize } from 'node:v8'
import adapter from '@brrrd/adapter'

const contextFile = (projectDir) => join(projectDir, '.next/brrrd-build-context.bin')

// Functions cannot cross processes. next.config functions such as headers() are already
// resolved into the build's routes; anywhere else a function would be lost data.
function withoutConfigFunctions(value, path, copies) {
  if (typeof value === 'function') {
    if (path.startsWith('context.config.')) return undefined
    throw new Error(`[brrrd-package] ${path} is a function and cannot be saved.`)
  }
  if (value === null || typeof value !== 'object') return value
  if (copies.has(value)) return copies.get(value)
  const isArray = Array.isArray(value)
  if (!isArray && Object.getPrototypeOf(value) !== Object.prototype) return value
  const copy = isArray ? [] : {}
  copies.set(value, copy)
  for (const key of Object.keys(value)) copy[key] = withoutConfigFunctions(value[key], `${path}.${key}`, copies)
  return copy
}

export default {
  ...adapter,
  async onBuildComplete(context) {
    // A failed package step must not leave an older package behind.
    rmSync(join(context.projectDir, 'dist/brrrd'), { recursive: true, force: true })
    writeFileSync(contextFile(context.projectDir), serialize({
      context: withoutConfigFunctions(context, 'context', new Map()),
      // Next sets this only inside its own process; the adapter writes it to the manifest.
      deploymentId: process.env.NEXT_DEPLOYMENT_ID,
    }))
    console.log('[brrrd-package] Saved the build for the package step.')
  },
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = contextFile(resolve(import.meta.dirname, '..'))
  const { context, deploymentId } = deserialize(readFileSync(file))
  rmSync(file)
  if (deploymentId !== undefined) process.env.NEXT_DEPLOYMENT_ID = deploymentId
  await adapter.onBuildComplete(context)
}
