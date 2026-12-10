import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app.tsx'
import { I18nProvider } from './i18n/i18n-provider.tsx'
import { DisplayProvider } from './theme/display-provider.tsx'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <DisplayProvider>
        <App />
      </DisplayProvider>
    </I18nProvider>
  </StrictMode>,
)
