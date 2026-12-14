import assert from 'node:assert/strict'
import {handle} from './handler.mjs'
import {readFileSync} from 'node:fs'
import './netlify/functions/gallery.mjs'
const data=new Map(),store={
 set:async(k,v,o)=>data.set(k,{v,...o}),setJSON:async(k,v,o)=>{if(o?.onlyIfNew&&data.has(k))return {modified:false};data.set(k,{v});return {modified:true}},
 getWithMetadata:async k=>data.has(k)?{data:data.get(k).v,etag:'1'}:null,
 get:async k=>data.get(k)?.v,delete:async k=>data.delete(k),
 getMetadata:async k=>data.get(k),
 list:async({prefix})=>({blobs:[...data.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))})
}
const origin='https://example.org'
const call=(path,id,method='GET',body,from=origin)=>handle(new Request(origin+path,{method,body,headers:{origin:from,'x-gallery':'1','oai-authenticated-user-email':'owner@example.org'}}),store,async()=>id?{id,email:id+'@example.org'}:null,{GALLERY_OWNER_ID:'owner'},'panel',async email=>{if(email==='error@example.org')throw Error();return {id:email.split('@')[0],sent:true}})
assert.equal((await call('/admin')).status,302)
assert.equal((await call('/admin/config','staff')).status,403)
const manage=(action,role,email='Staff@Example.org')=>call('/admin/staff','owner','POST',JSON.stringify({action,id:'staff',role,email}))
assert.equal((await manage('invite','admin')).status,400)
assert.equal((await manage('invite','editor','owner@example.org')).status,400)
assert.equal((await manage('invite','upload','error@example.org')).status,502)
assert.equal((await manage('invite','upload')).status,200)
assert.equal((await manage('invite','editor')).status,409)
assert.equal((await call('/admin/staff','staff')).status,403)
assert.equal((await call('/admin/content','staff','POST','{}')).status,403)
assert.equal((await call('/photos/original.webp','staff','DELETE')).status,403)
assert.equal((await call('/admin','staff')).status,200)
assert.equal((await call('/admin/staff','staff','POST','[]')).status,403)
const f=new FormData();f.set('photo',new Blob([readFileSync('test.jpg')],{type:'image/jpeg'}),'x.jpg');f.set('caption','Żółty')
assert.equal((await call('/admin/upload',null,'POST',f)).status,401)
assert.equal((await call('/admin/upload','other','POST',f)).status,403)
assert.equal((await call('/admin/upload','staff','POST',f,'https://other.example')).status,403)
const {url}=await (await call('/admin/upload','staff','POST',f)).json()
assert.deepEqual(Buffer.from(await (await call(url)).arrayBuffer()),readFileSync('test.jpg'))
assert.deepEqual(await (await call('/photos')).json(),[{url,caption:'Żółty'},{url:'/photos/original.webp',caption:'',original:true}])
assert.equal((await call(url,'staff','DELETE')).status,403)
assert.equal((await manage('change','gallery')).status,200)
assert.equal((await call('/admin/content','staff','POST',JSON.stringify({base:'initial',restore:'initial',order:[]}))).status,403)
f.set('INSTAGRAM','yes')
assert.equal((await call('/admin/upload','staff','POST',f)).status,403)
f.delete('INSTAGRAM')
assert.equal((await manage('change','editor')).status,200)
assert.equal((await (await call('/admin/config','staff')).json()).role,'editor')
assert.equal((await manage('remove')).status,200)
assert.equal((await call('/admin/config','staff')).status,403)
assert.equal((await call(url,'staff','DELETE')).status,403)
assert.equal((await call(url,'owner','DELETE')).status,200)
assert.equal((await (await call('/photos')).json()).length,1)
console.log('OK')
const page={fields:{heading:'Test <img>',email:'hello@example.org',phone:'+48 555 555 555',call:'+48 222 222 222'},services:[{cat:'ap',name:'Test',description:'Opis'}]}
const save=(who,change)=>call('/admin/content',who,'POST',JSON.stringify(change))
assert.equal((await call('/admin/content','')).status,401)
assert.equal((await save('other@example.org',{base:'initial',lang:'pl',page})).status,403)
const updated=await (await save('owner',{base:'initial',lang:'pl',page})).json()
assert.deepEqual((await (await call('/content')).json()).pl,page)
assert.equal((await save('owner',{base:'initial',lang:'pl',page})).status,409)
assert.equal((await save('owner',{base:updated.id,lang:'xx',page})).status,400)
const order=await (await save('owner',{base:updated.id,order:['/photos/1234567890123-12345678-1234-1234-1234-123456789012.jpg']})).json()
assert.equal(order.order.length,1)
assert.equal((await save('owner',{base:order.id,restore:'initial'})).status,200)
assert.equal((await (await call('/content')).json()).pl,undefined)
console.log('CMS OK')

const initial='/photos/original.webp'
const manager='owner'
assert.equal((await call(initial)).status,200)
assert.equal((await call(initial,'anonymous','DELETE')).status,403)
const state=(await (await call('/admin/content',manager)).json()).current
const upload1=await (await call('/admin/upload',manager,'POST',f)).json()
const upload2=await (await call('/admin/upload',manager,'POST',f)).json()
const keys=[initial,upload1.url,upload2.url]
assert.equal(new Set(keys).size,3)
assert.equal((await save(manager,{base:state.id,order:keys})).status,200)
const photos=async()=> (await (await call('/photos')).json()).map(p=>p.url)
assert.deepEqual(await photos(),keys)
for(const [i,key] of keys.entries()){
 assert.equal((await call(key,manager,'DELETE')).status,200)
 assert.equal((await call(key)).status,404)
 assert.deepEqual(await photos(),keys.slice(i+1))
}
console.log('Photo upload, ordering, removal and empty gallery OK')
const base=(await (await call('/admin/content',manager)).json()).current.id
const gallery={desktop:5,mobile:1,gap:24,format:'square'}
assert.equal((await save(manager,{base,gallery:{...gallery,desktop:6}})).status,400)
assert.equal((await save('visitor',{base,gallery})).status,403)
const layoutSaved=await (await save(manager,{base,gallery})).json()
assert.deepEqual((await (await call('/content')).json()).gallery,gallery)
assert.equal((await save(manager,{base:layoutSaved.id,restore:base})).status,200)
assert.equal((await (await call('/content')).json()).gallery,undefined)
console.log('Gallery layout permissions, validation, publish and restore OK')
import {invite} from './members.mjs'
const originalFetch=globalThis.fetch
globalThis.netlifyIdentityContext={url:'https://example.org/.netlify/identity',token:'test'}
try{
 globalThis.fetch=async (url,options)=>{
  assert.equal(url,'https://example.org/.netlify/identity/invite')
  assert.equal(options.headers.Authorization,'Bearer test')
  return Response.json({id:'person',email:JSON.parse(options.body).email})
 }
 assert.deepEqual(await invite('person@example.org'),{id:'person',sent:true})
 globalThis.fetch=async url=>url.endsWith('/invite')?Response.json({},{status:422}):Response.json({users:[{id:'existing',email:'person@example.org',confirmed_at:'2026-01-01T10:30:00Z'}]})
 assert.deepEqual(await invite('person@example.org'),{id:'existing',sent:false})
}finally{globalThis.fetch=originalFetch;delete globalThis.netlifyIdentityContext}
console.log('Invitation and existing user simulations OK')
