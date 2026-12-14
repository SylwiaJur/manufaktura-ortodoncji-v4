import {roles,normalize,members,invite,manage} from './members.mjs'
import originalPhoto from './original.mjs'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const channels=['INSTAGRAM','TIKTOK']
export async function handle(req,store,identity,env,panel,send=invite){
 const url=new URL(req.url),p=url.pathname.replace(/\/$/,'')
 const readState=()=>store.get('cms',{type:'json'})
 const read=['GET','HEAD'].includes(req.method)
 const image=/^\/photos\/\d{13}-[a-f0-9-]{36}\.jpg$/.test(p)
 if(p==='/content'&&read)return json((await readState())?.current||{})
 if(p==='/assets/hero.webp')return json(null,404)
 if(p==='/photos/original.webp'&&read)return await store.get('original-removed')?json(null,404):new Response(Buffer.from(originalPhoto,'base64'),{headers:{'Content-Type':'image/webp','Cache-Control':'no-store'}})
 if(p==='/photos'&&read){
  const {blobs}=await store.list({prefix:'photos/'})
  const list=[]
  for(let i=0;i<blobs.length;i+=12){
   const rows=await Promise.all(blobs.slice(i,i+12).map(async({key})=>{
    const record=await store.getMetadata(key)
    return record?{url:'/'+key,caption:record.metadata?.caption||''}:null
   }))
   list.push(...rows.filter(Boolean))
  }
  if(!(await store.get('original-removed')))list.push({url:'/photos/original.webp',caption:'',original:true})
  return json(ordered(list,await readState()))
 }
 if(image&&read){
  const data=await store.get(p.slice(1),{type:'arrayBuffer'})
  return data?new Response(data,{headers:{'Content-Type':'image/jpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}):json(null,404)
 }
 if(!read&&(req.headers.get('origin')!==url.origin||req.headers.get('x-gallery')!=='1'))return json(null,403)
 const user=await identity()
 const login=()=>new Response(null,{status:302,headers:{Location:'/access/'+(['it','en','pl'].includes(url.searchParams.get('lang'))?'?lang='+url.searchParams.get('lang'):''),'Cache-Control':'private, no-store'}})
 if(!user?.email)return p==='/admin'&&read?login():json(null,401)
 const admin=Boolean(env.GALLERY_OWNER_ID)&&user.id===env.GALLERY_OWNER_ID
 const record=admin?null:await store.get('members/'+user.id,{type:'json'})
 const role=admin?'admin':record?.id===user.id&&record.email===normalize(user.email)&&roles.includes(record.role)?record.role:null
 if(!role)return p==='/admin'&&read?login():json(null,403)
 const edit=admin||role==='editor'
 if(p==='/admin'&&read)return new Response(panel,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Frame-Options':'DENY'}})
 if(p==='/admin/content'&&read)return contentRoute(req,readState)
 if(p==='/admin/config'&&read)return json({role,channels:edit?channels.filter(c=>env[c+'_WEBHOOK']?.startsWith('https://')):[]})
 if(p==='/admin/staff'){
  if(!admin)return json(null,403)
  if(read)return json(await members(store))
  if(req.method==='POST')return manage(req,store,user,send,json)
  return json(null,405)
 }
 if(p==='/admin/content'){
  if(role==='upload')return json(null,403)
  return contentRoute(req,readState,v=>store.setJSON('cms',v),edit)
 }
 if(req.method==='DELETE'&&role==='upload')return json(null,403)
 if(p==='/photos/original.webp'&&req.method==='DELETE'){await store.set('original-removed','yes');return json(true)}
  if(image&&req.method==='DELETE'){await store.delete(p.slice(1));return json(true)}
  if(p==='/admin/upload'&&req.method==='POST'){
   if(Number(req.headers.get('content-length'))>4100000)return json(null,413)
   const f=await req.formData(),file=f.get('photo'),caption=String(f.get('caption')||'').trim()
   if(!edit&&channels.some(c=>f.has(c)))return json(null,403)
   if(!file?.size||file.size>3900000||file.type!=='image/jpeg'||new TextEncoder().encode(caption).length>850)return json(null,400)
   const bytes=new Uint8Array(await file.arrayBuffer())
   if(bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)return json(null,400)
   const key='photos/'+Date.now()+'-'+crypto.randomUUID()+'.jpg'
   await store.set(key,bytes.buffer,{metadata:{caption}})
   const social=await Promise.all(channels.filter(c=>f.has(c)).map(async c=>{
    try{
     const dest=env[c+'_WEBHOOK']
     if(!dest?.startsWith('https://'))throw Error()
     const body=new FormData()
     body.set('photo',file,'photo.jpg');body.set('caption',caption);body.set('id',key);body.set('channel',c)
     const r=await fetch(dest,{method:'POST',body,redirect:'error',signal:AbortSignal.timeout(15000)})
     return [c,r.ok]
    }catch{return [c,false]}
   }))
   return json({url:'/'+key,social})
  }
  return json(null,405)
}
const photoKey=/^\/photos\/\d{13}-[a-f0-9-]{36}\.jpg$/
function ordered(list,state){
 const order=state?.current?.order||[]
 const rank=new Map(order.map((url,i)=>[url,i]))
 return list.sort((a,b)=>(rank.get(a.url)??(a.original?Infinity:-1))-(rank.get(b.url)??(b.original?Infinity:-1))||b.url.localeCompare(a.url))
}
const validText=(s,max=1500)=>typeof s==='string'&&s.trim().length>0&&s.length<=max
function validPage(page){
 if(!page||!Array.isArray(page.services)||page.services.length>100||!page.fields||Array.isArray(page.fields))return false
 const f=page.fields
 if(!Object.entries(f).every(([key,v])=>/^[a-zA-Z]{1,30}$/.test(key)&&validText(v)))return false
 if(!/^\S+@\S+\.\S+$/.test(f.email)||![f.phone,f.call].every(v=>/^\+?[\d ()-]{6,24}$/.test(v)&&v.replace(/\D/g,'').length>=6))return false
 return page.services.every(s=>s&&['ap','ret'].includes(s.cat)&&validText(s.name,130)&&validText(s.description))
}
async function contentRoute(req,readState,save,edit){
 const state=await readState()||{current:{id:'initial',label:'Wersja początkowa'},history:[]}
 if(req.method==='GET')return json({current:state.current,history:state.history.map(({id,date,label})=>({id,date,label}))})
 if(req.method!=='POST')return json(null,405)
 const text=await req.text()
 if(text.length>100000)return json(null,413)
 let body
 try{body=JSON.parse(text)}catch{return json(null,400)}
 if(!body||body.base!==state.current.id)return json(null,409)
 if(!edit&&(body.restore||!(body.gallery||Array.isArray(body.order))))return json(null,403)
 let next={...state.current}
 if(body.restore){
  const old=state.history.find(v=>v.id===body.restore)
  if(!old)return json(null,404)
  next={...old,label:'Przywrócono wersję'}
 }else if(body.gallery){
  const {desktop,mobile,format,gap}=body.gallery
  if(![2,3,4,5].includes(desktop)||![1,2,3].includes(mobile)||!['square','landscape','original'].includes(format)||![8,16,24,32].includes(gap))return json(null,400)
  next.gallery={desktop,mobile,format,gap}
  next.label='Wygląd galerii'
 }else if(Array.isArray(body.order)&&body.order.length<=1500&&body.order.every(k=>typeof k==='string'&&(k==='/photos/original.webp'||photoKey.test(k)))){
  next.order=[...new Set(body.order)];next.label='Kolejność zdjęć'
 }else if(['pl','it','en'].includes(body.lang)&&validPage(body.page)){
  next[body.lang]=body.page;next.label='Strona · '+body.lang.toUpperCase()
 }else return json(null,400)
 next.id=crypto.randomUUID();next.date=new Date().toISOString()
 await save({current:next,history:[state.current,...state.history].slice(0,10)})
 return json(next)
}
