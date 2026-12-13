'use strict';
const $=id=>document.getElementById(id);
const speedButtons=[...document.querySelectorAll('[data-speed]')];
const {names,tones,modes,create,step,switchMode,distribution,visitChance}=Model;
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const flower=['levý','prostřední','pravý'],to=['vlevo','uprostřed','vpravo'],loc=to;
const rate=(a,b)=>b?Math.round(a/b*100)+' %':'–';
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0],copy=v=>JSON.parse(JSON.stringify(v));
const modal=$('modal'),KEY='mezi-nami-grove-v1';
let w,bookmark=null,speed=1,playing=true,sounding=false,soundEngine=null,elapsed=0,clock=0,prevTime=performance.now(),pending=null,pausedEnd=false;
let action,afterDraw,cue=false,resolve=false,noticeTimer,tab='overview',inspect=0,inspectExample=false,storage=true;
function valid(state){return state&&Number.isInteger(state.seed)&&Number.isInteger(state.n)&&Array.isArray(state.agents)&&state.agents.length===2&&Array.isArray(state.hist)&&Object.hasOwn(modes,state.mode)}
// A plant picked mid-round is queued outside the world until this round ends.
// Saving only w loses that choice. Use the same point for autosave and rewind.
function point(){
 return {w,pending,clock,elapsed:pausedEnd?0:elapsed,end:pausedEnd&&!playing?action:null};
}
function loadPoint(saved){
 w=saved.w;
 clock=Number.isFinite(saved.clock)?saved.clock:0;
 pending=[0,1,2].includes(saved.pending)?saved.pending:null;
 // Planning draws only from a copy of the world's generator.
 prepare();
 elapsed=Number.isFinite(saved.elapsed)&&saved.elapsed>=0&&saved.elapsed<1?saved.elapsed:0;
 if(saved.end&&saved.end.mode===w.mode&&Array.isArray(saved.end.from)&&Array.isArray(saved.end.rest)){
  pausedEnd=true;elapsed=1;action=saved.end;
 }
 cue=elapsed>=.24;resolve=elapsed>=.798;
}
function start(){
 let data;
 try{data=JSON.parse(localStorage.getItem(KEY))}catch(e){storage=false}
 if(!valid(data?.w)){w=create(seed());prepare();return}
 // Earlier bookmarks held the world directly, with no pending action.
 if(valid(data.bookmark?.w))bookmark=data.bookmark;
 else if(valid(data.bookmark))bookmark={w:data.bookmark};
 speed=speedButtons.some(b=>Number(b.dataset.speed)===data.speed)?data.speed:1;
 playing=data.playing!==false;
 loadPoint(data);
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({...point(),bookmark,speed,playing}));storage=true}catch(e){storage=false}
}
function describePoint(saved){
 const world=saved.w;
 const position=world.mode==='rest'?'Volno · dokončené procházky '+world.series.n:
    modes[world.mode]+' · '+(saved.end?'po kole '+world.n:'kolo '+(world.n+1));
 const selected=saved.end?world.forced:saved.pending;
 return position+([0,1,2].includes(selected)?' · příští nektar '+to[selected]:'');
}
function notice(s){
 $('note').textContent=s;$('note').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('note').hidden=true,2400);
}
function prepare(){
 const draw={...w};
 action=Model.plan(draw);afterDraw=draw.rng;elapsed=0;cue=false;resolve=false;pausedEnd=false;
 document.querySelectorAll('[data-flower]').forEach((b,i)=>{b.disabled=action.free;b.title='V příštím kole dát nektar '+to[i]});
}
function finish(){
 if(pausedEnd)return;
 w.rng=afterDraw;Model.finish(w,action);
 if(!action.free)w.forced=pending;
 pending=null;elapsed=1;pausedEnd=true;
 if(speed<16||w.turns%8===0)save();
}
function music(freq,duration,volume,delay=0){
 if(!sounding||!soundEngine||speed>4)return;
 const t=soundEngine.currentTime+delay;
 let osc=soundEngine.createOscillator(),gain=soundEngine.createGain();
 osc.type='sine';osc.frequency.value=freq;osc.connect(gain);gain.connect(soundEngine.destination);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.018);
 gain.gain.exponentialRampToValueAtTime(.0001,t+duration);osc.start(t);osc.stop(t+duration+.01);
}
function callSound(){if(action.tone===3||action.free)return;let f=[392,523.25,659.26][action.tone];music(f,.65,.11);music(f*2,.24,.022)}
$('audio').onclick=async()=>{
 try{
 if(!soundEngine)soundEngine=new(window.AudioContext||window.webkitAudioContext)();
 await soundEngine.resume();sounding=!sounding;
 $('audio').innerHTML=icon(sounding?'loud':'silent');
 $('audio').title=sounding?'Vypnout zvuk':'Zapnout zvuk';
 $('audio').setAttribute('aria-label',$('audio').title);$('audio').setAttribute('aria-pressed',String(sounding));
 if(sounding){music(523,.5,.09);notice(speed===16?'Při 16× je zvuk vypnutý.':'Teď uslyšíš tóny i ty.')}
 }catch(e){notice('V tomhle prohlížeči zvuk nefunguje.')}
};
function updateControls(){
 $('run').innerHTML=icon(playing?'pause':'play');$('run').title=playing?'Pozastavit':'Pokračovat';
 $('run').setAttribute('aria-label',$('run').title);
 speedButtons.forEach(b=>b.setAttribute('aria-pressed',String(speed===Number(b.dataset.speed))));
 $('settings').setAttribute('aria-label','Podmínky na mýtině');
}
function say(t,p){
 if(t.free){
  if(t.visits.every(Boolean))return 'Oba se vydávají jeden k druhému.';
  if(!t.visits.some(Boolean))return 'Každý si prochází mýtinu po svém.';
  return t.visits[0]?'Jiskra míří k Mechovi.':'Mech míří k Jiskře.';
 }
 let a=names[t.who],b=names[1-t.who];
 if(p<.24){
   if(t.mode==='both')return 'Oba poznají, kde je nektar.';
   return t.who?'Mech zachytil vůni nektaru.':'Jiskra zahlédla světelnou stopu.';
 }
 if(p<.51){
  if(t.tone===3)return a+' mlčí.';
  return a+' '+(t.who?'vydal':'vydala')+' '+tones[t.tone]+'.';
 }
 if(p<.798){
  if(t.mode==='both')return 'Oba vidí cestu ke květu.';
  if(t.mode==='deaf'&&t.tone!==3)return b+' tón '+(t.who?'neslyšela.':'neslyšel.');
  return b+' míří na '+flower[t.choice]+' květ.';
 }
 return t.win?'Našli nektar společně!':'Tentokrát se minuli.';
}
function draw(){
 let n=w.n+(pausedEnd||action.free?0:1);
 let counter=action.free?'Volno · '+(w.series.n+Number(!pausedEnd)):'Kolo '+n.toLocaleString('cs-CZ')+(action.mode==='normal'?'':' · '+modes[action.mode]);
 if(!playing)counter+=' · Pauza';
 let caption=speed===16&&playing&&!action.free?'Společné nálezy  ·  '+w.hist.filter(t=>!t.free).slice(-20).filter(t=>t.win).length+' / '+Math.min(20,w.n):say(action,elapsed);
 if($('counter').textContent!==counter)$('counter').textContent=counter;
 if($('caption').textContent!==caption)$('caption').textContent=caption;
 Stage.paint(action,elapsed,clock,pausedEnd?w.forced:pending, !playing,pausedEnd);
}
function frame(now){
 let dt=Math.min(.12,(now-prevTime)/1000);prevTime=now;
 if(!modal.open&&playing&&!document.hidden){
   if(pausedEnd)prepare();
   clock+=dt*Math.min(2,speed);
   let t=elapsed+dt*speed/(action.free?3.6:5.2);
   if(t>=1){finish();prepare();t-=1}
   elapsed=t;
   if(!cue&&elapsed>=.24){cue=true;callSound()}
   if(!resolve&&elapsed>=.798){resolve=true;if(action.win){music(784,.55,.045);music(987.77,.6,.04,.12)}}
   draw();
 }
 requestAnimationFrame(frame);
}
function toggle(){playing=!playing;if(playing&&pausedEnd)prepare();updateControls();draw();save()}
$('run').onclick=toggle;
$('step').onclick=()=>{playing=false;if(pausedEnd)prepare();finish();updateControls();draw();save()};
speedButtons.forEach(b=>b.onclick=()=>{
 speed=Number(b.dataset.speed);if(speed===16&&sounding)notice('Při 16× je zvuk vypnutý.');
 updateControls();draw();save();
});
document.querySelectorAll('[data-flower]').forEach((b,i)=>b.onclick=()=>{
 if(w.mode==='rest')return;
 if(pausedEnd){w.forced=w.forced===i?null:i;notice(w.forced===null?'Nektar se objeví náhodně.':'Příští kolo · nektar '+to[i]);}
 else{pending=pending===i?null:i;notice(pending===null?'Nektar se objeví náhodně.':'Příští kolo · nektar '+to[i]);}
 draw();save()
});
function pane(title,html,keep=false){
 $('modalName').textContent=title;$('page').innerHTML=html;
 if(!modal.open){$('note').hidden=true;modal.showModal()}
 if(!keep)modal.scrollTop=0;
}
function close(){modal.close();prevTime=performance.now();updateControls();draw();save()}
$('closeBtn').onclick=close;
modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
window.addEventListener('keydown',e=>{
 if(modal.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(e.code==='Space'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();toggle()}
 if(e.key==='d'||e.key==='D')journal();if(e.key==='?')help();
});
function help(){
 pane('Život na mýtině',`
 <p>Ve třech květech se střídá nektar. K otevření květu se ho musí oba dotknout ve stejném kole.</p>
 <p><b class="a0">Jiskra</b> pozná světelnou stopu. <b class="a1">Mech</b> vycítí vůni. V běžné noci se objeví vždy jen jedna z obou stop.</p>
 <p>Kdo ji zachytí, může zkusit jeden ze tří tónů nebo mlčet. Druhý si vybere květ podle toho, co slyší. Oba se rozhodnou ještě před pohybem. Zpočátku jsou všechny možnosti stejně pravděpodobné.</p>
 <h3>Zkus první pokus</h3>
 <p>V <b>Podmínkách</b> přeskoč 100 kol. V <b>Deníku</b> se podívej, jestli se některý tón začal vázat na konkrétní květ. Ulož si záložku a na dalších 100 kol jim vezmi sluch.</p>
 <p>Klepnutím na květ určíš místo nektaru pro příští kolo. Dalším klepnutím na stejný květ volbu zrušíš. Tlačítko vedle pauzy dokončí jeden krok a zastaví čas.</p>
 <p class="small">Reproduktor ovládá jen tvůj poslech. Při 16× je zvuk vypnutý. V deníku a nastavení čas stojí. ${storage?'Mýtina se průběžně ukládá v tomto prohlížeči.':'Prohlížeč nepovolil místní ukládání. Po zavření můžeš přijít o postup.'}</p>
 <details><summary>Jak přesně se učí?</summary><p>Každý má vlastní tabulku hodnot pro volání a druhou pro odpovědi. Po každé volbě se hodnota posune o 24 % rozdílu k výsledku. Nektar má hodnotu +1, neúspěch −0,55. Vydání tónu stojí volajícího 0,09.</p>
 <p>Volby používají softmax s násobkem 4,2 a 5 % průzkumu. Ticho může také získat význam. Když oba mají stopu, příjemce jde přímo ke květu a paměť jeho odpovědí se nemění. Volající se učí dál.</p>
 <p>Ochota vyhledat druhého ve volnu vychází z úspěšnosti po zaslechnutí jeho hlasu. Začíná na 50 %. S každým zaslechnutým tónem se váha dřívějších výsledků násobí 0,95. K úspěchům i nezdarům se při výpočtu přičítá jedna. Stejné pravidlo používají mezi návštěvami květů.</p>
 <p>Pohyb jen zobrazuje volbu, srážky se nepočítají. Model umí ukázat naučený zvyk. Samotné sblížení nestačí k závěru o prožívání.</p></details>
 <p class="small">Mezi námi · Vega · Noema Industries</p>
 <button class="primary full" id="back">Zpátky na mýtinu</button>`);$('back').onclick=close;
}
$('helpBtn').onclick=help;
const desc={normal:'Jen jeden zachytí stopu. Oba se učí z výsledku.',deaf:'Tóny stále vznikají. Druhý tvor vnímá jen ticho.',both:'Každý má vlastní stopu. Potřebují ještě volat?',rest:'Květy odpočívají. Vyhledají se i bez nektaru?'};
function settings(){
 pane('Podmínky',`
  <p class="small">Změna začne po posledním dokončeném kole. Paměť obou zůstane.</p>
  ${Object.keys(modes).map((m,i)=>`<button class="choice" data-mode="${m}" aria-pressed="${m===w.mode}">${icon(['sun','silent','spark','pause'][i])}<span><b>${modes[m]}</b><small>${desc[m]}</small></span></button>`).join('')}
  <div class="row"><button id="fast" class="primary">${icon('jump')}${w.mode==='rest'?'100 procházek':'100 kol'}</button><button id="back" class="secondary">Pokračovat</button></div>
  <h3>Záložka v čase</h3>
  <p class="small">${bookmark?describePoint(bookmark)+'.':'Ulož si tento okamžik i s volbou květu pro příští kolo.'}</p>
  <div class="row"><button class="secondary" id="mark">${bookmark?'Přepsat záložku':'Uložit záložku'}</button><button id="restore" class="secondary" ${bookmark?'':'disabled'}>Vrátit čas</button></div>
  <hr><button class="secondary full" id="new">${icon('restart')}Začít znovu</button>
  <p class="small" style="margin:12px 0 0">Semínko světa · ${w.seed} ${storage?'':'· Ukládání v prohlížeči je nedostupné.'}</p>`);
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
   if(w.mode!==b.dataset.mode){switchMode(w,b.dataset.mode);pending=null;prepare()}
   close();notice(modes[w.mode]+(playing?'':' · Pauza'));
 });
 $('back').onclick=()=>{playing=true;close()};
 $('fast').onclick=()=>{
   for(let i=0;i<100;i++){
     step(w);if(i===0&&pending!==null){w.forced=pending;pending=null}
   }
   prepare();playing=false;updateControls();draw();save();tab='overview';journal();
 };
 $('mark').onclick=()=>{
  const put=()=>{bookmark=copy(point());save();settings()};
  if(bookmark)confirmPane('Přepsat záložku?','Současným stavem nahradíš záložku „'+describePoint(bookmark)+'“.','Přepsat',put);
  else put();
 };
 $('restore').onclick=()=>confirmPane('Vrátit čas?','Hra se vrátí k záložce „'+describePoint(bookmark)+'“. Pozdější průběh se smaže.','Vrátit čas',()=>{playing=false;loadPoint(copy(bookmark));close();notice('Čas vrácen · Pauza')});
 $('new').onclick=()=>paneNew();
}
function confirmPane(title,copyText,cta,yes){
 pane(title,`<p>${copyText}</p><div class="row"><button id="no" class="secondary">Zrušit</button><button id="yes" class="primary">${cta}</button></div>`);
 $('no').onclick=settings;$('yes').onclick=yes;
}
function paneNew(){
 pane('Začít znovu?',`<p>Oba přijdou o dosavadní zkušenosti a deník se vyprázdní. Uloženou záložku si můžeš nechat.</p>
 <div class="row"><button class="secondary" id="repeat">Stejný začátek</button><button class="primary" id="fresh">Nové semínko</button></div><button class="full" id="cancel">Zrušit</button>`);
 const reset=n=>{w=create(n);pending=null;playing=true;speed=1;clock=0;prepare();close()};
 $('repeat').onclick=()=>reset(w.seed);$('fresh').onclick=()=>reset(seed());$('cancel').onclick=settings;
}
$('settings').onclick=settings;
function series(s,mode,label){
 if(!s?.n||mode==='rest')return '';
 return '<tr><td>'+modes[mode]+'<small>'+label+'</small></td><td>'+s.n+'</td><td>'+rate(s.wins,s.n)+'</td><td>'+rate(s.calls,s.n)+'</td></tr>';
}
function score(title,hits,total){
 return '<div class="stat"><strong>'+title+'</strong><b>'+rate(hits,total)+'</b><small>'+hits+' z '+total+'</small></div>';
}
function chart(rows){
 if(!rows.length)return '';
 let vals=rows.map((h,i)=>rows.slice(Math.max(0,i-19),i+1).filter(t=>t.win).length/Math.min(i+1,20)).slice(-200);
 rows=rows.slice(-200);
 let x=i=>36+382*i/Math.max(1,vals.length-1),y=v=>14+(1-v)*94;
 let line=vals.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join(' ');
 return `<svg id="chart" viewBox="-8 0 440 142" role="img" aria-label="Úspěšnost v čase, průměr z nejvýše dvaceti kol">
 <defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#75ebca" stop-opacity=".28"/><stop offset="1" stop-color="#75ebca" stop-opacity=".01"/></linearGradient></defs>
 <g fill="#bfd0e9" font-size="14">${[1,.5,0].map(v=>`<text x="29" text-anchor="end" y="${y(v)+4}">${100*v}%</text><path d="M36 ${y(v)}H418" stroke="#99aac633"/>`).join('')}
 <text x="35" y="130">Kolo ${rows[0].n}</text><text x="418" y="130" text-anchor="end">${rows.length>1?'Kolo '+rows.at(-1).n:''}</text></g>
 <path d="M36 ${y(1/3)}H418" stroke="#ffda92a6" stroke-dasharray="4 5"/>
 <path d="${line}L${x(vals.length-1)} 108L36 108Z" fill="url(#fill)"/>
 <path d="${line}" stroke="#89efcf" fill="none" stroke-width="2.7" stroke-linejoin="round"/>
 <circle cx="${x(vals.length-1)}" cy="${y(vals.at(-1))}" r="4" fill="#b5ffdf"/></svg>`;
}
function overview(){
 const rows=w.hist.filter(h=>!h.free),tail=rows.slice(-20),good=tail.filter(h=>h.win).length;
 const recent=tail.length===1?'Poslední kolo':tail.length<5?'Poslední '+tail.length+' kola':'Posledních '+tail.length+' kol';
 const modesTable=series(w.series,w.mode,'Nyní')+series(w.prev,w.prev?.mode,'Předtím');
 const rest=w.mode==='rest'?w.series:w.prev?.mode==='rest'?w.prev:null;
 return `<h3>Jak často našli nektar společně?</h3>
 ${rows.length?`<div class="row">${score(recent,good,tail.length)}${score('Od začátku hry',w.wins,w.n)}</div>
 <h3>Jak se mění úspěšnost v čase</h3>
 ${chart(rows.slice(-219))}
 <p class="small">Každý bod ukazuje podíl úspěšných kol za posledních až 20 kol. Přerušovaná čára značí šanci při náhodném výběru ze tří květů (33 %).</p>`:'<p>Ještě nedokončili žádné hledání. Nech je odehrát první kolo nebo v Podmínkách přeskoč 100 kol.</p>'}
 ${modesTable?`<h3>Výsledky podle podmínek</h3>
 <table class="outcomes"><thead><tr><th>Podmínky</th><th>Kol</th><th>Společný<br>nález</th><th>Zazněl<br>tón</th></tr></thead><tbody>${modesTable}</tbody></table>
 <p class="small">Při změně podmínek začíná nová série. Každý řádek ukazuje výsledky jedné série. Tón se počítá, i když ho druhý neslyšel. Procházky ve volnu se do hledání nepočítají.</p>`:''}
 ${rest?.n?`<h3>Jak často ve volnu vyhledali druhého?</h3><p><b class="warm">${rest.visits} z ${2*rest.n} voleb (${rate(rest.visits,2*rest.n)})</b>. Při každé procházce se Jiskra a Mech rozhodují každý za sebe.</p>`:''}
 <button id="options" class="secondary full">${icon('tune')}Podmínky a posun času</button>`;
}
function table(mat,labels,cols,corner){
 return '<table><thead><tr><th>'+corner+'</th>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+mat.map((row,k)=>{
  let p=distribution(row);return '<tr><td>'+labels[k]+'</td>'+p.map((v,i)=>'<td class="'+(v===Math.max(...p)&&v>1/p.length+.02?'best':'')+'">'+Math.round(v*100)+' %</td>').join('')+'</tr>'
 }).join('')+'</tbody></table>';
}
function memory(){
 let a=w.agents[inspect];
 return `<div class="row">${names.map((n,i)=>'<button class="'+(i===inspect?'primary':'secondary a'+i)+'" data-inspect="'+i+'">'+n+'</button>').join('')}</div>
 <p class="small">V každém řádku vidíš šance na příští volbu v běžné noci. Zvýrazněná možnost je nejpravděpodobnější.</p>
 <h3>Jak dá ${names[inspect]} vědět, kde je nektar?</h3>
 ${table(a.say,['Vlevo','Uprostřed','Vpravo'],['Nízký<br>tón','Střední<br>tón','Vysoký<br>tón','Ticho'],'Nektar')}
 <h3>Kam ${names[inspect]} zamíří podle toho, co slyší?</h3>
 ${table(a.go,['Nízký','Střední','Vysoký','Ticho'],['Levý<br>květ','Prostřední<br>květ','Pravý<br>květ'],'Slyší')}
 <h3>Vyhledá ${names[inspect]} druhého i ve volnu?</h3>
 <p>Šance, že ${names[inspect]} zamíří ${inspect?'k Jiskře':'k Mechovi'}, je <b class="a${inspect}">${rate(visitChance(a),1)}</b>. Záleží na úspěšnosti po zvuku od druhého. Ticho tuto hodnotu nemění.</p>
 <p class="small">Čísla jsou zaokrouhlená. V režimu Dvojí stopa oba rovnou vyberou správný květ. Bez sluchu platí jen řádek Ticho.</p>`;
}
function events(){
 let list=w.hist.slice(-40).reverse().map(t=>{
   let text=t.free?say(t,1):`<span class="a${t.who}">${names[t.who]}</span> · ${tones[t.tone]}${t.mode==='deaf'&&t.tone!==3?' (neslyšeno)':''}. Nektar ${loc[t.target]}${t.manual?' podle tvé volby':''}. <span class="a${1-t.who}">${names[1-t.who]}</span> ${t.who?'zvolila':'zvolil'} ${flower[t.choice]} květ. ${t.win?'<b class="warm">Společný nález.</b>':'Minuli se.'}`;
   if(!t.free&&t.unusual!==null)text+=' <small>Odchylka od zvyku. Ve stejných podmínkách po tomto signálu padla alespoň v 8 předchozích případech z posledních 10 volba na '+flower[t.unusual]+' květ.</small>';
   return '<div class="event"><small>'+(t.free?'Krok '+t.id:'Kolo '+t.n)+' · '+modes[t.mode]+'</small>'+text+'</div>';
 });
 return list.length?'<p class="small">Poslední hledání a procházky od nejnovějších. Deník ukazuje až 40 záznamů.</p>'+list.join(''):'<p>První zápis vznikne po dokončení kola.</p>';
}
function journal(){
 pane('Deník mýtiny',`
 <div class="tabs">${[['overview','Souhra'],['memory','Paměť'],['events','Události'],['experiment','Pokus']].map(([key,title])=>'<button data-tab="'+key+'" aria-pressed="'+(key===tab)+'">'+title+'</button>').join('')}</div>
 ${tab==='overview'?overview():tab==='memory'?memory():tab==='experiment'?experiment():events()}`);
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;journal()});
 document.querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>{inspect=Number(b.dataset.inspect);journal()});
 if($('demo')){
  $('demo').onclick=()=>{inspectExample=true;journal()};
  $('actual').onclick=()=>{inspectExample=false;journal()};
 }
 if($('options'))$('options').onclick=settings;
}
$('journal').onclick=journal;
start();
save();updateControls();draw();requestAnimationFrame(frame);
window.addEventListener('resize',draw);
document.addEventListener('visibilitychange',()=>{prevTime=performance.now();save()});window.addEventListener('pagehide',save);

