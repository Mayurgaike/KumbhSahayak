import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/yatra-one/400.css'
import '@fontsource/tiro-devanagari-marathi/400.css'
import '@fontsource/mukta/400.css'
import '@fontsource/mukta/600.css'
import '@fontsource/mukta/700.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
