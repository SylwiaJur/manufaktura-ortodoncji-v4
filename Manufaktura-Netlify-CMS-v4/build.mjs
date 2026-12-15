import {build} from 'esbuild'
await build({entryPoints:['auth.js'],bundle:true,format:'esm',platform:'browser',outfile:'public/identity.js',minify:true})
import {readFileSync,writeFileSync} from 'node:fs'
await build({entryPoints:['session.js'],bundle:true,format:'esm',platform:'browser',outfile:'public/session.js',minify:true,target:'es2022'})
writeFileSync('panel.mjs','export default '+JSON.stringify(readFileSync('panel.html','utf8')))

writeFileSync('original.mjs','export default '+JSON.stringify(readFileSync('original.webp').toString('base64')))

// V5: public search metadata only. Content, Identity and storage remain on V4.
import {existsSync} from 'node:fs'
const root='https://manufakturaortodoncji.com'
const name='Manufaktura Ortodoncji'
const logo=root+'/assets/manufaktura-288.png'
const hero=root+'/assets/clear-aligner.webp'
const labels={
 pl:['pl_PL','Pracownia ortodontyczna w Zabrzegu','Wykonujemy aparaty ortodontyczne, nakładki i szyny retencyjne na zamówienie gabinetów stomatologicznych. Poznaj ofertę pracowni w Zabrzegu i dane kontaktowe.','Galeria aparatów ortodontycznych','Zobacz przykłady prac wykonanych przez Manufakturę Ortodoncji w Zabrzegu. Otwórz zdjęcia aparatów ortodontycznych, aby obejrzeć szczegóły.'],
 en:['en_GB','Orthodontic laboratory in Zabrzeg','Custom orthodontic appliances, aligners and retainers for dental practices. Explore our laboratory’s services and contact our team in Zabrzeg, Poland.','Orthodontic appliance gallery','Explore examples of orthodontic appliances made by Manufaktura Ortodoncji in Zabrzeg, Poland. Open each photo to see the details.'],
 it:['it_IT','Laboratorio ortodontico a Zabrzeg','Realizziamo apparecchi ortodontici, allineatori e contenzioni su misura per studi dentistici. Scopri i servizi e i contatti del laboratorio a Zabrzeg, in Polonia.','Galleria di apparecchi ortodontici','Guarda gli apparecchi ortodontici realizzati da Manufaktura Ortodoncji a Zabrzeg, in Polonia. Apri le foto per vedere i dettagli di ogni lavoro.']
}
const languages=Object.keys(labels)
const pathFor=(lang,gallery)=>(lang==='pl'?'/':'/'+lang+'/')+(gallery?'gallery/':'')
const urls=[]
const read=file=>readFileSync('public/'+file,'utf8')
const write=(file,value)=>writeFileSync('public/'+file,value)
const lab={
 '@type':'LocalBusiness','@id':root+'/#lab',name,url:root+'/',logo,image:hero,
 address:{'@type':'PostalAddress',streetAddress:'ul. Miliardowicka 17 lok. a',postalCode:'43-516',addressLocality:'Zabrzeg',addressCountry:'PL'},
 sameAs:['https://www.instagram.com/manufaktura_ortodoncji/','https://www.tiktok.com/@manufaktura_ortod']
}
const site={'@type':'WebSite','@id':root+'/#website',name,url:root+'/',inLanguage:languages,publisher:{'@id':lab['@id']}}
for(const lang of languages)for(const gallery of [false,true]){
 const path=pathFor(lang,gallery), url=root+path, file=path.slice(1)+'index.html'
 const [locale,headline,summary,photos,caption]=labels[lang]
 const title=gallery?photos+' | '+name:name+' | '+headline
 const description=gallery?caption:summary
 const page={'@type':gallery?'ImageGallery':'WebPage','@id':url+'#page',name:title,url,description,inLanguage:lang,isPartOf:{'@id':site['@id']},about:{'@id':lab['@id']}}
 const graph=gallery?[page]:[lab,site,page]
 const primary=path==='/'
 const metadata=[
  '<title>'+title+'</title>',
  '<meta name="description" content="'+description+'">',
  primary ? '<meta name="robots" content="index,follow,max-image-preview:large">' : '<meta name="robots" content="noindex,follow">',
  '<link rel="canonical" href="'+url+'">',
  ...Object.entries({type:'website',site_name:name,title,description,url,locale,image:logo}).map(([k,v])=>'<meta property="og:'+k+'" content="'+v+'">'),
  '<script id="lab-schema" type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph})+'</script>'
 ]
 if(!gallery)metadata.push('<link rel="preload" as="image" href="/assets/clear-aligner.webp" fetchpriority="high">')
 const html=read(file).replace(/<!-- SEO V5 -->[\s\S]*?<!-- END SEO V5 -->\s*/g,'')
  .replace(/<title>[^<]*<\/title>\s*|<meta name="description"[^>]*>\s*|<meta property="og:image"[^>]*>\s*|<link rel="alternate" hreflang="[^"]+"[^>]*>\s*|<script type="application\/ld\+json">[^<]*<\/script>\s*/g,'')
 if(!html.includes('</head>')||!html.includes('<html lang="'+lang+'"'))throw Error('Check '+file)
 write(file,html.replace('</head>',()=>['<!-- SEO V5 -->',...metadata,'<!-- END SEO V5 -->','</head>'].join('\n')))
 if(primary)urls.push(url)
}
// Keep structured contact data aligned with the CMS after the page loads.
const marker='// V5 local contact metadata'
const main=read('main.js')
if(!main.includes(marker)){
 const anchor='  catalog.replaceChildren('
 if(!main.includes(anchor))throw Error('Check CMS hook in main.js')
 write('main.js',main.replace(anchor,()=>`  ${marker}
  const schema=q('#lab-schema')
  if(schema){
   const info=JSON.parse(schema.textContent)
   const business=info['@graph'].find(item=>item['@type']==='LocalBusiness')
   if(business){
    const addressParts=f.town.trim().split(/\\s+/)
    business.address.streetAddress=f.street
    if(/^\\d{2}-\\d{3}$/.test(addressParts[0]))business.address.postalCode=addressParts.shift()
    else delete business.address.postalCode
    business.address.addressLocality=addressParts.join(' ')
    if(fields.phone.href===fields.call.href)business.telephone=fields.phone.href.slice(4)
    else delete business.telephone
    business.email=f.email
    schema.textContent=JSON.stringify(info)
   }
  }
`+anchor))
}
const galleryJS=read('gallery.js')
write('gallery.js',galleryJS.replace("img.alt='';img.loading='lazy';label.textContent=caption(item)","img.alt=item.original?originalTitle:(item.caption||'');img.loading='lazy';label.textContent=caption(item);if(img.alt)label.setAttribute('aria-hidden','true')"))
write('sitemap.xml',['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...urls.map(url=>'  <url><loc>'+url+'</loc></url>'),'</urlset>',''].join('\n'))
write('robots.txt','User-agent: *\nAllow: /\n\nSitemap: '+root+'/sitemap.xml\n')
const previous=existsSync('public/_redirects')?read('_redirects'):''
if(!previous.includes('# V5 old gallery')){
 write('_redirects','# V5 old gallery\n/galeria /gallery/ 301\n/galeria.html /gallery/ 301\n'+previous)
}
console.log('SEO V5.1: '+urls.length+' indexable page, sitemap, robots and gallery redirects ready')
