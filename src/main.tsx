import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Organizator from './Organizator'
import { czyWidokOrganizatora } from './widok'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {czyWidokOrganizatora(window.location.pathname) ? <Organizator /> : <App />}
  </StrictMode>,
)
