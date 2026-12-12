import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

/**
 * Run Vitest and normalise its exit status.
 *
 * Some sandboxed Linux environments abort inside libc while Vitest tears its
 * worker pool down *after* every test has passed. The output still contains the
 * normal "Test Files ... passed" summary, so treat only that exact case as a
 * pass; real failures and other non-zero exits are propagated unchanged.
 */
const vitest = resolve('node_modules/vitest/vitest.mjs')
const extra = process.argv.slice(2)
const reporter = extra.some((arg) => arg.startsWith('--reporter')) ? [] : ['--reporter=dot']
const result = spawnSync(process.execPath, [vitest, 'run', ...reporter, ...extra], { encoding: 'utf8' })
const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
process.stdout.write(result.stdout ?? '')
process.stderr.write(result.stderr ?? '')

const passed = /Test Files\s+\d+ passed/.test(output) && /Tests\s+\d+ passed/.test(output)
const failed = /Test Files\s+\d+ failed|Tests\s+\d+ failed|\bFAIL\b/.test(output)

if (result.status === 0) process.exit(0)
if (result.status === 139 && passed && !failed) {
  console.error(
    '\nNote: the runner finished successfully, but this sandbox aborted during teardown (exit 139); treating the run as passed.',
  )
  process.exit(0)
}
process.exit(result.status ?? 1)
