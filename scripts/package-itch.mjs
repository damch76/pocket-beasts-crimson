import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Zip the production build for an itch.io HTML5 upload.
 *
 * `vite.config.ts` uses `base: './'`, so the same index.html works at a domain
 * root, in a subdirectory and inside itch.io's iframe. The archive is uploaded
 * as a single HTML game (see docs/phase8-release.md).
 */
const dist = resolve('dist')
if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('No dist/index.html. Run `npm run build` first.')
  process.exit(1)
}

const outDir = resolve('release')
const zipPath = resolve(outDir, 'pocket-beasts-crimson-web.zip')
mkdirSync(outDir, { recursive: true })
rmSync(zipPath, { force: true })

const result = spawnSync('zip', ['-r', '-q', zipPath, '.'], { cwd: dist, stdio: 'inherit' })
if (result.error) {
  console.error('Could not run `zip`. Install zip, or upload the dist/ folder with butler directly.')
  console.error(String(result.error))
  process.exit(1)
}
if (result.status !== 0) process.exit(result.status ?? 1)

const size = statSync(zipPath).size
console.log(`\nCreated ${zipPath}`)
console.log(`Archive size: ${(size / 1024).toFixed(1)} kB`)
console.log('\nUpload with butler:')
console.log('  butler push release/pocket-beasts-crimson-web.zip <user>/<game>:html5')
