import {useEffect,useRef,useState} from 'react'
import {db,load,theme,defaults,isPasswordRecoveryRedirect} from './lib'

export default function Admin(){
  const [session,setSession] = useState(), [msg,setMsg] = useState('')
  const [email,setEmail] = useState('')
  const [authMode,setAuthMode] = useState(() => isPasswordRecoveryRedirect() ? 'reset' : 'login')
  const [busy,setBusy] = useState(false)
  useEffect(()=>{
    if(!db) return
    db.auth.getSession().then(r=>setSession(r.data.session))
    const {data} = db.auth.onAuthStateChange((event,s)=>{
      setSession(s)
      if(event==='PASSWORD_RECOVERY') setAuthMode('reset')
    })
    return ()=>data.subscription.unsubscribe()
  },[])
  if(!db) return <p className="p-8">Add your Supabase keys to .env, then restart the dev server.</p>
  if(session && authMode!=='reset') return <Editor/>
  const login = async e => {
    e.preventDefault()
    const f = new FormData(e.target)
    setBusy(true)
    const {error} = await db.auth.signInWithPassword({email:f.get('email'),password:f.get('password')})
    setBusy(false)
    setMsg(error?.message || '')
  }
  const requestPasswordReset = async e => {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    const redirectTo = new URL('/admin',window.location.origin)
    redirectTo.searchParams.set('mode','reset-password')
    const {error} = await db.auth.resetPasswordForEmail(email,{redirectTo:redirectTo.toString()})
    setBusy(false)
    setMsg(error ? error.message : 'If an account exists for this email, a password reset link is on its way.')
  }
  const updatePassword = async e => {
    e.preventDefault()
    const f = new FormData(e.target)
    const password = f.get('password')
    if(password!==f.get('confirmPassword')) return setMsg('Passwords do not match.')
    setBusy(true)
    setMsg('')
    const {error} = await db.auth.updateUser({password})
    setBusy(false)
    if(error) return setMsg(error.message)
    const url = new URL(window.location.href)
    url.searchParams.delete('mode')
    url.searchParams.delete('type')
    url.hash = ''
    window.history.replaceState(null,'',url)
    setAuthMode('login')
    setMsg('Password updated.')
  }
  const formClass = 'max-w-sm mx-auto mt-32 flex flex-col gap-3 p-6'
  if(authMode==='reset') return <form onSubmit={updatePassword} className={formClass}>
    <h1 className="text-headline-md">Set a new password</h1>
    <input name="password" type="password" required minLength="6" placeholder="New password" className="bg-glass-surface rounded"/>
    <input name="confirmPassword" type="password" required minLength="6" placeholder="Confirm new password" className="bg-glass-surface rounded"/>
    <button disabled={busy} className="bg-dark-primary-container rounded p-2">{busy?'Updating…':'Update password'}</button>
    <p role="alert">{msg}</p>
  </form>
  if(authMode==='forgot') return <form onSubmit={requestPasswordReset} className={formClass}>
    <h1 className="text-headline-md">Reset your password</h1>
    <input name="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" className="bg-glass-surface rounded"/>
    <button disabled={busy} className="bg-dark-primary-container rounded p-2">{busy?'Sending…':'Send reset link'}</button>
    <button type="button" onClick={()=>{setAuthMode('login');setMsg('')}}>Back to sign in</button>
    <p role="status">{msg}</p>
  </form>
  return <form onSubmit={login} className="max-w-sm mx-auto mt-32 flex flex-col gap-3 p-6">
    <h1 className="text-headline-md">Admin sign in</h1>
    <input name="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" className="bg-glass-surface rounded"/>
    <input name="password" type="password" required placeholder="Password" className="bg-glass-surface rounded"/>
    <button disabled={busy} className="bg-dark-primary-container rounded p-2">{busy?'Signing in…':'Sign in'}</button>
    <button type="button" onClick={()=>{setAuthMode('forgot');setMsg('')}}>Forgot password?</button>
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
