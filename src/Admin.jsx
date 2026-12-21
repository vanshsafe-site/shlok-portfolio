import {useEffect,useRef,useState} from 'react'
import {db,load,theme,defaults} from './lib'

export default function Admin(){
  const [session,setSession] = useState(), [msg,setMsg] = useState('')
  useEffect(()=>{
    if(!db) return
    db.auth.getSession().then(r=>setSession(r.data.session))
    const {data} = db.auth.onAuthStateChange((_,s)=>setSession(s))
    return ()=>data.subscription.unsubscribe()
  },[])
  if(!db) return <p className="p-8">Add your Supabase keys to .env, then restart the dev server.</p>
  if(session) return <Editor/>
  const login = async e => {
    e.preventDefault()
    const f = new FormData(e.target)
    const {error} = await db.auth.signInWithPassword({email:f.get('email'),password:f.get('password')})
    setMsg(error?.message || '')
  }
  return <form onSubmit={login} className="max-w-sm mx-auto mt-32 flex flex-col gap-3 p-6">
    <h1 className="text-headline-md">Admin sign in</h1>
    <input name="email" type="email" required placeholder="Email" className="bg-glass-surface rounded"/>
    <input name="password" type="password" required placeholder="Password" className="bg-glass-surface rounded"/>
    <button className="bg-dark-primary-container rounded p-2">Sign in</button>
    <p role="alert">{msg}</p>
  </form>
}

function Editor(){
  const page = useRef(), file = useRef()
  const [s,setS] = useState(), [sel,setSel] = useState(null), [msg,setMsg] = useState(''), [,redraw] = useState(0)
  const show = d => { page.current.innerHTML = d.html; setS(d); setSel(null); theme(d) }
  useEffect(()=>{ load().then(show).catch(e=>setMsg('Could not load: '+e.message)) },[])

  const pick = e => {
    e.preventDefault()
    const el = e.target
    setSel(el.closest('img') || el.closest('a,button') || el)
  }
  useEffect(()=>{
    if(!sel) return
    sel.style.outline = '2px dashed #FBBF24'
    return ()=>{ sel.style.outline=''; if(!sel.getAttribute('style')) sel.removeAttribute('style') }
  },[sel])

  const attr = (name,value) => { sel.setAttribute(name,value); redraw(n=>n+1) }
  const upload = async e => {
    const f = e.target.files[0]; e.target.value=''; if(!f) return
    setMsg('Uploading…')
    const path = `${Date.now()}-${f.name.replace(/[^\w.-]/g,'_')}`
    const {error} = await db.storage.from('media').upload(path,f)
    if(error) return setMsg('Upload failed: '+error.message)
    const u = db.storage.from('media').getPublicUrl(path).data.publicUrl
    if(sel.tagName==='IMG') attr('src',u); else attr('href',u)
    setMsg('Uploaded. Save to publish.')
  }
  const save = async () => {
    const copy = page.current.cloneNode(true)
    copy.querySelectorAll('[style*="dashed"]').forEach(n=>n.style.outline='')
    const {error} = await db.from('site').upsert({id:1,html:copy.innerHTML,title:s.title,bg:s.bg,accent:s.accent})
    setMsg(error ? 'Save failed: '+error.message : 'Saved')
  }
  const block = () => sel.closest('.cert-card, article, li, section') || sel
  const act = kind => {
    const b = block()
    if(kind==='copy') b.after(b.cloneNode(true))
    if(kind==='up') b.previousElementSibling?.before(b)
    if(kind==='delete'){ b.remove(); setSel(null) }
  }
  const set = (k,v) => { const n={...s,[k]:v}; setS(n); theme(n) }
  const B = p => <button {...p} className="px-3 py-1 rounded bg-glass-elevated border border-glass-border"/>
  const input = 'bg-navy-mid rounded text-sm py-1 w-64'
  const toast = sel?.getAttribute('onclick')

  return <>
    <div className="fixed bottom-0 inset-x-0 z-50 flex flex-wrap gap-2 items-center p-3 bg-glass-surface border-t border-ice-accent text-sm max-h-[40vh] overflow-auto">
      <B onClick={save} disabled={!s}>Save</B>
      <B onClick={()=>load().then(show)}>Discard changes</B>
      <B onClick={()=>show(defaults)}>Reset to original</B>
      {s && <>
        <input aria-label="Tab title" className={input} value={s.title} onChange={e=>set('title',e.target.value)}/>
        <label>Background <input type="color" value={s.bg} onChange={e=>set('bg',e.target.value)}/></label>
        <label>Accent <input type="color" value={s.accent} onChange={e=>set('accent',e.target.value)}/></label>
      </>}
      {sel && <>
        {sel.matches('img,a') && <B onClick={()=>file.current.click()}>{sel.tagName==='IMG'?'Replace image':'Upload file for link'}</B>}
        {sel.matches('img') && <input aria-label="Image description" className={input} placeholder="Image description" value={sel.getAttribute('alt')||''} onChange={e=>attr('alt',e.target.value)}/>}
        {sel.matches('a') && <input aria-label="Link address" className={input} value={sel.getAttribute('href')||''} onChange={e=>attr('href',e.target.value)}/>}
        {toast && <input aria-label="Popup code" className={input} value={toast} onChange={e=>attr('onclick',e.target.value)}/>}
        <B onClick={()=>act('copy')}>Duplicate block</B>
        <B onClick={()=>act('up')}>Move up</B>
        <B onClick={()=>act('delete')}>Delete block</B>
      </>}
      <B onClick={()=>db.auth.signOut()}>Sign out</B>
      <span role="status">{msg}</span>
      <input ref={file} type="file" accept={sel?.tagName==='IMG'?'image/*':undefined} hidden onChange={upload}/>
    </div>
    <div ref={page} contentEditable suppressContentEditableWarning onClickCapture={pick} className="pb-48"/>
  </>
}
