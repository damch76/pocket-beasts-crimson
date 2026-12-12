/** Shared display helpers for save data and profile screens. */

/** Playtime as H:MM, matching the Trainer Card. */
export function formatPlaytime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  return `${hours}:${String(minutes).padStart(2, '0')}`
}
