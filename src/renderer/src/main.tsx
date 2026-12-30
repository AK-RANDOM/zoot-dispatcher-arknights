import { restoreChallenges } from './features/daily-challenge/challengeDownloads'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import { InterfaceLanguage } from './app/interfaceLanguage'
import ViewportBadge from './app/ViewportBadge'
import { AppDialogProvider } from './app/AppDialogs'
import { browserApi } from './platform/browser/browserApi'
import './styles/styles.css'
import './features/dispatch/draft/DraftPage.css'
import './features/dispatch/garrison/GarrisonPage.css'
import './features/operators/OperatorsPage.css'
import './features/dispatch/standard/StandardPage.css'
import './styles/PresentationPreferences.css'
import './styles/RendererTheme.css'
import './styles/StrongholdTheme.css'
import './styles/CompactDispatch.css'
import './components/operators/OperatorCardSurfaces.css'
import './components/dispatch/ModeToolbar.css'
import './components/operators/MiniOperatorCard.css'

const rootElement = document.getElementById('root')!
if (__WEB_BUILD__) window.desktop ??= browserApi

if (!window.desktop) {
  rootElement.textContent = 'The Windows app could not start. Close it and try again.'
} else {
  const app = (
    <InterfaceLanguage>
      <AppDialogProvider>
        <App />
        {import.meta.env.DEV && <ViewportBadge />}
      </AppDialogProvider>
    </InterfaceLanguage>
  )
  rootElement.textContent = 'Loading ZOOT Squad Dispatcher…'
  void restoreChallenges()
    .catch(() => console.warn('Using bundled challenges.'))
    .finally(() => createRoot(rootElement).render(<StrictMode>{app}</StrictMode>))
}
