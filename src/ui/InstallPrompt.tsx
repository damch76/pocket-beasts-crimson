import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** The browser's install banner is opt-in; show a button when it is offered. */
export function InstallPrompt() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const offer = (event: Event) => {
      event.preventDefault()
      setPrompt(event as BeforeInstallPromptEvent)
    }
    const installed = () => setPrompt(null)
    window.addEventListener('beforeinstallprompt', offer)
    window.addEventListener('appinstalled', installed)
    return () => {
      window.removeEventListener('beforeinstallprompt', offer)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  if (!prompt) return null

  return (
    <button
      type="button"
      className="tool install"
      onClick={async () => {
        const event = prompt
        setPrompt(null)
        try {
          await event.prompt()
          await event.userChoice
        } catch {
          /* the prompt can be dismissed by the browser */
        }
      }}
    >
      Install app
    </button>
  )
}
