const tr=window.uiText
const el=id=>document.getElementById(id)
const drafts=new Map()
const picker=el('uiLang')
const route=()=>lang==='pl'?'/':'/'+lang+'/'
function links(){
 for(const a of document.querySelectorAll('main>a,.dash a')){
  const path=a.getAttribute('href')
  if(path.endsWith('/gallery/'))a.href=route()+'gallery/'
  else if(['/','/en/','/it/'].includes(path))a.href=route()
 }
 el('activeLang').textContent=tr('Język strony')+' · '+lang.toUpperCase()
}
function fileCount(){
 const count=el('pictures').files.length
 el('fileCount').textContent=count?tr('Wybrane zdjęcia')+' · '+count:''
}

async function api(path,method='GET',body){
 const res=await fetch(path,{method,body,headers:{'X-Gallery':'1'}})
 if(!res.ok)throw Error(res.status===409?'Ktoś zmienił stronę. Skopiuj niezapisany tekst i odśwież panel.':res.status===400?'Sprawdź wymagane pola, oba telefony i adres e-mail.':'Nie udało się zapisać. Sprawdź dostęp i połączenie.')
 return res.json()
}
async function refresh(){
 const all=await api('/photos')
 photoCount=all.length;summary();samplePhotos=all.slice(0,10);paintSample()
 el('items').replaceChildren();if(!all.length)el('items').textContent='Brak zdjęć w galerii.'
 for(const item of all){
  const row=document.createElement('article'),img=new Image(),del=document.createElement('button')
  img.src=item.url;img.loading='lazy';del.textContent='Usuń z galerii'
  del.onclick=async()=>{if(confirm(tr('Usunąć zdjęcie ze strony? Wpisy w mediach społecznościowych pozostaną.')))try{del.disabled=true;await api(item.url,'DELETE');row.remove();el('status').textContent='Usunięto zdjęcie z galerii.';await refresh().catch(()=>{el('status').textContent='Nie udało się odświeżyć galerii.'})}catch{del.disabled=false;alert(tr('Nie udało się usunąć zdjęcia.'))}}
  const i=all.indexOf(item),tools=document.createElement('div')
  tools.className='tools'
  for(const [text,step] of [['Wcześniej',-1],['Później',1]]){
   const b=document.createElement('button');b.textContent=text;b.disabled=!all[i+step]
   b.onclick=async()=>{
    const order=all.map(x=>x.url)
    ;[order[i],order[i+step]]=[order[i+step],order[i]]
    try{await commit({order});await refresh()}catch(e){alert(tr(e.message))}
   }
   tools.append(b)
  }
  tools.append(del);const caption=document.createElement('span');if(!item.original)caption.dataset.original='';caption.textContent=item.original?'Kosmos':item.caption;img.alt=item.caption||'';row.append(img,caption);if(role!=="upload")row.append(tools);el('items').append(row)
 }
}
const failed=()=>el('status').textContent='Błąd połączenia. Odśwież stronę.'
let role,canEdit
api('/admin/config').then(c=>{
 role=c.role
 canEdit=['admin','editor'].includes(role)
 for(const b of document.querySelectorAll('[data-tab]'))b.hidden=!({people:role==='admin',editor:canEdit,photos:true,layout:role!=='upload',versions:canEdit})[b.dataset.tab]
 document.querySelector('.tabs').hidden=false
 el('channels').hidden=!canEdit
 if(canEdit)
 for(const [name,title] of [['INSTAGRAM','Instagram'],['TIKTOK','TikTok']]){
  const label=document.createElement('label'),input=document.createElement('input')
  input.type='checkbox';input.name=name;input.disabled=!c.channels.includes(name)
  label.append(input,title);if(input.disabled)label.append(' · ','niepołączony');el('channels').append(label)
 }
 el('publish').disabled=false
 return initCMS()
}).catch(failed)
async function team(){
 const list=await api('/admin/staff')
 el('team').replaceChildren()
 for(const {email,role,id} of list){
  const row=document.createElement('div'),name=document.createElement('strong'),level=el('level').cloneNode(true),save=document.createElement('button'),remove=document.createElement('button')
  name.textContent=email;level.removeAttribute('id');level.setAttribute('aria-label',email);level.value=role
  save.textContent='Zapisz rolę';remove.textContent='Odbierz dostęp';remove.className='revoke'
  save.onclick=()=>access({action:'change',id,email,role:level.value})
  remove.onclick=()=>{if(confirm(tr('Odebrać dostęp?')+' '+email))access({action:'remove',id,email})}
  row.append(name,level,save,remove);el('team').append(row)
 }
}
async function access(body){
 const status=el('teamStatus')
 const controls=document.querySelectorAll('#people button,#people select,#people input')
 controls.forEach(x=>x.disabled=true)
 status.textContent='Wczytywanie…'
 try{
  const result=await api('/admin/staff','POST',JSON.stringify(body))
  if(body.action==='invite')el('staff').reset()
  status.textContent=body.action==='invite'?(result.sent?'Wysłano zaproszenie.':'Przyznano dostęp do istniejącego konta.'):(body.action==='remove'?'Odebrano dostęp.':'Zapisano.')
  await team().catch(failed)
 }catch{status.textContent='Nie udało się zmienić dostępu. Sprawdź adres, listę użytkowników i ustawienia Identity.'}
 finally{controls.forEach(x=>x.disabled=false)}
}
el('staff').onsubmit=e=>{
 e.preventDefault()
 access({action:'invite',email:el('address').value.trim(),role:el('level').value})
}
let urls=[]
el('pictures').onchange=()=>{
 fileCount()
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[];el('previews').replaceChildren()
 for(const f of el('pictures').files){const img=new Image();img.src=URL.createObjectURL(f);urls.push(img.src);el('previews').append(img)}
}
el('upload').onsubmit=async e=>{
 e.preventDefault()
 const form=e.target,files=[...el('pictures').files],selected=[...form.querySelectorAll('input[name]:checked')].map(i=>i.name),caption=el('caption').value
 const controls=[...form.elements].filter(i=>!i.disabled)
 controls.forEach(i=>i.disabled=true);el('status').replaceChildren()
 for(const file of files){
  const line=document.createElement('p');el('status').append(line);const report=(message,results=[])=>{line.translateReport=()=>{line.textContent=file.name+' · '+tr(message)+results.map(([c,ok])=>' · '+c+' '+tr(ok?'przekazano do publikacji':'błąd wysyłki')).join('')};line.translateReport()};report('Wysyłanie…');let sending=false
  try{
   const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height))
   canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale)
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
   let encoded;for(const quality of [.9,.78,.62]){encoded=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));if(encoded&&encoded.size<3900000)break}
   if(!encoded||encoded.size>=3900000)throw Error()
   const fd=new FormData();fd.set('photo',encoded,'photo.jpg');fd.set('caption',caption)
   selected.forEach(c=>fd.set(c,'1'))
   sending=true;report('Publikowanie…');const saved=await api('/admin/upload','POST',fd)
   report('W galerii',saved.social)
  }catch{report(sending?'Nie potwierdzono publikacji. Sprawdź galerię.':'Nie można odczytać zdjęcia. Wybierz JPEG, PNG lub WebP.')}
 }
 controls.forEach(i=>i.disabled=false);form.reset();el('pictures').onchange();await refresh().catch(()=>{el('status').append('Nie udało się odświeżyć galerii.')})
}

