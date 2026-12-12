import { createRoot } from 'react-dom/client'
import App from './App'
import { ErrorBoundary } from './ui/ErrorBoundary'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
)

// The development server deliberately runs without a service worker so changes
// are never served from a stale cache. Production builds are installable and
// work offline after the first visit.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const worker = new URL('sw.js', document.baseURI).toString()
    navigator.serviceWorker.register(worker).catch(() => {
      /* offline support is optional; the game still runs without it */
    })
  })
}
