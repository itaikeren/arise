import { useState } from 'react'
import { App } from './app'
import { DesktopGate } from './components/desktop-gate'
import { allowDesktopForSession, shouldShowDesktopGate } from './lib/device'

export function Root() {
  const [gated, setGated] = useState(shouldShowDesktopGate)
  if (gated) {
    return (
      <DesktopGate
        onContinue={() => {
          allowDesktopForSession()
          setGated(false)
        }}
      />
    )
  }
  return <App />
}
