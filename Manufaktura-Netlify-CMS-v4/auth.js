import {login,logout,getUser,handleAuthCallback,acceptInvite,requestPasswordRecovery,updateUser} from '@netlify/identity'
const by=id=>document.getElementById(id)
const {account,email,password,submit,reset,leave,note,mail,pass}=Object.fromEntries(['account','email','password','submit','reset','leave','note','mail','pass'].map(k=>[k,by(k)]))
let mode,token
function view(next,msg){
 mode=next
 const choose=['invite','recovery'].includes(mode),locked=mode==='blocked'
 mail.hidden=email.disabled=choose||locked
 pass.hidden=password.disabled=mode==='reset'||locked
 password.value=''
 password.minLength=mode==='login'?1:10
 password.autocomplete=mode==='login'?'current-password':'new-password'
 submit.textContent={login:'Zaloguj się',invite:'Aktywuj konto',reset:'Wyślij link',recovery:'Zapisz hasło'}[mode]||''
 submit.hidden=locked;submit.disabled=false
 reset.hidden=mode!=='login';leave.hidden=!locked
 note.textContent=msg
}
async function enter(){
 const r=await fetch('/admin/config',{cache:'no-store'})
 if(r.ok)return location.replace('/admin?lang='+document.documentElement.lang)
 view('blocked',r.status===403?'Konto nie ma dostępu. Poproś właściciela o dodanie Twojego adresu e-mail.':'Nie udało się otworzyć panelu. Spróbuj ponownie.')
}
reset.onclick=()=>view('reset','Podaj adres e-mail, aby otrzymać link do zmiany hasła.')
leave.onclick=async()=>{await logout();location.replace('/access/')}
account.onsubmit=async e=>{
 e.preventDefault();submit.disabled=true
 const address=email.value.trim()
 try{
  if(mode==='reset'){await requestPasswordRecovery(address);return view('login','Jeśli konto istnieje, sprawdź pocztę.')}
  if(mode==='invite')await acceptInvite(token,password.value)
  else if(mode==='recovery')await updateUser({password:password.value})
  else await login(address,password.value)
  await enter()
 }catch{note.textContent=mode==='login'?'Sprawdź adres, hasło i potwierdzenie konta.':'Nie udało się wykonać operacji. Sprawdź dane lub poproś o nowy link.'}
 finally{submit.disabled=false}
}
async function init(){
 if(location.search==='?logout'){await logout();return location.replace('/access/')}
 const result=await handleAuthCallback()
 if(result)history.replaceState(null,'','/access/')
 if(result?.type==='invite'){token=result.token;return view('invite','Ustaw hasło do konta. Minimum 10 znaków.')}
 if(result?.type==='recovery')return view('recovery','Wybierz nowe hasło. Minimum 10 znaków.')
 if(await getUser())return enter()
 view('login','Zaloguj się, aby zarządzać zdjęciami.')
}
init().catch(()=>view('login','Sprawdź aktywację konta lub poproś o nowy link.'))
function updateLinks(){
 const lang=document.documentElement.lang
 for(const a of document.querySelectorAll('main>a'))a.href=lang==='pl'?'/':'/'+lang+'/'
}
window.addEventListener('uilanguage',updateLinks)
updateLinks()