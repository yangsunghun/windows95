import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app.tsx'
import { I18nProvider } from './i18n/i18n-provider.tsx'
import { FsProvider } from './fs/fs-provider.tsx'
import { applyMouseSettingsToDocument, loadMouseSettings } from './lib/mouse-settings.ts'
import { DisplayProvider } from './theme/display-provider.tsx'
import './index.css'

applyMouseSettingsToDocument(loadMouseSettings())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <FsProvider>
        <DisplayProvider>
          <App />
        </DisplayProvider>
      </FsProvider>
    </I18nProvider>
  </StrictMode>,
)
