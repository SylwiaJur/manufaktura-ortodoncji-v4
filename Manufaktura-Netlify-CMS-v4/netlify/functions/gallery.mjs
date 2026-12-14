import {getUser,admin} from '@netlify/identity'
import {getStore} from '@netlify/blobs'
import {handle} from '../../handler.mjs'
import panel from '../../panel.mjs'
export const config={path:['/content','/admin','/admin/*','/photos','/photos/*']}
export default async function gallery(request){
 const store=getStore({name:'manufaktura-gallery',consistency:'strong'})
 return handle(request,store,async()=>{
  const session=await getUser()
  if(!session?.id)return null
  const account=await admin.getUser(session.id)
  return account.confirmedAt&&account.id===session.id?account:null
 },process.env,panel)
}
