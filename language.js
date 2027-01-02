'use strict';
const German=(()=>{
 const AR=/[\u0600-\u06ff]/;
 const D=GERMAN_CONTENT;
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function text(ar,translation){const s=String(ar??'');return translation||D.prep?.[s]||D.forms?.[s]||(!AR.test(s)?s:'');}
 function aid(ar){const s=String(ar??'');return AR.test(s)?'<span class="arAid" lang="ar" dir="rtl">'+safe(s)+'</span>':''}
 function content(ar,de,otherwise=''){let actual=text(ar,de);return (actual?safe(actual):safe(otherwise))+aid(ar)}
 function label(ar,fallback=''){const s=String(ar??'');if(D.q[s])return D.q[s];if(D.sources?.[s])return D.sources[s];if(D.forms?.[s])return D.forms[s]; if(D.prep?.[s])return D.prep[s];if(D.red[s])return D.red[s];if(!AR.test(s))return s;const start=s.split(' · ')[0];if(start&&!AR.test(start))return start;return fallback&&!AR.test(fallback)?fallback:'Weitere Informationen';}
 function chapter(c,f){return content(c[f],D.chapters[c.id]?.[f]||(f==='ar'?D.chapters[c.id]?.intro:''),f==='rule'?'Deutsche Erklärung in Arbeit. Beispiele und arabische Hilfe sind verfügbar.':'');}
 function topic(c,i){const d=D.grammar[c.id]?.[i],a=c.grammarSections[i];return {title:label(d?.[0]||a[0],'Grammatik'),description:content(a[1],d?.[1],'Sieh dir die folgenden Beispiele an. Die deutsche Detailerklärung folgt.')}}
 function task(c,part,i,x,f){return content(x[f],D.tasks[c.id]?.[part==='Writing'?'W':'S']?.[i]?.[f==='prompt'?0:1],f==='prompt'?'Übe die Situation aus dem Titel. Die ausführliche deutsche Aufgabenstellung folgt.':'Prüfe deine Antwort am Beispiel. Die deutschen Detailkriterien folgen.')}
 function feedback(q){let stem=label(q.stem,q.stem),ans=label(q.correct,q.correct);let sentence=stem.includes('___')?stem.replace('___',ans):'Richtige Antwort: '+ans;let explanation=q.whyDe||D.q[q.why]||D.feedback?.[q.why]||(!AR.test(q.why||'')?q.why:'');return '<p class="correctSentence" lang="de">'+safe(sentence)+'</p>'+(explanation?'<p>'+safe(explanation)+'</p>':'<small class="caption">Ausführliche deutsche Erklärung folgt. Die bisherige Erklärung ist über „Arabische Hilfe“ verfügbar.</small>')+aid(q.why)}
 function meaning(w){let eg=w.example||D.legacyWords[w.de];return (eg?'<span class="germanExample" lang="de">'+safe(eg)+'</span>':'')+aid(w.ar)}
 function set(show){document.documentElement.dataset.arHelp=show?'on':'off';const lbl=show?'Arabische Hilfe: an':'Arabische Hilfe: aus';let b=document.getElementById('arHelpToggle');if(b){b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',lbl);b.title=lbl;b.innerHTML='<span class=lblFull>'+lbl+'</span><span class=lblShort>ع · AR</span>'}let mb=document.getElementById('arHelpToggleMobile');if(mb){mb.setAttribute('aria-pressed',String(show));mb.textContent='ع · '+lbl}try{localStorage.setItem('deutschweg-arabic-help',show?'on':'off')}catch{}}
 function init(){let show=false;try{show=localStorage.getItem('deutschweg-arabic-help')==='on'}catch{}set(show);document.getElementById('arHelpToggle')?.addEventListener('click',()=>set(document.documentElement.dataset.arHelp!=='on'));document.getElementById('arHelpToggleMobile')?.addEventListener('click',()=>set(document.documentElement.dataset.arHelp!=='on'))}
 return {text,aid,content,label,chapter,topic,task,feedback,meaning,init,D};
})();
German.init();
