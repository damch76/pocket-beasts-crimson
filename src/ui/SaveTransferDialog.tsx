import { useEffect, useMemo, useRef, useState } from 'react'
import type { Game } from '../game/game'
import {
  decodeSaveCode,
  encodeSaveCode,
  exportFileName,
  summariseSave,
  type SaveDecodeResult,
} from '../game/transfer'
import type { SaveTransferMode } from '../game/types'
import { useGameSnapshot } from './GameCanvas'

export function SaveTransferDialog({ game }: { game: Game }) {
  const snap = useGameSnapshot(game)
  if (!snap.transfer) return null
  return <TransferDialog game={game} mode={snap.transfer} />
}

function TransferDialog({ game, mode }: { game: Game; mode: Exclude<SaveTransferMode, null> }) {
  const state = useMemo(() => (mode === 'export' ? game.saveTransferState() : null), [game, mode])
  const summary = useMemo(() => (state ? summariseSave(state) : null), [state])
  const code = useMemo(() => (state ? encodeSaveCode(state) : ''), [state])

  const [importText, setImportText] = useState('')
  const [parsed, setParsed] = useState<SaveDecodeResult | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const codeRef = useRef<HTMLTextAreaElement>(null)
  const importRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      game.closeSaveTransfer()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [game])

  useEffect(() => {
    const field = mode === 'export' ? codeRef.current : importRef.current
    field?.focus()
    if (mode === 'export') field?.select()
  }, [mode])

  const close = () => game.closeSaveTransfer()

  async function copyCode() {
    let ok = false
    try {
      await navigator.clipboard.writeText(code)
      ok = true
    } catch {
      /* Clipboard access can be denied outside a user gesture; fall back. */
    }
    if (!ok && codeRef.current) {
      codeRef.current.focus()
      codeRef.current.select()
      try {
        ok = document.execCommand('copy')
      } catch {
        ok = false
      }
    }
    setCopyState(ok ? 'copied' : 'failed')
  }

  function download() {
    if (!state) return
    const json = JSON.stringify({ version: state.version, player: state.player }, null, 2)
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = exportFileName(state)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function readFile(file: File | undefined) {
    if (!file) return
    setFileName(file.name)
    try {
      const text = await file.text()
      setImportText(text)
      setParsed(decodeSaveCode(text))
    } catch {
      setParsed({ ok: false, error: 'Could not read that file.' })
    }
  }

  function editImport(value: string) {
    setImportText(value)
    setParsed(null)
  }

  const preview = parsed?.ok ? summariseSave(parsed.state) : null

  return (
    <div
      className="save-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="save-dialog" role="dialog" aria-modal="true" aria-labelledby="save-dialog-title">
        <div className="save-head">
          <div>
            <h2 id="save-dialog-title" className="save-title">
              {mode === 'export' ? 'Export save' : 'Import save'}
            </h2>
            <p className="save-sub">
              {mode === 'export'
                ? 'Keep a copy of this journey, or move it to another browser.'
                : 'Continue a journey from a code or a backup file.'}
            </p>
          </div>
          <button type="button" className="save-x" onClick={close} aria-label="Close">
            ×
          </button>
        </div>

        {mode === 'export' && summary && (
          <div className="save-summary">
            <strong>{summary.name}</strong>
            <span>
              {summary.badges} badges · {summary.caught} caught · {summary.playtime} played
            </span>
          </div>
        )}

        {mode === 'export' ? (
          state ? (
            <>
              <label className="save-field">
                <span>Save code</span>
                <textarea
                  ref={codeRef}
                  className="save-code"
                  readOnly
                  rows={7}
                  value={code}
                  spellCheck={false}
                  onFocus={(event) => event.currentTarget.select()}
                />
              </label>
              <div className="save-actions">
                <button type="button" className="save-btn primary" onClick={copyCode}>
                  {copyState === 'copied' ? 'Copied!' : copyState === 'failed' ? 'Select & copy' : 'Copy code'}
                </button>
                <button type="button" className="save-btn" onClick={download}>
                  Download file
                </button>
                <button type="button" className="save-btn ghost" onClick={close}>
                  Close
                </button>
              </div>
              <p className="save-hint">
                Treat this code like a password: anyone who has it can load this journey. The code is{' '}
                {code.length.toLocaleString()} characters long.
              </p>
            </>
          ) : (
            <p className="save-error">There is no journey to export yet. Start a new game or import a save first.</p>
          )
        ) : (
          <>
            <label className="save-field">
              <span>Save code</span>
              <textarea
                ref={importRef}
                className="save-code"
                rows={7}
                value={importText}
                spellCheck={false}
                placeholder="PBC-SAVE-1:…"
                onChange={(event) => editImport(event.target.value)}
              />
            </label>

            <div className="save-file-row">
              <label className="save-btn file">
                Choose save file
                <input
                  type="file"
                  accept=".json,.txt,.pbc,application/json,text/plain"
                  onChange={(event) => {
                    void readFile(event.target.files?.[0])
                    event.target.value = ''
                  }}
                />
              </label>
              <span className="save-file-name">{fileName ?? 'No file chosen'}</span>
            </div>

            {parsed && !parsed.ok && <p className="save-error">{parsed.error}</p>}

            {preview && (
              <div className="save-preview">
                <div className="save-summary">
                  <strong>{preview.name}</strong>
                  <span>
                    {preview.badges} badges · {preview.party} in party · {preview.caught} caught · {preview.playtime}{' '}
                    played
                  </span>
                </div>
                <p className="save-warn">Importing replaces the current journey and its save file.</p>
              </div>
            )}

            <div className="save-actions">
              {parsed?.ok ? (
                <button type="button" className="save-btn primary" onClick={() => game.applyImportedSave(parsed.state)}>
                  Import &amp; load
                </button>
              ) : (
                <button
                  type="button"
                  className="save-btn primary"
                  disabled={!importText.trim()}
                  onClick={() => setParsed(decodeSaveCode(importText))}
                >
                  Check save
                </button>
              )}
              <button type="button" className="save-btn ghost" onClick={close}>
                Cancel
              </button>
            </div>
            <p className="save-hint">Codes and files are checked before anything is replaced.</p>
          </>
        )}
      </div>
    </div>
  )
}
