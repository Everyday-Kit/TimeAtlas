import './styles/site.css'
import './styles/atlas.css'
import {initTheme} from './ui/theme'
import {mount} from './ui/application'
initTheme()
mount()
import {mountPwa} from './services/pwa'
if(import.meta.env.PROD)mountPwa()
