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
 ['Blue belt smelting','72 furnaces','Steel/electric furnaces : full blue belt','Iron or copper plates, 3.2 s recipe, no modules; 45 items/s.','iron-plate',2700],
 ['Steel smelting','1 : 1','Iron plate furnaces : steel furnaces','Equal speed, no modules; steel consumes five iron plates.','steel-plate',180],
 ['Advanced oil','20 : 5 : 17','Refinery : heavy cracking : light cracking','All heavy/light oil cracked to petroleum; 8:2:7 is a practical rounded build.'],
 ['Solar','25 : 21','Solar panels : accumulators','Nauvis day/night cycle; normal quality.'],
 ['Steam power','1 : 2','Boilers : steam engines','1 boiler = 1.8 MW; one offshore pump can supply 200 boilers in 2.0.']
];
if(typeof module==='object'&&module.exports)module.exports={nuclear,enrichment,profile,BASE};
if(typeof document==='undefined')return;
const host=document.getElementById('commonRatios');if(!host)return;
const $=id=>host.querySelector('#'+id),options=(a)=>a.map(n=>'<option value="'+n+'">'+n+'</option>').join('');
const stat=(label,v,unit='')=>'<div class="common-stat"><strong>'+fmt(v)+'</strong><small>'+label+(unit?' · '+unit:'')+'</small></div>';
host.innerHTML='<div class="common-ratio-body"><div class="common-tabs" role="group" aria-label="Common ratio category"><button type="button" data-common-tab="nuclear" aria-pressed="true">Nuclear</button><button type="button" data-common-tab="ratios" aria-pressed="false">Common ratios</button><button type="button" data-common-tab="profile" aria-pressed="false">Machine profile</button></div>'+
 '<section data-common-pane="nuclear"><h3>Reactor layouts</h3><p class="small">Normal quality, continuously fueled adjacent reactors. Pick a single reactor or a 2-row block.</p><div class="common-field"><label for="commonReactorCount">Reactors</label><select id="commonReactorCount">'+options([1,2,4,6,8,10,12])+'</select></div><div id="commonNuclearResult" aria-live="polite"></div><h3>Kovarex startup</h3><p class="small">Keep 40 U-235 as the seed for each enrichment centrifuge. Recycle its returned catalyst, collect only surplus U-235, and reserve U-238 for fuel cells.</p><div class="common-fields"><div class="common-field"><label for="commonCentrifuges">Ore centrifuges</label><input id="commonCentrifuges" type="number" inputmode="numeric" min="1" max="32" step="1" value="8"></div><div class="common-field"><label for="commonSeed">U-235 already reserved</label><input id="commonSeed" type="number" inputmode="numeric" min="0" max="40" step="1" value="0"></div></div><div id="commonEnrichmentResult" aria-live="polite"></div><p class="small">Ore processing is random. Expected time is not a guarantee. One unmoduled Kovarex centrifuge nets 1 U-235/min and consumes 3 U-238/min; keep a 40 U-235 catalyst loop. Fuel cells consume 1 U-235 + 19 U-238 + 10 iron plates per 10 cells. Reserve fuel before expanding enrichment.</p><p class="small">Heat layout, startup heating and pipe throughput are not modeled. Pump count is a water-capacity minimum, not a piping blueprint. <a href="https://wiki.factorio.com/Tutorial:Nuclear_power" target="_blank" rel="noopener">Nuclear guide</a> · <a href="https://wiki.factorio.com/Kovarex_enrichment_process" target="_blank" rel="noopener">Kovarex</a></p></section>'+
 '<section data-common-pane="ratios" hidden><p class="small">Baseline ratios assume normal quality, no modules or beacons unless noted. Use the visual planner to recalculate with your machine profile.</p><div class="common-reference-grid">'+BASE.map(([name,ratio,meaning,note,id,rate])=>'<article class="common-reference"><strong>'+name+'</strong><b>'+ratio+'</b><span>'+meaning+'</span><small>'+note+'</small>'+(id?'<button type="button" data-common-plan="'+id+'" data-common-rate="'+rate+'">Plan '+fmt(rate)+'/min →</button>':'')+'</article>').join('')+'</div></section>'+
 '<section data-common-pane="profile" hidden><h3>Assembler 3 · Blue belt</h3><p class="small">Set a reusable profile for the current and subsequent visual plans. Choose actual module tiers/counts; nothing changes until you apply. Existing saved construction and inventory stay unchanged.</p><div class="common-fields"><div class="common-field"><label for="commonModuleKind">Machine modules</label><select id="commonModuleKind"><option value="speed">Speed (blue)</option><option value="productivity">Productivity (red)</option></select></div><div class="common-field"><label for="commonModuleTier">Module tier</label><select id="commonModuleTier">'+options([1,2,3])+'</select></div><div class="common-field"><label for="commonModuleCount">Installed per assembler</label><select id="commonModuleCount">'+options([0,1,2,3,4])+'</select></div><div class="common-field"><label for="commonBeacons">Beacons affecting machine</label><select id="commonBeacons">'+options(Array.from({length:13},(_,i)=>i))+'</select></div><div class="common-field"><label for="commonBeaconTier">Speed module tier in beacon</label><select id="commonBeaconTier">'+options([1,2,3])+'</select></div></div><p class="small">Two identical speed modules per normal-quality beacon. Total transmission scales with √beacons, not the raw number of beacons.</p><div id="commonProfileResult" aria-live="polite"></div><button type="button" id="commonApplyProfile">Apply profile to Planner →</button><p id="commonProfileStatus" class="small" role="status"></p><p class="small">Uniform profile applies only to compatible groups; productivity is not permitted for every recipe. Separate per-recipe module layouts and labs are not calculated here. Blue belts carry 2,700/min without stacking; bulk inserter throughput depends on stack bonus and pickup/drop geometry. <a href="https://wiki.factorio.com/Beacon" target="_blank" rel="noopener">Beacon formula</a></p></section></div>';
$('commonReactorCount').value='2';$('commonModuleCount').value='4';$('commonBeacons').value='1';
const key='nauvis-common-profile-v1',fields=['commonModuleKind','commonModuleTier','commonModuleCount','commonBeacons','commonBeaconTier'];
try{const old=JSON.parse(localStorage.getItem(key)||'null');if(old)fields.forEach(id=>{if(old[id]!=null&&Array.from($(id).options).some(o=>o.value===old[id]))$(id).value=old[id]})}catch{}
function showNuclear(){
 const n=nuclear(Number($('commonReactorCount').value));
 const layout=Array.from({length:n.count},(_,i)=>'<i aria-hidden="true">'+(i+1)+'</i>').join('');
 $('commonNuclearResult').innerHTML='<div class="common-nuclear-head"><div class="common-reactor-layout" style="--cols:'+Math.max(1,n.count/2)+'" aria-label="'+n.count+' reactors">'+layout+'</div><div><strong>'+fmt(n.mw)+' MW</strong><small>Maximum heat / electric output</small></div></div><div class="common-stat-grid">'+stat('Heat exchangers',n.exchangers)+stat('Steam turbines',n.turbines)+stat('Offshore pumps',n.pumps,'minimum')+stat('Water',n.water,'/s')+stat('Steam',n.steam,'/s')+stat('Fuel cells',n.fuelHour,'/hr')+'</div><p class="small">Fuel input per minute: '+fmt(n.u235)+' U-235 · '+fmt(n.u238)+' U-238 · '+fmt(n.iron)+' iron plates. One continuously operating Kovarex centrifuge has enough enrichment output for up to 33 normal reactors if supplied with U-238 and fuel-cell assembly.</p>';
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
