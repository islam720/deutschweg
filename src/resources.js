'use strict';
// Browser-only personal library. No source documents or links are uploaded to a server.
const ResourceLibrary=(()=>{
 const DB='deutschweg-sources-v1',STORE='sources',MAX=100*1024*1024;
 let dbPromise,rows=[],loading=false,loaded=false,problem='',query='',kind='all';
 const el=id=>document.getElementById(id);
 function openDB(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   if(!('indexedDB' in window)){reject(new Error('Dieser Browser unterstützt keine lokale Dateispeicherung.'));return}
   const request=indexedDB.open(DB,1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'id'});};
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('Schließe andere offene Tabs der Website und versuche es erneut.'));
  }).catch(e=>{dbPromise=null;throw e;});
  return dbPromise;
 }
 async function tx(mode,fn){
  const db=await openDB();
  return new Promise((resolve,reject)=>{
   let req;const t=db.transaction(STORE,mode);
   t.oncomplete=()=>resolve(req?.result);t.onabort=()=>reject(t.error||new Error('Speichern fehlgeschlagen'));t.onerror=()=>reject(t.error);
   try{req=fn(t.objectStore(STORE))}catch(e){t.abort();reject(e)}
  });
 }
 const id=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
 const fmt=n=>n>1024*1024?(n/1024/1024).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
 function parseLink(value,type){
  let raw=value.trim(),u;try{u=new URL(raw.startsWith('https://')?raw:raw.startsWith('http://')?raw:'https://'+raw)}catch{return null}
  if(u.protocol!=='https:'||u.username||u.password)return null;
  let host=u.hostname.toLowerCase(),path=u.pathname;
  if(type==='booklink'){
   if(!['drive.google.com','docs.google.com','www.dropbox.com','dropbox.com','onedrive.live.com','1drv.ms'].includes(host))return null;
   return {url:u.href,kind:'booklink'};
  }
  if(!['youtube.com','www.youtube.com','m.youtube.com','youtu.be','music.youtube.com'].includes(host))return null;
  if(host==='youtu.be'){
   let v=path.split('/').filter(Boolean)[0];if(!/^[A-Za-z0-9_-]{11}$/.test(v||''))return null;
   return {kind:'video',url:'https://www.youtube.com/watch?v='+v};
  }
  let v=u.searchParams.get('v');
  if(path==='/watch'&&/^[A-Za-z0-9_-]{11}$/.test(v||''))return {kind:'video',url:'https://www.youtube.com/watch?v='+v};
  let short=path.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})(?:\/|$)/);
  if(short)return {kind:'video',url:'https://www.youtube.com/watch?v='+short[1]};
  let pl=u.searchParams.get('list');if(path==='/playlist'&&/^[A-Za-z0-9_-]+$/.test(pl||''))return {kind:'playlist',url:'https://www.youtube.com/playlist?list='+pl};
  if(/^\/(?:@[^/]+|channel\/[A-Za-z0-9_-]+|c\/[^/]+|user\/[^/]+)(?:\/[^/]*)?$/.test(path))return {kind:'channel',url:'https://www.youtube.com'+path.replace(/\/$/,'')};
  return null;
 }
 const kindLabel=k=>({book:'Buch / Datei',booklink:'Buchlink',video:'Video YouTube',channel:'Kanal YouTube',playlist:'Playlist'})[k]||'Quelle';
 function notify(text){const s=el('resourceStatus');if(s)s.textContent=text;toast(text)}
  function countLabel(n){return n===1?'1 Quelle':n+' Quellen'}
  function updateRows(){
   if(view!=='resources')return;const list=el('resourceList');if(!list)return;
   let selected=rows.filter(r=>(kind==='all'||kind==='books'&&['book','booklink'].includes(r.kind)||kind==='youtube'&&!['book','booklink'].includes(r.kind))&&(r.title+' '+(r.notes||'')+' '+(r.level||'')+' '+(r.url||'')).toLowerCase().includes(query.toLowerCase()));
   el('resourceCount').textContent=countLabel(rows.length);
   el('resourceBooks').textContent=rows.filter(r=>['book','booklink'].includes(r.kind)).length;
   el('resourceYouTube').textContent=rows.filter(r=>!['book','booklink'].includes(r.kind)).length;
   list.innerHTML=loading?'<div class=empty>Bibliothek wird geöffnet…</div>':problem?'<div class=resourceWarning>'+esc(problem)+'</div>':selected.length?selected.map(card).join(''):'<div class=empty><b>'+(!rows.length?'Deine Bibliothek ist bereit für die erste Quelle':'Keine passenden Quellen')+'</b><p>'+(!rows.length?'Füge oben ein Buch oder einen Kanal hinzu.':'Ändere Filter oder Suchbegriff.')+'</p></div>';
   document.querySelectorAll('[data-resource-filter]').forEach(b=>{b.classList.toggle('selected',b.dataset.resourceFilter===kind);b.setAttribute('aria-pressed',String(b.dataset.resourceFilter===kind))});
  }
  function card(r){
   return '<article class=resourceCard><div class=resourceCardTop><div class="resourceIcon '+(r.kind==='book'||r.kind==='booklink'?'book':'video')+'">'+(r.kind==='book'||r.kind==='booklink'?'PDF / Buch':'▶')+'</div><div class=resourceTitle>'+tag(kindLabel(r.kind))+' '+tag(r.level||'A1')+'<h3 dir=auto>'+esc(r.title)+'</h3>'+(r.kind==='book'?'<p class=caption dir=auto>'+esc(r.filename)+' · '+fmt(r.size)+'</p>':'<p class=resourceUrl dir=ltr>'+esc(r.url)+'</p>')+(r.notes?'<p class=resourceNote dir=auto>'+esc(r.notes)+'</p>':'')+'</div></div><div class=actions>'+(r.kind==='book'?'<button data-resource-open="'+esc(r.id)+'">Buch öffnen</button><button data-resource-download="'+esc(r.id)+'">Herunterladen</button>':'<a class=resourceButton href="'+esc(r.url)+'" target=_blank rel="noopener noreferrer">Quelle öffnen</a>')+'<button class=primary data-resource-share="'+esc(r.id)+'">'+(r.kind==='book'?'Datei teilen':'Link teilen')+'</button><button data-resource-edit="'+esc(r.id)+'">Bearbeiten</button><button class=resourceRemove data-resource-delete="'+esc(r.id)+'">Löschen</button></div></article>';
  }
  async function refresh(){
   loading=true;problem='';updateRows();
   try{rows=(await tx('readonly',s=>s.getAll())).sort((a,b)=>b.updated-a.updated);loaded=true}catch(e){problem='Bibliothek konnte nicht geöffnet werden. Aktiviere lokale Speicherung oder nutze einen anderen Browser.';console.warn(e)}
   loading=false;updateRows();
  }
  const levelOptions='<option>A0</option><option selected>A1</option><option>A2</option><option>A2.1</option><option>A2.2</option><option>B1</option><option>B2</option><option value="Verschiedene">Verschiedene Niveaus</option>';
  function viewHTML(){
   return section('Meine Bibliothek','<span class=tag id=resourceCount>'+countLabel(rows.length)+'</span>')+
    '<div class=resourceHero><div><div class=eyebrow>DEINE LERNBIBLIOTHEK</div><h2>Deine Bücher und Kanäle an einem Ort.</h2><p>Füge Deutschbücher, deine Lernmaterialien, Kanäle und Videos auf YouTube hinzu. Ordne sie nach Niveau und speichere Notizen.</p></div><div class=resourceTotals><div><b id=resourceBooks>0</b><span>Bücher und Links</span></div><div><b id=resourceYouTube>0</b><span>YouTube</span></div></div></div>'+
    '<div class=resourceForms><form id=bookForm class=panel><span class=tag>Bücher</span><h2>Buch oder Datei hinzufügen</h2><label class=filePicker for=bookFiles><b>Dateien vom Gerät auswählen</b><small>PDF, EPUB, DOCX, TXT · bis 100 MB pro Datei, abhängig vom freien Browserspeicher</small><input id=bookFiles name=files type=file multiple accept=".pdf,.epub,.docx,.txt,application/pdf,application/epub+zip,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label><label>Niveau<select name=level>'+levelOptions+'</select></label><label>Notizen (optional)<textarea name=notes rows=2 placeholder="z. B.: Kapitel 9 – Wortschatz"></textarea></label><button type=submit class=primary>Bücher zur Bibliothek hinzufügen</button></form>'+
    '<form id=linkForm class=panel><span class=tag>Links & Videos</span><h2>Link hinzufügen</h2><label>Quellentyp<select name=type id=resourceLinkType><option value=youtube>Kanal / Video / Playlist YouTube</option><option value=booklink>Buch auf Google Drive oder einem Dateidienst</option></select></label><label>Link<input name=url dir=ltr type=text inputmode=url required placeholder="https://www.youtube.com/@…"></label><label>Name der Quelle (optional)<input name=title maxlength=160 placeholder="Name des Kanals oder Buchs"></label><label>Niveau<select name=level>'+levelOptions+'</select></label><label>Notizen (optional)<textarea name=notes rows=2 placeholder="Lektion oder Thema für die Zusammenfassung"></textarea></label><button type=submit class=primary>Link speichern</button></form></div>'+
    '<div class=resourceWarning><b>Deine Privatsphäre:</b> Bücher und Links bleiben ausschließlich lokal in diesem Browser (IndexedDB) und werden nicht automatisch an einen Server übermittelt. Mit „Quellenliste exportieren“ sicherst du deine Linkliste jederzeit als JSON. Bewahre Originaldateien immer separat auf – beim Löschen der Browserdaten wird der lokale Speicher geleert.</div>'+
    '<p id=resourceStatus role=status aria-live=polite></p><div class=sectionHeading><h2>Meine Quellen</h2><div class=actions><button data-resource-copylist>Linkliste kopieren</button><button data-resource-export>Quellenliste exportieren</button></div></div><div class="filters resourceFilters"><button data-resource-filter=all>Alle</button><button data-resource-filter=books>Bücher</button><button data-resource-filter=youtube>YouTube</button><input id=resourceSearch value="'+esc(query)+'" placeholder="Deine Quellen durchsuchen" aria-label="Deine Quellen durchsuchen"></div><div id=resourceList class=resourceList></div>'+
    '<div class=panel><h2>Integrierte Lernbasis (A0–B2)</h2><p>Alle 12 Kapitel von A1 sowie 37 ergänzende A2-Grammatiklektionen enthalten eigene Erklärungen und Übungen. Öffentliche Empfehlungen findest du in der Quellenübersicht.</p><div class=actions>'+btn('Öffentliche Quellen öffnen','data-view=catalog')+'<a class=resourceButton href="https://abcgerman.de/levels/a2" target=_blank rel="noopener noreferrer">ABC German A2 – Referenz</a></div></div>';
  }
  function mount(){updateRows();if(!loaded&&!loading)refresh()}
  function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
  async function copy(text){
   try{await navigator.clipboard.writeText(text);notify('In die Zwischenablage kopiert.')}catch{const d=document.createElement('dialog');d.className='resourceDialog';d.innerHTML='<h2>Text kopieren</h2><textarea aria-label="Text zum Kopieren" rows=6></textarea><button type=button>Schließen</button>';d.querySelector('textarea').value=text;d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal();d.querySelector('textarea').select()}
  }
  function description(r){return (r.title||kindLabel(r.kind))+' | '+(r.level||'A1')+(r.url?'\n'+r.url:'')+(r.notes?'\nNotizen: '+r.notes:'')}
  async function share(r){
   if(r.kind==='book'){
    const full=r;if(!full?.blob){notify('Datei nicht gefunden. Füge sie erneut hinzu.');return}
    const file=new File([full.blob],r.filename,{type:full.blob.type||'application/octet-stream'});
    if(navigator.share&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:r.title,text:'Quelle DeutschWeg: '+r.title});return}catch(e){if(e.name==='AbortError')return;}}
    download(full.blob,r.filename);notify('Datei heruntergeladen.');
   }else{
    const txt='Lernquelle aus DeutschWeg:\n'+description(r);
    if(navigator.share){try{await navigator.share({title:r.title,text:txt,url:r.url});return}catch(e){if(e.name==='AbortError')return;}}
    await copy(txt);
   }
  }
  function edit(r){
   const d=document.createElement('dialog');d.className='resourceDialog';
   d.innerHTML='<form id=resourceEditForm><h2>Quelle bearbeiten</h2><label>Quellenname<input name=title required maxlength=160></label><label>Niveau<select name=level>'+levelOptions+'</select></label><label>Notizen<textarea name=notes rows=3></textarea></label><div class=actions><button class=primary type=submit>Speichern</button><button type=button id=cancelEdit>Abbrechen</button></div></form>';
   const form=d.querySelector('form');form.elements.title.value=r.title;form.elements.level.value=r.level==='متنوع'?'Verschiedene':(r.level||'A1');form.elements.notes.value=r.notes||'';d.querySelector('#cancelEdit').onclick=()=>d.close();d.onclose=()=>d.remove();form.onsubmit=async e=>{e.preventDefault();try{await tx('readwrite',s=>s.put({...r,title:form.elements.title.value.trim(),level:form.elements.level.value,notes:form.elements.notes.value.trim(),updated:Date.now()}));d.close();await refresh();notify('Quelle aktualisiert')}catch{notify('Änderung konnte nicht gespeichert werden')}};document.body.append(d);d.showModal();
  }
  document.addEventListener('submit',async e=>{
   if(!['bookForm','linkForm'].includes(e.target.id))return;e.preventDefault();const form=e.target,data=new FormData(form),button=form.querySelector('button[type=submit]');button.disabled=true;
   try{
    if(form.id==='bookForm'){
     const files=[...form.elements.files.files];if(!files.length){notify('Wähle zuerst ein Buch oder eine Datei.');return}
     let added=0,skipped=0;
     for(const file of files){
      if(file.size>MAX||!file.size||!/\.(pdf|epub|docx|txt)$/i.test(file.name)){skipped++;continue}
      if(rows.some(r=>r.kind==='book'&&r.filename===file.name&&r.size===file.size&&r.modified===file.lastModified)){skipped++;continue}
      const record={id:id(),kind:'book',title:file.name.replace(/\.[^.]+$/,''),filename:file.name,size:file.size,modified:file.lastModified,blob:file,level:data.get('level'),notes:String(data.get('notes')||'').trim(),updated:Date.now()};
      try{await tx('readwrite',s=>s.add(record));added++;rows.push(record)}catch(err){skipped++;console.warn(err)}
     }
     form.reset();await refresh();notify('Hinzugefügt: '+added+' Dateien.'+(skipped?' Nicht hinzugefügt: '+skipped+' (Duplikat, Format/Größe nicht unterstützt oder Speicher voll).':''));
    }else{
     const link=parseLink(String(data.get('url')||''),data.get('type'));
     if(!link){notify('Gib einen gültigen YouTube-Link oder einen Buchlink über HTTPS von einem unterstützten Dateidienst ein.');return}
     if(rows.some(r=>r.url===link.url)){notify('Dieser Link ist bereits in deiner Bibliothek.');return}
     await tx('readwrite',s=>s.add({id:id(),...link,title:String(data.get('title')||'').trim()||kindLabel(link.kind)+(link.kind==='channel'?' · '+new URL(link.url).pathname:''),level:data.get('level'),notes:String(data.get('notes')||'').trim(),updated:Date.now()}));form.reset();await refresh();notify('Quelle in deiner Bibliothek gespeichert.');
    }
   }catch(err){console.warn(err);notify('Speichern fehlgeschlagen. Prüfe Speicher und Browser.')}finally{button.disabled=false}
  });
  document.addEventListener('change',e=>{if(e.target.id==='resourceLinkType'){const input=el('linkForm').elements.url;input.placeholder=e.target.value==='booklink'?'https://drive.google.com/…':'https://www.youtube.com/@…'}});
  document.addEventListener('input',e=>{if(e.target.id==='resourceSearch'){query=e.target.value;updateRows()}});
  document.addEventListener('click',async e=>{
   const b=e.target.closest('button');if(!b)return;const d=b.dataset;
   if(d.resourceFilter){kind=d.resourceFilter;updateRows();return}
   if(d.resourceCopylist!==undefined){const links=rows.filter(r=>r.url);if(!links.length){notify('Füge zuerst Links hinzu. Lokale Bücher musst du als Datei teilen.');return}await copy('Meine DeutschWeg-Linkliste:\n\n'+links.map(description).join('\n\n'));return}
   if(d.resourceExport!==undefined){download(new Blob([JSON.stringify(rows.map(({blob,...meta})=>meta),null,2)],{type:'application/json'}),'deutschweg-sources.json');notify('Quellenliste exportiert (ohne Buchinhalte).');return}
   const rid=d.resourceOpen||d.resourceDownload||d.resourceShare||d.resourceEdit||d.resourceDelete;if(!rid)return;
   const r=rows.find(x=>x.id===rid);if(!r)return;
   try{
    if(d.resourceOpen){if(!r.blob)return;const u=URL.createObjectURL(r.blob);const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(u),120000)}
    if(d.resourceDownload)download(r.blob,r.filename);
    if(d.resourceShare)await share(r);
    if(d.resourceEdit)edit(r);
    if(d.resourceDelete&&confirm('Diese Quelle aus der lokalen Bibliothek löschen?')){await tx('readwrite',s=>s.delete(r.id));await refresh();notify('Quelle aus der lokalen Bibliothek entfernt.')}
   }catch(err){console.warn(err);notify('Vorgang fehlgeschlagen. Versuche es erneut.')}
  });
  return {viewHTML,mount,parseLink};
})();
