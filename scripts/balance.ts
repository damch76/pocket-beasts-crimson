import { balanceTable, matchupTable, wildXpPacing } from '../src/game/balance'

// 13 is the gym-level checkpoint the balance test enforces as well.
const level = Number(process.argv[2] ?? 13)
const rows = balanceTable(Number.isFinite(level) ? level : 10)
console.table(rows)
const outliers = rows.filter((row) => row.hitsToKO > 6 || row.hitsToKO < 2)
if (outliers.length > 0) {
  console.log('\nNeutral outliers (under 2 or over 6 hits to KO):')
  console.table(outliers)
}

const matchups = matchupTable(Number.isFinite(level) ? level : 10)
console.log('\nWorst same-level matchup per species:')
console.table(matchups)
const hard = matchups.filter((row) => row.hitsToKO > 12 || row.immuneTargets.length > 0)
if (hard.length > 0) {
  console.log('\nHard matchups (over 12 hits, or an immune target):')
  console.table(hard)
}

console.log('\nRoute 1 wild XP pacing:')
console.table(wildXpPacing())
