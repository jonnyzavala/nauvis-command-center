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
if(typeof module==='object'&&module.exports)module.exports={convert,transfer,formatSI,accumulatorBank,EQUIPMENT,unitScale};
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
host.innerHTML='<div class="power-console"><div class="power-tabs" role="group" aria-label="Power reference tools">'+tabs.map(([id,n],i)=>'<button type="button" data-power-tab="'+id+'" aria-pressed="'+(!i)+'">'+n+'</button>').join('')+'</div>'+
'<section data-power-pane="units"><div class="power-concept-grid"><article><div class="power-concept-art power-flow-art" aria-hidden="true"><i></i><i></i><i></i></div><b>WATTS</b><strong>Power</strong><small>Energy flow per second</small><span>1 W = 1 J/s</span></article><article><div class="power-concept-art power-tank-art" aria-hidden="true"><i></i></div><b>JOULES</b><strong>Energy</strong><small>Amount stored or used</small><span>1 J = 1 W × 1 s</span></article></div>'+
'<div class="power-ladder"><h3>How big is one unit?</h3><p class="power-note">Magnitude comparison · logarithmic scale. Every 3 segments = ×1,000; every segment = ×10. The same scale applies to watts and joules, but they measure different things.</p><div class="power-unit-axis"><small>Milli · start</small><small>Tera · ×10¹⁵</small></div>'+unitScale().map(({label,p,f,steps},i)=>'<div class="power-unit-row" style="--rung:'+colors[i]+'"><div class="power-unit-title"><b>'+p+'W / '+p+'J</b><small>'+label+' · '+fmt(f)+' base units</small></div><div class="power-unit-segments" role="img" aria-label="'+steps+' powers of ten above milli">'+Array.from({length:15},(_,k)=>'<i'+(k<steps?' class="filled"':'')+'></i>').join('')+'</div></div>').join('')+'</div><p class="power-note">1 MW = 1,000 kW = 1,000,000 W. Capital M = mega; lowercase m = milli. MW and mW differ by a factor of one billion.</p>'+
'<div class="power-tool"><h3>Unit converter</h3><div class="power-toggle"><button type="button" data-power-family="W" aria-pressed="true">Power · W</button><button type="button" data-power-family="J" aria-pressed="false">Energy · J</button></div><div class="power-input-pair"><label>Amount<input id="powerConvertValue" type="number" inputmode="decimal" min="0" step="any" value="1"></label><label>Unit<select id="powerConvertUnit">'+unitOpts('W','MW')+'</select></label></div><div id="powerConvertResult" class="power-conversion-grid" aria-live="polite"></div></div></section>'+
'<section data-power-pane="flow" hidden><h3>How much energy does a power rate use?</h3><div class="power-formula"><span>POWER</span><b>×</b><span>TIME</span><b>=</b><span>ENERGY</span></div><div class="power-input-pair"><label>Power<input id="powerFlowValue" type="number" inputmode="decimal" min="0" step="any" value="1"></label><label>Unit<select id="powerFlowUnit">'+unitOpts('W','MW')+'</select></label><label>Duration<input id="powerFlowTime" type="number" inputmode="decimal" min="0" step="any" value="60"></label><label>Time unit<select id="powerFlowTimeUnit">'+opts([['1','seconds'],['60','minutes'],['3600','hours']],'1')+'</select></label></div><div class="power-actions"><button type="button" data-flow-preset="1">1 MW × 1 min</button><button type="button" data-flow-preset="turbines">20 Vulcanus turbines · 1 min</button><button type="button" data-flow-preset="foundry">1 foundry · 1 min</button></div><div id="powerFlowResult" aria-live="polite"></div><p class="power-note">Constant power assumption. A machine running intermittently uses less energy than its continuous rated draw.</p></section>'+
'<section data-power-pane="equipment" hidden><h3>Compare actual Factorio equipment</h3><div class="power-input-pair"><label>Equipment<select id="powerEquipment">'+opts(EQUIPMENT.map((e,i)=>[String(i),e.name]),'3')+'</select></label><label>Quantity<input id="powerEquipmentCount" type="number" inputmode="numeric" min="1" max="100000" step="1" value="20"></label></div><div id="powerEquipmentResult" aria-live="polite"></div><h3>Normal-quality rating per machine</h3><div class="power-equipment-bars">'+EQUIPMENT.map(e=>'<div class="power-equip-row">'+icon(e.id,25)+'<div><div class="power-equip-label"><span>'+e.name+'</span><b>'+formatSI(e.watts,'W')+'</b></div><div class="power-track"><i class="power-'+e.type+'" style="width:'+(e.watts/5820000*100)+'%"></i></div><small>'+e.note+'</small></div></div>').join('')+'</div><p class="power-note">Bars compare power rates, not energy capacity. Solar peak is not sustained night-time output; turbines need steam. Loads exclude idle drain, modules, beacons and other machines.</p></section>'+
'<section data-power-pane="storage" hidden><h3>Accumulator bank</h3><p class="power-note">Normal quality: 5 MJ energy per accumulator, up to 300 kW discharge per accumulator. Use the net power shortage after other generators, not necessarily the entire factory demand.</p><div class="power-input-pair"><label>Accumulators<input id="powerStorageCount" type="number" inputmode="numeric" min="0" max="100000" step="1" value="20"></label><label>Net deficit (MW)<input id="powerStorageLoad" type="number" inputmode="decimal" min="0" step="any" value="1"></label><label>Starting battery charge <output id="powerStorageChargeLabel">100%</output><input id="powerStorageCharge" type="range" min="0" max="100" step="1" value="100" aria-describedby="powerChargeHelp"></label><label>Backup target (seconds)<input id="powerStorageTime" type="number" inputmode="decimal" min="0" step="any" value="100"></label></div><p id="powerChargeHelp" class="power-note">Set how full your accumulators are before power runs short. This simulates the charge shown in Factorio; it does not change your game or the bank size. Try 100% for a full bank or 50% for a half-full bank.</p><div class="power-actions" aria-label="Starting charge presets">'+[0,25,50,75,100].map(n=>'<button type="button" data-charge-preset="'+n+'" aria-pressed="'+(n===100)+'">'+n+'%</button>').join('')+'</div><div id="powerStorageResult" aria-live="polite"></div><p class="power-note">Bank sizing assumes a fully charged bank, constant deficit, and no other constraints. Fulgora lightning capture, quality, day length and recharge are not modeled in this tool.</p></section>'+
'<div class="power-sources">Reference: <a href="https://wiki.factorio.com/Units" target="_blank" rel="noopener">Units</a> · <a href="https://wiki.factorio.com/Energy" target="_blank" rel="noopener">Energy</a> · <a href="https://wiki.factorio.com/Steam_turbine" target="_blank" rel="noopener">Turbines</a> · <a href="https://wiki.factorio.com/Accumulator" target="_blank" rel="noopener">Accumulators</a> · <a href="https://wiki.factorio.com/Vulcanus" target="_blank" rel="noopener">Vulcanus</a> · <a href="https://wiki.factorio.com/Foundry" target="_blank" rel="noopener">Foundries</a></div></div>';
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
const listener=e=>{const id=e.target.id;if(id.startsWith('powerConvert'))showConvert();else if(id.startsWith('powerFlow'))showFlow();else if(id.startsWith('powerEquipment'))showEquipment();else if(id.startsWith('powerStorage'))showStorage()};
host.addEventListener('input',listener);host.addEventListener('change',listener);
showConvert();showFlow();showEquipment();showStorage();
})(typeof window==='undefined'?globalThis:window);
