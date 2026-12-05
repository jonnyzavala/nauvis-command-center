/* FCC portable district plans. Separate checklist records never mutate legacy actual inventory. */
(function(root){
'use strict';
const FORMAT='fcc-district-plan',VERSION=1,MAX_ROWS=500;
const string=(v,label,max=160)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Invalid '+label);return v.trim()};
const integer=(v,min,max,label)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error('Invalid '+label);return v};
function normalize(input){
 if(!input||input.format!==FORMAT||input.version!==VERSION||!Array.isArray(input.districts)||!input.districts.length||input.districts.length>60)throw Error('Choose an FCC district plan (format fcc-district-plan, version 1).');
 let count=0;
 const out={format:FORMAT,version:VERSION,id:string(input.id,'plan ID',120),name:string(input.name,'plan name',100),planet:string(input.planet,'planet',60),notes:typeof input.notes==='string'?input.notes.slice(0,3000):'',districts:input.districts.map(d=>{
  if(!d||!Array.isArray(d.rows)||!d.rows.length)throw Error('Every district needs at least one row.');
  count+=d.rows.length;if(count>MAX_ROWS)throw Error('A plan supports up to '+MAX_ROWS+' rows.');
  return {name:string(d.name,'district name',100),rows:d.rows.map(r=>{
   const target=integer(r.target,1,100000,'target count');
   return {product:string(r.product,'product'),machine:string(r.machine,'machine'),target,built:integer(r.built??0,0,target,'built count'),destination:string(r.destination,'destination',180)};
  })};
 })};
 if(input.bus){
  const banks=(v,label)=>{if(!Array.isArray(v)||v.length>30)throw Error('Invalid '+label);return v.map(b=>{if(!Array.isArray(b.lanes)||!b.lanes.length||b.lanes.length>16)throw Error('Invalid bank lanes');return {name:string(b.name,'bank name',100),lanes:b.lanes.map(s=>string(s,'lane name',80))}})};
  const b=input.bus;out.bus={beltTier:string(b.beltTier,'belt tier',30),betweenBelts:integer(b.betweenBelts,0,30,'belt bank gap'),betweenPipes:integer(b.betweenPipes,0,30,'pipe gap'),betweenPipeBanks:integer(b.betweenPipeBanks,0,30,'pipe bank gap'),centralGap:integer(b.centralGap,0,30,'central gap'),beltBanks:banks(b.beltBanks,'belt banks'),pipeBanks:banks(b.pipeBanks,'pipe banks')};
 }
 return out;
}
const progress=rows=>({done:rows.filter(r=>r.built===r.target).length,total:rows.length,built:rows.reduce((n,r)=>n+r.built,0),target:rows.reduce((n,r)=>n+r.target,0),fraction:rows.length?rows.reduce((n,r)=>n+r.built/r.target,0)/rows.length:0});
const completion=p=>Math.min(100,Math.max(0,p.fraction*100));
const busWidth=b=>b.beltBanks.reduce((s,g)=>s+g.lanes.length,0)+Math.max(0,b.beltBanks.length-1)*b.betweenBelts+b.pipeBanks.reduce((s,g)=>s+g.lanes.length+Math.max(0,g.lanes.length-1)*b.betweenPipes,0)+Math.max(0,b.pipeBanks.length-1)*b.betweenPipeBanks+(b.beltBanks.length&&b.pipeBanks.length?b.centralGap:0);
const uid=()=>root.crypto?.randomUUID?.()||'plan-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
function fromResult(result,planet='Nauvis'){
 const machineName=k=>({asm:result.machine===1.25?'Assembler 3':'Assembler 2',chem:'Chemical plant',foundry:'Foundry',furnace:'Furnace (choose tier)'})[k]||k;
 return normalize({format:FORMAT,version:VERSION,id:uid(),name:result.name+' · '+result.rate.toLocaleString(undefined,{maximumFractionDigits:2})+'/min',planet,notes:'Generated from Planner. Rated machine counts assume selected modules, quality and beacon profile; edit destinations to match your layout. This checklist is independent of legacy actual inventory.',districts:[{name:'Production chain',rows:result.entries.map(e=>({product:e.name,machine:machineName(e.kind),target:e.count,built:0,destination:e.key===result.id?'MALL / BUS · choose destination':'LOCAL · Next recipe'}))}]});
}
if(typeof module==='object'&&module.exports)module.exports={normalize,progress,completion,busWidth,fromResult};
if(typeof document==='undefined')return;
const host=document.getElementById('fccDistrictPlans');if(!host)return;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let preview=null,editing=null;const selected=new Map(),views=new Map(),maps=new Map(),steps=new Map();
const getView=id=>views.get(id)||'focus',getMap=id=>maps.get(id)||'grid',getStep=id=>steps.get(id)||1;
const read=()=>{const raw=factory.fccDistrictPlans;return Array.isArray(raw)?raw.flatMap(p=>{try{return [normalize(p)]}catch{return []}}):[]};
const commit=plans=>{const y=root.scrollY;factory.fccDistrictPlans=plans;save();render();root.scrollTo?.({top:y,behavior:'instant'})};
const all=p=>p.districts.flatMap(d=>d.rows);
const percent=p=>Number(completion(p).toFixed(1));
const bar=p=>'<div class="fcc-track"><span style="width:'+completion(p)+'%"></span></div>';
const msg=s=>{const el=host.querySelector('[data-fcc-status]');if(el)el.textContent=s};
const template={format:FORMAT,version:VERSION,id:'',name:'New industrial plan',planet:'Vulcanus',notes:'',districts:[{name:'Heavy industry',rows:[{product:'Electric engines',machine:'Assembler 3',target:12,built:0,destination:'LOCAL + MALL'}]}]};
const bundled={"format":"fcc-district-plan","version":1,"id":"vulcanus-industrial-master-v1","name":"Vulcanus industrial master plan","planet":"Vulcanus","notes":"30 SPM; Mining Productivity 5 and Steel Productivity 3 planned. Existing district counts are inferred from the agreed checklist, not read from the game. Preserve any additional installed machines. Unconfirmed mining and tungsten plate counts are unchecked. Twelve engine/electric-engine assemblers and twelve tungsten plate foundries are the previously agreed expansion targets, not a balanced requirement for science. No further expansion is automatic.","bus":{"beltTier":"Blue","betweenBelts":4,"betweenPipes":1,"betweenPipeBanks":4,"centralGap":4,"pipeBanks":[{"name":"P1 · Molten metals","lanes":["Molten iron","Molten copper"]},{"name":"P2 · Industrial fluids","lanes":["Water","Sulfuric acid","Lubricant"]}],"beltBanks":[{"name":"B1 · Metals","lanes":["Iron plates","Copper plates","Steel plates","Iron gears"]},{"name":"B2 · Electronics","lanes":["Green circuits","Red circuits","Blue circuits","Plastic"]},{"name":"B3 · Industrial resources","lanes":["Carbon","Calcite","Tungsten carbide","Tungsten plates"]}]},"districts":[{"name":"Foundation & extraction","rows":[{"product":"Logistics network","machine":"Roboport network","target":1,"built":1,"destination":"LOCAL · Factory"},{"product":"Electricity","machine":"Steam turbine","target":20,"built":20,"destination":"LOCAL · Grid"},{"product":"Sulfuric acid","machine":"Pumpjack","target":4,"built":4,"destination":"PIPE P2"},{"product":"Steam","machine":"Chemical plant","target":5,"built":5,"destination":"LOCAL · Power/water"},{"product":"Water","machine":"Chemical plant","target":4,"built":4,"destination":"PIPE P2"},{"product":"Lava","machine":"Offshore pump","target":2,"built":2,"destination":"LOCAL · Metallurgy"},{"product":"Coal extraction","machine":"Existing mine","target":1,"built":1,"destination":"LOCAL · Petrochemicals"},{"product":"Calcite extraction","machine":"Existing mine","target":1,"built":1,"destination":"BUS B3"},{"product":"Tungsten extraction","machine":"Existing mine","target":1,"built":1,"destination":"LOCAL · Tungsten"}]},{"name":"Mining expansion","rows":[{"product":"Coal","machine":"Big mining drill","target":12,"built":0,"destination":"LOCAL · Petrochemicals"},{"product":"Calcite","machine":"Big mining drill","target":12,"built":0,"destination":"BUS B3"},{"product":"Tungsten ore","machine":"Big mining drill","target":53,"built":0,"destination":"LOCAL · Tungsten processing"}]},{"name":"Petrochemicals","rows":[{"product":"Heavy oil","machine":"Oil refinery","target":4,"built":4,"destination":"LOCAL · Oil district"},{"product":"Lubricant","machine":"Chemical plant","target":6,"built":6,"destination":"PIPE P2"},{"product":"Heavy → Light","machine":"Chemical plant","target":4,"built":4,"destination":"LOCAL · Light oil"},{"product":"Light → Petroleum","machine":"Chemical plant","target":4,"built":4,"destination":"LOCAL · Petroleum"},{"product":"Plastic","machine":"Chemical plant","target":2,"built":2,"destination":"BUS B2"},{"product":"Sulfur","machine":"Chemical plant","target":1,"built":1,"destination":"MALL"},{"product":"Solid fuel","machine":"Chemical plant","target":2,"built":2,"destination":"LOCAL · Rocket fuel"},{"product":"Carbon","machine":"Chemical plant","target":10,"built":1,"destination":"BUS B3 · Carbide"},{"product":"Oil regulation","machine":"Circuit pump","target":3,"built":3,"destination":"LOCAL"},{"product":"Fluid reservoirs","machine":"Storage system","target":1,"built":1,"destination":"LOCAL · Four tanks per fluid"}]},{"name":"Metallurgy & casting","rows":[{"product":"Molten iron","machine":"Foundry","target":2,"built":2,"destination":"PIPE P1"},{"product":"Molten copper","machine":"Foundry","target":2,"built":2,"destination":"PIPE P1"},{"product":"Iron plates","machine":"Foundry","target":2,"built":2,"destination":"BUS B1 + MALL"},{"product":"Copper plates","machine":"Foundry","target":2,"built":2,"destination":"BUS B1 + MALL"},{"product":"Steel plates","machine":"Foundry","target":2,"built":2,"destination":"BUS B1 + MALL"},{"product":"Iron gears","machine":"Foundry","target":1,"built":1,"destination":"BUS B1 + MALL"},{"product":"Copper cable","machine":"Foundry","target":3,"built":3,"destination":"LOCAL · Circuits"},{"product":"Pipes","machine":"Foundry","target":1,"built":1,"destination":"LOCAL + MALL"},{"product":"Underground pipes","machine":"Foundry","target":1,"built":1,"destination":"MALL"},{"product":"Stone bricks","machine":"Electric furnace","target":4,"built":4,"destination":"LOCAL · Concrete + MALL"},{"product":"Concrete","machine":"Foundry","target":1,"built":1,"destination":"LOCAL · Refined concrete + MALL"},{"product":"Refined concrete","machine":"Assembler 3","target":1,"built":1,"destination":"MALL · Foundries"},{"product":"Stone overflow","machine":"Disposal system","target":2,"built":2,"destination":"LOCAL · Lava"},{"product":"Iron sticks","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Refined concrete"}]},{"name":"Electronics","rows":[{"product":"Green circuits","machine":"Assembler 3","target":4,"built":4,"destination":"BUS B2 + MALL"},{"product":"Red circuits","machine":"Assembler 3","target":4,"built":4,"destination":"BUS B2 + MALL"},{"product":"Blue circuits","machine":"Assembler 3","target":2,"built":2,"destination":"BUS B2 + MALL"}]},{"name":"Tungsten & heavy industry","rows":[{"product":"Tungsten carbide","machine":"Assembler 3","target":8,"built":8,"destination":"BUS B3"},{"product":"Tungsten plates","machine":"Foundry","target":12,"built":0,"destination":"BUS B3"},{"product":"Engine units","machine":"Assembler 3","target":12,"built":0,"destination":"LOCAL · Electric engines + MALL"},{"product":"Electric engines","machine":"Assembler 3","target":12,"built":0,"destination":"LOCAL · Big drills + MALL"},{"product":"Electric mining drills","machine":"Assembler 3","target":1,"built":0,"destination":"LOCAL · Big drills"},{"product":"Big mining drills","machine":"Foundry","target":1,"built":0,"destination":"MALL + EXPORT"},{"product":"Foundries","machine":"Foundry","target":1,"built":0,"destination":"MALL + EXPORT"}]},{"name":"Transport mall","rows":[{"product":"Yellow belts","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Yellow undergrounds","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Yellow splitters","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Red belts","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Red undergrounds","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Red splitters","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Blue belts","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Blue undergrounds","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Blue splitters","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Next tier + MALL"},{"product":"Turbo belts","machine":"Foundry","target":1,"built":0,"destination":"MALL + EXPORT · research required"},{"product":"Turbo undergrounds","machine":"Foundry","target":1,"built":0,"destination":"MALL + EXPORT · research required"},{"product":"Turbo splitters","machine":"Foundry","target":1,"built":0,"destination":"MALL + EXPORT · research required"}]},{"name":"Science & spaceport","rows":[{"product":"Metallurgic science","machine":"Foundry","target":1,"built":0,"destination":"EXPORT · Nauvis (30 SPM target)"},{"product":"Low density structures","machine":"Foundry","target":1,"built":0,"destination":"LOCAL · Silo"},{"product":"Rocket fuel","machine":"Assembler 3","target":2,"built":0,"destination":"LOCAL · Silo"},{"product":"Rocket launches","machine":"Rocket silo","target":1,"built":0,"destination":"EXPORT"},{"product":"Cargo landing","machine":"Landing pad","target":1,"built":1,"destination":"MALL network"},{"product":"Cargo transportation","machine":"Nostromo","target":1,"built":0,"destination":"EXPORT · Nauvis"}]},{"name":"Solid bus","rows":[{"product":"Iron plates","machine":"Blue belt lane","target":1,"built":1,"destination":"B1"},{"product":"Copper plates","machine":"Blue belt lane","target":1,"built":1,"destination":"B1"},{"product":"Steel plates","machine":"Blue belt lane","target":1,"built":1,"destination":"B1"},{"product":"Iron gears","machine":"Blue belt lane","target":1,"built":1,"destination":"B1"},{"product":"Green circuits","machine":"Blue belt lane","target":1,"built":1,"destination":"B2"},{"product":"Red circuits","machine":"Blue belt lane","target":1,"built":1,"destination":"B2"},{"product":"Blue circuits","machine":"Blue belt lane","target":1,"built":1,"destination":"B2"},{"product":"Plastic","machine":"Blue belt lane","target":1,"built":1,"destination":"B2"},{"product":"Carbon","machine":"Blue belt lane","target":1,"built":1,"destination":"B3"},{"product":"Calcite","machine":"Blue belt lane","target":1,"built":1,"destination":"B3"},{"product":"Tungsten carbide","machine":"Blue belt lane","target":1,"built":1,"destination":"B3"},{"product":"Tungsten plates","machine":"Blue belt lane","target":1,"built":1,"destination":"B3"}]},{"name":"Fluid bus","rows":[{"product":"Molten iron","machine":"Pipeline","target":1,"built":1,"destination":"P1"},{"product":"Molten copper","machine":"Pipeline","target":1,"built":1,"destination":"P1"},{"product":"Water","machine":"Pipeline","target":1,"built":1,"destination":"P2"},{"product":"Sulfuric acid","machine":"Pipeline","target":1,"built":1,"destination":"P2"},{"product":"Lubricant","machine":"Pipeline","target":1,"built":1,"destination":"P2"}]}]};
const districtStyle=(name,i)=>{
 const v=name.toLowerCase();
 if(/extract|mining|foundation/.test(v))return ['#b2d77a','big-mining-drill'];
 if(/petro|oil/.test(v))return ['#e9c16d','oil-refinery'];
 if(/metallurg|cast/.test(v))return ['#ffa064','foundry'];
 if(/electronic|circuit/.test(v))return ['#79b5ff','electronic-circuit'];
 if(/tungsten|heavy/.test(v))return ['#c1a1f5','tungsten-plate'];
 if(/transport|solid bus/.test(v))return ['#5ed4af','express-transport-belt'];
 if(/science|spaceport/.test(v))return ['#ff9aaf','rocket-silo'];
 if(/fluid|pipe/.test(v))return ['#65d4ef','pipe'];
 return [['#79b5ff','#5ed4af','#e9c16d','#c1a1f5'][i%4],'assembling-machine-3'];
};
const icon=(id,n=30)=>root.NauvisIcons?.item?.(id,n)||'';
const productIds={'green circuits':'electronic-circuit','red circuits':'advanced-circuit','blue circuits':'processing-unit','iron gears':'iron-gear-wheel','copper cable':'copper-cable','engine units':'engine-unit','electric engines':'electric-engine-unit','low density structures':'low-density-structure','metallurgic science':'metallurgic-science-pack','tungsten plates':'tungsten-plate','iron plates':'iron-plate','copper plates':'copper-plate','steel plates':'steel-plate','stone bricks':'stone-brick','foundries':'foundry','big mining drills':'big-mining-drill','electric mining drills':'electric-mining-drill','plastic':'plastic-bar','heavy → light':'light-oil','light → petroleum':'petroleum-gas','yellow belts':'transport-belt','red belts':'fast-transport-belt','blue belts':'express-transport-belt','turbo belts':'turbo-transport-belt'};
const itemId=s=>productIds[s.toLowerCase()]||s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const machineId=s=>({'Assembler 3':'assembling-machine-3','Assembler 2':'assembling-machine-2','Assembler 1':'assembling-machine-1','Blue belt lane':'express-transport-belt','Pipeline':'pipe','Roboport network':'roboport','Landing pad':'cargo-landing-pad'}[s]||itemId(s));
const laneColor=s=>({'Molten iron':'#e7a174','Molten copper':'#fa9652','Water':'#62c8ff','Sulfuric acid':'#e8cf5d','Lubricant':'#a8d75d','Iron plates':'#b8cbd5','Copper plates':'#e6a06c','Steel plates':'#d5dde3','Iron gears':'#b6c7d1','Green circuits':'#79d68f','Red circuits':'#e87c70','Blue circuits':'#79a9ff','Plastic':'#e0e2dc','Carbon':'#a9b0bd','Calcite':'#ded8ba','Tungsten carbide':'#b1a1d9','Tungsten plates':'#a586ef'}[s]||'#8ab1cb');
function unitBlocks(target,built,limit=36){
 const step=Math.max(1,Math.ceil(target/limit)),blocks=[];
 for(let first=0;first<target;first+=step){const size=Math.min(step,target-first),done=Math.max(0,Math.min(size,built-first));blocks.push({size,done})}
 return blocks;
}
function blocksMarkup(target,built){
 const blocks=unitBlocks(target,built);
 return '<div class="fcc-unit-blocks" role="img" aria-label="'+built+' of '+target+' built" data-fcc-blocks>'+blocks.map(b=>'<span class="fcc-machine-block '+(b.done===b.size?'is-built':b.done?'is-partial':'')+'" style="--fill:'+(b.done/b.size*100)+'%" title="'+b.done+' / '+b.size+' units"><i></i></span>').join('')+'</div>'+(target>36?'<small class="fcc-block-key">Each block represents up to '+Math.ceil(target/36)+' units</small>':'');
}
function destinationMarkup(value){
 return value.split(/\s+\+\s+/).map(x=>{const kind=x.startsWith('BUS')?'bus':x.startsWith('PIPE')?'pipe':x.startsWith('MALL')?'mall':x.startsWith('EXPORT')?'export':'local';return '<span class="fcc-destination fcc-destination-'+kind+'">'+esc(x)+'</span>'}).join('');
}
function busCells(b){
 const cells=[],gap=n=>{for(let i=0;i<n;i++)cells.push({kind:'gap'})};
 b.pipeBanks.forEach((g,i)=>{if(i)gap(b.betweenPipeBanks);g.lanes.forEach((l,j)=>{if(j)gap(b.betweenPipes);cells.push({kind:'pipe',name:l})})});
 if(b.pipeBanks.length&&b.beltBanks.length)gap(b.centralGap);
 b.beltBanks.forEach((g,i)=>{if(i)gap(b.betweenBelts);g.lanes.forEach(l=>cells.push({kind:'belt',name:l}))});
 return cells;
}
function busMarkup(b){
 if(!b)return '';
 const cells=busCells(b),nb=b.beltBanks.reduce((n,g)=>n+g.lanes.length,0),np=b.pipeBanks.reduce((n,g)=>n+g.lanes.length,0);
 const banks=(groups,pipe)=>groups.map(g=>'<div class="fcc-bank"><b>'+esc(g.name)+'</b><div class="fcc-lanes">'+g.lanes.map(l=>'<div class="fcc-lane"><span class="fcc-lane-art '+(pipe?'fcc-pipe-art':'fcc-belt-art')+'" style="--lane:'+laneColor(l)+'">'+(pipe?'':'<i></i><i></i><i></i>')+'</span><small>'+esc(l)+'</small></div>').join('')+'</div></div>').join('<small class="fcc-gap">'+(pipe?b.betweenPipeBanks:b.betweenBelts)+' empty tiles</small>');
 return '<details class="fcc-bus"><summary><span>BUS BLUEPRINT <small>'+nb+' belts · '+np+' pipes</small></span><b>'+busWidth(b)+' tiles</b></summary><div class="fcc-bus-cross" style="--cells:'+Math.max(1,cells.length)+'" aria-label="'+cells.length+' tile cross-section">'+cells.map(c=>'<span class="fcc-cross-cell '+c.kind+'" style="--lane:'+laneColor(c.name)+'" title="'+esc(c.name||'Empty tile')+'"></span>').join('')+'</div><small>'+esc(b.beltTier)+' belts · '+b.betweenPipes+' tile(s) between pipes · '+b.centralGap+' tile central corridor</small>'+banks(b.pipeBanks,true)+(b.pipeBanks.length&&b.beltBanks.length?'<small class="fcc-gap">Central corridor · '+b.centralGap+' tiles</small>':'')+banks(b.beltBanks,false)+'</details>';
}
function planetClass(p){return p.planet.toLowerCase()==='vulcanus'?'vulcanus':p.planet.toLowerCase()==='nauvis'?'nauvis':'frontier'}
function districtNode(p,d,i,active,readonly,web=false){
 const x=progress(d.rows),[c,id]=districtStyle(d.name,i);
 return '<button type="button" class="fcc-map-node '+(x.done===x.total?'is-complete':'')+'" style="--district:'+c+'" data-fcc-select="'+esc(p.id)+'" data-d="'+i+'" aria-pressed="'+(i===active)+'" '+(readonly?'disabled':'')+'><span class="fcc-node-top">'+icon(id,web?19:27)+'<b data-fcc-node-pct>'+percent(x)+'%</b></span><strong>'+esc(d.name)+'</strong>'+bar(x)+'<small data-fcc-node-count>'+x.done+'/'+x.total+' objectives</small></button>';
}
function spiderMap(p,active,readonly){
 const left=Math.ceil(p.districts.length/2),rows=Math.max(1,left),x=progress(all(p));
 const spokes=p.districts.map((d,i)=>{const l=i<left,j=l?i:i-left,y=(j+.5)*100/rows;return '<path data-fcc-spoke="'+i+'" d="M50 50 L'+(l?18:82)+' '+y+'" stroke="'+districtStyle(d.name,i)[0]+'" stroke-width="1.7" stroke-opacity="'+(.22+.78*progress(d.rows).fraction)+'" fill="none" vector-effect="non-scaling-stroke"/>'}).join('');
 const nodes=p.districts.map((d,i)=>'<div class="fcc-spider-node" style="grid-column:'+(i<left?1:3)+';grid-row:'+((i<left?i:i-left)+1)+'">'+districtNode(p,d,i,active,readonly,true)+'</div>').join('');
 return '<div class="fcc-spider" style="--spider-rows:'+rows+'"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+spokes+'</svg><div class="fcc-spider-core" style="grid-row:1 / span '+rows+'"><div class="fcc-spider-orb fcc-orb"></div><b>'+esc(p.planet.toUpperCase())+'</b><strong data-fcc-spider-pct>'+percent(x)+'%</strong>'+bar(x)+'</div>'+nodes+'</div>';
}
function taskMarkup(p,r,j,i,dc,readonly){
 const step=getStep(p.id);
 return '<div class="fcc-task" style="--district:'+dc+'" data-fcc-done="'+(r.built===r.target)+'" data-fcc-row="'+j+'"><div class="fcc-task-top">'+icon(itemId(r.product),32)+'<div class="fcc-task-name"><b>'+esc(r.product)+'</b><small>'+icon(machineId(r.machine),16)+esc(r.machine)+'</small></div><strong data-fcc-count>'+r.built+'<span>/'+r.target+'</span></strong></div><div class="fcc-destinations">'+destinationMarkup(r.destination)+'</div><div class="fcc-block-wrap">'+blocksMarkup(r.target,r.built)+'</div>'+
 (readonly?'':'<div class="fcc-task-controls"><button type="button" data-fcc-step="'+esc(p.id)+'" data-d="'+i+'" data-r="'+j+'" data-step="-1" aria-label="Decrease '+esc(r.product)+' by '+step+'" '+(r.built===0?'disabled':'')+'>−</button><input aria-label="'+esc(r.product)+' built" type="range" min="0" max="'+r.target+'" step="1" value="'+r.built+'" data-sound-value="'+r.built+'" data-fcc-slider="'+esc(p.id)+'" data-d="'+i+'" data-r="'+j+'"><button type="button" data-fcc-step="'+esc(p.id)+'" data-d="'+i+'" data-r="'+j+'" data-step="1" aria-label="Increase '+esc(r.product)+' by '+step+'" '+(r.built===r.target?'disabled':'')+'>+</button><label class="fcc-check"><input type="checkbox" aria-label="Complete '+esc(r.product)+'" data-fcc-check="'+esc(p.id)+'" data-d="'+i+'" data-r="'+j+'" '+(r.built===r.target?'checked':'')+'> Done</label></div><div class="fcc-exact-row"><label>Exact built <input type="number" inputmode="numeric" min="0" max="'+r.target+'" step="1" value="'+r.built+'" data-fcc-exact="'+esc(p.id)+'" data-d="'+i+'" data-r="'+j+'" aria-label="Exact built '+esc(r.product)+'"></label><span>'+r.target+' planned</span></div>')+'</div>';
}
function districtMarkup(p,i,readonly){
 const d=p.districts[i],t=progress(d.rows),[dc,di]=districtStyle(d.name,i);
 return '<section class="fcc-active-district" data-fcc-district="'+i+'" style="--district:'+dc+'"><div class="fcc-district-head"><div class="fcc-district-title">'+icon(di,29)+'<div><small>DISTRICT '+(i+1)+' / '+p.districts.length+'</small><h3>'+esc(d.name)+'</h3></div><strong data-fcc-district-pct>'+percent(t)+'%</strong></div>'+bar(t)+'<small data-fcc-district-count>'+t.done+'/'+t.total+' objectives · '+t.built+'/'+t.target+' recorded units</small></div>'+
 (readonly?'':'<div class="fcc-actions"><button data-fcc-complete="'+esc(p.id)+'" data-d="'+i+'">✓ Complete district</button></div>')+
 '<div class="fcc-task-grid">'+d.rows.map((r,j)=>taskMarkup(p,r,j,i,dc,readonly)).join('')+'</div></section>';
}
function planMarkup(p,readonly=false){
 const s=progress(all(p)),active=Math.min(p.districts.length-1,selected.get(p.id)??Math.max(0,p.districts.findIndex(d=>progress(d.rows).done!==d.rows.length)));
 const mode=readonly?'focus':getView(p.id),mapMode=readonly?'grid':getMap(p.id),step=getStep(p.id);
 const map=mapMode==='web'?spiderMap(p,active,readonly):'<div class="fcc-command-map">'+p.districts.map((d,i)=>districtNode(p,d,i,active,readonly)).join('')+'</div>';
 const hero='<div class="fcc-planet-hero"><div class="fcc-orb" aria-hidden="true"></div><div class="fcc-planet-title"><small>FCC / '+esc(p.planet.toUpperCase())+' OPERATIONS</small><h3>'+esc(p.name)+'</h3><small data-fcc-project-count>'+s.done+' / '+s.total+' objectives complete</small></div><div class="fcc-ring" style="--pct:'+completion(s)+'%" role="img" aria-label="'+percent(s)+' percent complete"><b data-fcc-project-pct>'+percent(s)+'%</b><small>BUILT</small></div></div>';
 const sticky=readonly?'':'<div class="fcc-project-sticky"><div><b>'+esc(p.planet)+' · '+esc(p.name)+'</b><strong data-fcc-sticky-pct>'+percent(s)+'%</strong></div>'+bar(s)+'</div>';
 const switcher=readonly?'':'<div class="fcc-view-controls"><div role="group" aria-label="District map view"><button data-fcc-map="'+esc(p.id)+'" data-mode="grid" aria-pressed="'+(mapMode==='grid')+'">Grid</button><button data-fcc-map="'+esc(p.id)+'" data-mode="web" aria-pressed="'+(mapMode==='web')+'">Web</button></div><div role="group" aria-label="Construction view"><button data-fcc-view="'+esc(p.id)+'" data-mode="focus" aria-pressed="'+(mode==='focus')+'">Focused</button><button data-fcc-view="'+esc(p.id)+'" data-mode="all" aria-pressed="'+(mode==='all')+'">All districts</button></div></div>';
 const batch=readonly?'':'<div class="fcc-batch"><small>− / + increment</small><div role="group" aria-label="Construction step size">'+[1,5,10].map(n=>'<button data-fcc-batch="'+esc(p.id)+'" data-n="'+n+'" aria-pressed="'+(step===n)+'">'+n+'</button>').join('')+'<label>Custom <input type="number" inputmode="numeric" min="1" max="100000" step="1" value="'+step+'" data-fcc-batch-custom="'+esc(p.id)+'" aria-label="Custom increment"></label></div></div>';
 const toolbar=readonly?'':'<div class="fcc-actions fcc-plan-tools"><button data-fcc-edit="'+esc(p.id)+'">Edit / add rows</button><button data-fcc-export="'+esc(p.id)+'">Export JSON</button><button data-fcc-delete="'+esc(p.id)+'">Delete</button></div>';
 const indices=mode==='all'?p.districts.map((_,i)=>i):[active];
 return '<article class="fcc-plan" data-fcc-plan-id="'+esc(p.id)+'" data-fcc-world="'+planetClass(p)+'" data-fcc-readonly="'+readonly+'">'+hero+sticky+
 '<div class="fcc-map-heading"><b>DISTRICT COMMAND MAP</b><small>Each objective contributes equally; partial builds count.</small></div>'+switcher+map+busMarkup(p.bus)+batch+indices.map(i=>districtMarkup(p,i,readonly)).join('')+toolbar+(p.notes?'<details><summary>Planning notes</summary><p class="small">'+esc(p.notes)+'</p></details>':'')+'</article>';
}
function livePlan(id,d,r,v){
 const p=read().find(p=>p.id===id),row=p?.districts[d]?.rows[r];if(!row)return null;
 row.built=integer(v,0,row.target,'built count');return p;
}
function getPlanNode(id){return [...host.querySelectorAll('.fcc-plan[data-fcc-readonly="false"]')].find(el=>el.dataset.fccPlanId===id)}
function paintProgress(p,d,r){
 const el=getPlanNode(p.id);if(!el)return;
 const x=progress(all(p)),set=(scope,selector,value)=>{const n=scope?.querySelector(selector);if(n)n.textContent=value};
 const fill=(scope,selector,v)=>{const n=scope?.querySelector(selector);if(n)n.style.width=completion(v)+'%'};
 set(el,'[data-fcc-project-pct]',percent(x)+'%');set(el,'[data-fcc-sticky-pct]',percent(x)+'%');set(el,'[data-fcc-spider-pct]',percent(x)+'%');set(el,'[data-fcc-project-count]',x.done+' / '+x.total+' objectives complete');
 const ring=el.querySelector('.fcc-ring');if(ring){ring.style.setProperty('--pct',completion(x)+'%');ring.setAttribute('aria-label',percent(x)+' percent complete')}
 fill(el,'.fcc-project-sticky .fcc-track span',x);fill(el,'.fcc-spider-core .fcc-track span',x);
 p.districts.forEach((district,i)=>{
  const t=progress(district.rows),node=el.querySelector('.fcc-map-node[data-d="'+i+'"]'),section=el.querySelector('[data-fcc-district="'+i+'"]');
  if(node){node.classList.toggle('is-complete',t.done===t.total);set(node,'[data-fcc-node-pct]',percent(t)+'%');set(node,'[data-fcc-node-count]',t.done+'/'+t.total+' objectives');fill(node,'.fcc-track span',t)}
  const spoke=el.querySelector('[data-fcc-spoke="'+i+'"]');if(spoke)spoke.setAttribute('stroke-opacity',String(.22+.78*t.fraction));
  if(section){set(section,'[data-fcc-district-pct]',percent(t)+'%');set(section,'[data-fcc-district-count]',t.done+'/'+t.total+' objectives · '+t.built+'/'+t.target+' recorded units');fill(section,'.fcc-district-head .fcc-track span',t)}
 });
 if(d!==undefined&&r!==undefined){
  const row=p.districts[d]?.rows[r],task=el.querySelector('[data-fcc-district="'+d+'"] [data-fcc-row="'+r+'"]');if(!row||!task)return;
  task.querySelector('[data-fcc-count]').innerHTML=row.built+'<span>/'+row.target+'</span>';task.querySelector('.fcc-block-wrap').innerHTML=blocksMarkup(row.target,row.built);task.dataset.fccDone=String(row.built===row.target);
  const range=task.querySelector('[data-fcc-slider]'),exact=task.querySelector('[data-fcc-exact]'),check=task.querySelector('[data-fcc-check]');
  if(range&&Number(range.value)!==row.built)range.value=String(row.built);
  if(exact&&document.activeElement!==exact)exact.value=String(row.built);
  if(check)check.checked=row.built===row.target;
  for(const b of task.querySelectorAll('[data-fcc-step]'))b.disabled=Number(b.dataset.step)<0?row.built===0:row.built===row.target;
 }
}
function selectDistrict(id,index){
 selected.set(id,index);const y=root.scrollY;render();root.scrollTo?.({top:y,behavior:'instant'});
 const district=getPlanNode(id)?.querySelector('[data-fcc-district="'+index+'"]');
 district?.scrollIntoView({behavior:'instant',block:'start'});
}
function render(){
 const plans=read();
 host.innerHTML='<div class="fcc-heading"><div><h2>District plans</h2><p class="small">Multi-recipe construction checklists, portable between planets and devices.</p></div></div><div class="fcc-actions"><button data-fcc-new>New / paste plan</button><button data-fcc-file>Import JSON file</button><button data-fcc-vulcanus '+(plans.some(p=>p.id===bundled.id)?'disabled':'')+'>Load Vulcanus master plan</button></div><input data-fcc-file-input type="file" accept=".json,application/json" hidden><p data-fcc-status role="status" class="small"></p><div data-fcc-preview></div>'+plans.map(p=>planMarkup(p)).join('')+(plans.length?'':'<p class="small">No imported districts yet. Load the included Vulcanus plan, or paste a plan from ChatGPT.</p>');
 const pv=host.querySelector('[data-fcc-preview]');
 if(preview!==null)pv.innerHTML='<div class="fcc-editor"><h3>'+ (editing?'Edit district plan':'Import / create district plan')+'</h3><p class="small">Paste or edit FCC JSON. The preview is validated before saving. Import appends a plan, never replaces your factory or existing projects.</p><details class="fcc-json-source" open><summary>Plan source · edit JSON</summary><textarea data-fcc-json rows="9" spellcheck="false" aria-label="District plan JSON">'+esc(preview)+'</textarea></details><div class="fcc-actions"><button data-fcc-validate>Preview</button><button data-fcc-save disabled>Save to Construction</button><button data-fcc-cancel>Cancel</button></div><div data-fcc-preview-summary class="small" role="status"></div><div data-fcc-preview-visual></div></div>';
}
function open(input,id=null){
 editing=id;preview=typeof input==='string'?input:JSON.stringify(input,null,2);render();
 host.querySelector('[data-fcc-preview]')?.scrollIntoView({block:'nearest'});
}
function previewValid(){
 const p=normalize(JSON.parse(host.querySelector('[data-fcc-json]').value));
 if(editing&&p.id!==editing)throw Error('Keep the plan ID unchanged while editing.');
 if(!editing&&read().some(x=>x.id===p.id))throw Error('A plan with this ID already exists. Edit it or use a different ID for a copy.');
 return p;
}
function download(p){const u=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='fcc-'+p.planet.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-plan.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function update(id,d,r,v){
 const plans=read(),p=plans.find(p=>p.id===id),row=p?.districts[d]?.rows[r];if(!row)return;
 const old=row.built;row.built=integer(v,0,row.target,'built count');if(old===row.built){paintProgress(p,d,r);return;}factory.fccDistrictPlans=plans;save();paintProgress(p,d,r);
 root.NauvisSensory?.semantic?.(row.built===row.target?'phase':row.built>old?'build':'reverse');
}
host.addEventListener('input',e=>{
 if(e.target.matches('[data-fcc-json]')){preview=e.target.value;host.querySelector('[data-fcc-save]').disabled=true;host.querySelector('[data-fcc-preview-summary]').textContent='';host.querySelector('[data-fcc-preview-visual]').innerHTML='';}
 if(e.target.matches('[data-fcc-slider]')){const t=e.target,p=livePlan(t.dataset.fccSlider,+t.dataset.d,+t.dataset.r,+t.value);if(p)paintProgress(p,+t.dataset.d,+t.dataset.r);}
});
host.addEventListener('change',async e=>{
 try{const t=e.target;if(t.matches('[data-fcc-slider]'))update(t.dataset.fccSlider,+t.dataset.d,+t.dataset.r,+t.value);
 else if(t.matches('[data-fcc-exact]')){const p=read().find(p=>p.id===t.dataset.fccExact),row=p?.districts[+t.dataset.d]?.rows[+t.dataset.r];if(!row)return;try{if(t.value.trim()==='')throw Error('Enter a whole built count.');const n=integer(Number(t.value),0,row.target,'built count');update(p.id,+t.dataset.d,+t.dataset.r,n);}catch(err){t.value=String(row.built);msg(err.message);}}
 else if(t.matches('[data-fcc-batch-custom]')){try{if(t.value.trim()==='')throw Error('Enter a whole increment.');steps.set(t.dataset.fccBatchCustom,integer(Number(t.value),1,100000,'increment'));const y=root.scrollY;render();root.scrollTo?.({top:y,behavior:'instant'});}catch(err){t.value=String(getStep(t.dataset.fccBatchCustom));msg(err.message);}}
 else if(t.matches('[data-fcc-check]')){const row=read().find(p=>p.id===t.dataset.fccCheck)?.districts[+t.dataset.d]?.rows[+t.dataset.r];if(row)update(t.dataset.fccCheck,+t.dataset.d,+t.dataset.r,t.checked?row.target:0);}
 else if(t.matches('[data-fcc-file-input]')&&t.files[0]){if(t.files[0].size>300000)throw Error('Plan file is too large.');open(await t.files[0].text());}
 }catch(err){msg(err.message);}
});
host.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 try{
 if(b.dataset.fccSelect){selectDistrict(b.dataset.fccSelect,+b.dataset.d);}
 else if(b.dataset.fccMap||b.dataset.fccView||b.dataset.fccBatch){if(b.dataset.fccMap)maps.set(b.dataset.fccMap,b.dataset.mode);if(b.dataset.fccView)views.set(b.dataset.fccView,b.dataset.mode);if(b.dataset.fccBatch)steps.set(b.dataset.fccBatch,+b.dataset.n);const y=root.scrollY;render();root.scrollTo?.({top:y,behavior:'instant'});}
 else if(b.dataset.fccStep){const row=read().find(p=>p.id===b.dataset.fccStep)?.districts[+b.dataset.d]?.rows[+b.dataset.r];if(row)update(b.dataset.fccStep,+b.dataset.d,+b.dataset.r,Math.max(0,Math.min(row.target,row.built+Number(b.dataset.step)*getStep(b.dataset.fccStep))));}
 else if(b.hasAttribute('data-fcc-new'))open({...template,id:uid()});
 else if(b.hasAttribute('data-fcc-file'))host.querySelector('[data-fcc-file-input]').click();
 else if(b.hasAttribute('data-fcc-vulcanus'))open(bundled);
 else if(b.hasAttribute('data-fcc-cancel')){preview=null;editing=null;render();}
 else if(b.hasAttribute('data-fcc-validate')){const p=previewValid(),s=progress(all(p));host.querySelector('[data-fcc-preview-summary]').textContent=p.name+' · '+p.planet+' · '+p.districts.length+' districts · '+s.total+' objectives · '+s.done+' complete'+(p.bus?' · '+busWidth(p.bus)+'-tile bus':'');host.querySelector('[data-fcc-save]').disabled=false;host.querySelector('[data-fcc-preview-visual]').innerHTML=planMarkup(p,true);host.querySelector('.fcc-json-source').open=false;}
 else if(b.hasAttribute('data-fcc-save')){const p=previewValid(),plans=read();preview=null;selected.delete(p.id);const id=editing;editing=null;commit(id?plans.map(x=>x.id===id?p:x):[...plans,p]);msg('Saved '+p.name+'. No actual inventory was changed.');}
 else if(b.dataset.fccEdit){const p=read().find(p=>p.id===b.dataset.fccEdit);if(p)open(p,p.id);}
 else if(b.dataset.fccExport){const p=read().find(p=>p.id===b.dataset.fccExport);if(p)download(p);}
 else if(b.dataset.fccDelete){const p=read().find(p=>p.id===b.dataset.fccDelete);if(p&&confirm('Delete this district checklist? Existing factory inventory and projects are unaffected.'))commit(read().filter(x=>x.id!==p.id));}
 else if(b.dataset.fccComplete){const plans=read(),d=plans.find(p=>p.id===b.dataset.fccComplete)?.districts[+b.dataset.d];if(d){d.rows.forEach(r=>r.built=r.target);commit(plans);root.NauvisSensory?.semantic?.('phase');}}
 }catch(err){const el=host.querySelector('[data-fcc-preview-summary]');if(el)el.textContent=err.message;else msg(err.message);}
});
root.FCCPlans={refresh:render,fromResult(result,planet){const p=fromResult(result,planet);activateWorkspace('factory',true);open(p);}};
render();
})(typeof window==='undefined'?globalThis:window);