function experiment(){
 const example=inspectExample,source=example?Model.sample():w;
 const results=Model.compare(source,100);
 function silence(i){
   const chances=distribution(source.agents[1-i].go[3]),max=Math.max(...chances);
   if(max-minOf(chances)<.001)return '<p>Když '+names[i]+' mlčí, všechny květy jsou pro druhého stejně pravděpodobné.</p>';
   return '<p>Když <b class="a'+i+'">'+names[i]+'</b> mlčí, <b class="a'+(1-i)+'">'+names[1-i]+'</b> má největší šanci zvolit <b>'+flower[chances.indexOf(max)]+' květ</b> ('+rate(max,1)+').</p>';
 }
 function minOf(q){return Math.min(...q)}
 return `<div class="row"><button id="actual" class="${example?'secondary':'primary'}">Moje dvojice</button><button id="demo" class="${example?'primary':'secondary'}">Vegin pokus</button></div>
 <p class="small">${example?'První dvojice, kterou jsem pozorovala. Semínko 4101700670, 300 kol běžné noci.':'Tvoje dvojice po kole '+w.n+'. Semínko '+w.seed+'.'} Pokus běží na kopiích a tvou mýtinu nezmění.</p>
 <h3>Kam zamíří, když druhý mlčí?</h3>
 ${silence(0)}${silence(1)}
 <p class="small">Jde o šance v běžné noci v tomto okamžiku. I ticho je jedna ze čtyř možných voleb.</p>
 <h3>Jak dopadne stejných 100 kol v různých podmínkách?</h3>
 <p>Každá kopie začíná se stejnou pamětí a dostane stejné pořadí květů i stop. Mění se jen podmínky.</p>
 <table><thead><tr><th>Podmínky</th><th>Společný<br>nález</th><th>Zazněl<br>tón</th></tr></thead><tbody>${results.map(r=>'<tr><td>'+modes[r.mode]+'</td><td>'+r.wins+' / 100</td><td>'+r.calls+' / 100</td></tr>').join('')}</tbody></table>
 <p class="small">Ve třetím pokusu oba poznají správný květ sami. Sleduj, jestli si dál volají. Učení v každé kopii pokračuje bez ručního vkládání nektaru.</p>`;
}
