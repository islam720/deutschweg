'use strict';
const WordLab=(()=>{
 const {db,norm}=WORDLAB_DATA;
 const levels=['A0','A1','A2','B1','B2'];
 const L=c=>c.level.slice(0,2);
 const excludedPlural=new Set(['Nachrichten','Kosten','Pommes frites','Klamotten','Haushaltswaren','Schreibwaren','Spielwaren','Öffnungszeiten','Daten','Papiere','Leute','Spaghetti','USA','Schmerzen','Nebenkosten','Eltern','Großeltern','Geschwister','Pommes','Zwillinge']);
 function gender(w){
  const txt=String(typeof w==='string'?w:w?.de||'').trim();
  const form=String(typeof w==='object'&&w?w.form||'':'');
  if(!txt)return {code:'other',art:'',rest:''};
  const dual=/^(der\/die|die\/der)\s+(.+)$/.exec(txt);
  if(dual)return {code:'mf',art:dual[1],rest:dual[2]};
  const m=/^(der|die|das)\s+([A-ZÄÖÜ].*)$/.exec(txt);
  if(!m)return {code:'other',art:'',rest:txt};
  const art=m[1],rest=m[2],head=rest.replace(/,.*$/,'').replace(/\s*\(.*\)$/,'').trim();
  const isPlural=art==='die'&&(/^Plural\b|\(Pl\.\)|\bPl\./i.test(form)||/\(Pl\.\)/i.test(txt)||excludedPlural.has(head));
  if(isPlural)return {code:'pl',art:'die (Pl.)',rest};
  const code=art==='der'?'m':art==='die'?'f':'n';
  return {code,art,rest};
 }
 const isMasked=()=>!!(typeof state!=='undefined'&&state&&state.genderMask);
 function renderWord(w,masked=false){
  const txt=String(typeof w==='string'?w:w?.de||'');
  const g=gender(w);
  if(masked||g.code==='other')return esc(txt);
  return '<span class="gBadge g-'+g.code+'">'+esc(g.art)+'</span><span class="gNoun g-'+g.code+'">'+esc(g.rest)+'</span>';
 }
 function genderLegend(showToggle=false){
  const masked=isMasked();
  return '<div class=gLegend><div class=gLegendItems><span class="gChip g-m"><i></i>der · Maskulin</span><span class="gChip g-f"><i></i>die · Feminin</span><span class="gChip g-n"><i></i>das · Neutrum</span><span class="gChip g-pl"><i></i>die (Pl.) · Plural</span></div>'+(showToggle?'<button type=button class=gMaskBtn data-gender-mask aria-pressed="'+masked+'">'+(masked?'Test-Modus aktiv: Farben ausgeblendet':'Farben im Test ausblenden')+'</button>':'')+'</div>';
 }
 function genderFilters(active,attr){
  const items=[['all','Alle',''],['m','der','g-m'],['f','die','g-f'],['n','das','g-n'],['pl','die (Pl.)','g-pl'],['other','Verb / Sonstige','g-other']];
  return '<div class=gFilters role=group aria-label="Nach Genus filtern">'+items.map(([k,l,cls])=>'<button type=button '+attr+'="'+k+'" aria-pressed="'+(active===k)+'" class="'+(cls?cls+' ':'')+(active===k?'selected':'')+'">'+l+'</button>').join('')+'</div>';
 }
 function article(w){
  const m=/^(der|die|das)\s+([A-ZÄÖÜ][^,]+?)(?:,.*)?$/.exec(w.de);
  if(!m||/\//.test(m[2])||/^Plural\b/i.test(w.form||'')||excludedPlural.has(m[2].trim()))return null;
  return {value:m[1],noun:m[2].trim()};
 }
 const typeLabel={base:'Einfaches Verb · Verb ohne trennbare Vorsilbe',sep:'Trennbares Verb',non:'Untrennbares Verb',noun:'Nomen',adj:'Adjektiv'};
 const PREP_QUIZ={
 warten:['Ich warte ___ den Bus.','auf','mit','bei','warten auf + Akk.'],
 bewerben:['Ich bewerbe mich ___ eine Stelle.','um','mit','von','sich um + Akk. bewerben'],
 antworten:['Ich antworte ___ die Frage.','auf','nach','bei','antworten auf + Akk.'],
 fragen:['Ich frage die Lehrerin ___ dem Wort.','nach','für','durch','jemanden nach + Dat. fragen'],
 helfen:['Ich helfe dir ___ der Aufgabe.','bei','durch','ohne','helfen bei + Dat.'],
 einladen:['Ich lade dich ___ meiner Geburtstagsfeier ein.','zu','für','durch','einladen zu + Dat. (jemanden zu etwas einladen).'],
 anmelden:['Ich melde mich ___ den Kurs an.','für','mit','bei','sich für + Akk. anmelden'],
 sprechen:['Ich spreche ___ meiner Kollegin.','mit','für','durch','sprechen mit + Dat.'],
 passen:['Die Farbe passt ___ dem Mantel.','zu','für','durch','passen zu + Dat.'],
 einsteigen:['Ich steige ___ den Bus ein.','in','mit','aus','einsteigen in + Akk.'],
 aussteigen:['Ich steige ___ dem Zug aus.','aus','für','durch','aussteigen aus + Dat.'],
 klopfen:['Ich klopfe ___ die Tür.','an','mit','bei','klopfen an + Akk.'],
 bezahlen:['Ich bezahle ___ meiner Karte.','mit','für','gegen','mit + Dat. (Zahlungsmittel)'],
 tauschen:['Ich tausche mein Buch ___ ein anderes.','gegen','mit','bei','tauschen gegen + Akk.'],
 Bewerbung:['Meine Bewerbung ___ die Stelle ist fertig.','um','mit','von','Bewerbung um + Akk.'],
 Antwort:['Die Antwort ___ die Frage ist richtig.','auf','bei','mit','Antwort auf + Akk.'],
 freundlich:['Sie ist freundlich ___ allen.','zu','für','durch','freundlich zu + Dat.'],
 };
 const preps=Object.fromEntries(Object.entries(PREP_QUIZ).map(([x,v])=>[norm(x),v]));
 const ref='<p class="caption">Die Analyse erklärt den heutigen Wortstamm und die Wortbildung (Wortbausteine), nicht die historische Etymologie. Präpositionen zeigen wichtige Verbindungen, nicht alle Möglichkeiten. Weitere Regeln: <a href="https://grammis.ids-mannheim.de/systematische-grammatik/2268" target="_blank" rel="noopener noreferrer">IDS · Komposita</a> · <a href="https://grammis.ids-mannheim.de/progr%40mm/6922" target="_blank" rel="noopener noreferrer">IDS · Trennbare Verben</a>.</p>';
 const rows=()=>chapters.flatMap(c=>(CHAPTER_GLOSSARY[c.id]||c.words).map((w,i)=>({...w,id:c.id+'::'+w.de,chapter:c.id,level:L(c),label:c.title,analysis:db[norm(w.de)],article:article(w),gender:gender(w)})));
 // Conservative whole-word counts: remove known articles/inflection labels but not compounds.
 // Separately report multiword phrases; counts are normalized headwords, not exam thresholds.
 function headword(w){
  return w.de.normalize('NFC').trim().replace(/^(?:der\/die|der\/das|die\/das|der|die|das)\s+/,'').replace(/,.*$/,'').replace(/\s*\(sich\)$/,'').replace(/^sich\s+/,'').replace(/\s*\+\s*(?:Akk(?:usativ)?|Dat(?:iv)?|Gen(?:itiv)?|Nom(?:inativ)?)(?:\.)?$/i,'').replace(/\s*\(.*\)$/,'').replace(/\|/g,'').trim();
 }
 function coverage(list=rows()){
  const keys=new Set(),phrases=new Set();
  for(const w of list){const h=headword(w);if(!h)continue;
   if(/^[A-Za-zÄÖÜäöüß]+(?:-[A-Za-zÄÖÜäöüß]+)*$/.test(h)&&!['der','die','das','ein','eine'].includes(h)){
    keys.add(h.toLocaleLowerCase('de'));
   }else phrases.add(h.toLocaleLowerCase('de'));
  }
  return {words:keys.size,phrases:phrases.size,entries:list.length};
 }
  function coverageHTML(all){
   const goal=5000,total=coverage(all);
   return '<section class=panel><div class=sectionHeading><h2>Ziel Wortschatz bis B2</h2>'+tag(total.words+' / mehr als '+goal)+'</div><p><b>'+total.words.toLocaleString('de-DE')+' verschiedene Wörter (ca.)</b> nach Zusammenfassung von Artikeln und wiederholten Formen, sowie '+total.phrases+' Mehrwortausdrücke (separat gezählt). Das Lernziel sind über 5.000 nützliche Wörter, keine offizielle Bestehensgrenze für B2. Ein Eintrag allein bedeutet nicht, dass du das Wort beherrschst.</p><div class=bar><span style="width:'+Math.min(100,100*total.words/goal)+'%"></span></div><div class=statgrid>'+levels.map(l=>{const r=coverage(all.filter(w=>w.level===l));const cs=chapters.filter(c=>L(c)===l),expanded=cs.filter(c=>c.rich||c.vocabularyExpanded).length;return '<div class=stat><b>'+esc(l)+'</b><small>'+r.words+' Wörter · '+r.phrases+' Ausdrücke</small><br><small>'+expanded+' / '+cs.length+' Kapitel mit erweitertem Wortschatz</small></div>'}).join('')+'</div><p class=caption>Wir vervollständigen A1 zuerst, dann A2, B1 und B2. Die Zahlen je Niveau können Überschneidungen enthalten; die Gesamtzahl zählt jedes Wort nur einmal. Ein erweitertes Glossar bedeutet nicht, dass alle Fertigkeiten abgeschlossen sind. Den Stand siehst du im Lernweg.</p></section>';
  }
  const reds=()=>chapters.flatMap(c=>(REDEM_DATA[c.id]||[]).map(r=>({...r,chapter:c.id,level:L(c),label:c.title})));
  function fmtRelated(x){
   const s=String(x||''),parts=s.split(/\s+[—–]\s+/);
   if(parts.length>=2)return '<span><span lang=de dir=ltr>'+renderWord(parts[0])+'</span>'+German.aid(parts.slice(1).join(' — '))+'</span>';
   return '<span>'+renderWord(s)+'</span>';
  }
  function detail(w,knownOnly=false){
   const info=db[norm(w.de)],a=article(w),g=gender(w);
   if(!info&&!a&&!w.form&&knownOnly)return '';
   if(!info)return '<details class="wl-detail"><summary>Wortanalyse</summary>'+(w.form?'<p class=de lang=de>'+esc(German.label(w.form,w.form))+'</p>':'')+(a?'<p>Artikel im Singular: <b lang=de dir=ltr>'+renderWord({de:a.value+' '+a.noun,form:w.form})+'</b>. Lerne den Artikel mit dem Nomen.</p>':'')+(w.example?'<p class=de lang=de>'+esc(w.example)+'</p>'+sound(w.example):'')+'<p class=caption>Wortstamm, Wortfamilie und Präpositionen sind für dieses Wort noch nicht geprüft.</p></details>';
   return '<details class="wl-detail"><summary>Wortanalyse und Wortfamilie</summary><div class="wl-bits" dir=ltr lang=de>'+info.parts.split(' + ').map(x=>'<span>'+esc(x)+'</span>').join('<b>+</b>')+'</div><div class="wl-fields"><div><small>Wortstamm</small><b dir=ltr lang=de>'+esc(info.root)+'</b></div><div><small>Wortart</small><b>'+esc(typeLabel[info.type])+(g.code!=='other'?' · <span class="gBadge g-'+g.code+'">'+esc(g.art)+'</span>':'')+'</b></div><div><small>Formen</small><b dir=ltr lang=de>'+esc(German.label(info.forms,'Formen siehe arabische Hilfe'))+German.aid(info.forms)+'</b></div><div><small>Rektion &amp; Präpositionen</small><b>'+German.content(info.prep==='—'?'Keine feste Verbindung in dieser Übung':info.prep)+'</b></div></div><div class=wl-family><h4>Wortfamilie</h4><div>'+info.related.map(fmtRelated).join('')+'</div></div><div class=wl-example><p class=de lang=de>'+esc(info.example)+'</p>'+sound(info.example)+'</div><p>'+German.content(info.tip,"","Weitere Hinweise sind über Arabische Hilfe verfügbar.")+'</p></details>';
  }
  function redSection(id){
   let data=REDEM_DATA[id]||[];
   return data.length?'<div class=wl-red><h3>Redemittel im Alltag</h3><p class=caption>Eigene Beispiele zum Kapitel. Lerne, wann der Ausdruck passt, und sprich ihn nach.</p>'+data.map(r=>'<article class=wl-redcard><small>'+esc(German.label(r.use,"Situation"))+(r.source?' · '+esc(German.label(r.source,"Quelle")):'')+'</small><h4 class=de lang=de>'+esc(r.de)+'</h4><div class=wl-example><p class=de lang=de>'+esc(r.example)+'</p>'+sound(r.example)+'</div></article>').join('')+btn('Training Redemittel für dieses Kapitel','data-wl-open="'+esc(id)+'" data-wl-start=red','primary')+'</div>':'';
  }
  let selectedLevel='all',selectedChapter='all',selectedGender='all',mode='article',filter='due',query='',pageNum=0,session=[],position=0,answer=null,attempts=0,correctCount=0,training=false;
  const modes=[['article','Artikel'],['meaning','Wortschatz · Bedeutung erinnern'],['prefix','Trennbar · Verben'],['prep','Präpositionen'],['red','Redemittel'],['browse','Wortanalyse · Wörterliste']];
  const S=()=>{state.wordlab||={reviews:{}};state.wordlab.reviews||={};return state.wordlab.reviews};
  const key=(w,m=mode)=>m+'::'+w.id;
  function matching(m=mode){const all=m==='red'?reds():rows();return all.filter(w=>(selectedLevel==='all'||w.level===selectedLevel)&&(selectedChapter==='all'||w.chapter===selectedChapter)&&(m!=='browse'||selectedGender==='all'||w.gender.code===selectedGender)&&(m!=='article'||w.article)&&(m!=='prefix'||['base','sep','non'].includes(w.analysis?.type))&&(m!=='prep'||preps[norm(w.de)])&&(m!=='browse'||!query||[w.de,w.ar,w.analysis?.root,w.analysis?.related?.join(' '),w.form].join(' ').toLowerCase().includes(query.trim().toLowerCase())));}
  const due=(w,m=mode)=>!S()[key(w,m)]||S()[key(w,m)].due<=Date.now();
  const wrong=(w,m=mode)=>!!S()[key(w,m)]?.wrong;
  function pool(){return matching().filter(w=>filter==='all'||(filter==='wrong'?wrong(w):due(w)));}
  function start(){session=shuffle(pool()).slice(0,25);position=0;answer=null;attempts=0;correctCount=0;training=true;render();}
  function record(w,ok){const k=key(w),prior=S()[k]||{streak:0,total:0,misses:0};const streak=ok?prior.streak+1:0;S()[k]={streak,total:prior.total+1,misses:prior.misses+(ok?0:1),wrong:!ok,due:Date.now()+(ok?Math.min(30,2**(streak-1))*86400000:600000)};save();attempts++;correctCount+=ok?1:0;}
  const lbl=(m)=>modes.find(x=>x[0]===m)?.[1]||m;
  function reveal(w){
    if(mode==='red')return '<div class=wl-reveal><h3 class=de lang=de>'+esc(w.de)+'</h3><div class=wl-example><p class=de lang=de>'+esc(w.example)+'</p>'+sound(w.example)+'</div></div>';
    const g=gender(w);
    return '<div class="wl-reveal gCard g-'+g.code+'"><h3 class=de lang=de>'+renderWord(w,false)+'</h3><div>'+(w.example?'':German.meaning(w))+(w.example?German.aid(w.ar):'')+'</div>'+(w.form?'<p class=de>'+esc(German.label(w.form,w.form))+'</p>':'')+(w.example?'<div class=wl-example><p class=de lang=de>'+esc(w.example)+'</p>'+sound(w.example)+'</div>':'')+detail(w)+'</div>';
  }
  function question(w){let prompt,hint,choices=[],solution,explanation='';
   const masked=isMasked();
   if(mode==='article'){prompt=w.article.noun;hint="Wähle den Artikel des Nomens.";choices=['der','die','das'];solution=w.article.value;explanation='Artikel im Singular Nominativ ist '+solution+'. Lerne ihn zusammen mit dem Nomen und dem Plural.';}
   if(mode==='meaning'){prompt=w.de;hint='Erinnere dich an die Bedeutung und bilde einen Satz, bevor du die Lösung ansiehst.';}
   if(mode==='prefix'){prompt=w.de;hint='Hat das Verb einen Teil, der sich im Hauptsatz trennt?';choices=['sep','non','base'];solution=w.analysis.type;explanation=typeLabel[solution];}
   if(mode==='prep'){const [q,a,b,c,why]=preps[norm(w.de)];prompt=q;hint='Wähle die passende Präposition.';choices=[a,b,c];solution=a;explanation=why;}
   if(mode==='red'){prompt=German.label(w.use,"Situation");hint='Wie drückst du das auf Deutsch aus? Sprich einen Satz und zeige dann ein mögliches Beispiel.';}
   const answered=answer!==null;
   const optLabel=x=>mode==='prefix'?({sep:'Trennbar',non:'Untrennbar',base:'Einfach (ohne Vorsilbe)'})[x]:x;
   const artOptCls=x=>mode==='article'&&!masked?({der:'gOpt-m',die:'gOpt-f',das:'gOpt-n'})[x]||'':'';
   // Stable ordering within this question; article/prefix categories intentionally fixed.
   if(mode==='prep')choices=[...choices].sort((a,b)=>a.localeCompare(b));
   const promptHTML=mode==='meaning'?renderWord(w,masked&&!answered):esc(prompt);
   return '<div class="wl-practice panel"><div class=sectionHeading>'+tag(w.chapter+' · '+(position+1)+' / '+session.length)+tag(correctCount+' richtig von '+attempts)+'</div><div class=bar><span style="width:'+100*attempts/session.length+'%"></span></div>'+(mode==='article'||mode==='meaning'?genderLegend(true):'')+'<div class="wl-prompt '+(mode==='red'?'':'de')+'" '+(mode==='red'?'':'lang=de dir=ltr')+'>'+promptHTML+'</div><p>'+esc(hint)+'</p>'+(choices.length?'<div class=wl-options>'+choices.map(x=>'<button data-wl-answer="'+esc(x)+'" '+(answered?'disabled':'')+' class="'+[artOptCls(x),answered?(x===solution?'good':x===answer?'bad':''):''].filter(Boolean).join(' ')+'">'+esc(optLabel(x))+'</button>').join('')+'</div>':(!answered?btn('Lösung zeigen','data-wl-reveal','primary'):''))
   +(answered?(choices.length?'<div role=status class="feedback '+(answer===solution?'':'wrong')+'"><b>'+ (answer===solution?'Richtig! Gut gemacht':'Richtige Lösung: '+esc(optLabel(solution)))+'</b><p>'+German.content(explanation,"","Prüfe die Form und das Beispiel unten.")+'</p></div>':'')+reveal(w)+(choices.length?btn('Weiter','data-wl-next','primary'):'<div class=actions>'+btn('Nicht gewusst · in 10 Minuten','data-wl-rate=0')+btn('Gewusst · später wiederholen','data-wl-rate=1','primary')+'</div>'):'')+'</div>';
  }
 function viewHTML(){
  const all=rows(),articleN=all.filter(x=>x.article).length,reviewed=all.filter(x=>x.analysis).length,redN=reds().length,allM=matching(),p=pool(),w=session[position];
  let chapterOpts='<option value=all>Alle Kapitel</option>'+chapters.filter(c=>selectedLevel==='all'||L(c)===selectedLevel).sort((a,b)=>L(a).localeCompare(L(b))||a.num-b.num).map(c=>'<option value="'+esc(c.id)+'" '+(c.id===selectedChapter?'selected':'')+'>'+esc(c.id+' · '+c.title)+'</option>').join('');
  let studied=Object.keys(S()).length,cur=mode==='browse'?allM.slice(pageNum*30,pageNum*30+30):[];
  return '<div class=courseHero><div class=eyebrow>WORTLABOR · WIEDERHOLEN & VERSTEHEN</div><h1>Wortlabor: Wörter und Verben</h1><p>Trainiere Artikel, Bedeutungen und feste Verbindungen. Verstehe den Aufbau und die Wortfamilien, statt Wörter isoliert zu lernen. Wiederholungen und Fortschritt bleiben auf diesem Gerät.</p></div><div class=statgrid>'+[[all.length,'Kapiteleinträge'],[articleN,'Training Artikel'],[reviewed,'Einträge mit Wortanalyse'],[redN,'Redemittel'],[studied,'wiederholte Karten']].map(([n,t])=>'<div class=stat><b>'+n+'</b><small>'+t+'</small></div>').join('')+'</div>'+coverageHTML(all)+'<div class=panel><div class=sectionHeading><h2>Wähle eine Übungsart</h2>'+tag(lbl(mode))+'</div><div class=skillTabs>'+modes.map(([k,t])=>btn(esc(t),'data-wl-mode='+k,mode===k?'selected':'')).join('')+'</div><div class=wl-filters><label>Niveau<select id=wlLevel>'+['all',...levels].map(l=>'<option value='+l+' '+(l===selectedLevel?'selected':'')+'>'+(l==='all'?'Alle Niveaus':l)+'</option>').join('')+'</select></label><label>Kapitel<select id=wlChapter>'+chapterOpts+'</select></label>'+(mode==='browse'?'<label>Wort oder Stamm suchen<input id=wlSearch value="'+esc(query)+'" placeholder="fahren / fahr / Reise"></label>':'<label>Wiederholungsgruppe<select id=wlFilter>'+[['due','Jetzt fällig'],['wrong','Nur meine Fehler'],['all','Alle Karten']].map(([k,t])=>'<option value='+k+' '+(filter===k?'selected':'')+'>'+t+'</option>').join('')+'</select></label>')+'</div>'+(mode==='browse'?genderLegend(false)+genderFilters(selectedGender,'data-wl-gender'):genderLegend(true))+'<p class=caption>'+allM.length+' Einträge in dieser Auswahl'+(mode!=='browse'?' · '+p.length+' in dieser Gruppe verfügbar':'')+'</p>'+(mode!=='browse'?btn(training?'Neue Runde':'Runde starten (bis zu 25 Karten)','data-wl-go','primary'):'')+'</div>'+
   (mode==='browse'?'<div class=glossaryGrid>'+cur.map(w=>'<article class="wordTile gCard g-'+w.gender.code+'"><div class=wordTop><div><h3 class=de lang=de>'+renderWord(w)+'</h3><small>'+esc(w.chapter)+'</small></div>'+sound(w.de)+'</div><p>'+German.aid(w.ar)+'</p>'+(w.form?'<p class=de>'+esc(German.label(w.form,w.form))+'</p>':'')+(w.example?'<div class=wl-example><p class=de lang=de>'+esc(w.example)+'</p>'+sound(w.example)+'</div>':'')+detail(w)+'</article>').join('')+'</div>'+(allM.length>30?'<div class=actions>'+btn('Zurück','data-wl-page=-1')+tag((pageNum+1)+' / '+Math.ceil(allM.length/30))+btn('Weiter','data-wl-page=1')+'</div>':'')+(allM.length?'':'<div class=empty>Keine passenden Ergebnisse.</div>'):training?(w?question(w):'<div class=panel><h2>'+ (session.length?'Gut gemacht, die Runde ist fertig!':'Keine Lernkarten in dieser Auswahl')+'</h2><p>'+correctCount+' / '+attempts+' richtig. Fehler kommen nach zehn Minuten wieder, richtige Antworten nach einem Tag und dann in längeren Abständen.</p>'+btn('Noch eine Runde','data-wl-go','primary')+'</div>'):'<div class=panel><h3>Wie nutzt du das Wortlabor?</h3><p>Teste den Artikel ohne Lösung, übe trennbare Vorsilben und Präpositionen im Satz und öffne dann die Wortanalyse. Bei Wortschatz und Redemittel bewertest du dich selbst, nachdem du gesprochen hast.</p><p class=caption>Training Artikel schließt reine Pluralformen und Nomen mit mehreren Artikeln aus. Die Wortanalyse gibt es nur für geprüfte Wörter. Vorläufige Kapitelwortschätze bleiben gekennzeichnet.</p></div>')+ref;
 }
 function openChapter(id,m='article'){selectedLevel=chapters.find(c=>c.id===id)?.level.slice(0,2)||'all';selectedChapter=id;selectedGender='all';mode=m;filter='all';training=false;pageNum=0;navigate('wordlab');}
 document.addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;if(!d)return;
  if(d.genderMask!==undefined){state.genderMask=!state.genderMask;save();render();return}
  if(d.wlGender){selectedGender=d.wlGender;pageNum=0;render();return}
  if(d.wlOpen){openChapter(d.wlOpen,d.wlStart||'article');return}
  if(d.wlMode){mode=d.wlMode;training=false;pageNum=0;answer=null;render();return}
  if(d.wlGo!==undefined){start();return}
  if(d.wlAnswer!==undefined&&answer===null&&session[position]){const w=session[position],solution=mode==='article'?w.article.value:mode==='prefix'?w.analysis.type:preps[norm(w.de)][1];answer=d.wlAnswer;record(w,answer===solution);render();return}
  if(d.wlReveal!==undefined&&answer===null){answer='revealed';render();return}
  if(d.wlRate!==undefined&&session[position]&&answer==='revealed'){record(session[position],d.wlRate==='1');position++;answer=null;render();return}
  if(d.wlNext!==undefined&&answer!==null){position++;answer=null;render();return}
  if(d.wlPage){pageNum=Math.max(0,Math.min(Math.max(0,Math.ceil(matching().length/30)-1),pageNum+Number(d.wlPage)));render();scrollTo(0,0);}
 });
 document.addEventListener('change',e=>{let id=e.target.id;if(!['wlLevel','wlChapter','wlFilter'].includes(id))return;if(id==='wlLevel'){selectedLevel=e.target.value;selectedChapter='all'}if(id==='wlChapter')selectedChapter=e.target.value;if(id==='wlFilter')filter=e.target.value;training=false;answer=null;pageNum=0;render()});
 document.addEventListener('input',e=>{if(e.target.id==='wlSearch'){let pos=e.target.selectionStart;query=e.target.value;pageNum=0;render();const b=$('wlSearch');b.focus();b.setSelectionRange(pos,pos)}});
 return {viewHTML,detail,redSection,article,gender,renderWord,genderLegend,genderFilters,isMasked,rows,reds,preps,coverage,headword};
})();
