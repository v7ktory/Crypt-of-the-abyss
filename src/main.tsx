import { mountDesktop } from './app/desktop'
import { createRoot } from 'react-dom/client'
import { patch, vault } from './app/session'
import { master } from './audio/mixer'
import './styles/style.css'
import './styles/anim.css'
import './styles/heroes.css'
import './styles/guardians.css'
import './styles/conditions.css'
import './styles/tavern.css'
import './styles/web.css'
import './styles/treasure.css'
import './styles/rest.css'
import './styles/crypt.css'
import './styles/discovery.css'
import './styles/combat.css'
async function bootstrap() {
  await vault.open()
  patch({ settings: vault.data.settings, slots: vault.data.slots })
  master(vault.data.settings.master)
  const { App } = await import('./app/App')
  const root = document.getElementById('root')!
  mountDesktop(root)
  // Reloading during the last IndexedDB transaction can discard a settings or gear change.
  const protectSave = (event: BeforeUnloadEvent) => event.preventDefault()
  vault.onWriting = (writing) => {
    root.toggleAttribute('data-saving', writing)
    if (writing) window.addEventListener('beforeunload', protectSave)
    else window.removeEventListener('beforeunload', protectSave)
  }
  createRoot(root).render(<App />)
}
void bootstrap()