let current,historyRows=[],draft,lang=picker.value,dirty=false,photoCount=0,busy=false
const preview=el('preview');links()
const labels={
 'Strona główna':{heading:'Tytuł',accent:'Wyróżniona część tytułu',intro:'Wprowadzenie',primary:'Przycisk kontaktu',secondary:'Link do oferty'},
 'Pracownia':{about:'Nagłówek',story:'Opis pracowni',more:'Dodatkowe informacje',contactLink:'Link do kontaktu'},
 'Oferta i usługi':{offer:'Tytuł oferty',offerLead:'Wprowadzenie do oferty'},
 'Kontakt i godziny':{contact:'Nagłówek',lead:'Opis',call:'Telefon przycisku',phone:'Telefon dodatkowy',email:'E-mail',privacy:'Wskazówka',street:'Ulica i numer',town:'Kod i miejscowość',hours:'Godziny otwarcia'}
}
const date=v=>v.date?new Date(v.date).toLocaleString(document.documentElement.lang):'Wersja początkowa'
function summary(){
 el('summary').textContent=tr('Dodane zdjęcia')+' · '+photoCount+'   /   '+(current?.date?tr('Ostatnia zmiana')+' '+date(current):tr('Wersja początkowa'))
}
function mark(value){
 dirty=value
 el('changes').textContent=dirty?'Niezapisane zmiany':''
 el('savePage').disabled=!dirty||busy
}
window.addEventListener('beforeunload',event=>{if(dirty||drafts.size||layoutChanged()){event.preventDefault();event.returnValue=''}})
function tab(name){
 if(document.querySelector('[data-tab="'+name+'"]').hidden)return
 if(name==='people')team().catch(failed)
 for(const view of document.querySelectorAll('.view'))view.hidden=view.id!==name
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===name))
 el('status').replaceChildren()
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab))
function versions(){
 const box=el('history');box.replaceChildren()
 for(const v of [current,...historyRows]){
  const row=document.createElement('article')
  row.append((v===current?tr('Aktualna')+' · ':'')+v.label.split(' · ').map(tr).join(' · ')+(v.date?' · '+date(v):''))
  if(v!==current){
   const b=document.createElement('button');b.textContent='Przywróć'
   b.onclick=async()=>{
    if(!confirm(tr('Przywrócić tę wersję we wszystkich językach? Niezapisane zmiany zostaną odrzucone.')))return
    try{await commit({restore:v.id});drafts.clear();resetLayout();loadPage();await refresh()}catch(e){alert(tr(e.message))}
   }
   row.append(b)
  }
  box.append(row)
 }
}
async function commit(change){
 if(busy||!current)throw Error('Poczekaj na zakończenie zapisu.')
 busy=true;picker.disabled=true;mark(dirty)
 try{
  const next=await api('/admin/content','POST',JSON.stringify({base:current.id,...change}))
  historyRows=[current,...historyRows].slice(0,10)
  current=next;versions();summary()
 }finally{busy=false;picker.disabled=false;mark(dirty)}
}
function draw(){
 const edit=preview.contentWindow.siteEditor
 edit.apply(draft)
}
function buildFields(open=0){
 const box=el('fields');box.replaceChildren()
 function field(parent,name,obj,k,id){
  const label=document.createElement('label'),area=document.createElement('textarea')
  area.id='edit-'+id;area.value=obj[k];area.rows=obj[k].length>70?4:2;area.maxLength=k==='name'?130:1500
  area.oninput=()=>{obj[k]=area.value;mark(true);draw()}
  label.append(name,area);parent.append(label)
 }
 Object.entries(labels).forEach(([name,group],idx)=>{
  const details=document.createElement('details'),head=document.createElement('summary')
  head.textContent=name;details.open=idx===open;details.append(head);box.append(details)
  for(const [k,text] of Object.entries(group))field(details,text,draft.fields,k,k)
  if(idx!==2)return
  const add=document.createElement('button');add.textContent='Dodaj usługę'
  add.onclick=()=>{
   if(draft.services.length>=100)return alert(tr('Maksymalnie 100 usług.'))
   draft.services.push({name:'',description:'',cat:'ap'});mark(true);buildFields(2);draw()
   el('edit-service-'+(draft.services.length-1)+'-name').focus()
  }
  details.append(add)
  draft.services.forEach((s,i)=>{
   const group=document.createElement('fieldset'),cat=document.createElement('select'),remove=document.createElement('button')
   cat.setAttribute('aria-label','Kategoria usługi')
   cat.add(new Option('Aparaty','ap'));cat.add(new Option('Retencja i szyny','ret'));cat.value=s.cat
   cat.onchange=()=>{s.cat=cat.value;mark(true);draw()}
   group.append(cat)
   field(group,'Nazwa',s,'name','service-'+i+'-name')
   field(group,'Opis',s,'description','service-'+i+'-description')
   remove.textContent='Usuń usługę'
   remove.onclick=()=>{if(confirm(tr('Usunąć usługę z tej wersji językowej?'))){draft.services.splice(i,1);mark(true);buildFields(2);draw()}}
   group.append(remove);details.append(group)
  })
 })
}
function loadPage(){
 links();draft=null;mark(false);el('fields').textContent='Wczytywanie…'
 preview.onload=()=>{
  const doc=preview.contentDocument,editor=preview.contentWindow.siteEditor
  if(doc?.documentElement.lang!==lang&&editor)return
  if(!editor){el('fields').textContent='Nie można otworzyć podglądu.';return}
  draft=structuredClone(drafts.get(lang)||current[lang]||editor.defaults);mark(drafts.has(lang))
  const style=doc.createElement('style')
  style.textContent='[data-edit]{cursor:text;outline:1px dashed #00857299;outline-offset:3px}[data-edit]:hover{outline:2px solid #118a84}'
  doc.head.append(style)
  doc.addEventListener('click',event=>{
   const link=event.target.closest('a')
   if(link)event.preventDefault()
   if(link?.hreflang&&!busy){picker.value=link.hreflang;picker.onchange();return}
   const target=event.target.closest('[data-edit]')
   if(!target)return
   const area=el('edit-'+target.dataset.edit)
   area.closest('details').open=true;area.focus();area.scrollIntoView({block:'center'})
  },true)
  draw();buildFields()
 }
 preview.src=route()+'?preview'
}
el('savePage').onclick=async()=>{
 const snapshot=JSON.stringify(draft)
 try{
  await commit({lang,page:draft})
  drafts.delete(lang);mark(JSON.stringify(draft)!==snapshot)
  el('changes').replaceChildren(...(dirty?['Pozostały nowe zmiany']:['Opublikowano',' · '+lang.toUpperCase()]))
 }catch(e){alert(tr(e.message))}
}
async function initCMS(){
 const state=await api('/admin/content')
 current=state.current;historyRows=state.history
 versions();resetLayout();tab(canEdit?'editor':'photos');if(canEdit)loadPage();await refresh()
}

