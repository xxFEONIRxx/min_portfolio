const $=s=>document.getElementById(s),modal=$('modal'),icons={logo:'M3 7l9-5 9 5-9 5z M3 12l9 5 9-5M3 17l9 5 9-5',plus:'M12 5v14M5 12h14',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',more:'M5 12h.1M12 12h.1M19 12h.1',list:'M4 5h16M4 12h16M4 19h16',close:'M5 5l14 14M19 5L5 19',edit:'M15 5l4 4M4 16L17 3l4 4L8 20l-5 1z',move:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3',photo:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8h.1',camera:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',trash:'M3 6h18M9 3h6M6 6l1 15h10l1-15',down:'M12 3v13M6 10l6 6 6-6M4 20h16',date:'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16',grip:'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'" style="stroke-width:'+(['more','grip'].includes(k)?3.5:1.9)+'"/></svg>',esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),opt=(k,t,fn,c='')=>'<button class="option '+c+'" onclick="'+fn+'">'+icon(k)+esc(t)+'</button>'
let data,db,idx=0,timer,writing=false
function show(t,b){modal.innerHTML='<div class=row><h2>'+esc(t)+'</h2><button class=end aria-label="Luk" onclick="modal.close()">'+icon('close')+'</button></div>'+b;if(!modal.open)modal.showModal();modal.scrollTop=0}
function note(t){$('msg').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',2900)}
function current(){return data.sections[idx]}
function selected(i){return current().posts[i]}
let bookId,revision
const countPosts=d=>d.sections.reduce((n,s)=>n+s.posts.length,0)
const describe=d=>({title:d.title,sections:d.sections.length,posts:countPosts(d)})
const blank=(title,name)=>({title,sections:[{name,posts:[]}]})
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(storageKey,2)
  req.onblocked=()=>{$('board').textContent='Luk andre faner med Min portfolio for at afslutte opdateringen.'}
  req.onupgradeneeded=e=>{
   // Reuse the original record in place. Never duplicate the photos.
   const store=e.oldVersion?req.transaction.objectStore('portfolio'):req.result.createObjectStore('portfolio')
   const read=store.get('data')
   read.onsuccess=()=>{
    const first=read.result||blank('Min portfolio','Mit første projekt')
    if(!read.result)store.add(first,'data')
    store.add({last:'data',rows:[{id:'data',rev:1,...describe(first)}]},'catalog')
   }
  }
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   db=req.result
   db.onversionchange=()=>db.close()
   const requested=new URL(location.href).searchParams.get('portfolio')
   transact((books,store)=>{
    const row=books.rows.find(r=>r.id===requested)||books.rows.find(r=>r.id===books.last&&!r.archived)||books.rows.find(r=>!r.archived)
    if(!row)return
    bookId=books.last=row.id
    revision=row.rev
    const read=store.get(bookId)
    read.onsuccess=()=>{data=read.result}
   }).then(resolve,reject)
  }
 })
}
// Check the current revision and update the overview and photos atomically.
function transact(edit){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('portfolio',edit?'readwrite':'readonly')
  const store=tx.objectStore('portfolio'),read=store.get('catalog')
  let failure
  read.onsuccess=()=>{
   if(!edit)return
   try{edit(read.result,store);store.put(read.result,'catalog')}
   catch(e){failure=e;tx.abort()}
  }
  tx.oncomplete=()=>resolve(read.result)
  tx.onabort=()=>reject(failure||tx.error)
 })
}
function checked(books,id,rev){
 const row=books.rows.find(r=>r.id===id)
 if(!row||row.rev!==rev)throw Error('stale')
 return row
}
async function persist(d){
 await transact((books,store)=>{
  const row=checked(books,bookId,revision)
  Object.assign(row,describe(d));row.rev++
  store.put(d,bookId)
 })
 revision++
}
function saveError(e){
 alert(e.message==='stale'?'Portfolioen er ændret eller slettet i en anden fane. Genindlæs siden.':'Kunne ikke gemme. Kontrollér ledig plads og adgang til lokal lagring.')
}
function switchBook(id){
 const url=new URL(location.href)
 if(id)url.searchParams.set('portfolio',id)
 else url.searchParams.delete('portfolio')
 location.replace(url.href)
}
async function catalog(){
 if(writing)return
 show('Mine portfolier','<button class="primary newBook" onclick="newPortfolio()">'+icon('plus')+' Ny portfolio</button><div id="bookList"></div><p class="tiny">Portfolier gemmes på denne enhed. PDF og sikkerhedskopi gælder kun den åbne portfolio.</p>')
 const list=$('bookList')
 try{
  const {rows}=await transact()
  if(!list.isConnected)return
  const archive=document.createElement('details')
  const n=rows.filter(b=>b.archived).length
  archive.innerHTML='<summary>Arkiverede portfolier ('+n+')</summary>'
  for(const row of rows){
   const selected=row.id===bookId,line=document.createElement('div')
   line.className='book'+(selected?' chosen':'')
   line.innerHTML='<button class="openBook">'+icon('logo')+'<span><strong>'+esc(row.title)+'</strong><small>'+row.sections+' afsnit · '+row.posts+' opslag'+(selected?' · Åben':'')+'</small></span></button><button class="archiveBook">'+(row.archived?'Gendan':'Arkivér')+'</button>'
   line.firstChild.onclick=()=>selected&&revision===row.rev?modal.close():switchBook(row.id)
   line.lastChild.onclick=async()=>{
    if(!row.archived&&!confirm('Arkivér “'+row.title+'”? Du kan gendanne den senere.'))return
    try{
     await transact(books=>{checked(books,row.id,row.rev).archived=!row.archived})
     await catalog()
    }catch(e){saveError(e)}
   }
   if(selected){
    const remove=document.createElement('button')
    remove.className='erase danger'
    remove.innerHTML=icon('trash')+' Slet permanent'
    remove.onclick=()=>row.rev===revision?confirmDeletion(row):saveError(Error('stale'))
    line.append(remove)
    archive.open=!!row.archived
   }
   if(row.archived)archive.append(line)
   else if(selected)list.prepend(line)
   else list.append(line)
  }
  if(n)list.append(archive)
  if(!rows.length)list.textContent='Her er endnu ingen portfolier.'
 }catch{list.textContent='Kunne ikke hente oversigten. Prøv at genindlæse.'}
}
function newPortfolio(){
 show('Ny portfolio','<form id="newForm"><label>Portfolioens navn<input id="bookTitle" maxlength="100" required></label><label>Første afsnit<input id="bookSection" maxlength="100" value="Mit første projekt" required></label><div class=row><button type="button" onclick="catalog()">Tilbage</button><button class="end primary">Opret portfolio</button></div></form>')
 $('bookTitle').focus()
 $('newForm').onsubmit=async e=>{
  e.preventDefault()
  const title=$('bookTitle').value.trim(),name=$('bookSection').value.trim()
  if(!title||!name)return alert('Udfyld begge navne.')
  if(writing)return
  writing=true
  try{
   const id=crypto.randomUUID(),d=blank(title,name)
   await transact((books,store)=>{
    store.add(d,id)
    books.rows.unshift({id,rev:1,...describe(d)})
    books.last=id
   })
   switchBook(id)
  }catch(e){writing=false;saveError(e)}
 }
}
function confirmDeletion(row){
 show('Slet permanent?','<form id="eraseForm"><p><strong>'+esc(row.title)+'</strong><br>'+row.sections+' afsnit · '+row.posts+' opslag</p><p>Alle afsnit, opslag og billeder i denne portfolio slettes fra denne enhed. Du kan ikke fortryde. Hentede sikkerhedskopier bevares.</p><label>Skriv SLET for at bekræfte<input id="eraseWord" autocapitalize="characters" autocomplete="off" spellcheck="false" required></label><div class=row><button type="button" onclick="catalog()">Annuller</button><button id="eraseNow" class=end disabled>Slet permanent</button></div></form>')
 const word=$('eraseWord'),button=$('eraseNow')
 word.oninput=()=>button.disabled=word.value.trim()!=='SLET'
 $('eraseForm').onsubmit=async e=>{
  e.preventDefault()
  if(writing||button.disabled||word.value.trim()!=='SLET'||row.id!==bookId)return
  writing=true
  try{
   await transact((books,store)=>{
    checked(books,row.id,row.rev)
    store.delete(row.id)
    books.rows=books.rows.filter(r=>r.id!==row.id)
    if(books.last===row.id)books.last=null
   })
   switchBook(null)
  }catch(e){writing=false;saveError(e)}
 }
}
const storageKey='min-portfolio:'+new URL('./',location.href).pathname
async function change(fn,message='Gemt på denne enhed'){
 if(writing)return false
 let prev=structuredClone(data),old=idx;writing=true
 try{fn();await persist(data)}
 catch(e){data=prev;idx=old;saveError(e);return false}
 finally{writing=false}
 modal.close();render();note(message);return true
}
function go(i){idx=i;modal.close();render();scrollTo(0,0)}
function dateText(p){return new Date(p.date+'T12:00').toLocaleDateString('da-DK',{day:'numeric',month:'short',year:'numeric'})}

