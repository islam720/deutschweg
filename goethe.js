'use strict';
const GoetheExam=(()=>{
  let examLevel='A2', activeMod='lesen';
  let timerSec=0, timerRunning=false, timerId=null;
  let spkSec=0, spkRunning=false, spkTaskId=null, spkTimerId=null;
  let rec=null, stream=null, recUrl=null, recTaskId=null;

  const getStore=()=>{
    state.goethe||={answers:{},writing:{},checks:{}};
    for(const k of ['answers','writing','checks'])state.goethe[k]||={};
    return state.goethe;
  };
  const exam=()=>typeof GOETHE_EXAMS!=='undefined'?GOETHE_EXAMS[examLevel]||GOETHE_EXAMS.A2:null;
  const fmt=s=>{const m=Math.floor(Math.max(0,s)/60),r=Math.max(0,s)%60;return String(m).padStart(2,'0')+':'+String(r).padStart(2,'0')};
  const wc=t=>String(t||'').trim().split(/\s+/).filter(Boolean).length;

  function stopTimers(){
    if(timerId){clearInterval(timerId);timerId=null}
    timerRunning=false;
    if(spkTimerId){clearInterval(spkTimerId);spkTimerId=null}
    spkRunning=false;
    stopRec();
  }
  function resetModTimer(){
    if(timerId){clearInterval(timerId);timerId=null}
    timerRunning=false;
    const ex=exam();
    timerSec=(ex?.modules?.[activeMod]?.minutes||30)*60;
  }
  function startModTimer(){
    if(timerRunning)return;
    if(timerSec<=0)resetModTimer();
    timerRunning=true;
    timerId=setInterval(()=>{
      if(timerSec>0){timerSec--;const el=$('goetheClock');if(el)el.textContent=fmt(timerSec)}
      else{clearInterval(timerId);timerId=null;timerRunning=false;toast('Zeit für dieses Modul abgelaufen.');if(view==='goethe')render()}
    },1000);
    render();
  }
  function pauseModTimer(){
    if(timerId){clearInterval(timerId);timerId=null}
    timerRunning=false;
    render();
  }
  function toggleSpkTimer(taskId,total){
    if(spkRunning&&spkTaskId===taskId){
      clearInterval(spkTimerId);spkTimerId=null;spkRunning=false;render();return;
    }
    if(spkTimerId){clearInterval(spkTimerId);spkTimerId=null}
    if(spkTaskId!==taskId||spkSec<=0){spkTaskId=taskId;spkSec=Number(total)||120}
    spkRunning=true;
    spkTimerId=setInterval(()=>{
      if(spkSec>0){spkSec--;const el=$('spkClock-'+taskId);if(el)el.textContent=fmt(spkSec)}
      else{clearInterval(spkTimerId);spkTimerId=null;spkRunning=false;toast('Sprechzeit abgeschlossen!');if(view==='goethe')render()}
    },1000);
    render();
  }
  function resetSpkTimer(taskId,total){
    if(spkTimerId){clearInterval(spkTimerId);spkTimerId=null}
    spkRunning=false;spkTaskId=taskId;spkSec=Number(total)||120;render();
  }
  async function startRec(taskId){
    const st=$('gRecStatus-'+taskId);
    if(rec?.state==='recording'){if(st)st.textContent='Aufnahme läuft bereits.';return}
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){if(st)st.textContent='Dein Browser unterstützt keine lokale Aufnahme.';return}
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(view!=='goethe'){stream.getTracks().forEach(t=>t.stop());return}
      let chunks=[];recTaskId=taskId;rec=new MediaRecorder(stream);
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      rec.onstop=()=>{
        stream?.getTracks().forEach(t=>t.stop());stream=null;
        const a=$('gRecAudio-'+taskId);
        if(a&&chunks.length){
          if(recUrl)URL.revokeObjectURL(recUrl);
          recUrl=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType||'audio/webm'}));
          a.src=recUrl;a.hidden=false;
          if($('gRecStatus-'+taskId))$('gRecStatus-'+taskId).textContent='Aufnahme fertig (100 % lokal auf deinem Gerät).';
        }
      };
      rec.start();
      if(st)st.textContent='Aufnahme läuft … sprich frei auf Deutsch.';
    }catch{if(st)st.textContent='Mikrofon nicht freigegeben. Du kannst die Aufgabe auch ohne Aufnahme üben.'}
  }
  function stopRec(){
    if(rec?.state==='recording')rec.stop();
    stream?.getTracks().forEach(t=>t.stop());
    stream=null;
  }

  function modScore(ex,modKey){
    const gs=getStore();
    if(modKey==='lesen'||modKey==='hoeren'){
      const qs=(ex.modules[modKey]?.parts||[]).flatMap((p,pi)=>p.questions.map((q,qi)=>({q,k:`${ex.level}-${modKey}-${pi}-${qi}`})));
      const answered=qs.filter(x=>gs.answers[x.k]).length;
      const right=qs.filter(x=>gs.answers[x.k]===x.q.correct).length;
      const pct=qs.length?Math.round(100*right/qs.length):0;
      return {total:qs.length,answered,right,pct};
    }
    const tasks=ex.modules[modKey]?.tasks||[];
    const totalChecks=tasks.reduce((n,t)=>n+(t.rubric||[]).length,0);
    const doneChecks=tasks.reduce((n,t)=>n+(t.rubric||[]).filter((_,i)=>gs.checks[`${t.id}-r-${i}`]).length,0);
    const pct=totalChecks?Math.round(100*doneChecks/totalChecks):0;
    return {total:totalChecks,answered:doneChecks,right:doneChecks,pct};
  }

  function renderMcqParts(ex,modKey){
    const gs=getStore(), mod=ex.modules[modKey];
    return mod.parts.map((part,pi)=>{
      const qHtml=part.questions.map((q,qi)=>{
        const k=`${ex.level}-${modKey}-${pi}-${qi}`, ans=gs.answers[k];
        return '<div class=question>'+tag('Aufgabe '+(qi+1))+'<h4 class=de lang=de>'+esc(q.stem)+'</h4>'+
          q.options.map(o=>btn(esc(o),'data-g-ans="'+esc(o)+'" data-g-key="'+esc(k)+'"','option '+(ans?(o===q.correct?'good':o===ans?'bad':''):'')).replace('<button',ans?'<button disabled':'<button')).join('')+
          (ans?'<div role=status class="feedback '+(ans===q.correct?'':'wrong')+'"><b>'+(ans===q.correct?'✓ Richtig!':'✗ Lösung: '+esc(q.correct))+'</b><br>'+German.feedback(q)+'</div>':'')+
          '</div>';
      }).join('');
      return '<section class=panel><div class=sectionHeading><h3>'+esc(part.title)+'</h3>'+tag(part.questions.length+' Aufgaben')+'</div><p class=caption>'+esc(part.instruction)+'</p>'+
        (part.text?'<div class=readingText><p class=de lang=de>'+esc(part.text)+'</p></div>':'')+
        (part.audio?'<div class=actions>'+btn('▶ Anhören (Normal)','data-say="'+esc(part.audio)+'"','primary')+btn('Langsam (0.7×)','data-course-slow="'+esc(part.audio)+'"')+'</div><details><summary>Transkript nach dem Hören anzeigen</summary><p class=de lang=de>'+esc(part.audio)+'</p></details>':'')+
        qHtml+'</section>';
    }).join('');
  }

  function renderSchreiben(ex){
    const gs=getStore(), mod=ex.modules.schreiben;
    return mod.tasks.map(t=>{
      const draft=gs.writing[t.id]||'', words=wc(draft), okLen=words>=t.minWords;
      return '<section class=panel><div class=sectionHeading><h3>'+esc(t.title)+'</h3><span class="tag '+(okLen?'stMastered':'stAvail')+'" id="gWc-'+esc(t.id)+'">'+words+' / '+t.minWords+'+ Wörter</span></div>'+
        '<p class=de style="white-space:pre-line">'+esc(t.prompt)+'</p>'+
        '<textarea class="note gWriteArea" id="gWrite-'+esc(t.id)+'" data-g-write-id="'+esc(t.id)+'" data-g-min="'+t.minWords+'" dir=ltr lang=de rows=6 placeholder="Schreibe deinen Prüfungstext hier auf Deutsch…">'+esc(draft)+'</textarea>'+
        '<div class=actions>'+btn('Entwurf speichern','data-g-save-write="'+esc(t.id)+'"','primary')+'</div>'+
        '<div class=rubricBox><b>Offizielle Bewertungskriterien (Selbstcheck)</b>'+
        t.rubric.map((r,i)=>{const ck=`${t.id}-r-${i}`;return '<label class=rubricItem><input type=checkbox data-g-check="'+esc(ck)+'" '+(gs.checks[ck]?'checked':'')+'><span>'+esc(r)+'</span></label>'}).join('')+
        '</div><details><summary>Musterlösung anzeigen (nach eigenem Versuch)</summary><p class=de lang=de style="white-space:pre-line">'+esc(t.model)+'</p>'+sound(t.model)+'</details></section>';
    }).join('');
  }

  function renderSprechen(ex){
    const gs=getStore(), mod=ex.modules.sprechen;
    return '<div class=privacyNote><b>Datenschutz &amp; Hinweis:</b> Deine Sprachaufnahme bleibt 100 % lokal in diesem Browser und wird nirgendwohin gesendet. Nutze die Stoppuhr und die Bewertungskriterien zur realistischen Prüfungssimulation.</div>'+
      mod.tasks.map(t=>{
        const curSec=spkTaskId===t.id?spkSec:t.seconds;
        const isRun=spkRunning&&spkTaskId===t.id;
        return '<section class=panel><div class=sectionHeading><h3>'+esc(t.title)+'</h3><span class=tag id="spkClock-'+esc(t.id)+'">⏱ '+fmt(curSec)+'</span></div>'+
          '<p class=de style="white-space:pre-line">'+esc(t.prompt)+'</p>'+
          '<div class=actions>'+
            btn(isRun?'⏸ Timer pausieren':'▶ Sprechzeit starten ('+Math.round(t.seconds/60)+' Min.)','data-g-spk-toggle="'+esc(t.id)+'" data-g-spk-sec="'+t.seconds+'"','primary')+
            btn('↺ Reset','data-g-spk-reset="'+esc(t.id)+'" data-g-spk-sec="'+t.seconds+'"')+
            btn('🎙 Lokal aufnehmen','data-g-rec-start="'+esc(t.id)+'"')+
            btn('⏹ Aufnahme stoppen','data-g-rec-stop="'+esc(t.id)+'"')+
          '</div><p class=caption id="gRecStatus-'+esc(t.id)+'" role=status></p><audio id="gRecAudio-'+esc(t.id)+'" controls hidden></audio>'+
          '<div class=goetheRed><b>Hilfreiche Redemittel für diesen Teil:</b>'+t.redemittel.map(r=>'<div class=example><div class=de lang=de>'+esc(r)+'</div>'+sound(r)+'</div>').join('')+'</div>'+
          '<div class=rubricBox><b>Bewertungskriterien (Selbstcheck)</b>'+
          t.rubric.map((r,i)=>{const ck=`${t.id}-r-${i}`;return '<label class=rubricItem><input type=checkbox data-g-check="'+esc(ck)+'" '+(gs.checks[ck]?'checked':'')+'><span>'+esc(r)+'</span></label>'}).join('')+
          '</div></section>';
      }).join('');
  }

  function page(){
    const ex=exam();
    if(!ex)return '<div class=empty>Prüfungsdaten werden geladen…</div>';
    if(timerSec<=0&&!timerRunning)timerSec=(ex.modules[activeMod]?.minutes||30)*60;
    const mods=[['lesen','Lesen','T1–4'],['hoeren','Hören','T1–4'],['schreiben','Schreiben','T1–2'],['sprechen','Sprechen','T1–3']];
    const scores=Object.fromEntries(mods.map(([k])=>[k,modScore(ex,k)]));
    const cur=ex.modules[activeMod];
    return '<div class=courseHero><div class=eyebrow>GOETHE-PRÜFUNGSSIMULATOR · '+ex.level+'</div><h1>'+esc(ex.title)+'</h1><p>'+esc(ex.subtitle)+'</p>'+
      '<div class=actions>'+
        ['A2','B1'].map(lv=>btn('Goethe-Zertifikat '+lv,'data-g-level="'+lv+'"',examLevel===lv?'primary':'secondary')).join('')+
        '<span class="tag stAvail">Goethe B2 folgt mit den B2-Kapiteln</span>'+
      '</div></div>'+
      '<div class="statgrid fourCols">'+mods.map(([k,lbl])=>{
        const sc=scores[k], pass=sc.pct>=ex.passPercent&&sc.answered>0;
        return '<div class=stat><b>'+sc.pct+'%</b><small>'+lbl+' · '+sc.right+'/'+sc.total+(pass?' ✓':'')+'</small></div>';
      }).join('')+'</div>'+
      '<div class="panel goetheTimerBar"><div><b>'+esc(cur.title)+'</b><p class=caption>Richtzeit: '+cur.minutes+' Minuten · Bestehensgrenze im Original: '+ex.passPercent+' % pro Modul</p></div>'+
        '<div class=actions><span class=goetheClock id=goetheClock>⏱ '+fmt(timerSec)+'</span>'+
          (timerRunning?btn('⏸ Pause','data-g-timer=pause'):btn('▶ Timer starten','data-g-timer=start','primary'))+
          btn('↺ Zeit zurücksetzen','data-g-timer=reset')+
          btn('Modul zurücksetzen','data-g-reset-mod="'+activeMod+'"')+
        '</div></div>'+
      '<div class=skillTabs>'+mods.map(([k,lbl,sub])=>btn(lbl+' ('+sub+')','data-g-mod="'+k+'" aria-pressed="'+(activeMod===k)+'"',activeMod===k?'selected':'')).join('')+'</div>'+
      (activeMod==='lesen'||activeMod==='hoeren'?renderMcqParts(ex,activeMod):activeMod==='schreiben'?renderSchreiben(ex):renderSprechen(ex));
  }

  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.gLevel){stopTimers();examLevel=d.gLevel;resetModTimer();render();return}
    if(d.gMod){stopTimers();activeMod=d.gMod;resetModTimer();render();scrollTo(0,0);return}
    if(d.gTimer==='start'){startModTimer();return}
    if(d.gTimer==='pause'){pauseModTimer();return}
    if(d.gTimer==='reset'){resetModTimer();render();return}
    if(d.gAns!==undefined){getStore().answers[d.gKey]=d.gAns;save();let y=scrollY;render();scrollTo(0,y);return}
    if(d.gSaveWrite){const el=$('gWrite-'+d.gSaveWrite);if(el){getStore().writing[d.gSaveWrite]=el.value;save();toast('Prüfungsentwurf gespeichert')}return}
    if(d.gSpkToggle){toggleSpkTimer(d.gSpkToggle,d.gSpkSec);return}
    if(d.gSpkReset){resetSpkTimer(d.gSpkReset,d.gSpkSec);return}
    if(d.gRecStart){startRec(d.gRecStart);return}
    if(d.gRecStop){stopRec();return}
    if(d.gResetMod){
      const gs=getStore(), ex=exam(), m=d.gResetMod;
      if(m==='lesen'||m==='hoeren'){
        Object.keys(gs.answers).filter(k=>k.startsWith(`${ex.level}-${m}-`)).forEach(k=>delete gs.answers[k]);
      }else{
        (ex.modules[m]?.tasks||[]).forEach(t=>{
          delete gs.writing[t.id];
          (t.rubric||[]).forEach((_,i)=>delete gs.checks[`${t.id}-r-${i}`]);
        });
      }
      resetModTimer();save();render();toast('Modul zurückgesetzt');return;
    }
  });
  document.addEventListener('change',e=>{
    const ck=e.target.dataset?.gCheck;
    if(ck){getStore().checks[ck]=!!e.target.checked;save();let y=scrollY;render();scrollTo(0,y)}
  });
  document.addEventListener('input',e=>{
    const id=e.target.dataset?.gWriteId;
    if(id){
      const min=Number(e.target.dataset.gMin||20), n=wc(e.target.value), badge=$('gWc-'+id);
      if(badge){badge.textContent=n+' / '+min+'+ Wörter';badge.className='tag '+(n>=min?'stMastered':'stAvail')}
    }
  });

  return {page, leave:stopTimers, score:modScore};
})();
