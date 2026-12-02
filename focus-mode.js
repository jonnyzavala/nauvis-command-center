/* NAUVIS Focus: presentation preferences, construction summary, and embedded network. */
(function(root){
'use strict';
const MODE='nauvis-focus-mode-v1';
const cap=(n,max=1000000)=>Math.min(max,Math.max(0,Number.isFinite(Number(n))?Number(n):0));
function progress(projects,logisticsFor=p=>p.logisticsTasks||[]){
 const active=(Array.isArray(projects)?projects:[]).filter(p=>p.status!=='archived'&&!p.historyHidden&&p.type!=='deployment'&&!(p.tasks||[]).some(t=>t.kind==='asset'));
 const machines=active.flatMap(p=>Array.isArray(p.tasks)?p.tasks:[]),logistics=active.flatMap(logisticsFor),items=[...machines,...logistics];
 const planned=items.reduce((n,t)=>n+cap(t.planned),0),built=items.reduce((n,t)=>n+Math.min(cap(t.planned),cap(t.built)),0);
 return {active:active.length,planned,built,remaining:planned-built,pct:planned?built/planned*100:0,complete:active.filter(p=>p.tasks?.length&&[...p.tasks,...logisticsFor(p)].every(t=>cap(t.planned)>0&&cap(t.built)>=cap(t.planned))).length};
}
if(typeof module==='object'&&module.exports)module.exports={progress};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:1});
// Focus is permanent. The legacy mode preference is intentionally ignored.
const mainViews=new Set(['build','factory','log']),maintenanceViews=new Set(['setup','balance','logistics','learn']);
const journal=$('journalPanel');
document.body.dataset.appMode='focus';
try{localStorage.removeItem(MODE)}catch{}
if(journal){$('focusLogHost').append(journal);journal.open=true}
function setMode(){if(!mainViews.has(document.body.dataset.workspace))root.activateWorkspace('build',true)}
function beforeActivate(view){
 if(maintenanceViews.has(view)){
  const host=$(view);
  if(host&&!host.querySelector(':scope > .maintenance-nav')){
   const nav=document.createElement('div');nav.className='maintenance-nav';nav.setAttribute('aria-label','Optional factory maintenance');
   nav.innerHTML='<strong>Factory maintenance</strong><button type="button" data-focus-jump="build">Return to Planner</button><div><button type="button" data-focus-jump="setup">Inventory &amp; backups</button><button type="button" data-focus-jump="balance">Balance</button><button type="button" data-focus-jump="logistics">Saved networks</button></div>';
   host.prepend(nav);
  }
 }
}
function onActivate(view){
 for(const b of document.querySelectorAll('[data-focus-view]')){
  const on=b.dataset.focusView===view;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 }
 document.body.dataset.maintenance=String(maintenanceViews.has(view));
 refresh();
}
function refresh(){
 const snap=root.NauvisLocal?.snapshot?.();if(!snap)return;
 const p=progress(snap.plan.projects,p=>root.NauvisProjects?.logisticsFor(p)||p.logisticsTasks||[]),pct=Math.floor(p.pct),last=(snap.plan.journal||[]).at(-1);
 const ring='<div class="focus-ring" style="--p:'+pct+'%" role="img" aria-label="'+pct+' percent built"><strong>'+pct+'%</strong><small>BUILT</small></div>';
 const html='<div class="focus-summary-top">'+ring+'<div class="focus-summary-copy"><small>CONSTRUCTION PROGRESS</small><strong>'+fmt(p.built)+' <span>/ '+fmt(p.planned)+'</span></strong><span>'+p.remaining+' machines / supply connections left · '+p.active+' project'+(p.active===1?'':'s')+'</span></div></div><div class="focus-bar"><span style="width:'+pct+'%"></span></div>'+(p.complete>0?'<div class="focus-complete">🏆 '+p.complete+' project'+(p.complete===1?'':'s')+' complete</div>':'');
 if($('focusConstructionSummary'))$('focusConstructionSummary').innerHTML=html;
 if($('focusLogStats'))$('focusLogStats').innerHTML='<div><small>JOURNAL ENTRIES</small><strong>'+fmt((snap.plan.journal||[]).length)+'</strong></div><div><small>PROJECTS COMPLETE</small><strong>'+p.complete+' / '+p.active+'</strong></div>';
 if($('focusSessionNote'))$('focusSessionNote').textContent=last?last.title+' · '+last.detail:'No session notes yet. Save a short note when you finish playing.';
}
$('maintenanceLaunch')?.addEventListener('click',()=>{const dialog=$('sensoryDialog');if(dialog?.open)dialog.close();root.activateWorkspace('setup',true)});
document.querySelectorAll('[data-focus-view]').forEach(b=>b.addEventListener('click',()=>root.activateWorkspace(b.dataset.focusView,true)));
document.addEventListener('click',e=>{const b=e.target.closest('[data-focus-jump]');if(b)root.activateWorkspace(b.dataset.focusJump,true)});
$('logisticsPreviewCurrent')?.addEventListener('click',()=>{const result=root.NauvisRatioExplorer?.currentResult?.();if(result?.rate>0)root.NauvisLogistics?.previewBlueprint?.(result);else root.alert('Choose a positive production target in Planner first.')});
root.NauvisFocus={setMode,beforeActivate,onActivate,refresh,getMode:()=> 'focus'};
// Safari may expose a visual viewport smaller than the fixed layout viewport.
const dock=$('commandDock');
function pinDock(){const vv=root.visualViewport;if(!dock)return;const offset=vv&&vv.scale===1?Math.max(0,document.documentElement.clientHeight-vv.height-vv.offsetTop):0;dock.style.setProperty('--dock-viewport-offset',offset+'px')}
root.visualViewport?.addEventListener('resize',pinDock,{passive:true});root.visualViewport?.addEventListener('scroll',pinDock,{passive:true});root.addEventListener('resize',pinDock,{passive:true});pinDock();
root.activateWorkspace('build');
})(typeof window==='undefined'?globalThis:window);
