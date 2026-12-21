import {useEffect,useRef,useState} from 'react'
import {load,theme,defaults} from './lib'

window.showToast = msg => {
  const t = document.getElementById('verify-toast'); if(!t) return
  document.getElementById('verify-toast-msg').textContent = msg
  t.hidden = false; setTimeout(()=>t.hidden=true,3000)
}
const on=['bg-dark-primary-container','text-dark-on-primary-container','border-ice-accent/50']
const off=['bg-glass-surface/70','text-dark-on-surface-variant','border-glass-border/50']

export default function Site(){
  const ref = useRef(), [data,setData] = useState()
  useEffect(()=>{ load().then(setData).catch(()=>setData(defaults)) },[])
  useEffect(()=>{
    if(!data) return
    ref.current.innerHTML = data.html; theme(data)
    if(location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  },[data])
  const click = e => {
    const b = e.target.closest('.cert-filter'); if(!b) return
    ref.current.querySelectorAll('.cert-filter').forEach(x=>{
      x.classList.remove(...(x===b?off:on)); x.classList.add(...(x===b?on:off))
    })
    const f = b.dataset.filter
    ref.current.querySelectorAll('.cert-card').forEach(c=>c.hidden = f!=='all' && c.dataset.category!==f)
  }
  return <div ref={ref} onClick={click}/>
}
