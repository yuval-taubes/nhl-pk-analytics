import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './base.css'
import App from './lab/Shell'
import './lab/lab.css'
import './lab/explorer.css'
import './lab/scouting.css'
import './lab/tools.css'
import './lab/history.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