window.addEventListener('uilanguage',()=>{
 if(lang!==picker.value){
  if(dirty&&draft)drafts.set(lang,structuredClone(draft))
  lang=picker.value
  if(current&&canEdit)loadPage()
 }
 links();fileCount()
 if(current){summary();versions()}
 document.querySelectorAll('#status p').forEach(p=>p.translateReport?.())
})

const layoutDefault={desktop:3,mobile:2,format:'landscape',gap:16}
let screenMode='desktop',samplePhotos=[]
function selection(){
 return {desktop:+el('desktop').value,mobile:+el('mobile').value,format:el('format').value,gap:+el('gap').value}
}
function layoutChanged(){
 const settings=current?.gallery||layoutDefault
 return Object.entries(selection()).some(([k,v])=>v!==settings[k])
}
function paintSample(){
 const sample=el('sample'),cfg=selection(),count=cfg[screenMode]
 sample.replaceChildren()
 sample.style.setProperty('--count',count)
 sample.style.setProperty('--space',cfg.gap+'px')
 sample.dataset.mode=screenMode;sample.dataset.shape=cfg.format
 const slots=Math.max(count,Math.min(count*2,samplePhotos.length))
 el('sampleNote').hidden=slots<=samplePhotos.length
 for(let i=0;i<slots;i++){
  const tile=document.createElement('div')
  if(samplePhotos[i]){
   const img=new Image();img.src=samplePhotos[i].url;img.alt='';tile.append(img)
  }else tile.className='placeholder'
  sample.append(tile)
 }
 el('applyLayout').disabled=!current||!layoutChanged()
}
function resetLayout(){
 for(const [key,value] of Object.entries(current?.gallery||layoutDefault))el(key).value=value
 el('layoutMessage').textContent=''
 paintSample()
}
el('appearance').onchange=()=>{
 el('layoutMessage').textContent=layoutChanged()?'Niezapisane zmiany':''
 paintSample()
}
el('undoLayout').onclick=resetLayout
for(const button of document.querySelectorAll('[data-screen]'))button.onclick=()=>{
 screenMode=button.dataset.screen
 for(const item of document.querySelectorAll('[data-screen]'))item.setAttribute('aria-pressed',String(item===button))
 paintSample()
}
el('appearance').onsubmit=async e=>{
 e.preventDefault()
 if(!layoutChanged()||busy)return
 const gallery=selection()
 for(const control of el('appearance').elements)control.disabled=true
 try{
  await commit({gallery})
  el('layoutMessage').textContent='Opublikowano wygląd galerii.'
 }catch(err){el('layoutMessage').textContent=err.message}
 finally{for(const control of el('appearance').elements)control.disabled=false;paintSample()}
}
