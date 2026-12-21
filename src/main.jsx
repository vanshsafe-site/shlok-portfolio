import {createRoot} from 'react-dom/client'
import Site from './Site'
import Admin from './Admin'
import {isPasswordRecoveryRedirect} from './lib'
createRoot(document.getElementById('root')).render(location.pathname.startsWith('/admin') || isPasswordRecoveryRedirect() ? <Admin/> : <Site/>)
