const grid=document.querySelector('#grid'),box=document.querySelector('dialog')
const [originalTitle,empty,prevLabel,nextLabel]={
 pl:['Kosmos','Brak zdjęć w galerii.','Poprzednie','Następne'],
 en:['Cosmos','The gallery is empty.','Previous','Next'],
 it:['Cosmo','La galleria è vuota.','Precedente','Successiva']
}[document.documentElement.lang]
const form=box.querySelector('form'),large=box.querySelector('img'),description=box.querySelector('p')
const prev=document.createElement('button'),next=document.createElement('button'),position=document.createElement('span')
prev.type=next.type='button';prev.textContent=prevLabel;next.textContent=nextLabel
position.setAttribute('aria-live','polite');form.prepend(prev,position,next)
box.setAttribute('aria-label',grid.dataset.title)
let selected=0,photos=[],snapshot,loading=false,start
function caption(item){return item.original?originalTitle:item.caption||grid.dataset.title}
function display(index){
 if(!photos.length)return
 selected=(index+photos.length)%photos.length
 const item=photos[selected]
 large.src=item.url;large.alt=caption(item);description.textContent=caption(item)
 position.textContent=(selected+1)+' / '+photos.length
 prev.hidden=next.hidden=photos.length===1
 if(!box.open)box.showModal()
}
prev.onclick=()=>display(selected-1)
next.onclick=()=>display(selected+1)
box.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();display(selected+(e.key==='ArrowRight'?1:-1))}
})
large.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
large.addEventListener('touchend',e=>{
 if(!start)return
 const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
 if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))display(selected+(dx<0?1:-1))
 start=null
},{passive:true})
function photo(item,index){
 const b=document.createElement('button'),img=new Image(),label=document.createElement('span'),crop=document.createElement('div')
 img.src=item.url;img.alt='';img.loading='lazy';label.textContent=caption(item)
 crop.className='crop';crop.append(img);b.append(crop,label);grid.append(b)
 b.onclick=()=>display(index)
}
async function updateGallery(){
 if(loading||document.hidden||box.open)return
 loading=true
 try{
  const [response,settings]=await Promise.all([fetch('/photos',{cache:'no-store'}),fetch('/content',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)])
  if(settings){
   const cfg=settings.gallery||{}
   grid.style.setProperty('--desktop',cfg.desktop||3)
   grid.style.setProperty('--mobile',cfg.mobile||2)
   grid.style.setProperty('--space',(cfg.gap||16)+'px')
   grid.dataset.shape=cfg.format||'landscape'
  }
  if(!response.ok)throw Error()
  const list=await response.json()
  if(!Array.isArray(list))throw Error()
  const key=JSON.stringify(list)
  if(key===snapshot||box.open)return
  grid.replaceChildren()
  photos=list;photos.forEach(photo)
  if(!list.length)grid.append(empty)
  snapshot=key
 }catch{if(snapshot===undefined){grid.append(grid.dataset.error);snapshot=null}}
 finally{loading=false}
}
updateGallery()
setInterval(updateGallery,30000)
document.addEventListener('visibilitychange',updateGallery)
window.addEventListener('pageshow',updateGallery)
box.addEventListener('close',updateGallery)