function cols(){return innerWidth<=550?1:innerWidth<=790?2:innerWidth<=1100?3:4}
let columns
function render(){
stopDrag?.()
$('title').textContent=document.title=data.title;columns=cols()
$('tabs').innerHTML=data.sections.map((s,i)=>'<button class="'+(idx===i?'active':'')+'" onclick="go('+i+')">'+esc(s.name)+'</button>').join('')
let active=document.querySelector('.active');$('tabs').scrollLeft=active.offsetLeft-$('tabs').offsetLeft-$('tabs').clientWidth/2+active.offsetWidth/2
$('heading').innerHTML='<h2>'+esc(current().name)+'</h2><span class=count>'+current().posts.length+' opslag</span><button aria-label="Rediger afsnit" onclick="section(idx)">'+icon('more')+'</button>'
let board=$('board');board.replaceChildren()
if(!current().posts.length)emptyBoard(board)
current().posts.forEach((p,i)=>{
let card=document.createElement('article');card.dataset.i=i;card.tabIndex=0;
card.innerHTML=(p.img?'<img loading=lazy draggable=false alt="'+esc(p.title)+'" src="'+esc(p.img)+'">':'')+'<button class=more aria-label="Opslagsmenu">'+icon('more')+'</button><div class="copy '+(!p.img?'noimg':'')+'">'+(p.title?'<h3>'+esc(p.title)+'</h3>':'')+'<p class=cut>'+esc(p.body)+'</p></div><footer><span class="position" aria-label="Opslag '+(i+1)+'">'+String(i+1).padStart(2,'0')+'</span>'+icon('date')+dateText(p)+'<button class=end aria-label="Flyt opslag" title="Træk for at flytte · Klik for at vælge placering">'+icon('grip')+'</button></footer>'
card.onclick=e=>{if(Date.now()<ignore)return;e.target.closest('.more')?menu(i):e.target.closest('button')?move(i):view(i)}
card.onkeydown=e=>{if(e.key==='Enter'&&e.target===card)view(i)}
card.querySelector('footer button').onpointerdown=e=>drag(e,i,card)
board.append(card)
})
updateReadMore()
}
function updateReadMore(){
 const cards=Array.from(document.querySelectorAll('#board .copy'))
 const clipped=cards.map(copy=>Array.from(copy.querySelectorAll('h3,.cut')).some(el=>el.scrollHeight>el.clientHeight+1))
 cards.forEach((copy,i)=>{
  const label=copy.querySelector('.read')
  if(clipped[i]&&!label)copy.insertAdjacentHTML('beforeend','<b class="read">Læs mere</b>')
  if(!clipped[i]&&label)label.remove()
 })
}
let ignore=0,stopDrag=null
function insertionAt(x,y,rects,source,ncols){
 let nearest=null,dist=Infinity
 for(const r of rects){
  const dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom)
  const score=dx*dx+dy*dy
  if(score<dist){dist=score;nearest=r}
 }
 if(!nearest||dist>55*55||nearest.i===source)return null
 const r=nearest
 const u=(x-r.left)/r.width,v=(y-r.top)/r.height
 const horizontal=ncols===1||v<0||v>1
 const fraction=horizontal?v:u
 const after=Math.abs(fraction-.5)<.09?r.i>source:fraction>.5
 const boundary=r.i+Number(after)
 const index=boundary-Number(source<boundary)
 if(index===source)return null
 return {index,after,r,horizontal}
}
function drag(e,i,card){
 if(e.button!==0||!e.isPrimary||stopDrag||writing)return
 const b=e.currentTarget,id=e.pointerId,section=idx
 const originX=e.clientX,originY=e.clientY
 let x=originX,y=originY,ghost,line,label,frame,prev=0,finished=false
 const events=new AbortController()
 const on=(obj,name,fn)=>obj.addEventListener(name,fn,{signal:events.signal})
 b.setPointerCapture(id)
 function begin(){
  document.body.classList.add('sorting');card.classList.add('moving')
  ghost=document.createElement('div');ghost.className='dragGhost';ghost.setAttribute('aria-hidden','true')
  const pic=card.querySelector('img')
  if(pic){let thumb=pic.cloneNode();thumb.loading='eager';ghost.append(thumb)}
  const caption=document.createElement('div'),name=document.createElement('strong')
  name.textContent=(selected(i).title||selected(i).body||'Opslag '+(i+1)).slice(0,60)
  label=document.createElement('span');caption.append(name,label);ghost.append(caption)
  line=document.createElement('div');line.className='insertLine'
  document.body.append(ghost,line)
  frame=requestAnimationFrame(scrollStep)
 }
 function update(){
  const rects=Array.from($('board').querySelectorAll('article'),el=>{
   const {left,right,top,bottom,width,height}=el.getBoundingClientRect()
   return {i:+el.dataset.i,left,right,top,bottom,width,height}
  })
  let slot=insertionAt(x,y,rects,i,columns)
  line.hidden=!slot
  if(slot){
   let {horizontal,after,r,index}=slot
   Object.assign(line.style,{left:(horizontal?r.left:after?r.right+5:r.left-10)+'px',top:(horizontal?(after?r.bottom+6:r.top-12):r.top)+'px',width:(horizontal?r.width:5)+'px',height:(horizontal?5:r.height)+'px'})
   label.textContent='Plads '+(index+1)+' af '+rects.length
  }else label.textContent='Ingen flytning'
  ghost.style.transform='translate3d('+Math.max(4,Math.min(innerWidth-222,x-105))+'px,'+(y<98?y+22:y-92)+'px,0)'
  return slot
 }
 function scrollStep(now){
  if(finished)return
  let edge=Math.min(84,innerHeight/5),step=Math.max(-1,Math.min(1,y<edge?(y-edge)/edge:y>innerHeight-edge?(y-innerHeight+edge)/edge:0))
  if(step){scrollBy(0,Math.sign(step)*Math.ceil(Math.abs(step)*Math.min(32,now-prev)*.85));update()}
  prev=now;frame=requestAnimationFrame(scrollStep)
 }
 function end(commit=false){
  if(finished)return
  finished=true
  const slot=commit&&ghost&&section===idx&&card.isConnected?update():null
  events.abort();cancelAnimationFrame(frame);stopDrag=null
  if(b.hasPointerCapture(id))b.releasePointerCapture(id)
  if(ghost){
   ignore=Date.now()+350
   ghost.remove();line.remove();card.classList.remove('moving');document.body.classList.remove('sorting')
   if(slot)relocate(i,section,slot.index)
  }
 }
 stopDrag=()=>end()
 on(b,'pointermove',a=>{
  if(a.pointerId!==id)return
  x=a.clientX;y=a.clientY
  if(!ghost&&Math.hypot(x-originX,y-originY)<6)return
  if(!ghost)begin()
  update()
 })
 on(b,'pointerup',a=>{if(a.pointerId===id){x=a.clientX;y=a.clientY;end(true)}})
 for(const name of ['pointercancel','lostpointercapture'])on(b,name,a=>{if(a.pointerId===id)end()})
 on(window,'blur',stopDrag);on(document,'visibilitychange',stopDrag)
 on(window,'keydown',a=>{if(a.key==='Escape')end()})
 on(b,'contextmenu',a=>a.preventDefault())
}
function menu(i){show('Opslag',opt('edit','Rediger opslag','edit('+i+')')+opt('move','Flyt opslag','move('+i+')')+opt('trash','Slet opslag','removePost('+i+')','danger'))}
function removePost(i){if(confirm('Vil du slette opslaget og dets billede?'))change(()=>current().posts.splice(i,1),'Opslaget er slettet')}
function view(i){let p=selected(i);show(p.title||dateText(p),(p.img?'<img style="max-height:none" src="'+esc(p.img)+'" alt="">':'')+'<p>'+esc(p.body).replace(/https?:\/\/[^\s<]+/g,u=>'<a target="_blank" rel="noopener" href="'+u+'">'+u+'</a>')+'</p>'+'<div class="row writeOnly"><button class=primary onclick="edit('+i+')">Rediger</button><button class=soft onclick="move('+i+')">Flyt</button><button class=end onclick="menu('+i+')">'+icon('more')+'</button></div>')}
function options(j){return data.sections.map((s,i)=>'<option value="'+i+'" '+(i===j?'selected':'')+'>'+esc(s.name)+'</option>').join('')}
function move(i){show('Flyt opslag','<label>Afsnit<select id=dest onchange="positions('+i+')">'+options(idx)+'</select></label><label>Placering<select id=pos></select></label><button class=primary onclick="relocate('+i+',+$(\'dest\').value,+$(\'pos\').value)">Flyt hertil</button>');positions(i)}
function positions(i){let j=+$('dest').value,arr=data.sections[j].posts.filter((p,k)=>j!==idx||i!==k);$('pos').innerHTML=arr.map((p,k)=>'<option value="'+k+'">'+(k+1)+' · Før '+esc((p.title||p.body||dateText(p)).slice(0,39))+'</option>').join('')+'<option value="'+arr.length+'">Sidst</option>';$('pos').value=j===idx?i:arr.length}
async function relocate(i,j,k){if(await change(()=>{let p=current().posts.splice(i,1)[0];idx=j;current().posts.splice(k,0,p)},'Opslaget er flyttet')){const moved=document.querySelector('[data-i="'+k+'"]');if(moved){moved.scrollIntoView({block:'nearest'});moved.classList.add('landed');setTimeout(()=>moved.classList.remove('landed'),1300)}}}
function sections(){show('Alle afsnit',(opt('plus','Nyt afsnit','section(-1)','soft'))+data.sections.map((s,i)=>'<div class=row style="margin:3px 0"><button style="text-align:left;justify-content:start;flex:1;min-width:0;overflow-wrap:anywhere" onclick="go('+i+')">'+esc(s.name)+' ('+s.posts.length+')</button><button class=writeOnly aria-label="Rediger" onclick="section('+i+')">'+icon('edit')+'</button></div>').join(''))}
function section(i){show(i<0?'Nyt afsnit':'Rediger afsnit','<label>Navn<input id=nameField value="'+esc(data.sections[i]?.name)+'"></label><label>Placering<select id=order>'+Array.from({length:data.sections.length+(i<0)},(_,k)=>'<option value="'+k+'" '+(k===(i<0?data.sections.length:i)?'selected':'')+'>'+(k+1)+'</option>').join('')+'</select></label><button class=primary onclick="saveSection('+i+')">Gem afsnit</button>'+(i>=0&&data.sections.length>1?opt('trash','Slet afsnit','deleteSection('+i+')','danger'):'')+opt('plus','Opret et nyt afsnit','section(-1)').repeat(i>=0?1:0))}
function deleteSection(i){if(confirm('Slet afsnittet inklusive '+data.sections[i].posts.length+' opslag?'))change(()=>{data.sections.splice(i,1);idx=Math.min(idx,data.sections.length-1)},'Afsnittet er slettet')}
function saveSection(i){let name=$('nameField').value.trim();if(!name)return $('nameField').focus();change(()=>{let s=i<0?{posts:[]}:data.sections.splice(i,1)[0];s.name=name;idx=+$('order').value;data.sections.splice(idx,0,s)})}
function addMenu(){show('Nyt opslag',opt('camera','Tag et billede','pick(true)')+opt('photo','Vælg et eller flere billeder','pick(false)')+opt('edit','Skriv et tekstopslag','edit(-1)')+opt('plus','Nyt afsnit','section(-1)','soft'))}
async function compress(file){
let url=URL.createObjectURL(file),im=new Image()
try{im.src=url;await im.decode();let c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(im.width,im.height));c.width=im.width*s;c.height=im.height*s;let ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);let result=c.toDataURL('image/jpeg',.84);c.width=c.height=1;if(result.length<30)throw Error();return result}finally{URL.revokeObjectURL(url)}}
function pick(cam,k=-1){
let input=document.createElement('input');input.type='file';input.accept='image/*';input.multiple=!cam&&k<0;if(cam)input.setAttribute('capture','environment')
input.onchange=async()=>{if(!input.files.length)return;let imgs=[]
try{for(let file of input.files){if(k<0)show('Klargør billeder','<p>'+(imgs.length+1)+' af '+input.files.length+'</p>');imgs.push(await compress(file));if(!modal.open)return}
if(k<0)edit(-1,imgs);else{draft[k].img=imgs[0];preview(k)}}catch{alert('Kunne ikke læse billedet. Prøv JPEG eller PNG.');if(k<0)addMenu()}}
input.hidden=true;if(!modal.open)show('Vælg billede','<p>Vælg dine billeder, eller luk vinduet for at gå tilbage.</p>');modal.append(input);input.addEventListener('cancel',()=>{if(k<0)modal.close()});input.click()}
let draft=[]
function preview(k){$('preview'+k).innerHTML=draft[k].img?'<img src="'+esc(draft[k].img)+'"><button class=danger onclick="draft['+k+'].img=\'\';preview('+k+')">Fjern billede</button>':''}
function edit(i,imgs=['']){
let now=new Date();draft=i>=0?[{...selected(i)}]:imgs.map(img=>({img,title:'',body:'',date:new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)}))
show(i>=0?'Rediger opslag':draft.length===1?'Nyt opslag':draft.length+' nye opslag','<label>Afsnit<select id=editDest>'+options(idx)+'</select></label>'+draft.map((p,k)=>'<div class=fields>'+(draft.length>1?'<h3>Billede '+(k+1)+'</h3>':'')+'<div id=preview'+k+'></div><div class=row><button class=soft onclick="pick(true,'+k+')">'+icon('camera')+' Kamera</button><button class=soft onclick="pick(false,'+k+')">'+icon('photo')+' Fotos</button></div><label>Overskrift<input id=t'+k+' value="'+esc(p.title)+'" placeholder="Giv opslaget en titel"></label><label>Beskrivelse<textarea id=b'+k+' placeholder="Skriv om processen …">'+esc(p.body)+'</textarea></label><label>Dato<input type=date id=d'+k+' value="'+esc(p.date)+'"></label></div>').join('')+'<div class=row id=savebar><button onclick="modal.close()">Annuller</button><button class="primary end" onclick="savePosts('+i+',this)">Gem '+(draft.length>1?draft.length+' ':'')+'opslag</button></div>');draft.forEach((p,k)=>preview(k))}
async function savePosts(i,b){
draft.forEach((p,k)=>{p.title=$('t'+k).value.trim();p.body=$('b'+k).value.trim();p.date=$('d'+k).value||p.date})
if(draft.some(p=>!p.title&&!p.body&&!p.img))return alert('Tilføj et billede eller en tekst til hvert opslag.')
let j=+$('editDest').value,k=i>=0&&j===idx?i:data.sections[j].posts.length;b.disabled=true
if(await change(()=>{if(i>=0)current().posts.splice(i,1);idx=j;current().posts.splice(k,0,...draft)}))document.querySelector('[data-i="'+k+'"]').scrollIntoView({block:'center'});b.disabled=false}

