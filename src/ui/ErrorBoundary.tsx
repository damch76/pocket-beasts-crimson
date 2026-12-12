import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/** Keep a render crash from leaving the player with a blank page. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Pocket Beasts crashed:', error, info.componentStack)
  }

  private reload = () => {
    this.setState({ error: null })
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="crash" role="alert">
        <h1>The cartridge glitched.</h1>
        <p>Your save is safe. Reload the game to keep playing.</p>
        <pre>{this.state.error.message}</pre>
        <button className="tool" onClick={this.reload}>
          Reload game
        </button>
      </main>
    )
  }
}
