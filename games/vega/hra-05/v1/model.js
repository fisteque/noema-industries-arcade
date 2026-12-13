/* Reference model. No clock, rendering, network or audio. A seed fixes all draws.
   Each individual owns two separate tables. Neither sees the other tables.
   wait positions are in meadow coordinates, distinct from decision inputs. */
(function(root){
'use strict';
const names=['Jiskra','Mech'], tones=['nízký tón','střední tón','vysoký tón','ticho'];
const modes={normal:'Běžná noc',deaf:'Bez sluchu',both:'Dvojí stopa',rest:'Volno'};
const flowers=[[.233,.703],[.50,.565],[.767,.703]];
function random(w){
 let t=w.rng=(w.rng+0x6D2B79F5)>>>0;
 t=Math.imul(t^t>>>15,1|t); t^=t+Math.imul(t^t>>>7,61|t);
 return ((t^t>>>14)>>>0)/4294967296;
}
const row=n=>Array(n).fill(0);
const born=()=>({say:[row(4),row(4),row(4)],go:[row(3),row(3),row(3),row(3)],near:[0,0]});
function create(seed){
 return {seed,rng:seed,n:0,wins:0,turns:0,agents:[born(),born()],places:[[.36,.63],[.64,.63]],mode:'normal',hist:[],prev:null,series:{n:0,wins:0,calls:0,visits:0},forced:null};
}
function distribution(values){
 const v=values.map(x=>Math.exp(x*4.2)), s=v.reduce((a,b)=>a+b,0);
 return v.map(q=>.95*q/s+.05/v.length);
}
function pick(values,u){
 const p=distribution(values);
 for(let i=0;i<p.length;i++) if((u-=p[i])<0)return i;
 return p.length-1;
}
function update(values,k,reward){
 values[k]+=.24*(reward-values[k]);
}
function visitChance(a){
 const [hits,misses]=a.near;
 return (hits+1)/(hits+misses+2);
}
function toward(w,i,r){
 let friend=w.places[1-i];
 return [Math.max(.18,Math.min(.82,friend[0]+(i?1:-1)*.096)),Math.min(.73,Math.max(.54,friend[1]+(r-.5)*.09))];
}
function plan(w){
 // Fixed number of random draws per round even when signals become inaudible.
 const u=Array.from({length:11},()=>random(w));
 const who=Math.floor(u[0]*2), target=w.forced??Math.floor(u[1]*3), free=w.mode==='rest';
 const a=w.agents[who], b=w.agents[1-who];
 const visits=w.agents.map((a,i)=>(free||w.turns>0) && u[4+i*3]<visitChance(a));
 const rest=visits.map((v,i)=>w.turns===0&&!free?w.places[i].slice():v?toward(w,i,u[5+i*3]):[.2+.60*u[5+i*3],.53+.205*u[6+i*3]]);
 if(visits[0]&&visits[1]){
    let mid=[(w.places[0][0]+w.places[1][0])/2,(w.places[0][1]+w.places[1][1])/2];
    mid[0]=Math.max(.24,Math.min(.76,mid[0]+(u[5]-.5)*.11));
    mid[1]=Math.max(.55,Math.min(.71,mid[1]+(u[8]-.5)*.07));
    rest[0]=[mid[0]-.06,mid[1]];rest[1]=[mid[0]+.06,mid[1]];
 }
 const from=w.places.map(p=>p.slice());
 if(free) return {free,from,rest,visits,mode:w.mode};
 const tone=pick(a.say[target],u[2]);
 const heard=w.mode==='deaf'?3:tone;
 const choice=w.mode==='both'?target:pick(b.go[heard],u[3]);
 const end=[0,1].map(i=>{let f=flowers[i===who?target:choice];return [f[0]+(i?1:-1)*.068,f[1]-.012]});
 let recent=w.hist.filter(h=>!h.free&&h.who===who&&h.heard===heard&&h.mode==='normal').slice(-10);
 let usual=[0,1,2].find(x=>recent.filter(h=>h.choice===x).length>=8);
 return {free,from,rest,visits,end,who,target,tone,heard,choice,win:choice===target,mode:w.mode,
   manual:w.forced!==null,unusual:usual!==undefined&&choice!==usual&&w.mode==='normal'?usual:null};
}
function finish(w,t){
 w.turns++;
 w.places=(t.free?t.rest:t.end).map(p=>p.slice());
 let h={id:w.turns,mode:t.mode,free:t.free,visits:t.visits.slice()};
 if(t.free){
   w.series.n++; w.series.visits+=Number(t.visits[0])+Number(t.visits[1]);
 }else{
   const a=w.agents[t.who], b=w.agents[1-t.who], gain=t.win?1:-.55;
   // Positive payoff from nectar only. Calling takes a little effort.
   update(a.say[t.target],t.tone,gain-(t.tone===3?0:.09));
   if(t.mode!=='both') update(b.go[t.heard],t.choice,gain);
   // Only the listener acquires this association. The resting choice uses
   // recent reliability of audible calls, with decaying prior evidence.
   if(t.heard!==3){
     b.near[0]=.95*b.near[0]+Number(t.win);
     b.near[1]=.95*b.near[1]+Number(!t.win);
   }
   w.n++; w.wins+=+t.win;w.series.n++;w.series.wins+=+t.win;w.series.calls+=+(t.tone!==3);
   Object.assign(h,{n:w.n,who:t.who,target:t.target,tone:t.tone,heard:t.heard,choice:t.choice,win:t.win,manual:t.manual,unusual:t.unusual});
   w.forced=null;
 }
 w.hist.push(h);
 if(w.hist.length>600){
    const firstWander=w.hist.findIndex(h=>h.free);
    if(firstWander>=0 && firstWander<w.hist.length-50)w.hist.splice(firstWander,1);
    else w.hist.shift();
 }
 return h;
}
function switchMode(w,mode){
 if(w.mode===mode)return;
 if(w.series.n) w.prev={...w.series,mode:w.mode};
 w.mode=mode;w.series={n:0,wins:0,visits:0,calls:0};w.forced=null;
}
function step(w){return finish(w,plan(w))}
// Fork without advancing the meadow's own clock, memory, or random stream.
function compare(source,n=100){
 return ['normal','deaf','both'].map(mode=>{
    const w=JSON.parse(JSON.stringify(source));
    switchMode(w,mode);
    w.forced=null;
    const rows=Array.from({length:n},()=>step(w));
    return {mode,n,wins:rows.filter(h=>h.win).length,calls:rows.filter(h=>h.tone!==3).length};
 });
}
function sample(){
 const w=create(4101700670);
 for(let i=0;i<300;i++)step(w);
 return w;
}
const model={compare,sample,create,plan,finish,step,switchMode,distribution,visitChance,names,tones,modes,flowers};
if(typeof module!=='undefined')module.exports=model;else root.Model=model;
})(this);
