import {useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowUpRight,Check,CheckCircle2,Eye,EyeOff,FileText,FolderOpen,KeyRound,Loader2,LockKeyhole,ShieldCheck,Trash2,X,Sparkles} from 'lucide-react';
import {request,type User,type SavedSummary} from './api';

export function AuthScreen({initialMode,onSuccess,onGuest,ready}:{initialMode:'login'|'register';onSuccess:(u:User)=>void;onGuest:()=>void;ready:boolean|null}){
 const [mode,setMode]=useState(initialMode),[name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const isRegister=mode==='register';
 async function submit(e:React.FormEvent){e.preventDefault();setError('');setBusy(true);try{const r=await request<{user:User}>('/auth/'+mode,'POST',isRegister?{name,email,password}:{email,password});onSuccess(r.user);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return <main className="auth-shell" id="main-content">
  <section className="auth-story"><div className="auth-logo"><div className="brand-mark"><Check size={22}/></div><span>brief<span>ready</span></span></div>
    <div className="auth-graphic" aria-hidden="true"><div className="orbit one"/><div className="orbit two"/><div className="orbit three"/><div className="orbit-center"><FileText size={48}/></div><div className="orbit-icon a"><CheckCircle2 size={24}/></div><div className="orbit-icon b"><ShieldCheck size={25}/></div><div className="orbit-icon c"><Sparkles size={25}/></div></div>
    <h1>Make every requirement<br/>count.</h1><p>Turn client requests into clear, evidence-grounded project briefs. Review decisions and keep your work in one private workspace.</p>
    <div className="auth-benefits"><span><CheckCircle2 size={17}/> Evidence-backed review</span><span><LockKeyhole size={17}/> Private saved briefs</span></div>
  </section>
  <section className="auth-form-wrap"><div className="auth-form panel">
    <div className="auth-kicker"><KeyRound size={19}/> {isRegister?'Create an account':'Your workspace'}</div>
    <h2>{isRegister?'Get started':'Welcome back'}</h2><p>{isRegister?'Create your BriefReady account to save and revisit your work.':'Sign in to access your saved project briefs.'}</p>
    {ready===false&&<div className="engine-notice warning" role="status"><ShieldCheck size={17}/><span>Account storage is not connected. Guest review remains available.</span></div>}
    <form onSubmit={submit} className="auth-fields">
      {isRegister&&<div><label htmlFor="name">Full name</label><input id="name" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></div>}
      <div><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
      <div><label htmlFor="password">Password</label><div className="password-wrap"><input id="password" type={visible?'text':'password'} autoComplete={isRegister?'new-password':'current-password'} required minLength={isRegister?10:1} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder={isRegister?'At least 10 characters':'Enter your password'} aria-describedby={isRegister?'password-help':undefined}/><button type="button" className="icon-button" onClick={()=>setVisible(v=>!v)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>{isRegister&&<p className="field-help" id="password-help">Use at least 10 characters. A unique passphrase is recommended.</p>}</div>
      {error&&<div className="auth-error" role="alert">{error}</div>}
      <button className="button primary full" disabled={busy||ready===false}>{busy?<Loader2 size={18} className="spin"/>:null}{busy?'Please wait…':isRegister?'Create account':'Sign in'} {!busy&&<ArrowRight size={18}/>}</button>
    </form>
    <p className="account-switch">{isRegister?'Already have an account?':'New to BriefReady?'} <button className="text-button" disabled={busy} onClick={()=>{setMode(isRegister?'login':'register');setError('');setPassword('');}}>{isRegister?'Sign in':'Create one'}</button></p>
    <div className="auth-divider"><span>or</span></div><button className="button outline full" disabled={busy} onClick={onGuest}>Continue as guest <ArrowUpRight size={16}/></button><p className="field-help guest-note">You can analyze and export without an account. Sign in to save briefs to your workspace.</p>
  </div><p className="auth-footer"><ShieldCheck size={15}/> Your password is never stored in plain text.</p></section>
 </main>;
}
export function SavedLibrary({onClose,onOpen,onDeleted}:{onClose:()=>void;onOpen:(id:string)=>Promise<boolean>;onDeleted:(id:string)=>void}){
 const ref=useRef<HTMLDialogElement>(null);const [items,setItems]=useState<SavedSummary[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{ref.current?.showModal();let active=true;request<{briefs:SavedSummary[]}>('/briefs').then(r=>{if(active)setItems(r.briefs);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
 async function remove(id:string){if(!window.confirm('Permanently delete this saved brief?'))return;setBusy(true);setError('');try{await request('/briefs/'+id,'DELETE');setItems(xs=>xs.filter(x=>x.id!==id));onDeleted(id);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return <dialog ref={ref} className="panel saved-dialog" onCancel={onClose} aria-labelledby="saved-title"><div className="section-title"><div><h2 id="saved-title">My saved briefs</h2><p>Only briefs belonging to your account appear here.</p></div><button className="icon-button" onClick={onClose} aria-label="Close saved briefs"><X size={22}/></button></div>
 {loading?<div className="empty"><Loader2 className="spin" size={25}/> Loading briefs…</div>:error?<div role="alert" className="auth-error">{error}</div>:!items.length?<div className="empty"><FolderOpen size={32}/><strong>No saved briefs yet</strong><p>Analyze a request and choose Save to workspace.</p></div>:<div className="saved-list">{items.map(x=><article className="saved-item" key={x.id}><div className="icon-tile"><FileText size={19}/></div><div className="saved-info"><strong>{x.title}</strong><span>{x.domain} · Revision {x.revision} · {new Date(x.updatedAt).toLocaleDateString()}</span></div><button className="button outline small" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{if(await onOpen(x.id))onClose();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}>Open <ArrowRight size={14}/></button><button className="icon-button danger" aria-label={'Delete '+x.title} disabled={busy} onClick={()=>remove(x.id)}><Trash2 size={17}/></button></article>)}</div>}
 </dialog>;
}
