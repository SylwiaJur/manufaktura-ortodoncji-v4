import {admin,getIdentityConfig} from '@netlify/identity'
export const roles=['editor','gallery','upload']
export const normalize=email=>email.trim().toLowerCase()
export async function invite(email){
 const {url,token}=getIdentityConfig()||{}
 if(!token||!url?.startsWith('https://'))throw Error('Identity configuration')
 const response=await fetch(url.replace(/\/$/,'')+'/invite',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({email}),redirect:'error',signal:AbortSignal.timeout(12000)})
 if(response.ok){
  const account=await response.json().catch(()=>null)
  if(account?.id&&normalize(account.email)===email)return {id:account.id,sent:true}
 }else if(![400,409,422].includes(response.status))throw Error('Identity unavailable')
 for(let page=1;page<=100;page++){
  const users=await admin.listUsers({page,perPage:50})
  const existing=users.find(u=>u.email&&normalize(u.email)===email)
  if(existing&&(existing.confirmedAt||response.ok))return {id:existing.id,sent:response.ok}
  if(users.length<50)break
 }
 throw Error('Invitation failed')
}
export async function members(store){
 const {blobs}=await store.list({prefix:'members/'})
 return (await Promise.all(blobs.map(b=>store.get(b.key,{type:'json'})))).filter(Boolean).sort((a,b)=>a.email.localeCompare(b.email))
}
export async function manage(req,store,owner,send,json){
 const data=await req.json().catch(()=>null)
 if(!data||typeof data.email!=='string')return json(null,400)
 const {action,role}=data,email=normalize(data.email)
 if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email===normalize(owner.email)||!['invite','change','remove'].includes(action)||action!=='remove'&&!roles.includes(role))return json(null,400)
 if(action==='invite'){
  if((await members(store)).some(m=>m.email===email))return json(null,409)
  let result
  try{result=await send(email)}catch{return json(null,502)}
  const {id,sent}=result
  if(!id||id===owner.id)return json(null,400)
  const {modified}=await store.setJSON('members/'+id,{id,email,role},{onlyIfNew:true})
  return modified===false?json(null,409):json({sent})
 }
 if(typeof data.id!=='string'||!/^[a-zA-Z0-9_-]+$/.test(data.id)||data.id===owner.id)return json(null,400)
 const key='members/'+data.id
 const entry=await store.getWithMetadata(key,{type:'json'})
 if(!entry||entry.data.email!==email)return json(null,409)
 if(action==='remove')await store.delete(key)
 else if(!(await store.setJSON(key,{...entry.data,role},{onlyIfMatch:entry.etag})).modified)return json(null,409)
 return json(true)
}
