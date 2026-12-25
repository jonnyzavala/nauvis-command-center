/* Nauvis: compact Factorio 2.0 / Space Age reference. Normal-quality values.
 * Sources: https://wiki.factorio.com/Tutorial:Nuclear_power
 * https://wiki.factorio.com/Heat_exchanger https://wiki.factorio.com/Beacon
 * https://wiki.factorio.com/Kovarex_enrichment_process https://wiki.factorio.com/Uranium_processing
 * https://wiki.factorio.com/Power_production https://wiki.factorio.com/Oil_processing
 */
(function(root){
'use strict';
const fmt=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:2});
function nuclear(count){
 if(![1,2,4,6,8,10,12].includes(count))throw Error('Choose one reactor or a two-row layout.');
 const pairs=count===1?0:3*(count/2)-2;
 const mw=40*(count+2*pairs),exchangers=mw/10,turbines=Math.ceil(mw/5.82),steam=mw/.097,water=steam/10,fuel=count*.3;
 return {count,mw,exchangers,turbines,steam,water,pumps:Math.ceil(water/1200),fuel,fuelHour:fuel*60,u235:fuel/10,u238:fuel*1.9,iron:fuel,kovarex:fuel/10};
}
function enrichment(centrifuges,stock=0){
 if(!Number.isInteger(centrifuges)||centrifuges<1||centrifuges>32||!Number.isInteger(stock)||stock<0||stock>40)throw Error('Invalid centrifuge count or seed stock.');
 const missing=40-stock,rate=centrifuges*5*.007;
 return {missing,rate,ore:centrifuges*50,hours:missing/rate/60,expectedOre:missing/.007*10};
}
const SPEED=[0,.2,.3,.5],PROD=[0,.04,.06,.1],PENALTY=[0,.05,.1,.15];
function profile({kind='speed',tier=1,count=4,beacons=1,beaconTier=1}={}){
 if(!['speed','productivity'].includes(kind)||![1,2,3].includes(tier)||!Number.isInteger(count)||count<0||count>4||!Number.isInteger(beacons)||beacons<0||beacons>12||![1,2,3].includes(beaconTier))throw Error('Invalid normal-quality module profile.');
 const beaconSpeed=300*SPEED[beaconTier]*Math.sqrt(beacons),moduleSpeed=count*(kind==='speed'?SPEED[tier]:-PENALTY[tier]);
 const config={machine:1.25,belt:2700,moduleType:count?kind+tier:'none',moduleCount:count,moduleType2:'none',moduleCount2:0,machineQuality:'normal',beaconSpeed};
 return {config,beaconSpeed,speed:1.25*(1+moduleSpeed+beaconSpeed/100),productivity:kind==='productivity'?count*PROD[tier]:0,supported:beaconSpeed<=300};
}
const BASE=[
 ['Green circuits','3 : 2','Copper cable : electronic circuit','Equal crafting speed, no modules. Direct-insert cable where practical.','electronic-circuit',360],
 ['Red circuits','1 : 6','Copper cable : advanced circuit','Cable only; green circuits and plastic are additional inputs.','advanced-circuit',90],
 ['Blue circuits','20 : 2 : 1','Green circuits : red circuits : processing unit','Ingredients per craft; not a machine ratio. Plus 5 sulfuric acid.','processing-unit',30],
 ['Engine units','1 : 2 : 20','Gear : pipe : engine assemblers','Equal crafting speed, no modules. Steel is supplied separately.','engine-unit',90],
 ['Electric engines','1 : 1','Engine : electric engine assemblers','Equal crafting speed, no modules. Each electric engine also needs 2 green circuits and 15 lubricant.','electric-engine-unit',90],
 ['Blue belt smelting','72 furnaces','Steel/electric furnaces : full blue belt','Iron or copper plates, 3.2 s recipe, no modules; 45 items/s.','iron-plate',2700],
 ['Steel smelting','1 : 1','Iron plate furnaces : steel furnaces','Equal speed, no modules; steel consumes five iron plates.','steel-plate',180],
 ['Advanced oil','20 : 5 : 17','Refinery : heavy cracking : light cracking','All heavy/light oil cracked to petroleum; 8:2:7 is a practical rounded build.'],
 ['Solar','25 : 21','Solar panels : accumulators','Nauvis day/night cycle; normal quality.'],
 ['Steam power','1 : 2','Boilers : steam engines','1 boiler = 1.8 MW; one offshore pump can supply 200 boilers in 2.0.']
];
// Reference graphs deliberately separate equipment counts, material quantities and rates.
// Coordinates are in a tiny fixed grid, not a physical blueprint.
const COLORS={copper:'#eaa16a',iron:'#a3b8cc',green:'#83db83',red:'#ef8a81',blue:'#79b5f6',acid:'#d8cf68',heavy:'#c98b56',light:'#e8bd59',petroleum:'#be9ce8',water:'#65b8fa',steam:'#b2d4e6',heat:'#ff9b5e',power:'#f2d56f',uranium:'#a0df78',waste:'#879b6d',neutral:'#9ab6c9'};
const node=(id,icon,value,label,detail,c,r,color)=>({id,icon,value,label,detail,c,r,color});
const edge=(from,to,color,fluid=false)=>({from,to,color,fluid});
function referenceGraph(name){
 switch(name){
 case 'Green circuits':return {cols:2,rows:2,kind:'Machine ratio + external ingredient',nodes:[node('c','copper-cable',3,'Copper cable','Assemblers',0,0,'copper'),node('g','electronic-circuit',2,'Green circuit','Assemblers',1,0,'green'),node('i','iron-plate',1,'Iron plate','Per green craft',0,1,'iron')],edges:[edge('c','g','copper'),edge('i','g','iron')]};
 case 'Red circuits':return {cols:2,rows:3,kind:'Machine ratio + external ingredients',nodes:[node('c','copper-cable',1,'Copper cable','Assembler',0,0,'copper'),node('g','electronic-circuit','2','Green circuits','Per red craft',0,1,'green'),node('p','plastic-bar','2','Plastic bars','Per red craft',0,2,'neutral'),node('r','advanced-circuit',6,'Red circuit','Assemblers',1,1,'red')],edges:[edge('c','r','copper'),edge('g','r','green'),edge('p','r','neutral')]};
 case 'Blue circuits':return {cols:2,rows:3,kind:'Ingredients per craft · not machine counts',nodes:[node('g','electronic-circuit',20,'Green circuits','Items',0,0,'green'),node('r','advanced-circuit',2,'Red circuits','Items',0,1,'red'),node('a','sulfuric-acid',5,'Sulfuric acid','Fluid',0,2,'acid'),node('b','processing-unit',1,'Blue circuit','Item produced',1,1,'blue')],edges:[edge('g','b','green'),edge('r','b','red'),edge('a','b','acid',true)]};
 case 'Engine units':return {cols:2,rows:3,kind:'Machine ratio + steel per craft',nodes:[node('g','iron-gear-wheel',1,'Iron gears','Assembler',0,0,'iron'),node('p','pipe',2,'Pipes','Assemblers',0,1,'neutral'),node('s','steel-plate',1,'Steel plate','Per engine',0,2,'iron'),node('e','engine-unit',20,'Engine units','Assemblers',1,1,'neutral')],edges:[edge('g','e','iron'),edge('p','e','neutral'),edge('s','e','iron')]};
 case 'Electric engines':return {cols:2,rows:3,kind:'Machine ratio + external ingredients per craft',nodes:[node('e','engine-unit',1,'Engine units','Assembler',0,0,'neutral'),node('g','electronic-circuit',2,'Green circuits','Per craft',0,1,'green'),node('l','lubricant',15,'Lubricant','Per craft',0,2,'green'),node('x','electric-engine-unit',1,'Electric engines','Assembler',1,1,'blue')],edges:[edge('e','x','neutral'),edge('g','x','green'),edge('l','x','green',true)]};
 case 'Blue belt smelting':return {cols:2,rows:1,kind:'Full blue belt · plates',nodes:[node('s','electric-furnace',72,'Steel / electric','Furnaces',0,0,'iron'),node('b','express-transport-belt',1,'Blue belt','2,700 plates/min',1,0,'blue')],edges:[edge('s','b','iron')]};
 case 'Steel smelting':return {cols:2,rows:1,kind:'Machine ratio',nodes:[node('i','iron-plate',1,'Iron plates','Furnace',0,0,'iron'),node('s','steel-plate',1,'Steel plates','Furnace',1,0,'neutral')],edges:[edge('i','s','iron')]};
 case 'Advanced oil':return {cols:3,rows:2,kind:'Machine ratio · all cracking to petroleum',nodes:[node('r','oil-refinery',20,'Refineries','Advanced oil',0,0,'neutral'),node('h','heavy-oil-cracking',5,'Heavy cracking','Chemical plants',1,0,'heavy'),node('l','light-oil-cracking',17,'Light cracking','Chemical plants',2,0,'light'),node('p','petroleum-gas','23,400','Petroleum gas','Fluid/min',2,1,'petroleum')],edges:[edge('r','h','heavy',true),edge('h','l','light',true),edge('r','l','light',true),edge('r','p','petroleum',true),edge('l','p','petroleum',true)]};
 case 'Solar':return {cols:2,rows:1,kind:'Nauvis day/night ratio',nodes:[node('s','solar-panel',25,'Solar panels','Daytime supply',0,0,'power'),node('a','accumulator',21,'Accumulators','Nighttime storage',1,0,'blue')],edges:[edge('s','a','power')]};
 case 'Steam power':return {cols:3,rows:1,kind:'Boiler / engine ratio',nodes:[node('w','water',6,'Water','Fluid/s',0,0,'water'),node('b','boiler',1,'Boiler','60 steam/s',1,0,'heat'),node('s','steam-engine',2,'Steam engines','1.8 MW total',2,0,'power')],edges:[edge('w','b','water',true),edge('b','s','steam',true)]};
 default:throw Error('Unknown common ratio');
 }
}
function nuclearGraph(n){
 return {cols:3,rows:2,kind:'Continuous full-power chain',nodes:[
 node('f','uranium-fuel-cell',n.fuelHour,'Fuel cells','Per hour',0,0,'uranium'),
 node('r','nuclear-reactor',n.count,'Reactors',fmt(n.mw)+' MW heat',1,0,'heat'),
 node('e','heat-exchanger',n.exchangers,'Heat exchangers',fmt(n.steam)+'/s steam',2,0,'steam'),
 node('w','offshore-pump',n.pumps,'Offshore pumps',fmt(n.water)+'/s water',1,1,'water'),
 node('t','steam-turbine',n.turbines,'Steam turbines',fmt(n.mw)+' MW max',2,1,'power')
 ],edges:[edge('f','r','uranium'),edge('r','e','heat'),edge('w','e','water',true),edge('e','t','steam',true)]};
}
function kovarexGraph(){
 return {cols:2,rows:2,kind:'Per enrichment craft · 60 seconds at base speed',nodes:[
 node('u','uranium-235',40,'U-235 seed','Recycled catalyst',0,0,'uranium'),
 node('c','centrifuge',1,'Centrifuge','Kovarex',1,0,'neutral'),
 node('v','uranium-238',5,'U-238 input','2 returned',0,1,'waste'),
 node('o','uranium-235','+1','U-235 surplus','40 returned to seed',1,1,'uranium')
 ],edges:[edge('u','c','uranium'),edge('v','c','waste'),edge('c','o','uranium'),edge('c','u','uranium')]};
}
if(typeof module==='object'&&module.exports)module.exports={nuclear,enrichment,profile,BASE,referenceGraph,nuclearGraph,kovarexGraph};
if(typeof document==='undefined')return;
const host=document.getElementById('commonRatios');if(!host)return;
const $=id=>document.getElementById(id),options=(a)=>a.map(n=>'<option value="'+n+'">'+n+'</option>').join('');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let graphSerial=0;
function graphMarkup(g){
 const key='common-flow-'+(++graphSerial),center=n=>({x:n.c*100+50,y:n.r*100+50}),byId=new Map(g.nodes.map(n=>[n.id,n]));
 const paths=g.edges.map((e,i)=>{
  const a=byId.get(e.from),b=byId.get(e.to),p=center(a),q=center(b),col=COLORS[e.color]||COLORS.neutral;
  let d;
  if(g.cols===3&&a.id==='r'&&b.id==='p'){
   d='M'+p.x+' '+(p.y+41)+' V'+q.y+' H'+(q.x-43);
  }else if(b.c<a.c){
   // Kovarex returns the catalyst along a separate upper route.
   d='M'+p.x+' '+(p.y-41)+' V'+(p.y-48)+' H'+q.x+' V'+(q.y-41);
  }else if(a.c===b.c){const sign=Math.sign(q.y-p.y);d='M'+p.x+' '+(p.y+sign*41)+' V'+(q.y-sign*41)}
  else if(a.r===b.r&&b.c-a.c>1){
   // Bypass a middle machine via the gutter above it.
   d='M'+p.x+' '+(p.y-41)+' V'+(p.y-48)+' H'+q.x+' V'+(q.y-41);
  }else{
   const x1=p.x+43,x2=q.x-43,dy=a.r===b.r?0:Math.sign(p.y-q.y)*20,mid=x1+(x2-x1)/2+(dy?Math.sign(dy)*2:0);
   d='M'+x1+' '+p.y+' H'+mid+' V'+(q.y+dy)+' H'+x2;
  }
  return '<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.2" vector-effect="non-scaling-stroke"'+(e.fluid?' stroke-dasharray="4 3"':'')+' stroke-linejoin="round" marker-end="url(#'+key+'-'+i+')" data-common-edge="'+e.from+'-'+e.to+'"/>';
 }).join('');
 const markers=g.edges.map((e,i)=>'<marker id="'+key+'-'+i+'" markerWidth="5" markerHeight="5" refX="4.4" refY="2.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L5 2.5L0 5Z" fill="'+COLORS[e.color]+'"/></marker>').join('');
 const blocks=g.nodes.map(n=>'<div class="common-flow-node" style="--flow-color:'+COLORS[n.color]+';grid-column:'+(n.c+1)+';grid-row:'+(n.r+1)+'" data-common-node="'+n.id+'"><div class="common-flow-node-top">'+(root.NauvisIcons?.item?.(n.icon,28)||'')+'<strong>'+esc(typeof n.value==='number'?fmt(n.value):n.value)+'</strong></div><b>'+esc(n.label)+'</b><small>'+esc(n.detail)+'</small></div>').join('');
 return '<div class="common-flow-kind">'+esc(g.kind)+'</div><div class="common-flow" data-common-flow role="group" aria-label="'+esc(g.edges.map(e=>byId.get(e.from).label+' to '+byId.get(e.to).label).join('; '))+'" style="--cols:'+g.cols+';--rows:'+g.rows+'"><svg class="common-flow-edges" viewBox="0 0 '+g.cols*100+' '+g.rows*100+'" preserveAspectRatio="none" aria-hidden="true"><defs>'+markers+'</defs>'+paths+'</svg>'+blocks+'</div>';
}
const stat=(label,v,unit='')=>'<div class="common-stat"><strong>'+fmt(v)+'</strong><small>'+label+(unit?' · '+unit:'')+'</small></div>';
host.innerHTML='<div class="common-ratio-body"><div class="common-tabs" role="group" aria-label="Common ratio category"><button type="button" data-common-tab="ratios" aria-pressed="true">Recipe shortcuts</button><button type="button" data-common-tab="profile" aria-pressed="false">Machine profile</button></div>'+
 '<section data-common-pane="nuclear"><h3>Reactor layouts</h3><p class="small">Normal quality, continuously fueled adjacent reactors. Pick a single reactor or a 2-row block.</p><div class="common-field"><label for="commonReactorCount">Reactors</label><select id="commonReactorCount">'+options([1,2,4,6,8,10,12])+'</select></div><div id="commonNuclearResult" aria-live="polite"></div><h3>Kovarex startup</h3><p class="small">Keep 40 U-235 as the seed for each enrichment centrifuge. Recycle its returned catalyst, collect only surplus U-235, and reserve U-238 for fuel cells.</p><div class="common-fields"><div class="common-field"><label for="commonCentrifuges">Ore centrifuges</label><input id="commonCentrifuges" type="number" inputmode="numeric" min="1" max="32" step="1" value="8"></div><div class="common-field"><label for="commonSeed">U-235 already reserved</label><input id="commonSeed" type="number" inputmode="numeric" min="0" max="40" step="1" value="0"></div></div><div id="commonEnrichmentResult" aria-live="polite"></div>'+graphMarkup(kovarexGraph())+'<p class="small">Ore processing is random. Expected time is not a guarantee. One unmoduled Kovarex centrifuge nets 1 U-235/min and consumes 3 U-238/min; keep a 40 U-235 catalyst loop. Fuel cells consume 1 U-235 + 19 U-238 + 10 iron plates per 10 cells. Reserve fuel before expanding enrichment.</p><p class="small">Heat layout, startup heating and pipe throughput are not modeled. Pump count is a water-capacity minimum, not a piping blueprint. <a href="https://wiki.factorio.com/Tutorial:Nuclear_power" target="_blank" rel="noopener">Nuclear guide</a> · <a href="https://wiki.factorio.com/Kovarex_enrichment_process" target="_blank" rel="noopener">Kovarex</a></p></section>'+
 '<section data-common-pane="ratios"><p class="small">Baseline ratios assume normal quality, no modules or beacons. Colored arrows show material flow (dashed = fluids). Counts are labeled as machines or ingredients per craft. Use these shortcuts to open the same Planner for any recipe, then choose Production goal or Machine count.</p><div class="common-reference-grid">'+BASE.map(([name,ratio,meaning,note,id,rate])=>'<article class="common-reference"><div class="common-reference-heading"><strong>'+name+'</strong><b>'+ratio+'</b></div>'+graphMarkup(referenceGraph(name))+'<small>'+note+'</small>'+(id?'<button type="button" data-common-plan="'+id+'" data-common-rate="'+rate+'">Open in Planner →</button>':'')+'</article>').join('')+'</div></section>'+
 '<section data-common-pane="profile" hidden><h3>Assembler 3 · Blue belt</h3><p class="small">Set a reusable profile for the current and subsequent visual plans. Choose actual module tiers/counts; nothing changes until you apply. Existing saved construction and inventory stay unchanged.</p><div class="common-fields"><div class="common-field"><label for="commonModuleKind">Machine modules</label><select id="commonModuleKind"><option value="speed">Speed (blue)</option><option value="productivity">Productivity (red)</option></select></div><div class="common-field"><label for="commonModuleTier">Module tier</label><select id="commonModuleTier">'+options([1,2,3])+'</select></div><div class="common-field"><label for="commonModuleCount">Installed per assembler</label><select id="commonModuleCount">'+options([0,1,2,3,4])+'</select></div><div class="common-field"><label for="commonBeacons">Beacons affecting machine</label><select id="commonBeacons">'+options(Array.from({length:13},(_,i)=>i))+'</select></div><div class="common-field"><label for="commonBeaconTier">Speed module tier in beacon</label><select id="commonBeaconTier">'+options([1,2,3])+'</select></div></div><p class="small">Two identical speed modules per normal-quality beacon. Total transmission scales with √beacons, not the raw number of beacons.</p><div id="commonProfileResult" aria-live="polite"></div><button type="button" id="commonApplyProfile">Apply profile to Planner →</button><p id="commonProfileStatus" class="small" role="status"></p><p class="small">Uniform profile applies only to compatible groups; productivity is not permitted for every recipe. Separate per-recipe module layouts and labs are not calculated here. Blue belts carry 2,700/min without stacking; bulk inserter throughput depends on stack bonus and pickup/drop geometry. <a href="https://wiki.factorio.com/Beacon" target="_blank" rel="noopener">Beacon formula</a></p></section></div>';
