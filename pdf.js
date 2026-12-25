async function makePDF(title,sections,read,progress){
 const fonts=JSON.parse(new TextDecoder().decode(await read('pdf/fonts.json')))
 const objects=[null,null,null],pages=[],toc=[],enc=new TextEncoder()
 const obj=(...v)=>objects.push(v)-1
 function stream(extra,buf){if(typeof buf==='string')buf=enc.encode(buf);return obj('<< '+extra+' /Length '+buf.byteLength+' >>\nstream\n',buf,'\nendstream')}
 const hex=n=>n.toString(16).padStart(4,'0'),ref=n=>n+' 0 R'
 for(const [i,f] of fonts.entries()){
  let bytes=await read('pdf/'+i+'.ttf'),file=stream('/Length1 '+bytes.byteLength,bytes)
  let desc=obj('<< /Type /FontDescriptor /FontName /'+f.name+' /Flags 32 /FontBBox [-1100 -500 2000 1400] /ItalicAngle 0 /Ascent 928 /Descent -236 /CapHeight 730 /StemV 90 /FontFile2 '+ref(file)+' >>')
  let cid=obj('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /'+f.name+' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+ref(desc)+' /CIDToGIDMap /Identity /W [0 ['+f.w.join(' ')+']] >>')
  let map='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'
  const pairs=Object.entries(f.map)
  for(let k=0;k<pairs.length;k+=90){let batch=pairs.slice(k,k+90);map+=batch.length+' beginbfchar\n'+batch.map(([c,g])=>'<'+hex(g)+'> <'+hex(+c)+'>').join('\n')+'\nendbfchar\n'}
  let unicode=stream('',map+'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend')
  f.id=obj('<< /Type /Font /Subtype /Type0 /BaseFont /'+f.name+' /Encoding /Identity-H /DescendantFonts ['+ref(cid)+'] /ToUnicode '+ref(unicode)+' >>')
 }
 const ink='0.075 0.18 0.21',teal='0.01 0.40 0.37',muted='0.30 0.40 0.43',light='0.83 0.89 0.88'
 let pg,y=0,done=0,total=sections.reduce((n,s)=>n+s.posts.length,0)
 const glyphs=(s,b)=>Array.from(s.normalize('NFC'),c=>fonts[b].map[c.codePointAt(0)]||fonts[b].map[65533])
 const width=(s,size,b=0)=>glyphs(s,b).reduce((n,g)=>n+fonts[b].w[g],0)*size/1000
 function text(s,x,top,size,b=0,color=ink){pg.ops+='BT /F'+b+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+(842-top)+' Tm <'+glyphs(s,b).map(hex).join('')+'> Tj ET\n'}
 function box(x,top,w,h,c){pg.ops+=c+' rg '+x+' '+(842-top-h)+' '+w+' '+h+' re f\n'}
 function wrap(str,max,size,b=0){
  if(!str)return []
  let out=[]
  for(let p of str.split(/\r?\n/)){
   let line=''
   for(let word of p.trim().split(/\s+/)){
    if(line&&width(line+' '+word,size,b)>max){out.push(line);line=''}
    if(width(word,size,b)>max){for(let c of word){if(width(line+c,size,b)>max){out.push(line);line=''}line+=c}}
    else line+=(line?' ':'')+word
   }
   out.push(line)
  }
  return out
 }
 function fit(s,max,size,b){let w=width(s,size,b);return w>max?size*max/w:size}
 function page(name,target){
  pg={ops:'',imgs:[]};target.push(pg)
  box(36,33,5,21,teal);text(title,50,48,fit(title,500,12,1),1,teal)
  text(name,36,89,fit(name,523,22,1),1);box(36,104,523,1,light);y=123
 }
 function jpeg(bytes){
  let d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(d.getUint16(0)!==0xffd8)throw Error('Ugyldig JPEG')
  for(let i=2;i+8<bytes.length;){
   let tag=d.getUint16(i),size=d.getUint16(i+2)
   if([0xffc0,0xffc1,0xffc2].includes(tag)){
    let h=d.getUint16(i+5),w=d.getUint16(i+7)
    return {w,h,id:stream('/Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',bytes)}
   }
   if(size<2)break;i+=size+2
  }
  throw Error('Ukendt billedformat')
 }
 const index=[]
 for(let s of sections){
  page(s.name,pages);index.push({name:s.name,start:pages.length,n:s.posts.length})
  for(let [i,p] of s.posts.entries()){
   progress(++done,total)
   let img=p.img?jpeg(await read(p.img)):null
   let x=img?288:36,w=559-x
   let lines=[...wrap(p.title,w,13,1).map(t=>[t,13,1,18]),...wrap(p.body,w,10.5).map(t=>[t,10.5,0,t?15:9])]
   const scale=img?Math.min(232/img.w,280/img.h):0,ih=img?Math.round(img.h*scale):0
   let height=Math.max(ih,24+lines.reduce((n,l)=>n+l[3],0))
   if(y>123&&y+Math.min(height,660)>785)page(s.name,pages)
   let start=y
   if(img){
    let iw=Math.round(img.w*scale)
    pg.imgs.push(img.id);pg.ops+='q '+iw+' 0 0 '+ih+' '+(36+(232-iw)/2)+' '+(842-y-ih)+' cm /I'+img.id+' Do Q\n'
   }
   const label='OPSLAG '+String(i+1).padStart(2,'0')
   text(label+'   ·   '+new Date(p.date+'T12:00').toLocaleDateString('da-DK',{day:'numeric',month:'long',year:'numeric'}),x,y+10,9,1,teal);y+=23
   let bottom=start+ih
   for(let [t,size,b,step] of lines){
    if(y+step>786){page(s.name,pages);text(label+'   ·   FORTSAT',36,y+10,9,1,teal);y+=23;bottom=0;x=36}
    text(t,x,y+size,size,b);y+=step
   }
   y=Math.max(bottom,y)+15;if(y<780)box(36,y,523,.6,light);y+=16
  }
 }
 if(index.length>1){
  page('Indhold',toc)
  text(index.length+' afsnit   ·   '+total+' opslag',36,140,11,0,muted);y=166
  for(let [i,it] of index.entries()){
   if(y>750)page('Indhold',toc)
   text(String(i+1).padStart(2,'0'),36,y+16,10,1,teal)
   text(it.name,68,y+16,fit(it.name,343,11,1),1)
   text(it.n+' opslag',423,y+16,9,0,muted)
   it.pg=pg;it.top=y+16;box(36,y+27,523,.6,light);y+=34
  }
  for(let it of index){pg=it.pg;text('s. '+(it.start+toc.length),517,it.top,10,1,teal)}
 }
 const all=toc.concat(pages),kids=[]
 for(let [i,p] of all.entries()){
  pg=p;box(36,800,523,.8,light);text('Side '+(i+1)+' af '+all.length,471,820,9,0,muted)
  const contents=stream('',p.ops)
  kids.push(ref(obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F0 '+ref(fonts[0].id)+' /F1 '+ref(fonts[1].id)+' >> /XObject << '+p.imgs.map(id=>'/I'+id+' '+ref(id)).join(' ')+' >> >> /Contents '+ref(contents)+' >>')))
 }
 objects[1]=['<< /Type /Catalog /Pages 2 0 R /Lang (da-DK) >>'];objects[2]=['<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>']
 const chunks=[],offsets=[];let offset=0
 function add(part){chunks.push(part);offset+=typeof part==='string'?part.length:part.byteLength}
 add('%PDF-1.7\n')
 for(let i=1;i<objects.length;i++){offsets.push(String(offset).padStart(10,'0')+' 00000 n \n');add(i+' 0 obj\n');objects[i].forEach(add);add('\nendobj\n')}
 add('xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.join('')+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n')
 return {blob:new Blob(chunks,{type:'application/pdf'}),pages:all.length}
}
let pdfLink='',pdfFile=null,pdfRun=0
function pdfPanel(){
 show('Eksportér til PDF','<label>Indhold<select id="pdfScope"><option value="all">Hele portfolien</option>'+data.sections.map((s,i)=>'<option value="'+i+'" '+(s.posts.length?'':'disabled')+'>'+esc(s.name)+' ('+s.posts.length+')</option>').join('')+'</select></label><p>PDF’en viser alle billeder og hele teksten i den rækkefølge, du har valgt. Tomme afsnit springes over.</p><p class=tiny>Du eksporterer den version, der vises på denne enhed.</p><button class=primary onclick="exportBoard()">Opret PDF</button>')
}
async function exportBoard(){
 const scope=$('pdfScope').value,sections=structuredClone((scope==='all'?data.sections:[data.sections[+scope]]).filter(s=>s.posts.length))
 if(!sections.length)return alert('Der er ingen opslag at eksportere.')
 const run=++pdfRun,title=data.title,abort=new AbortController()
 const cancel=()=>{abort.abort();if(run===pdfRun)pdfRun++}
 modal.addEventListener('close',cancel,{once:true})
 show('Opretter PDF','<progress id=pdfBar style="width:100%;accent-color:#096457"></progress><p id=pdfInfo role=status>Henter skrifttyper …</p><button class=soft onclick="modal.close()">Annuller</button>')
 try{
  const read=async path=>{
   if(path.startsWith('data:image/jpeg;base64,'))return Uint8Array.from(atob(path.split(',')[1]),c=>c.charCodeAt(0))

   const response=await fetch(path,{signal:abort.signal})
   if(!response.ok||response.headers.get('Content-Type')?.includes('text/html'))throw Error('Kunne ikke hente fil')
   return new Uint8Array(await response.arrayBuffer())
  }
  const {blob,pages}=await makePDF(title,sections,read,(i,n)=>{
   if(run!==pdfRun)throw Error()
   $('pdfInfo').textContent='Behandler opslag '+i+' af '+n+' …';$('pdfBar').max=n;$('pdfBar').value=i
  })
  if(run!==pdfRun)return
  const name=(title+(scope==='all'?'':' - '+sections[0].name)).replace(/[\\/:*?"<>|]/g,'-').slice(0,120)+'.pdf'
  pdfFile=new File([blob],name,{type:'application/pdf'})
  if(pdfLink)URL.revokeObjectURL(pdfLink)
  pdfLink=URL.createObjectURL(pdfFile)
  const share=navigator.canShare?.({files:[pdfFile]})
  show('PDF klar','<p>'+esc(name)+'</p><p class=tiny>'+pages+' '+(pages===1?'side':'sider')+' · '+(blob.size/1000000).toLocaleString('da-DK',{maximumFractionDigits:1})+' MB</p><div class=row style="flex-wrap:wrap"><a class=primary style="display:inline-flex;align-items:center;min-height:44px;border-radius:12px;text-decoration:none" download="'+esc(name)+'" href="'+pdfLink+'">Hent PDF</a>'+(share?'<button class=soft onclick="sharePDF()">Del PDF</button>':'')+'<a target="_blank" rel="noopener" href="'+pdfLink+'">Åbn PDF</a></div><p class=tiny>På iPhone kan du vælge Del og derefter Gem i Filer.</p>')
 }catch(e){if(run===pdfRun&&modal.open)show('PDF kunne ikke oprettes','<p>Kontrollér internetforbindelsen, og prøv igen. Du kan også eksportere ét afsnit ad gangen.</p><button class=primary onclick="pdfPanel()">Tilbage</button>')}
 finally{modal.removeEventListener('close',cancel)}
}
async function sharePDF(){try{await navigator.share({files:[pdfFile]})}catch(e){if(e.name!=='AbortError')alert('Brug Hent PDF eller Åbn PDF i stedet.')}}
