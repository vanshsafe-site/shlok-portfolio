import {createClient} from '@supabase/supabase-js'
import fallback from './default.html?raw'
const {VITE_SUPABASE_URL:url, VITE_SUPABASE_ANON_KEY:key} = import.meta.env
export const db = url && key ? createClient(url,key) : null
export const defaults = {html:fallback, title:'Shlok Srivastava | AI & ML Portfolio', bg:'#060D1E', accent:'#60A5FA'}

export function isPasswordRecoveryRedirect(){
  const query = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.slice(1))
  return query.get('mode')==='reset-password' || query.get('type')==='recovery' || hash.get('type')==='recovery'
}

export async function load(){
  if(!db) return defaults
  const {data,error} = await db.from('site').select().eq('id',1).maybeSingle()
  if(error) throw error
  return data || defaults
}
export function theme({title,bg,accent}){
  document.title = title
  const c = window.tailwind?.config
  if(!c) return
  c.theme.extend.colors['navy-deep'] = bg
  c.theme.extend.colors['ice-accent'] = accent
  window.tailwind.config = {...c}
}
