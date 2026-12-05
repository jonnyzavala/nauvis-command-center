/* FCC Power & Energy: pure SI math + local reference controls. No game or inventory writes. */
(function(root){
'use strict';
const PREFIX=[['Base','',1],['Kilo','k',1e3],['Mega','M',1e6],['Giga','G',1e9],['Tera','T',1e12]];
const SCALE_PREFIX=[['Milli','m',1e-3],...PREFIX];
// A linear scale would make all smaller SI units effectively invisible. Each bar step is a decade.
const unitScale=()=>SCALE_PREFIX.map(([label,p,f],i)=>({label,p,f,steps:i*3,percent:i*20}));
const UNITS={mW:1e-3,W:1,kW:1e3,MW:1e6,GW:1e9,TW:1e12,mJ:1e-3,J:1,kJ:1e3,MJ:1e6,GJ:1e9,TJ:1e12};
const positive=(x,label='Value')=>{const n=Number(x);if(x===''||!Number.isFinite(n)||n<0)throw Error(label+' must be a finite nonnegative number.');return n};
function convert(value,from,to){
 if(!Object.hasOwn(UNITS,from)||!Object.hasOwn(UNITS,to)||from.slice(-1)!==to.slice(-1))throw Error('Convert power to power or energy to energy. Time is needed to cross between them.');
 const n=positive(value)*UNITS[from]/UNITS[to];if(!Number.isFinite(n))throw Error('Value exceeds supported range.');return n;
}
function transfer(watts,seconds){const n=positive(watts,'Power')*positive(seconds,'Time');if(!Number.isFinite(n))throw Error('Energy exceeds supported range.');return n}
function formatSI(value,kind){
 const n=positive(value),p=PREFIX.slice().reverse().find(x=>n>=x[2])||PREFIX[0];
 return new Intl.NumberFormat('en-US',{maximumSignificantDigits:5}).format(n/p[2])+' '+p[1]+kind;
}
const EQUIPMENT=[
 {id:'solar-panel',name:'Solar panel · Nauvis',watts:60000,type:'generation',note:'Peak sunlight; not daily average'},
 {id:'solar-panel',name:'Solar panel · Vulcanus',watts:240000,type:'generation',note:'Peak sunlight; 400% Nauvis'},
 {id:'steam-engine',name:'Steam engine',watts:900000,type:'generation',note:'Rated with 165°C steam'},
 {id:'steam-turbine',name:'Steam turbine',watts:5820000,type:'generation',note:'Rated with 500°C steam'},
 {id:'radar',name:'Radar',watts:300000,type:'load',note:'Active consumption'},
 {id:'assembling-machine-3',name:'Assembler 3',watts:375000,type:'load',note:'Active base consumption'},
 {id:'foundry',name:'Foundry',watts:2500000,type:'load',note:'Active base consumption'},
 {id:'accumulator',name:'Accumulator',watts:300000,type:'storage',note:'Maximum charge / discharge; stores 5 MJ'}
];
function accumulatorBank({count,charge=100,loadW,seconds}){
 count=positive(count,'Accumulator count');if(!Number.isSafeInteger(count))throw Error('Use a whole accumulator count.');
 charge=positive(charge,'Charge');if(charge>100)throw Error('Charge cannot exceed 100%.');
 loadW=positive(loadW,'Net deficit');seconds=positive(seconds,'Time');
 const storedJ=count*5e6*charge/100,maxW=count*300000,canSupply=loadW<=maxW;
 const runtime=loadW===0?Infinity:canSupply?storedJ/loadW:0;
 const byEnergy=Math.ceil(transfer(loadW,seconds)/5e6-1e-10),byRate=Math.ceil(loadW/300000-1e-10);
 return {storedJ,maxW,canSupply,runtime,byEnergy,byRate,required:Math.max(byEnergy,byRate)};
}
// MW × seconds = MJ. Normal-quality equipment, independent electric network.
const PLANETS={Nauvis:{cycle:420,solar:1},Vulcanus:{cycle:90,solar:4},Gleba:{cycle:600,solar:.5},Fulgora:{cycle:180,solar:.2,lightning:true},Aquilo:{cycle:1200,solar:.01}};
function positiveArea(a,b,t){if(a>=0&&b>=0)return (a+b)*t/2;if(a<=0&&b<=0)return 0;const high=Math.max(a,b);return high*high*t/(2*Math.abs(a-b))}
function gridCheck({planet,demand,peak=demand,solar=0,turbines=0,engines=0,accumulators=0,other=0,steadyOverride=null}){
 const p=PLANETS[planet];if(!p)throw Error('Choose a planet.');
 demand=positive(demand,'Factory demand');peak=Math.max(demand,positive(peak,'Peak demand'));
 for(const n of [solar,turbines,engines,accumulators])if(!Number.isSafeInteger(n)||n<0||n>1e7)throw Error('Enter whole machine counts from 0 to 10 million.');
 const steady=steadyOverride===null?turbines*5.82+engines*.9+positive(other):positive(steadyOverride,'Actual steady power');
 const sun=solar*.06*p.solar,average=steady+.7*sun,capacity=accumulators*5,rate=accumulators*.3;
 const phases=[[1,0,.2],[0,0,.1],[0,1,.2],[1,1,.5]].map(([a,b,f])=>({a:steady+sun*a-demand,b:steady+sun*b-demand,t:p.cycle*f}));
 const deficit=phases.reduce((s,{a,b,t})=>s+positiveArea(-a,-b,t),0);
 const recharge=r=>phases.reduce((s,{a,b,t})=>s+positiveArea(a,b,t)-positiveArea(a-r,b-r,t),0);
 const ceil=n=>Math.max(0,Math.ceil(n-1e-9)),energyCount=ceil(deficit/5),rateCount=ceil(Math.max(0,peak-steady)/.3);
 const enoughGeneration=average+1e-9>=demand;
 let required=null;
 if(enoughGeneration){
  let lo=Math.max(energyCount,rateCount),hi=Math.max(lo,ceil(Math.max(0,steady+sun-demand)/.3));
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(recharge(mid*.3)+1e-7>=deficit)hi=mid;else lo=mid+1}
  required=lo;
 }
 // Integrate each monotonic phase at small intervals; track full capacity and discharge limit.
 let charge=capacity,minimum=capacity,rise=capacity,unserved=0;
 const [dusk,...rest]=phases;const split=dusk.a>0&&dusk.b<0?dusk.t*dusk.a/(dusk.a-dusk.b):0;
 const timeline=split?[{a:0,b:dusk.b,t:dusk.t-split},...rest,{a:dusk.a,b:0,t:split}]:phases;
 timeline.forEach(({a,b,t},i)=>{for(let j=0;j<200;j++){
  const x=a+(b-a)*j/200,y=a+(b-a)*(j+1)/200,dt=t/200;
  const need=positiveArea(-x,-y,dt),supply=need-positiveArea(-x-rate,-y-rate,dt);
  const gain=positiveArea(x,y,dt)-positiveArea(x-rate,y-rate,dt);
  const delivered=Math.min(charge,Math.max(0,supply));
  unserved+=Math.max(0,need-delivered);charge=Math.max(0,Math.min(capacity,charge-delivered+gain));minimum=Math.min(minimum,charge);
 }if(i===1)rise=charge});
 const shortage=Math.max(0,demand-average),peakGap=Math.max(0,peak-steady-rate);
 return {planet,cycle:p.cycle,dark:p.cycle*.1,solarPeak:sun,steady,average,demand,peak,capacity,rate,deficit,energyCount,rateCount,required,enoughGeneration,chargeAtSunrise:capacity?100*rise/capacity:null,minimum:capacity?100*minimum/capacity:null,nextSunset:capacity?100*charge/capacity:null,unserved,peakGap,missing:required===null?null:Math.max(0,required-accumulators),addSolar:ceil(shortage/(.06*p.solar*.7)),addTurbines:ceil(shortage/5.82),lightning:!!p.lightning};
}
if(typeof module==='object'&&module.exports)module.exports={convert,transfer,formatSI,accumulatorBank,EQUIPMENT,unitScale,PLANETS,gridCheck};
if(typeof document==='undefined')return;
const host=document.getElementById('fccPowerConsole');if(!host)return;
const $=id=>host.querySelector('#'+id),fmt=n=>new Intl.NumberFormat('en-US',{maximumSignificantDigits:5}).format(n);
const icon=(id,n=30)=>root.NauvisIcons?.item?.(id,n)||'';
const opts=(values,current)=>values.map(([v,label])=>'<option value="'+v+'"'+(v===current?' selected':'')+'>'+label+'</option>').join('');
const unitOpts=(kind,current)=>opts([['m'+kind,'m'+kind+' · milli'],...PREFIX.map(([label,p])=>[p+kind,p+kind+' · '+label.toLowerCase()])],current);
const duration=s=>!Number.isFinite(s)?'No net deficit':s<60?fmt(s)+' s':s<3600?fmt(s/60)+' min':fmt(s/3600)+' h';
const metric=(label,value,extra='')=>'<div class="power-stat"><small>'+label+'</small><strong>'+value+'</strong>'+(extra?'<small>'+extra+'</small>':'')+'</div>';
const tabs=[['units','Units'],['flow','Power → energy'],['equipment','Equipment'],['storage','Storage']];
const colors=['#8ca8bd','#8bc7ef','#71c9fa','#f5a76c','#c7a4f8','#f68d8d'];
const countInput=(id,label,item)=>'<label class="power-grid-count"><span>'+icon(item,24)+label+'</span><input id="'+id+'" type="number" inputmode="numeric" min="0" max="10000000" step="1" placeholder="0"></label>';
const checkMarkup='<section class="power-grid-check"><h3>Will my grid survive the night?</h3><p class="power-note">Open any electric pole on the same grid in Factorio. Use the consumption graph: enter your usual high factory draw, excluding accumulator charging. If satisfaction is low, measured consumption may be less than actual demand.</p>'+
'<div class="power-input-pair"><label>Planet<select id="gridPlanet">'+opts(Object.keys(PLANETS).map(p=>[p,p]),'Vulcanus')+'</select></label><label>Power unit<select id="gridUnit">'+opts([['MW','MW'],['kW','kW'],['GW','GW']],'MW')+'</select></label><label>Factory demand<input id="gridDemand" type="number" inputmode="decimal" min="0" step="any" placeholder="e.g. 40"></label><label>Highest spike · optional<input id="gridPeak" type="number" inputmode="decimal" min="0" step="any" placeholder="e.g. 55"></label></div>'+
'<small>If you only know the spike, enter it as factory demand for a conservative estimate. No stopwatch needed.</small><h3>Installed equipment</h3><div class="power-input-pair">'+countInput('gridSolar','Solar panels','solar-panel')+countInput('gridAccumulators','Accumulators','accumulator')+countInput('gridTurbines','Steam turbines','steam-turbine')+countInput('gridEngines','Steam engines','steam-engine')+'</div>'+
'<details class="power-grid-extra"><summary>Other or limited generators (optional)</summary><div class="power-input-pair"><label>Other constant power (MW)<input id="gridOther" type="number" inputmode="decimal" min="0" step="any" placeholder="0"></label><label>Actual non-solar capacity (MW)<input id="gridOverride" type="number" inputmode="decimal" min="0" step="any" placeholder="Auto"></label></div><p class="power-note">Override replaces all non-solar rated output if steam or fuel is limited, or equipment is not normal quality. Use sustainable available capacity, not the current production reading.</p></details>'+
'<div id="gridResult" aria-live="polite"></div></section>';
host.innerHTML='<div class="power-console">'+checkMarkup+'<details class="power-reference"><summary>Reference &amp; manual calculators</summary><div class="power-tabs" role="group" aria-label="Power reference tools">'+tabs.map(([id,n],i)=>'<button type="button" data-power-tab="'+id+'" aria-pressed="'+(!i)+'">'+n+'</button>').join('')+'</div>'+
'<section data-power-pane="units"><div class="power-concept-grid"><article><div class="power-concept-art power-flow-art" aria-hidden="true"><i></i><i></i><i></i></div><b>WATTS</b><strong>Power</strong><small>Energy flow per second</small><span>1 W = 1 J/s</span></article><article><div class="power-concept-art power-tank-art" aria-hidden="true"><i></i></div><b>JOULES</b><strong>Energy</strong><small>Amount stored or used</small><span>1 J = 1 W × 1 s</span></article></div>'+
'<div class="power-ladder"><h3>How big is one unit?</h3><p class="power-note">Magnitude comparison · logarithmic scale. Every 3 segments = ×1,000; every segment = ×10. The same scale applies to watts and joules, but they measure different things.</p><div class="power-unit-axis"><small>Milli · start</small><small>Tera · ×10¹⁵</small></div>'+unitScale().map(({label,p,f,steps},i)=>'<div class="power-unit-row" style="--rung:'+colors[i]+'"><div class="power-unit-title"><b>'+p+'W / '+p+'J</b><small>'+label+' · '+fmt(f)+' base units</small></div><div class="power-unit-segments" role="img" aria-label="'+steps+' powers of ten above milli">'+Array.from({length:15},(_,k)=>'<i'+(k<steps?' class="filled"':'')+'></i>').join('')+'</div></div>').join('')+'</div><p class="power-note">1 MW = 1,000 kW = 1,000,000 W. Capital M = mega; lowercase m = milli. MW and mW differ by a factor of one billion.</p>'+
'<div class="power-tool"><h3>Unit converter</h3><div class="power-toggle"><button type="button" data-power-family="W" aria-pressed="true">Power · W</button><button type="button" data-power-family="J" aria-pressed="false">Energy · J</button></div><div class="power-input-pair"><label>Amount<input id="powerConvertValue" type="number" inputmode="decimal" min="0" step="any" value="1"></label><label>Unit<select id="powerConvertUnit">'+unitOpts('W','MW')+'</select></label></div><div id="powerConvertResult" class="power-conversion-grid" aria-live="polite"></div></div></section>'+
'<section data-power-pane="flow" hidden><h3>How much energy does a power rate use?</h3><div class="power-formula"><span>POWER</span><b>×</b><span>TIME</span><b>=</b><span>ENERGY</span></div><div class="power-input-pair"><label>Power<input id="powerFlowValue" type="number" inputmode="decimal" min="0" step="any" value="1"></label><label>Unit<select id="powerFlowUnit">'+unitOpts('W','MW')+'</select></label><label>Duration<input id="powerFlowTime" type="number" inputmode="decimal" min="0" step="any" value="60"></label><label>Time unit<select id="powerFlowTimeUnit">'+opts([['1','seconds'],['60','minutes'],['3600','hours']],'1')+'</select></label></div><div class="power-actions"><button type="button" data-flow-preset="1">1 MW × 1 min</button><button type="button" data-flow-preset="turbines">20 Vulcanus turbines · 1 min</button><button type="button" data-flow-preset="foundry">1 foundry · 1 min</button></div><div id="powerFlowResult" aria-live="polite"></div><p class="power-note">Constant power assumption. A machine running intermittently uses less energy than its continuous rated draw.</p></section>'+
'<section data-power-pane="equipment" hidden><h3>Compare actual Factorio equipment</h3><div class="power-input-pair"><label>Equipment<select id="powerEquipment">'+opts(EQUIPMENT.map((e,i)=>[String(i),e.name]),'3')+'</select></label><label>Quantity<input id="powerEquipmentCount" type="number" inputmode="numeric" min="1" max="100000" step="1" value="20"></label></div><div id="powerEquipmentResult" aria-live="polite"></div><h3>Normal-quality rating per machine</h3><div class="power-equipment-bars">'+EQUIPMENT.map(e=>'<div class="power-equip-row">'+icon(e.id,25)+'<div><div class="power-equip-label"><span>'+e.name+'</span><b>'+formatSI(e.watts,'W')+'</b></div><div class="power-track"><i class="power-'+e.type+'" style="width:'+(e.watts/5820000*100)+'%"></i></div><small>'+e.note+'</small></div></div>').join('')+'</div><p class="power-note">Bars compare power rates, not energy capacity. Solar peak is not sustained night-time output; turbines need steam. Loads exclude idle drain, modules, beacons and other machines.</p></section>'+
'<section data-power-pane="storage" hidden><h3>Accumulator bank</h3><p class="power-note">Normal quality: 5 MJ energy per accumulator, up to 300 kW discharge per accumulator. Use the net power shortage after other generators, not necessarily the entire factory demand.</p><div class="power-input-pair"><label>Accumulators<input id="powerStorageCount" type="number" inputmode="numeric" min="0" max="100000" step="1" value="20"></label><label>Net deficit (MW)<input id="powerStorageLoad" type="number" inputmode="decimal" min="0" step="any" value="1"></label><label>Starting battery charge <output id="powerStorageChargeLabel">100%</output><input id="powerStorageCharge" type="range" min="0" max="100" step="1" value="100" aria-describedby="powerChargeHelp"></label><label>Backup target (seconds)<input id="powerStorageTime" type="number" inputmode="decimal" min="0" step="any" value="100"></label></div><p id="powerChargeHelp" class="power-note">Set how full your accumulators are before power runs short. This simulates the charge shown in Factorio; it does not change your game or the bank size. Try 100% for a full bank or 50% for a half-full bank.</p><div class="power-actions" aria-label="Starting charge presets">'+[0,25,50,75,100].map(n=>'<button type="button" data-charge-preset="'+n+'" aria-pressed="'+(n===100)+'">'+n+'%</button>').join('')+'</div><div id="powerStorageResult" aria-live="polite"></div><p class="power-note">Bank sizing assumes a fully charged bank, constant deficit, and no other constraints. Fulgora lightning capture, quality, day length and recharge are not modeled in this tool.</p></section>'+
'<div class="power-sources">Reference: <a href="https://wiki.factorio.com/Units" target="_blank" rel="noopener">Units</a> · <a href="https://wiki.factorio.com/Energy" target="_blank" rel="noopener">Energy</a> · <a href="https://wiki.factorio.com/Steam_turbine" target="_blank" rel="noopener">Turbines</a> · <a href="https://wiki.factorio.com/Accumulator" target="_blank" rel="noopener">Accumulators</a> · <a href="https://wiki.factorio.com/Vulcanus" target="_blank" rel="noopener">Vulcanus</a> · <a href="https://wiki.factorio.com/Foundry" target="_blank" rel="noopener">Foundries</a></div></details></div>';
const gridIds=['gridUnit','gridDemand','gridPeak','gridSolar','gridAccumulators','gridTurbines','gridEngines','gridOther','gridOverride'];
let gridProfiles={},gridPlanet='Vulcanus';try{const s=JSON.parse(localStorage.getItem('fcc-guided-power')||'{}');if(s.profiles&&typeof s.profiles==='object')gridProfiles=s.profiles;if(Object.hasOwn(PLANETS,s.planet))gridPlanet=s.planet}catch{}
function restoreGrid(){const p=gridProfiles[gridPlanet]||{};$('gridPlanet').value=gridPlanet;for(const id of gridIds)$(id).value=p[id]??(id==='gridUnit'?'MW':'')}
function saveGrid(){gridProfiles[gridPlanet]=Object.fromEntries(gridIds.map(id=>[id,$(id).value]));try{localStorage.setItem('fcc-guided-power',JSON.stringify({planet:gridPlanet,profiles:gridProfiles}))}catch{}}
const gridBar=(label,value,target,kind='power-generation')=>'<div class="power-grid-bar"><div><b>'+label+'</b><span>'+value+'</span></div><div class="power-track"><i class="'+kind+'" style="width:'+Math.max(0,Math.min(100,target))+'%"></i></div></div>';
const mw=x=>formatSI(x*1e6,'W'),mj=x=>formatSI(x*1e6,'J'),pct=x=>x===null?'No bank':fmt(x)+'%';
function showGrid(){
 safe('gridResult',()=>{
  const p=PLANETS[gridPlanet],info='<p class="power-note">'+gridPlanet+' · '+duration(p.cycle)+' cycle · '+duration(p.cycle*.1)+' fully dark, plus dusk/dawn · '+fmt(p.solar*100)+'% Nauvis solar.</p>';
  if($('gridDemand').value==='')return '<div class="power-grid-verdict"><strong>Enter your factory demand</strong><small>Then add your installed generators and accumulators for an automatic diagnosis.</small></div>'+info;
  const n=id=>Number($(id).value||0),d=convert(n('gridDemand'),$('gridUnit').value,'MW'),peak=$('gridPeak').value===''?d:convert(n('gridPeak'),$('gridUnit').value,'MW');
  const b=gridCheck({planet:gridPlanet,demand:d,peak,solar:n('gridSolar'),accumulators:n('gridAccumulators'),turbines:n('gridTurbines'),engines:n('gridEngines'),other:n('gridOther'),steadyOverride:$('gridOverride').value===''?null:n('gridOverride')});
  const status=!b.enoughGeneration?'generation':b.missing>0?'storage':'good';
  let title=status==='generation'?'Add generation first':status==='storage'?'Add accumulators':'Grid can cover the modeled load';
  let action=status==='generation'?'Average output is below demand. Add at least '+fmt(b.addSolar)+' solar panels OR '+fmt(b.addTurbines)+' steam turbines (supplied with steam), then recalculate storage.':status==='storage'?'Add '+fmt(b.missing)+' accumulators ('+fmt(b.required)+' total) to cover overnight energy, discharge rate and daily recharge.':'Your installed generation and storage meet the modeled demand and night-time peak rate.';
  if(b.lightning){title='Fulgora · lightning not modeled';action='This is a solar/steady-only estimate, not a diagnosis of a lightning-powered grid. Use the in-game accumulator graph to verify that charge lasts throughout the day.'}
  const verdict='<div class="power-grid-verdict '+(b.lightning?'caution':status==='good'?'good':'caution')+'"><small>GRID DIAGNOSIS</small><strong>'+title+'</strong><span>'+action+'</span></div>';
  const gen=gridBar('Average generation',mw(b.average)+' / '+mw(d),d?b.average/d*100:100,b.enoughGeneration?'power-generation':'power-warning')+gridBar('Night / peak output',mw(b.steady+b.rate)+' / '+mw(b.peak),b.peak?(b.steady+b.rate)/b.peak*100:100,b.peakGap>1e-9?'power-warning':'power-generation');
  const storage=gridBar('Battery energy capacity',mj(b.capacity)+' / '+mj(b.deficit),b.deficit?b.capacity/b.deficit*100:100,b.capacity+1e-8<b.deficit?'power-warning':'power-storage');
  const charge=b.capacity?'<div class="power-grid-charge"><h3>Estimated battery charge</h3><small>Starting full when dusk power becomes insufficient · constant demand</small>'+gridBar('Dusk · start of deficit','100%',100,'power-storage')+gridBar('Sunrise',pct(b.chargeAtSunrise),b.chargeAtSunrise,'power-storage')+gridBar('Lowest charge',pct(b.minimum),b.minimum,b.minimum<1?'power-warning':'power-storage')+gridBar('Next dusk · before deficit',pct(b.nextSunset),b.nextSunset,'power-storage')+'</div>':'<p class="power-note">No accumulator bank entered. '+(b.deficit>0?'Your generators alone cannot cover the low-sun period.':'Steady generation covers the sustained load.')+'</p>';
  return verdict+'<div class="power-grid-bars">'+gen+storage+'</div>'+charge+info+'<details class="power-grid-extra"><summary>How to read these numbers</summary><p class="power-note">The in-game accumulator charge bar shows stored energy, not generator output. Surplus power charges the bank; a shortfall discharges it. A full bank stops charging. The displayed percentages are estimates, not live readings. Peak is tested for instantaneous night-time output only; sustained spikes need more energy. Assumes normal-quality equipment, constant demand, fully supplied steam and no other power limits. If the game reports low satisfaction, fix fuel, steam and network capacity too.</p></details>';
 });
}
restoreGrid();showGrid();
let family='W';
function safe(id,fn){try{$(id).innerHTML=fn()}catch(e){$(id).textContent=e.message}}
function showConvert(){safe('powerConvertResult',()=>SCALE_PREFIX.map(([label,p])=>metric(p+family,fmt(convert($('powerConvertValue').value,$('powerConvertUnit').value,p+family)))).join(''))}
function showFlow(){safe('powerFlowResult',()=>{
 const w=convert($('powerFlowValue').value,$('powerFlowUnit').value,'W'),s=positive($('powerFlowTime').value,'Duration')*Number($('powerFlowTimeUnit').value),j=transfer(w,s);
 return '<div class="power-flow-result"><div><small>POWER RATE</small><strong>'+formatSI(w,'W')+'</strong></div><div class="power-arrow">× '+duration(s)+' →</div><div><small>ENERGY TRANSFERRED</small><strong>'+formatSI(j,'J')+'</strong></div></div><div class="power-stat-grid">'+metric('Energy in MJ',fmt(j/1e6)+' MJ')+metric('Energy in GJ',fmt(j/1e9)+' GJ')+metric('Equivalent 5 MJ stores',fmt(j/5e6),'Energy capacity only')+metric('Whole accumulators',fmt(Math.ceil(j/5e6)),'Ignoring discharge limit')+'</div>';
})}
function showEquipment(){safe('powerEquipmentResult',()=>{
 const e=EQUIPMENT[Number($('powerEquipment').value)],n=positive($('powerEquipmentCount').value,'Quantity');if(!e||!Number.isSafeInteger(n)||n<1||n>100000)throw Error('Enter 1–100,000 whole machines.');
 const w=e.watts*n;
 return '<div class="power-equipment-result">'+icon(e.id,42)+'<div><small>'+n+' × '+e.name+'</small><strong>'+formatSI(w,'W')+'</strong><small>'+e.note+'</small></div></div><div class="power-stat-grid">'+metric(e.type==='storage'?'Energy capacity':'Energy in 1 minute',formatSI(e.type==='storage'?n*5e6:transfer(w,60),'J'),e.type==='storage'?'Fully charged':'At full rate')+metric('Equivalent turbines',fmt(w/5820000),'Power rate only')+metric('Equivalent Nauvis panels',fmt(w/60000),'Peak sunlight')+metric('Equivalent Vulcanus panels',fmt(w/240000),'Peak sunlight')+'</div>';
})}
function showStorage(){safe('powerStorageResult',()=>{
 const count=positive($('powerStorageCount').value),charge=positive($('powerStorageCharge').value),load=convert($('powerStorageLoad').value,'MW','W'),seconds=positive($('powerStorageTime').value),b=accumulatorBank({count,charge,loadW:load,seconds});
 $('powerStorageChargeLabel').textContent=charge+'%';
 host.querySelectorAll('[data-charge-preset]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.chargePreset)===charge)));
 const cells=Math.min(count,30),fill='<div class="power-battery-cells" aria-label="'+count+' accumulators at '+charge+' percent">'+Array.from({length:cells},()=>'<i style="--charge:'+charge+'%"></i>').join('')+'</div>';
 const ratePct=b.maxW?Math.min(100,load/b.maxW*100):load?100:0;
 const capacity=count*5e6,needed=transfer(load,seconds),coverage=needed===0?100:b.canSupply?Math.min(100,b.storedJ/needed*100):0;
 return '<div class="power-charge-meter"><div class="power-equip-label"><b>Starting charge · '+charge+'%</b><small>'+formatSI(b.storedJ,'J')+' / '+formatSI(capacity,'J')+'</small></div><div class="power-track"><i class="power-storage" style="width:'+charge+'%"></i></div></div>'+fill+(count>30?'<small class="power-note">30 representative cells · '+fmt(count)+' installed</small>':'')+'<div class="power-stat-grid">'+metric('Energy stored',formatSI(b.storedJ,'J'))+metric('Max discharge',formatSI(b.maxW,'W'))+metric('Full-load runtime',b.canSupply?duration(b.runtime):'Insufficient output')+metric('Required bank',fmt(b.required)+' accumulators','Fully charged for target duration')+'</div><div class="power-discharge"><div><b>Backup target coverage</b><small>'+fmt(coverage)+'%</small></div><div class="power-track"><i class="'+(coverage>=100?'power-generation':'power-warning')+'" style="width:'+coverage+'%"></i></div><small>'+formatSI(needed,'J')+' required for '+duration(seconds)+' · '+(b.canSupply?'rate sufficient':'rate too low')+'</small></div><div class="power-discharge"><div><b>Discharge demand</b><small>'+formatSI(load,'W')+' / '+formatSI(b.maxW,'W')+'</small></div><div class="power-track"><i class="'+(b.canSupply?'power-generation':'power-warning')+'" style="width:'+ratePct+'%"></i></div></div><p class="power-note">'+(b.canSupply?'Discharge rate is sufficient.':'Discharge limit is too low to meet the full load, even if energy remains.')+' Sizing: '+b.byEnergy+' by energy · '+b.byRate+' by discharge rate. Use the larger number.</p>';
})}
host.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.powerTab){host.querySelectorAll('[data-power-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));host.querySelectorAll('[data-power-pane]').forEach(x=>x.hidden=x.dataset.powerPane!==b.dataset.powerTab)}
 if(b.dataset.powerFamily){family=b.dataset.powerFamily;host.querySelectorAll('[data-power-family]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('powerConvertUnit').innerHTML=unitOpts(family,'M'+family);showConvert()}
 if(b.dataset.chargePreset!==undefined){$('powerStorageCharge').value=b.dataset.chargePreset;showStorage()}
 if(b.dataset.flowPreset){$('powerFlowValue').value=b.dataset.flowPreset==='turbines'?'116.4':b.dataset.flowPreset==='foundry'?'2.5':'1';$('powerFlowUnit').value='MW';$('powerFlowTime').value='60';$('powerFlowTimeUnit').value='1';showFlow()}
});
const listener=e=>{const id=e.target.id;if(id==='gridPlanet'){saveGrid();gridPlanet=$('gridPlanet').value;restoreGrid();showGrid()}else if(gridIds.includes(id)){saveGrid();showGrid()}else if(id.startsWith('powerConvert'))showConvert();else if(id.startsWith('powerFlow'))showFlow();else if(id.startsWith('powerEquipment'))showEquipment();else if(id.startsWith('powerStorage'))showStorage()};
host.addEventListener('input',listener);host.addEventListener('change',listener);
showConvert();showFlow();showEquipment();showStorage();
})(typeof window==='undefined'?globalThis:window);
