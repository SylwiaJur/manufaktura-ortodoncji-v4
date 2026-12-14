import {getUser} from '@netlify/identity'
if(await getUser())document.head.append(Object.assign(document.createElement('script'),{src:'/panel.js'}))
else location.replace('/access/')
