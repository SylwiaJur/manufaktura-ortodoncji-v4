const controls=document.querySelector('.catalog-tools');
const filters=controls.querySelector('.filters');
const results=document.querySelector('#results');
const empty=document.querySelector('.empty');
const input=controls.querySelector('input');

const label=results.textContent;
const normalize=text=>text.toLocaleLowerCase(document.documentElement.lang).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
let active='all';
controls.hidden=false;
function render(){
  const words=normalize(input.value.trim()).split(/\s+/).filter(Boolean);
  let count=0;
  document.querySelectorAll('#catalog li').forEach(item=>{
    const text=normalize(item.textContent);
    item.hidden=(active!=='all' && item.dataset.cat!==active)||!words.every(word=>text.includes(word));
    if(!item.hidden)count++;
  });
  document.querySelector('#catalog').hidden=count===0;
  empty.hidden=count!==0;
  results.textContent=label+' '+count+'.';
}
filters.addEventListener('click',event=>{
  const selected=event.target.closest('button[data-filter]');
  if(!selected)return;
  active=selected.dataset.filter;
  filters.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button===selected)));
  render();
});
input.addEventListener('input',render);

;(()=>{
 const q=s=>document.querySelector(s)
 const wrap=(element,node,key)=>{
  const span=document.createElement('span')
  span.textContent=node.textContent.trim()
  node.replaceWith(span,document.createTextNode(' '))
  return span
 }
 const address=q('address div:last-child p')
 const [street,town,hours]=[...address.childNodes].filter(n=>n.nodeType===3).map(n=>wrap(address,n))
 const callLink=q('.contact .light')
 const prefix=callLink.textContent.split(':')[0]
 const fields={
  heading:wrap(q('h1'),q('h1').firstChild),accent:q('h1 em'),intro:q('.intro'),
  primary:q('.actions .button'),secondary:q('.actions .text-link'),
  about:q('#studio-title'),story:q('#studio-title+p'),more:q('#studio-title+p+p'),contactLink:q('.studio .text-link'),
  offer:q('#offer-title'),offerLead:q('.section-heading>p'),
  contact:q('#contact-title'),lead:q('#contact-title+p'),call:callLink,phone:q('address a'),email:q('.email'),privacy:q('address .small'),street,town,hours
 }
 const catalog=q('#catalog'),template=catalog.firstElementChild.cloneNode(true)
 const defaults={fields:Object.fromEntries(Object.entries(fields).map(([k,n])=>[k,k==='call'?n.href.slice(4):n.textContent])),services:[...catalog.children].map(li=>({cat:li.dataset.cat,name:li.querySelector('h3').textContent,description:li.querySelector('p').textContent}))}
 function apply(page){
  const f={...defaults.fields,...page.fields}
  for(const [k,n] of Object.entries(fields)){
   n.dataset.edit=k
   n.textContent=k==='call'?prefix+': '+f.call:f[k]
  }
  for(const k of ['call','phone'])fields[k].href='tel:'+f[k].replace(/[^+0-9]/g,'')
  fields.email.href='mailto:'+f.email
  q('address div:last-child a').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(f.street+', '+f.town)
  catalog.replaceChildren(...page.services.map((service,i)=>{
   const li=template.cloneNode(true)
   li.dataset.cat=service.cat
   li.querySelector('span').textContent=q('[data-filter="'+service.cat+'"]').textContent
   for(const [tag,k] of [['h3','name'],['p','description']]){
    const node=li.querySelector(tag);node.textContent=service[k];node.dataset.edit='service-'+i+'-'+k
   }
   return li
  }))
  render()
 }
 window.siteEditor={defaults,apply}
 if(window.parent===window||location.search!=='?preview')fetch('/content',{cache:'no-store'}).then(r=>r.json()).then(data=>{const page=data[document.documentElement.lang];if(page)apply(page)}).catch(()=>{})
})()