function renameBoard(){let t=$('rename').value.trim();if(t)change(()=>data.title=t)}
function search(){show('Søg i alle afsnit','<input type=search placeholder="Søg i opslag og afsnit" oninput="results(this.value)" id=query><div id=results></div>');$('query').focus()}
function results(q){let h='';q=q.trim().toLowerCase();if(q)data.sections.forEach((s,j)=>{if(s.name.toLowerCase().includes(q))h+=opt('list',s.name,'go('+j+')');s.posts.forEach((p,i)=>{if((p.title+' '+p.body).toLowerCase().includes(q))h+=opt('photo',s.name+' · '+(p.title||p.body).slice(0,70),'go('+j+');view('+i+')')})});$('results').innerHTML=h||(q?'Ingen resultater':'')}

function emptyBoard(board){
 const first=countPosts(data)===0
 board.innerHTML=`<section class="empty">
 <svg class="art" viewBox="0 0 160 98" aria-hidden="true">
 <g transform="rotate(-13 53 53)"><rect x="14" y="12" width="82" height="74" rx="8" fill="#d6fa85"/>
 <path d="M25 29H74 M25 40H69 M25 51H58" stroke="#548063" stroke-width="4"/></g>
 <g transform="rotate(9 100 48)"><rect x="55" y="8" width="90" height="79" rx="8" fill="white"/>
 <rect x="62" y="15" width="76" height="54" rx="4" fill="#a5e3db"/>
 <circle cx="119" cy="30" r="8" fill="#fff5a8"/>
 <path d="M62 65L86 32L110 69H62Z" fill="#008377"/><path d="M86 69L111 43L138 65V69Z" fill="#084455"/></g></svg>
 <h2>${first?'Lav dit første opslag':'Tilføj et opslag til afsnittet'}</h2>
 <p>Tag et billede, vælg flere fotos eller start med en tekst. Du kan tilføje en overskrift og beskrivelse til hvert foto.</p>
 <div class="actions"><button class="primary" onclick="pick(true)">${icon('camera')} Kamera</button><button class="glass" onclick="pick(false)">${icon('photo')} Fotos</button><button class="glass" onclick="edit(-1)">${icon('edit')} Tekst</button></div>
 ${first?'<button onclick="settings()">Navngiv portfolio</button><small>Gem en sikkerhedskopi, før du skifter enhed.</small>':''}</section>`
}
function settings(){
 show('Din portfolio','<label>Navn<input id=rename value="'+esc(data.title)+'"></label><button class=primary onclick="renameBoard()">Gem navn</button><hr style="border:1px solid #eee;margin:20px 0"><p>Opslag gemmes i denne browser eller installerede app. Gem en sikkerhedskopi, før du rydder browserdata, skifter enhed eller afinstallerer appen.</p>'+opt('logo','Mine portfolier','catalog()')+opt('list','Administrer afsnit','sections()')+opt('down','Eksportér til PDF','pdfPanel()','soft')+opt('down','Gem sikkerhedskopi','backup()')+opt('move','Indlæs sikkerhedskopi','restore()')+opt('plus','Installér app','installHelp()'))
}
function backup(){
 const blob=new Blob([JSON.stringify({version:1,data})],{type:'application/json'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob)
 a.download='portfolio-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function cleanCopy(input){
 const {version,data:d}=input
 if(version!==1||typeof d?.title!=='string'||!Array.isArray(d.sections)||!d.sections.length)throw Error()
 const sections=d.sections.map(s=>{
   if(typeof s.name!=='string'||!Array.isArray(s.posts))throw Error()
   return {name:s.name,posts:s.posts.map(({title,body,img,date})=>{
     if(![title,body,img,date].every(x=>typeof x==='string')||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date)))throw Error()
     if(img&&(!img.startsWith('data:image/jpeg;base64,/9j/')||/[^a-zA-Z0-9+/=]/.test(img.slice(23))))throw Error()
     return {title,body,img,date}
   })}
 })
 return {title:d.title,sections}
}
function restore(){
 const f=document.createElement('input')
 f.type='file';f.accept='.json,application/json';f.hidden=true;modal.append(f)
 f.onchange=async()=>{
  if(!f.files.length)return
  try{
   const next=cleanCopy(JSON.parse(await f.files[0].text()))
   if(confirm('Erstat den nuværende portfolio med “'+next.title+'” ('+countPosts(next)+' opslag)? Gem først en kopi af dit nuværende arbejde.')){
     await change(()=>{data=next;idx=0},'Sikkerhedskopi indlæst')
   }
  }catch{alert('Filen kunne ikke læses. Vælg en komplet JSON-sikkerhedskopi fra appen.')}
 }
 f.click()
}
let promptEvent
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event})
async function installHelp(){
 if(promptEvent){let ev=promptEvent;promptEvent=null;await ev.prompt();return}
 show('Installér app','<p><b>iPhone</b><br>Åbn siden i Safari. Vælg Del → Føj til hjemmeskærm. Slå Åbn som webapp til, hvis du ser valget. Tryk på Tilføj.</p><p><b>Android</b><br>Åbn siden i Chrome. Brug menuen ⋮ og vælg Installer app eller Føj til startskærm → Installer.</p><p>Start gerne fra hjemmeskærmen, før du tilføjer opslag. Hvis du har arbejdet i browseren, kan du flytte din portfolio med en sikkerhedskopi.</p>')
}
async function shareApp(){
 const url=new URL('./',location.href).href
 if(navigator.share){
  try{await navigator.share({title:'Min portfolio',text:'Lav din egen digitale portfolio',url});return}
  catch(e){if(e.name==='AbortError')return}
 }
 show('Del app','<p>Linket åbner appen med modtagerens egne lokale data. Dine billeder og opslag følger ikke med.</p><input id=appLink readonly><button class=primary style="margin-top:16px" onclick="copyAppLink(this)">Kopiér link</button>')
 $('appLink').value=url
}
async function copyAppLink(b){
 try{await navigator.clipboard.writeText($('appLink').value);b.textContent='Kopieret'}
 catch{$('appLink').select()}
}
async function init(){
 if(location.protocol==='file:')throw Error('Åbn appen via GitHub Pages eller en lokal webserver.')
 await openDB()
 $('logo').innerHTML=icon('logo')
 $('add').innerHTML=icon('plus')+' Nyt opslag'
 $('all').innerHTML=icon('list')+' Afsnit'
 $('settings').innerHTML=icon('more')
 $('search').innerHTML=icon('search')
 $('title').onclick=$('settings').onclick=settings
 $('all').onclick=sections
 $('add').onclick=addMenu
 $('search').onclick=search
 if(!data){
  $('title').textContent='Mine portfolier'
  $('title').onclick=catalog
  for(const el of document.querySelectorAll('header button,nav,#heading'))el.hidden=true
  $('board').innerHTML='<button class="primary" onclick="catalog()">Vælg eller opret portfolio</button>'
  await catalog()
 }else{
 window.onresize=()=>{if(columns!==cols())render();else requestAnimationFrame(updateReadMore)}
 render()
 }
 $('install').hidden=matchMedia('(display-mode: standalone)').matches||!!navigator.standalone
 window.addEventListener('appinstalled',()=>{$('install').hidden=true})
 if('serviceWorker' in navigator){
   try{
    await navigator.serviceWorker.register('./sw.js',{scope:'./'})
    await navigator.serviceWorker.ready
    $('local').textContent='Gemt lokalt · Klar offline'
   }catch{$('local').textContent='Lokal lagring · Kræver net'}
 }
}
init().catch(e=>{$('board').textContent='Kunne ikke åbne appen. '+e.message})
