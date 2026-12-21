import {createRoot} from 'react-dom/client'
import Site from './Site'
import Admin from './Admin'
createRoot(document.getElementById('root')).render(location.pathname.startsWith('/admin') ? <Admin/> : <Site/>)
