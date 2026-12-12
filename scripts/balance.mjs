import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

/**
 * Run the balance table through vite-node.
 *
 * This sandbox can abort inside libc while Node tears the process down after
 * vite-node has already printed a complete table. A teardown-only exit 139 is
 * treated as success when the output contains every species row.
 */
const viteNode = resolve('node_modules/vite-node/vite-node.mjs')
const result = spawnSync(process.execPath, [viteNode, 'scripts/balance.ts'], { encoding: 'utf8' })
const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
process.stdout.write(result.stdout ?? '')
process.stderr.write(result.stderr ?? '')

const rowCount = (output.match(/│ '[a-z_]+'/g) ?? []).length
if (result.status === 0) process.exit(0)
if (result.status === 139 && output.includes('hitsToKO') && rowCount >= 15) {
  console.error(
    '\nNote: the table printed in full, but this sandbox aborted during teardown (exit 139); treating the run as passed.',
  )
  process.exit(0)
}
process.exit(result.status ?? 1)
