import { createRoot } from 'react-dom/client'
import { patch, vault } from './app/session'
import { master } from './audio/mixer'
import './styles/style.css'
import './styles/anim.css'
import './styles/heroes.css'
import './styles/tavern.css'
import './styles/web.css'
import './styles/treasure.css'
import './styles/rest.css'
import './styles/crypt.css'
import './styles/combat.css'
async function bootstrap() {
  await vault.open()
  patch({ settings: vault.data.settings, slots: vault.data.slots })
  master(vault.data.settings.master)
  const { App } = await import('./app/App')
  createRoot(document.getElementById('root')!).render(<App />)
}
void bootstrap()
