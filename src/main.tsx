import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource-variable/space-grotesk'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { watchForUpdates } from './lib/app-update'
import { Root } from './root'
import './styles/app.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

watchForUpdates()

createRoot(root).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
