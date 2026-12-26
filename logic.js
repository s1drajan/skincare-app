const TASKS = {
  cleanseAM:{name:'CeraVe foaming cleanser',slot:'am'},
  panAM:{name:'PanOxyl 2% salicylic acid',slot:'am'},
  moistAM:{name:'Moisturizer',slot:'am'},
  sun:{name:'Sunscreen',slot:'am'},
  cleansePM:{name:'CeraVe foaming cleanser',slot:'pm'},
  retinol:{name:'Retinol serum',slot:'pm',active:true},
  pan:{name:'PanOxyl 2% salicylic acid',slot:'pm',active:true},
  moistPM:{name:'Moisturizer',slot:'pm'}
};
const DEFAULT_PLAN = {retinol:[1,4], pan:[2,5]}; // 0 = Sunday
const PAN_AM_FROM = '2026-12-25'; // PanOxyl moved from some nights to every morning
const pad = n => String(n).padStart(2,'0');
const key = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse = k => { const [y,m,d]=k.split('-').map(Number); return new Date(y,m-1,d,12); };
const addDays = (k,n) => { const d=parse(k); d.setDate(d.getDate()+n); return key(d); };
// A new day starts at 3am so a late night routine still counts
const todayKey = (now=new Date()) => key(new Date(now.getTime()-3*3600e3));
const weekStart = k => addDays(k, -((parse(k).getDay()+6)%7)); // Monday

function planFor(state,k){
  let p = DEFAULT_PLAN;
  for(const e of state.plans) if(e.from<=k) p=e;
  return p;
}
function scheduled(state,k){
  const dow=parse(k).getDay(), p=planFor(state,k);
  return Object.keys(TASKS).filter(id => {
    if(id==='panAM') return k>=PAN_AM_FROM;
    if(id==='pan' && k>=PAN_AM_FROM) return false;
    return !TASKS[id].active || p[id].includes(dow);
  });
}
// done maps "scheduledDay|task" to the day it was checked off
function view(state,today){
  let from = weekStart(today);
  if(state.start>from) from=state.start;
  const items=[], carried=[];
  for(let k=from;k<today;k=addDays(k,1))
    for(const task of scheduled(state,k)){
      if(task==='pan' && today>=PAN_AM_FROM) continue; // old PanOxyl nights no longer carry
      const id=k+'|'+task, on=state.done[id];
      if(!on || on===today) carried.push({id,task,day:k,done:!!on});
    }
  for(const task of scheduled(state,today)){
    const id=today+'|'+task;
    items.push({id,task,day:today,done:!!state.done[id]});
  }
  // Only one active (retinol or PanOxyl) per night, carried or not
  const all=[...carried,...items];
  const used=all.find(i=>i.done && TASKS[i.task].active);
  const due=items.find(i=>TASKS[i.task].active);
  for(const i of all){
    if(!TASKS[i.task].active || i.done) continue;
    if(used) i.locked='One active per night';
    else if(due && due.task!==i.task) i.locked='Not on a '+(due.task==='pan'?'PanOxyl':'retinol')+' night';
  }
  return {items,carried};
}
// What was scheduled on one day and when each item got checked off
function dayLog(state,k,today){
  if(k<state.start || k>today) return [];
  return scheduled(state,k).map(task=>{
    const on=state.done[k+'|'+task];
    return {task,done:!!on,late:!!on && on>k ? on : null};
  });
}
if(typeof module!=='undefined') module.exports={dayLog,TASKS,view,scheduled,todayKey,weekStart,addDays};