const nuclearPane=host.querySelector('[data-common-pane="nuclear"]');document.getElementById('fccNuclearHost')?.append(nuclearPane);root.FCCPlannerTabs?.refresh();
host.querySelector('.common-tabs').hidden=true;
$('commonReactorCount').value='2';$('commonModuleCount').value='4';$('commonBeacons').value='1';
const key='nauvis-common-profile-v1',fields=['commonModuleKind','commonModuleTier','commonModuleCount','commonBeacons','commonBeaconTier'];
try{const old=JSON.parse(localStorage.getItem(key)||'null');if(old)fields.forEach(id=>{if(old[id]!=null&&Array.from($(id).options).some(o=>o.value===old[id]))$(id).value=old[id]})}catch{}
function showNuclear(){
 const n=nuclear(Number($('commonReactorCount').value));
 const layout=Array.from({length:n.count},(_,i)=>'<i aria-hidden="true">'+(i+1)+'</i>').join('');
 $('commonNuclearResult').innerHTML='<div class="common-nuclear-head"><div class="common-reactor-layout" style="--cols:'+Math.max(1,n.count/2)+'" aria-label="'+n.count+' reactors">'+layout+'</div><div><strong>'+fmt(n.mw)+' MW</strong><small>Maximum heat / electric output</small></div></div>'+graphMarkup(nuclearGraph(n))+'<div class="common-stat-grid common-nuclear-stats">'+stat('Heat exchangers',n.exchangers)+stat('Steam turbines',n.turbines)+stat('Offshore pumps',n.pumps,'minimum')+stat('Water',n.water,'/s')+stat('Steam',n.steam,'/s')+stat('Fuel cells',n.fuelHour,'/hr')+'</div><p class="small">Fuel input per minute: '+fmt(n.u235)+' U-235 · '+fmt(n.u238)+' U-238 · '+fmt(n.iron)+' iron plates. One continuously operating Kovarex centrifuge has enough enrichment output for up to 33 normal reactors if supplied with U-238 and fuel-cell assembly.</p>';
}
function showEnrichment(){
 try{const e=enrichment(Number($('commonCentrifuges').value),Number($('commonSeed').value));$('commonEnrichmentResult').innerHTML='<div class="common-stat-grid">'+stat('Seed still needed',e.missing)+stat('Ore demand',e.ore,'/min')+stat('Expected wait',e.hours,'hours')+'</div>'}catch(e){$('commonEnrichmentResult').textContent=e.message}
}
function readProfile(){return profile({kind:$('commonModuleKind').value,tier:Number($('commonModuleTier').value),count:Number($('commonModuleCount').value),beacons:Number($('commonBeacons').value),beaconTier:Number($('commonBeaconTier').value)})}
function showProfile(){
 const p=readProfile();$('commonProfileResult').innerHTML='<div class="common-stat-grid">'+stat('Beacon speed bonus',p.beaconSpeed,'%')+stat('Assembler speed',p.speed,'×')+stat('Productivity',p.productivity*100,'%')+'</div>'+(!p.supported?'<p class="ratio-error">The existing Planner supports up to +300% beacon speed. Reduce beacon count/tier or calculate this profile separately.</p>':'');$('commonApplyProfile').disabled=!p.supported;$('commonProfileStatus').textContent='';
 try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(fields.map(id=>[id,$(id).value]))))}catch{}
}
host.querySelectorAll('[data-common-tab]').forEach(b=>b.addEventListener('click',()=>{host.querySelectorAll('[data-common-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));host.querySelectorAll('[data-common-pane]').forEach(x=>x.hidden=x.dataset.commonPane!==b.dataset.commonTab)}));
$('commonReactorCount').addEventListener('change',showNuclear);['commonCentrifuges','commonSeed'].forEach(id=>$(id).addEventListener('input',showEnrichment));
fields.forEach(id=>$(id).addEventListener('change',showProfile));
$('commonApplyProfile').addEventListener('click',()=>{const p=readProfile();if(!p.supported)return;try{root.NauvisRatioExplorer.applyProfile(p.config);$('commonProfileStatus').textContent='Applied and saved. Existing builds are unchanged.'}catch(e){$('commonProfileStatus').textContent=e.message}});
host.querySelectorAll('[data-common-plan]').forEach(b=>b.addEventListener('click',()=>{root.NauvisRatioExplorer.setGoal({id:b.dataset.commonPlan,rate:Number(b.dataset.commonRate)});root.NauvisRatioExplorer.openAt('build');document.querySelector('[data-ratio-explorer="build"]').scrollIntoView({behavior:'smooth',block:'start'})}));
showNuclear();showEnrichment();showProfile();
})(typeof window==='undefined'?globalThis:window);
