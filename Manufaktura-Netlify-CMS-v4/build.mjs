import {build} from 'esbuild'
await build({entryPoints:['auth.js'],bundle:true,format:'esm',platform:'browser',outfile:'public/identity.js',minify:true})
import {readFileSync,writeFileSync} from 'node:fs'
await build({entryPoints:['session.js'],bundle:true,format:'esm',platform:'browser',outfile:'public/session.js',minify:true,target:'es2022'})
writeFileSync('panel.mjs','export default '+JSON.stringify(readFileSync('panel.html','utf8')))

writeFileSync('original.mjs','export default '+JSON.stringify(readFileSync('original.webp').toString('base64')))
