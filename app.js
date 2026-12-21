const $=id=>document.getElementById(id), modal=$('modal')
const paths={heart:'M20.8 4.8a5.6 5.6 0 0 0-8 0L12 6l-1-1.2a5.6 5.6 0 0 0-8 8L12 22l8.8-9.2a5.6 5.6 0 0 0 0-8Z',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',bag:'M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3',star:'M12 2l3 6.6 7 .8-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-.8Z',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',close:'M5 5l14 14M5 19 19 5'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
// Las fichas antiguas usan recortes. Las nuevas pueden indicar su propia imagen.
const recortes=new Map(games.map(g=>[g.id,g]))
const legacyIds=games.map(g=>g.id)
const ids=new Set()
games.length=0
for(const a of inventario){
  if(!a?.id || ids.has(a.id)) continue
  ids.add(a.id)
  const g={...recortes.get(a.id),id:a.id,i:games.length,name:a.nombre,p:a.consola}
  g.price=Number(a.precio)>0?Number(a.precio):null
  const n=typeof a.stock==='string' && /^\d+$/.test(a.stock.trim())?Number(a.stock):a.stock
  g.stock=Number.isSafeInteger(n)?Math.max(0,n):null
  const previousSold=/^(agotado|vendido)$/i.test(String(a.estado).trim())
  g.sold=g.stock===null?(a.agotado===true||previousSold):g.stock===0
  g.state=previousSold?'Por confirmar':a.estado||'Por confirmar'
  if(a.imagen && /^[a-z0-9_ -]+(?:\/[a-z0-9_ -]+)*\.(?:jpe?g|png|webp|avif)$/i.test(a.imagen)){
    g.img=a.imagen
    g.individual=true
  }
  games.push(g)
}
$('state').add(new Option('Agotado','Agotado'))
function availability(g){
  if(g.sold)return '<small class="meta" style="color:#ff8c9b">Sin existencias</small>'
  if(g.stock===null)return '<small class="meta">Stock por confirmar</small>'
  return '<small class="meta" style="color:#64dfbb">'+(g.stock===1?'Última unidad':g.stock+' unidades disponibles')+'</small>'
}
function read(k){
  try{
    const saved=JSON.parse(localStorage.getItem('lug'+k)||'[]')
    return new Set(saved.map(v=>games.findIndex(g=>g.id===(typeof v==='number'?legacyIds[v]:v))).filter(i=>i>=0&&(k!=='cart'||!games[i].sold)))
  }catch{return new Set()}
}
let likes=read('likes'),cart=read('cart'),platform='Todos',only=false,limit=20
const quantities=new Map()
try{
  const saved=new Map(JSON.parse(localStorage.getItem('lugUnits')||'[]'))
  for(const i of cart){
    const n=saved.get(games[i].id)
    if(Number.isSafeInteger(n)&&n>0)quantities.set(i,Math.min(n,games[i].stock??1))
  }
}catch{}
const units=i=>quantities.get(i)||1
function adjust(i,step){
  if(!cart.has(i)||games[i].sold)return
  quantities.set(i,Math.max(1,Math.min(games[i].stock??1,units(i)+step)))
  save()
  order()
}
function save(){try{localStorage.setItem('lugUnits',JSON.stringify([...cart].map(i=>[games[i].id,units(i)])))}catch{}
try{for(let [k,v] of Object.entries({likes,cart}))localStorage.setItem('lug'+k,JSON.stringify([...v].map(i=>games[i].id)))}catch{}$('num').textContent=likes.size;$('qty').textContent=[...cart].reduce((sum,i)=>sum+units(i),0)}
const cash=p=>'Bs '+p.toLocaleString('es-BO',{maximumFractionDigits:2}), price=g=>g.sold?'Agotado':g.price?cash(g.price):'Consultar precio'
function cover(g){
  const style=g.individual?'width:100%;height:100%;object-fit:contain':`width:${46000/g.w}%;height:${25900/g.h}%;left:-${100*g.x/g.w}%;top:-${100*g.y/g.h}%`
  const badge=g.sold?'<strong style="position:absolute;bottom:10px;left:10px;background:#a51e33;color:white;padding:7px 12px;border-radius:6px;font-size:.85rem">AGOTADO</strong>':''
  return `<div class="cover"><img src="${esc(g.img||'logo.webp')}" alt="${esc(g.name)}" style="${g.img?style:'width:100%'}" onerror="this.onerror=null;this.style.cssText='width:100%;height:100%;object-fit:contain';this.src='logo.webp'">${badge}</div>`
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
function render(){
save()
$('heading').textContent=only?'Mis favoritos':'Catálogo de juegos';$('hero').hidden=only||!games.some(g=>g.id==='14-128-0'&&!g.sold)
$('fav').classList.toggle('on',only);$('home').classList.toggle('on',!only)
let list=games.filter(g=>(!only||likes.has(g.i))&&(platform==='Todos'||g.p===platform)&&(!$('state').value||(g.sold?'Agotado':g.state)===$('state').value)&&norm(g.name+' '+g.p+(g.name.includes('Grand Theft')?' GTA V GTA 5':'')).includes(norm($('q').value)))
let s=$('sort').selectedIndex
if(s===0)list.sort((a,b)=>Number(a.sold)-Number(b.sold)||Number(!!b.individual)-Number(!!a.individual))
if(s===1)list.sort((a,b)=>a.name.localeCompare(b.name,'es'))
if(s>=2)list.sort((a,b)=>!a.price-!b.price||(s===2?1:-1)*(a.price-b.price))
$('count').textContent=list.length+(list.length===1?' juego':' juegos')
$('grid').innerHTML=list.slice(0,limit).map(g=>`<article class="card">${cover(g)}<div class="info"><b>${esc(g.name)}</b><small class="meta">${esc(g.p)} · ${esc(g.state)}</small>${availability(g)}<div class="price">${price(g)}</div></div><button class="hit" aria-label="Ver ${esc(g.name)} ${g.p}" onclick="detail(${g.i})"></button><button aria-label="Favorito ${esc(g.name)}" aria-pressed="${likes.has(g.i)}" class="heart ${likes.has(g.i)?'liked':''}" onclick="toggle(likes,${g.i});render()">${icon('heart')}</button></article>`).join('')||'<div class="empty">'+(only&&!likes.size?'Toca el corazón de un juego para guardarlo aquí.':'No encontramos juegos con esos filtros.')+'<button onclick="reset(false)">Ver todos los juegos</button></div>'
$('more').hidden=limit>=list.length
}
function toggle(set,i){if(set.has(i))set.delete(i);else set.add(i);save()}
function reset(f){only=f;$('q').value='';$('state').selectedIndex=$('sort').selectedIndex=0;$('tabs').firstElementChild.click();$('catalog').scrollIntoView()}
$('tabs').onclick=e=>{if(e.target.tagName!=='BUTTON')return;platform=e.target.textContent;for(let b of $('tabs').children)b.classList.toggle('on',b===e.target);limit=20;render()}
for(let id of ['q','state','sort'])$(id).oninput=()=>{limit=20;render()}
$('more').onclick=()=>{limit+=20;render()}
$('home').onclick=()=>reset(false);$('fav').onclick=()=>reset(!only)
$('featured').onclick=()=>detail(games.findIndex(g=>g.id==='14-128-0'))
function show(html){modal.innerHTML='<button class="close" aria-label="Cerrar" onclick="modal.close()">'+icon('close')+'</button>'+html;if(!modal.open)modal.showModal();modal.scrollTop=0}
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
function detail(i){let g=games[i];show(`<div class="detail">${cover(g)}<div><small>${esc(g.p)} · Juego físico</small><h2>${esc(g.name)}</h2>Estado · ${esc(g.state)}${availability(g)}<h3 class="price">${price(g)}</h3><small>Imagen referencial editada con IA. Pide fotos reales antes de comprar.</small></div></div><div class="actions">${g.sold?`<button disabled>Agotado</button>`:`<button class="blue" onclick="contact([${i}])">Consultar por WhatsApp</button><button onclick="cart.add(${i});save();order()">${icon('bag')}${cart.has(i)?'Ver pedido':'Añadir al pedido'}</button>`}</div>`)}
function order(){
let arr=[...cart].map(i=>games[i])
show('<h2>Mi pedido</h2>'+(!arr.length?'<p>Añade juegos desde sus fichas para consultarlos juntos.</p><button onclick="modal.close();reset(false)">Explorar catálogo</button>':arr.map(g=>`<div class="line"><div>${esc(g.name)} · ${esc(g.p)}<div class="price">${price(g)}</div>${availability(g)}${g.stock>1?`<div class="actions"><button aria-label="Restar una unidad" ${units(g.i)<=1?"disabled":""} onclick="adjust(${g.i},-1)">−</button><b>${units(g.i)}</b><button aria-label="Sumar una unidad" ${units(g.i)>=g.stock?"disabled":""} onclick="adjust(${g.i},1)">+</button></div>`:""}</div><button onclick="quantities.delete(${g.i});toggle(cart,${g.i});order()">Quitar</button></div>`).join('')+(arr.every(g=>g.price)?'<h3>Total · '+cash(arr.reduce((a,g)=>a+g.price*units(g.i),0))+'</h3>':'<p>Total por confirmar con el vendedor.</p>')+'<button class="blue" onclick="contact([...cart])">Consultar pedido por WhatsApp</button>'))
}
function contact(ids){
ids=ids.filter(i=>games[i]&&!games[i].sold)
let msg='¡Hola, Level Up Gaming! '+(ids.length?'Me interesa lo siguiente:\n'+ids.map(i=>{let g=games[i];return '• '+units(i)+' × '+g.name+' ('+g.p+') · '+price(g)+(g.price?' c/u':'')+' · '+g.state}).join('\n')+'\n¿Me confirmas disponibilidad, precio y estado?':'Quisiera consultar por los juegos de PS4 y PS5.')
show('<h2>Elige un WhatsApp</h2><p>Revisa tu consulta y elige a quién enviarla.</p><textarea aria-label="Mensaje" id="message"></textarea><div class="actions"><button class="blue" onclick="wa(69769901)">David · 69769901</button><button onclick="wa(79646043)">WhatsApp · 79646043</button></div>')
$('message').value=msg
}
function wa(phone){window.open('https://wa.me/591'+phone+'?text='+encodeURIComponent($('message').value),'_blank','noopener,noreferrer')}
$('admin').onclick=()=>contact([]);$('bag').onclick=order;render()

