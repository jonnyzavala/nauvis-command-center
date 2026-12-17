/* FCC portable district plans. Separate checklist records never mutate legacy actual inventory. */
(function(root){
'use strict';
const FORMAT='fcc-district-plan',VERSION=1,MAX_ROWS=500;
const string=(v,label,max=160)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Invalid '+label);return v.trim()};
const integer=(v,min,max,label)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error('Invalid '+label);return v};
const FULGORA_HINTS={
 "Lightning protection": "Cover every occupied island tile with lightning rods; place more wherever buildings are outside protection.",
 "Initial power grid": "Connect lightning rods and accumulators to the same electric network via poles or substations. Already established.",
 "Cargo landing pad": "Place one landing pad and connect it to the local logistics network for incoming shipments.",
 "Logistics network": "Place roboports and deploy construction/logistic robots; cover the working island.",
 "Power capacity expansion": "Run the factory through a full day/night cycle. Accumulators must recharge at night and retain charge until the next storm. If full then empty, add storage; if never full, expand rod coverage. Aim for 25% reserve.",
 "Scrap": "Place 12 big mining drills as space permits. At mining productivity 5, aim for two groups of six drills feeding 45 scrap/s each.",
 "Scrap delivery": "Build two separate full blue-belt scrap feeds (45 items/s each) from miners to the recycler banks. Count one completed feed per notch, not individual belt pieces.",
 "Recycling unlock": "Mine a Fulgoran vault ruin by hand to unlock the Recycler recipe.",
 "Scrap recycling": "Build two banks of 18 recyclers each, each fed by one blue scrap belt. Start with the first bank; connect sorting and overflow before adding the second.",
 "Mixed output": "Route the mixed outputs of each bank onto one blue belt toward the sorter. Count complete output routes, not pieces.",
 "Recycler production": "Set one assembler to the recycler recipe on Fulgora; feed ingredients from recovered stock or imports, and limit its output buffer.",
 "Resource buffers": "Create one dedicated storage buffer per sorted scrap product; preserve space for rare holmium and rocket ingredients.",
 "Surplus routing": "Give all 12 product buffers a path to further processing or overflow control. Holmium is the exception: pause scrap when its protected buffer fills.",
 "Iron plates from iron gears": "Feed surplus gears to recyclers; recover iron plates. Retain gears for the mall and send extra output to storage.",
 "Green circuits and plastic from advanced circuits": "Recycle red circuits to recover green circuits, plastic and copper cable. Send these to the materials bus.",
 "Copper plates from copper cable": "Recycle excess copper cable into copper plates. Reserve some cable for crafting and route recovered plates to the bus.",
 "Stone bricks and iron ore from concrete": "Recycle surplus concrete into bricks and iron ore. Keep concrete for refined concrete and construction.",
 "Circuits from processing units": "Recycle blue circuits only after reserving enough for rockets and electromagnetic plant production. Recover green and red circuits.",
 "Copper and plastic from low density structures": "Recycle low density structures only if surplus; reserve sufficient LDS for rocket parts.",
 "Iron and copper from batteries": "Recycle batteries only if surplus after accumulator and supercapacitor demand is met.",
 "Iron ore": "Smelt recovered iron ore from concrete into iron plates; optional recovery line but useful for preventing buildup.",
 "Excess materials": "Start with 12 disposal recyclers; increase capacity for whichever surplus backs up. These are separate from useful material recovery.",
 "Disposal recirculation": "Prioritize normal consumption and storage; recycle surplus repeatedly until destroyed. Filter and return useful products only where storage has room. Check that the loop can never block.",
 "Holmium protection": "Do not automatically destroy holmium ore. Wire its buffer to a scrap-feed inserter or belt; disable feed when the ore buffer reaches its safe capacity.",
 "Heavy oil": "Place an offshore pump on the oil ocean shoreline. Pipe heavy oil directly to cracking and electrolyte production.",
 "Water from ice": "Set one chemical plant to Ice melting (1 ice → 20 water). Feed sorted ice and pipe water to processing.",
 "Light oil": "Set one chemical plant to Heavy oil cracking; supply heavy oil and water. Feed light oil to superconductors and rocket fuel.",
 "Water tank": "One storage tank connected to the ice-melting output and water consumers.",
 "Heavy oil tank": "One storage tank connected to the offshore pump and downstream heavy-oil users.",
 "Light oil tank": "One storage tank connected to cracking output and light-oil consumers.",
 "Holmium solution tank": "One shared buffer for solution feeding holmium plates, electrolyte and science.",
 "Holmium processing unlock": "Recover the first holmium ore from scrap to unlock holmium processing.",
 "Holmium solution": "Four chemical plants: each recipe uses 2 holmium ore, 1 stone and 10 water to make 100 solution. Connect to shared solution buffer.",
 "Holmium plates": "Use one imported foundry for +50% inherent productivity; 20 solution per base plate. Assembler 3 is a temporary alternative.",
 "EM plant unlock": "Craft 50 holmium plates to unlock electromagnetic plants, electrolyte, superconductors and supercapacitors.",
 "Electrolyte": "Three electromagnetic plants. Feed stone, heavy oil and holmium solution. Pipe output to supercapacitors and science.",
 "Superconductors": "One electromagnetic plant. Feed holmium plate, copper plate, plastic and light oil; supply supercapacitors.",
 "Supercapacitors": "Two electromagnetic plants. Feed holmium plates, superconductors, green circuits, batteries and electrolyte; supply science.",
 "Accumulators": "Two electromagnetic plants. Feed 2 iron plates and 5 batteries per craft; prioritize science and keep spare stock for power expansion.",
 "Electromagnetic plants": "Use one assembler 3 initially (then an electromagnetic plant if desired). Each base craft uses 150 holmium plates, 50 steel, 50 blue circuits and 50 refined concrete.",
 "Lightning rods": "One assembler produces rods locally (12 copper cable, 8 steel plates, 4 stone bricks). Limit stock to 50.",
 "Refined concrete": "One assembler; supply recovered concrete, steel and iron sticks. Target 500 in storage.",
 "Iron sticks": "One assembler for iron sticks from iron plates; feed refined concrete.",
 "Lightning collectors": "Once researched, build a dedicated electromagnetic plant for collectors. Target 30 stock; expand coverage as needed.",
 "Construction stock buffers": "Set stock targets: 20 recyclers, 10 EM plants, 300 accumulators, 50 rods and 500 refined concrete; adjust as required.",
 "Electromagnetic science unlock": "Craft the first supercapacitor to unlock electromagnetic science.",
 "Electromagnetic science": "Two electromagnetic plants, 36 science/min total at normal speed and inherent productivity. Feed accumulator, supercapacitor, electrolyte and holmium solution.",
 "Rocket fuel": "Two assembler 3s using solid fuel and light oil. Reserve fuel for rocket parts; train fueling may require more.",
 "Rocket silo": "Finish the rocket silo; supply blue circuits, low density structures and rocket fuel for rocket parts.",
 "Science export buffer": "Store completed electromagnetic science in a provider or suitable logistics chest within the silo logistics network.",
 "Automatic science shipping": "Request electromagnetic science from Fulgora on a transport platform; configure Nauvis landing pad requests and an appropriate loop between planets.",
 "Iron gears sorting": "Filter iron gears off the mixed belt into its own buffer. Retain for construction; route surplus to iron-plate recyclers.",
 "Solid fuel sorting": "Filter solid fuel off the mixed belt into its own buffer. Reserve for rocket fuel and trains; dispose of excess.",
 "Concrete sorting": "Filter concrete off the mixed belt into its own buffer. Reserve for refined concrete and recycler construction; recycle surplus.",
 "Ice sorting": "Filter ice off the mixed belt into its own buffer. Send to ice melting; buffer enough for water.",
 "Steel plates sorting": "Filter steel plates off the mixed belt into its own buffer. Reserve for construction and EM plants; dispose of surplus only as needed.",
 "Batteries sorting": "Filter batteries off the mixed belt into its own buffer. Supply accumulators and supercapacitors first.",
 "Stone sorting": "Filter stone off the mixed belt into its own buffer. Supply holmium solution and electrolyte.",
 "Copper cable sorting": "Filter copper cable off the mixed belt into its own buffer. Reserve for crafting and recycle excess into copper plates.",
 "Advanced circuits sorting": "Filter advanced circuits off the mixed belt into its own buffer. Recycle for green circuits and plastic; keep some for the mall.",
 "Processing units sorting": "Filter processing units off the mixed belt into its own buffer. Reserve first for rockets and EM plant production.",
 "Low density structures sorting": "Filter low density structures off the mixed belt into its own buffer. Reserve first for rocket parts; recycle only surplus.",
 "Holmium ore sorting": "Filter holmium ore off the mixed belt into its own buffer. Send to holmium processing; protect the buffer from disposal."
};
const FULGORA_LABELS={'Power capacity expansion':['Power reserve verified','Full-cycle power test'],'Scrap delivery':['Full blue scrap belts','Blue transport belt route'],'Mixed output':['Mixed recycler output belts','Blue transport belt route']};
function clarifyRow(planId,r){
 if(planId!=='fulgora-industrial-master-v1')return r;
 const original=Object.keys(FULGORA_LABELS).find(k=>FULGORA_LABELS[k][0]===r.product)||r.product;
 const hint=FULGORA_HINTS[original];
 if(!hint)return r;
 const label=FULGORA_LABELS[original];
 return {...r,...(label?{product:label[0],machine:label[1]}:{}),instructions:r.instructions||hint};
}
function normalize(input){
 if(!input||input.format!==FORMAT||input.version!==VERSION||!Array.isArray(input.districts)||!input.districts.length||input.districts.length>60)throw Error('Choose an FCC district plan (format fcc-district-plan, version 1).');
 let count=0;
 const out={format:FORMAT,version:VERSION,id:string(input.id,'plan ID',120),name:string(input.name,'plan name',100),planet:string(input.planet,'planet',60),notes:typeof input.notes==='string'?input.notes.slice(0,3000):'',districts:input.districts.map(d=>{
  if(!d||!Array.isArray(d.rows)||!d.rows.length)throw Error('Every district needs at least one row.');
  count+=d.rows.length;if(count>MAX_ROWS)throw Error('A plan supports up to '+MAX_ROWS+' rows.');
  return {name:string(d.name,'district name',100),rows:d.rows.map(r=>{
   const target=integer(r.target,1,100000,'target count');
   return clarifyRow(input.id,{product:string(r.product,'product'),machine:string(r.machine,'machine'),target,built:integer(r.built??0,0,target,'built count'),destination:string(r.destination,'destination',180),...(typeof r.instructions==='string'&&r.instructions.trim()?{instructions:r.instructions.trim().slice(0,1200)}:{})});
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
 const machineName=k=>({asm:result.machine===1.25?'Assembler 3':result.machine===.5?'Assembler 1':'Assembler 2',chem:'Chemical plant',foundry:'Foundry',furnace:'Furnace (choose tier)',em:'Electromagnetic plant',bio:'Biochamber',cryogenic:'Cryogenic plant',crusher:'Crusher'})[k]||k;
 return normalize({format:FORMAT,version:VERSION,id:uid(),name:result.name+' · '+result.rate.toLocaleString(undefined,{maximumFractionDigits:2})+'/min',planet,notes:'Generated from Planner. Rated machine counts assume selected modules, quality and beacon profile; edit destinations to match your layout. For Space Age plans, assumes imported/supplied inputs and unlocked machines; byproducts, returned coolant, spoilage and fuel overhead are not credited. This checklist is independent of legacy actual inventory.',districts:[{name:'Production chain',rows:result.entries.map(e=>({product:e.name,machine:machineName(e.kind),target:e.count,built:0,destination:e.key===result.id?'MALL / BUS · choose destination':'LOCAL · Next recipe'}))}]});
}

/* Logical supply routes from the agreed Vulcanus layout, never a claim about physical belt routing.
   Other district plans can express links by naming their receiving district in row destinations. */
const VULCANUS_ROUTES=[
 ['Foundation & extraction','Petrochemicals','Coal, water'],
 ['Foundation & extraction','Metallurgy & casting','Lava'],
 ['Foundation & extraction','Fluid bus','Water, sulfuric acid'],
 ['Mining expansion','Petrochemicals','Coal'],
 ['Mining expansion','Solid bus','Calcite'],
 ['Mining expansion','Tungsten & heavy industry','Tungsten ore'],
 ['Petrochemicals','Solid bus','Plastic, carbon'],
 ['Petrochemicals','Fluid bus','Lubricant'],
 ['Metallurgy & casting','Solid bus','Plates, steel, gears'],
 ['Metallurgy & casting','Fluid bus','Molten metals'],
 ['Solid bus','Electronics','Plates, plastic'],
 ['Solid bus','Tungsten & heavy industry','Carbon, metals'],
 ['Fluid bus','Tungsten & heavy industry','Lubricant'],
 ['Solid bus','Transport mall','Plates, gears'],
 ['Electronics','Science & spaceport','Circuits'],
 ['Tungsten & heavy industry','Science & spaceport','Tungsten plates'],
 ['Tungsten & heavy industry','Transport mall','Tungsten plates for turbo belts']
];
const VULCANUS_LAYERS=[
 ['Foundation & extraction','Mining expansion'],
 ['Petrochemicals','Metallurgy & casting'],
 ['Fluid bus','Solid bus'],
 ['Electronics','Tungsten & heavy industry'],
 ['Transport mall','Science & spaceport']
];
function districtConnections(p){
 const byName=new Map(p.districts.map((d,i)=>[d.name.toLowerCase(),i])),links=new Map();
 const add=(from,to,resource)=>{if(from===undefined||to===undefined||from===to)return;const k=from+':'+to,prior=links.get(k);if(prior){if(!prior.resources.includes(resource))prior.resources.push(resource)}else links.set(k,{from,to,resources:[resource]})};
 if(p.planet.toLowerCase()==='vulcanus')for(const [from,to,resource] of VULCANUS_ROUTES)add(byName.get(from.toLowerCase()),byName.get(to.toLowerCase()),resource);
 if(p.id==='fulgora-industrial-master-v1')for(const [from,to,resource] of [
 ['Foundation & infrastructure','Scrap extraction','Power and protection'],
 ['Foundation & infrastructure','Oil & water','Power and protection'],
 ['Sorting & storage','Science & spaceport','Processing units, low density structures and solid fuel'],
 ['Sorting & storage','Electromagnetic industry','Batteries and stone'],
 ['Sorting & storage','Holmium processing','Holmium ore and stone'],
 ['Oil & water','Holmium processing','Water'],
 ['Holmium processing','Electromagnetic industry','Holmium solution and plates']
 ])add(byName.get(from.toLowerCase()),byName.get(to.toLowerCase()),resource);
 for(const [i,d] of p.districts.entries())for(const r of d.rows)for(const [name,k] of byName){if(k!==i&&r.destination.toLowerCase().includes(name))add(i,k,r.product)}
 return [...links.values()];
}
function districtLayers(p){
 // Preserve the established Vulcanus map. All other projects use the actual
 // dependency graph, not pairs of consecutive checklist sections.
 const names=p.districts.map(d=>d.name.toLowerCase());
 if(p.planet.toLowerCase()==='vulcanus'&&VULCANUS_LAYERS.flat().every(n=>names.includes(n.toLowerCase()))&&names.length===VULCANUS_LAYERS.flat().length)
  return VULCANUS_LAYERS.map(layer=>layer.map(n=>names.indexOf(n.toLowerCase())));
 const n=names.length,edges=districtConnections(p),adj=Array.from({length:n},()=>[]);
 for(const e of edges)adj[e.from].push(e.to);
 // Strongly connected components share a stage; rank the resulting DAG.
 const reach=adj.map((_,i)=>{const seen=new Set([i]),todo=[i];while(todo.length){for(const j of adj[todo.pop()])if(!seen.has(j)){seen.add(j);todo.push(j)}}return seen});
 const group=Array(n).fill(-1),groups=[];
 for(let i=0;i<n;i++)if(group[i]===-1){const members=[];for(let j=i;j<n;j++)if(group[j]===-1&&reach[i].has(j)&&reach[j].has(i)){group[j]=groups.length;members.push(j)}groups.push(members)}
 const next=groups.map(()=>new Set()),inDegree=groups.map(()=>0),ranks=groups.map(()=>0);
 for(const e of edges){const a=group[e.from],b=group[e.to];if(a!==b&&!next[a].has(b)){next[a].add(b);inDegree[b]++}}
 const todo=inDegree.flatMap((v,i)=>v===0?[i]:[]);while(todo.length){const a=todo.shift();for(const b of next[a]){ranks[b]=Math.max(ranks[b],ranks[a]+1);if(--inDegree[b]===0)todo.push(b)}}
 const layers=[];groups.forEach((members,i)=>{(layers[ranks[i]]??=[]).push(...members)});
 return layers.filter(Boolean);
}

// The final project milestone is a projection of existing objectives, never an extra task.
// Link every terminal branch; ensure cyclic/disconnected districts still reach the goal.
function districtGoalGraph(p){
 const layers=districtLayers(p),links=districtConnections(p),goal=p.districts.length;
 const terminal=new Set(p.districts.map((_,i)=>i).filter(i=>!links.some(l=>l.from===i)));
 const reaches=()=>{const visited=new Set(terminal),todo=[...terminal];while(todo.length){const n=todo.pop();for(const l of links)if(l.to===n&&!visited.has(l.from)){visited.add(l.from);todo.push(l.from)}}return visited};
 let reachable=reaches();
 for(let i=0;i<goal;i++)if(!reachable.has(i)){terminal.add(i);reachable=reaches()}
 return {goal,layers:[...layers,[goal]],links:[...links,...[...terminal].map(from=>({from,to:goal,resources:['Project completion'],milestone:true}))]};
}
// District links can loop back or cross stages, unlike the recipe DAG.
function districtFlowLayout(layers,links,vertical=true){
 const w=148,h=82,cross=vertical?w:h,primary=vertical?h:w,gap=36,margin=31,stageGap=40;
 const span=Math.max(cross,...layers.map(layer=>layer.length*cross+Math.max(0,layer.length-1)*gap));
 const length=2*margin+layers.length*primary+Math.max(0,layers.length-1)*stageGap;
 const breadth=span+2*margin,positions=new Map(),xy=(c,p)=>vertical?{x:c,y:p}:{x:p,y:c};
 layers.forEach((layer,stage)=>layer.forEach((key,i)=>positions.set(key,{key,stage,p:margin+stage*(primary+stageGap),c:margin+(span-(layer.length*cross+Math.max(0,layer.length-1)*gap))/2+i*(cross+gap)})));
 const boxes=[...positions.values()].map(n=>({key:n.key,...xy(n.c,n.p),w,h}));
 const routes=links.flatMap((edge,i)=>{
  const a=positions.get(edge.from),b=positions.get(edge.to);if(!a||!b)return [];
  const ac=a.c+cross/2,bc=b.c+cross/2,ap=a.p+primary,bp=b.p,offset=9+(i%4)*6;
  const depart=ap+offset,arrive=bp-offset;
  const pts=[[ac,ap],[ac,depart]];
  if(b.stage===a.stage+1){const mid=(ap+bp)/2+(i%3-1)*5;pts[1]=[ac,mid];pts.push([bc,mid],[bc,bp]);}
  else {const side=(ac+bc)/2<breadth/2?7+(i%4)*6:breadth-7-(i%4)*6;pts.push([side,depart],[side,arrive],[bc,arrive],[bc,bp]);}
  return [{edge,points:pts.map(([c,p])=>xy(c,p))}];
 });
 return {vertical,width:vertical?breadth:length,height:vertical?length:breadth,boxes,routes,bundles:[]};
}
if(typeof module==='object'&&module.exports)module.exports={normalize,progress,completion,busWidth,fromResult,districtConnections,districtLayers,districtFlowLayout,districtGoalGraph};
if(typeof document==='undefined')return;
const host=document.getElementById('fccDistrictPlans');if(!host)return;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let preview=null,editing=null;const selected=new Map(),views=new Map(),maps=new Map(),flowDirections=new Map(),miniPreferences=new Map();
const MAP_PREF='fcc-district-map-v1';
function restoreMapPrefs(){try{const prefs=JSON.parse(localStorage.getItem(MAP_PREF)||'{}');for(const [id,v] of Object.entries(prefs))if(v==='web'||v==='grid')maps.set(id,v)}catch{}}
function setMap(id,mode){if(mode!=='web'&&mode!=='grid')return;maps.set(id,mode);try{localStorage.setItem(MAP_PREF,JSON.stringify(Object.fromEntries(maps)))}catch{}}
restoreMapPrefs();
const getView=id=>views.get(id)||'focus',getMap=id=>maps.get(id)||'web';
const picker=document.getElementById('fccConstructionPicker');
let choice='arrays',frame=0;try{choice=localStorage.getItem('fcc-construction-choice')||'arrays'}catch{}
const types=document.getElementById('fccConstructionTypes'),isDistrict=value=>value==='districts'||value.startsWith('district:'),lastChoice={arrays:'arrays',districts:'districts'};try{Object.assign(lastChoice,JSON.parse(localStorage.getItem('fcc-construction-types')||'{}'))}catch{};lastChoice[isDistrict(choice)?'districts':'arrays']=choice;
function updateSticky(){
 frame=0;for(const plan of host.querySelectorAll('.fcc-plan[data-fcc-readonly="false"]')){
  const sticky=plan.querySelector('.fcc-project-sticky'),hero=plan.querySelector('.fcc-planet-hero');if(!sticky||!hero)continue;
  const top=parseFloat(root.getComputedStyle(sticky).top)||116;
  const pinned=plan.getClientRects().length>0&&hero.getBoundingClientRect().bottom<=top+1;
  sticky.dataset.fccPinned=String(pinned);
  const mini=sticky.querySelector('.fcc-mini-map'),main=plan.querySelector('.fcc-flow-scroll:not(.fcc-mini-flow-scroll)');
  if(mini){
   const enabled=miniPreferences.get(plan.dataset.fccPlanId)!==false;
   const enoughRoom=(document.documentElement.clientHeight||root.innerHeight||800)-top>230;
   const visible=pinned&&enabled&&enoughRoom&&main&&main.getBoundingClientRect().bottom<=top+61;
   const change=mini.hidden===visible;
   mini.hidden=!visible;plan.dataset.fccMiniVisible=String(!!visible);
   if(change&&visible)scheduleFlow();
  }
 }
}
function scheduleSticky(){if(!frame)frame=root.requestAnimationFrame(updateSticky)}
root.addEventListener('scroll',scheduleSticky,{passive:true});root.addEventListener('resize',scheduleSticky,{passive:true});
function refreshHub(){
 if(!picker)return;const plans=read(),arrays=root.NauvisProjects?.constructionChoices?.()||(Array.isArray(factory.projects)?factory.projects.filter(p=>p?.id&&p.status!=='archived'&&!p.historyHidden&&p.type!=='deployment'&&Array.isArray(p.tasks)&&!p.tasks.some(t=>t.kind==='asset')):[]);
 const options=['arrays','districts',...arrays.map(p=>'array:'+p.id),...plans.map(p=>'district:'+p.id)];
 if(!options.includes(choice))choice=choice.startsWith('district:')?'districts':'arrays';
 if(choice==='districts'&&plans.length)choice='district:'+plans[0].id;
 const district=isDistrict(choice);
 picker.innerHTML=district?(plans.length?'':'<option value="districts">No district plans yet</option>')+plans.map(p=>'<option value="district:'+esc(p.id)+'">'+esc(p.name)+' · '+esc(p.planet)+'</option>').join(''):'<option value="arrays">All production arrays</option>'+arrays.map(p=>'<option value="array:'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
 picker.value=choice;
 types?.querySelectorAll('[data-fcc-construction-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fccConstructionType===(district?'districts':'arrays'))));
 const newProject=document.getElementById('projectsGoPlanner'),newDistrict=document.getElementById('fccNewDistrict');if(newProject)newProject.hidden=district;if(newDistrict)newDistrict.hidden=!district;
 document.getElementById('fccDistrictActions').hidden=!district;document.getElementById('fccLoadVulcanus').hidden=plans.some(p=>p.id===bundled.id);host.hidden=!district;document.getElementById('projectsOverview').hidden=district;
 const selectedArray=choice.startsWith('array:')?choice.slice(6):null;
 document.querySelectorAll('#projectsList [data-project-card]').forEach(el=>el.hidden=selectedArray!==null&&el.dataset.projectCard!==selectedArray);
 const summary=document.getElementById('projectsSummary');if(summary)summary.hidden=selectedArray!==null;
 for(const plan of host.querySelectorAll('.fcc-plan[data-fcc-readonly="false"]'))plan.hidden=preview!==null||choice!=='district:'+plan.dataset.fccPlanId;
 const share=document.getElementById('projectsExportAll');if(share)share.hidden=district;
 const exportDistrict=document.getElementById('fccExportSelected');if(exportDistrict)exportDistrict.hidden=!choice.startsWith('district:');
 const editor=host.querySelector('[data-fcc-preview]');if(editor)editor.hidden=!district||preview===null;
 scheduleSticky();scheduleFlow();
}
function selectChoice(value){choice=value;refreshHub();lastChoice[isDistrict(choice)?'districts':'arrays']=choice;try{localStorage.setItem('fcc-construction-choice',choice);localStorage.setItem('fcc-construction-types',JSON.stringify(lastChoice))}catch{}}
types?.addEventListener('click',e=>{const b=e.target.closest('[data-fcc-construction-type]');if(!b)return;selectChoice(lastChoice[b.dataset.fccConstructionType]||b.dataset.fccConstructionType);root.scrollTo?.({top:0,behavior:'instant'})});
picker?.addEventListener('change',()=>{selectChoice(picker.value);root.scrollTo?.({top:0,behavior:'instant'})});
document.getElementById('fccImportDistrict')?.addEventListener('click',()=>host.querySelector('[data-fcc-file-input]')?.click());
document.getElementById('fccLoadVulcanus')?.addEventListener('click',()=>open(bundled));
document.getElementById('fccNewDistrict')?.addEventListener('click',()=>open({...template,id:uid()}));
document.getElementById('fccExportSelected')?.addEventListener('click',()=>{const p=read().find(p=>'district:'+p.id===choice);if(p)download(p)});
root.FCCConstruction={refresh:refreshHub,select:selectChoice,choice:()=>choice};

const read=()=>{const raw=factory.fccDistrictPlans;return Array.isArray(raw)?raw.flatMap(p=>{try{return [normalize(p)]}catch{return []}}):[]};
const commit=plans=>{const y=root.scrollY;factory.fccDistrictPlans=plans;save();render();root.scrollTo?.({top:y,behavior:'instant'})};
const all=p=>p.districts.flatMap(d=>d.rows);
const percent=p=>Math.min(p.total>0&&p.done===p.total?100:99.9,Number(completion(p).toFixed(1)));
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
function districtNode(p,d,i,active,readonly,web=false,mini=false){
 const x=progress(d.rows),[c,id]=districtStyle(d.name,i);
 const short=d.name.split(/[^a-zA-Z0-9]+/).filter(Boolean).map(word=>word.slice(0,1).toUpperCase()).join('').slice(0,4);
 const label=mini?(short.length>1?short:d.name.slice(0,6)):d.name;
 return '<button type="button" class="fcc-map-node '+(web?'fcc-flow-card ':'')+(x.done===x.total?'is-complete':'')+'" style="--district:'+c+'" data-fcc-select="'+esc(p.id)+'" data-d="'+i+'" aria-pressed="'+(i===active)+'" aria-label="'+esc(d.name)+' · '+percent(x)+'% complete" '+(readonly?'disabled':'')+'><span class="fcc-node-top">'+icon(id,web?19:27)+'<b data-fcc-node-pct>'+percent(x)+'%</b></span><strong>'+esc(label)+'</strong>'+bar(x)+'<small data-fcc-node-count>'+x.done+'/'+x.total+(web?'':' objectives')+'</small></button>';
}
let flowSequence=0;
function goalNode(p,mini=false){
 const x=progress(all(p)),done=x.total>0&&x.done===x.total;
 return '<div class="fcc-flow-goal '+(done?'is-complete':'')+'" data-fcc-goal data-fcc-goal-done="'+done+'" role="img" aria-label="'+esc(p.name)+' · '+percent(x)+' percent complete"><span class="fcc-node-top">'+icon('rocket-silo',20)+'<b data-fcc-goal-pct>'+percent(x)+'%</b></span><strong>'+esc(mini?p.planet+' project':p.name)+'</strong>'+bar(x)+'<small data-fcc-goal-count>'+ (done?'✓ PROJECT COMPLETE':x.done+'/'+x.total+' objectives')+'</small></div>';
}
function flowMap(p,active,readonly,mini=false){
 const {layers,links,goal}=districtGoalGraph(p),marker='fcc-arrow-'+ ++flowSequence;
 const direction=mini?'right':flowDirections.get(p.id)||'auto';
 const paths=links.map(l=>'<path data-fcc-from="'+l.from+'" data-fcc-to="'+l.to+'"'+(l.milestone?' data-fcc-milestone="true"':'')+' stroke="'+(l.milestone?'#e9b47b':districtStyle(p.districts[l.from].name,l.from)[0])+'" stroke-width="1.8" stroke-opacity="'+(.45+.55*progress(p.districts[l.from].rows).fraction)+'" fill="none" marker-end="url(#'+marker+')"><title>'+esc(l.resources.join(', '))+'</title></path>').join('');
 const nodes=layers.flatMap(layer=>layer.map(i=>'<div class="fcc-flow-node" data-fcc-flow-node="'+i+'">'+(i===goal?goalNode(p,mini):districtNode(p,p.districts[i],i,active,readonly,true,mini))+'</div>')).join('');
 const material=links.filter(l=>!l.milestone);
 const routes=material.map(l=>'<li><b>'+esc(p.districts[l.from].name)+'</b> → <b>'+esc(p.districts[l.to].name)+'</b><small>'+esc(l.resources.join(' · '))+'</small></li>').join('');
 const graph='<div class="fcc-flow-scroll'+(mini?' fcc-mini-flow-scroll':'')+'" tabindex="'+(mini?'-1':'0')+'" aria-label="'+(mini?'Compact project dependency map':'District supply flowchart')+'"><div class="fcc-flow-space"><div class="fcc-flowchart ratio-flow-auto" data-fcc-flow-plan="'+esc(p.id)+'" data-fcc-flow-choice="'+direction+'" data-fcc-flow-layers="'+esc(JSON.stringify(layers))+'"><svg aria-hidden="true"><defs><marker id="'+marker+'" markerWidth="5.6" markerHeight="5.6" viewBox="0 0 5 5" refX="5" refY="2.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L5 2.5 L0 5 Z" fill="#b9cdd3"/></marker></defs>'+paths+'</svg>'+nodes+'</div></div></div>';
 if(mini)return graph;
 return '<div class="fcc-flow-direction">'+(readonly?'':root.NauvisRatioFlow?.flowDirectionMarkup(direction,'data-fcc-flow-direction')||'')+'</div>'+graph+(material.length?'<details class="fcc-flow-routes"><summary>Supply routes · '+material.length+' connections</summary><ul>'+routes+'</ul></details>':'')+'<small class="fcc-flow-caption">Tap a district to open its checklist. Dotted final links lead to the project milestone (not additional supply routes or objectives). Pinch to inspect the fitted map.</small>';
}
let flowFrame=0;const flowGeometry=new WeakMap(),layoutCache=new Map();
function drawFlows(){
 flowFrame=0;
 for(const graph of host.querySelectorAll('.fcc-flowchart')){
  const viewport=graph.closest('.fcc-flow-scroll'),space=graph.parentElement,svg=graph.querySelector('svg'),api=root.NauvisRatioFlow;if(!viewport?.clientWidth||!graph.getClientRects().length||!api)continue;
  const paths=[...svg.querySelectorAll('[data-fcc-from]')];
  let state=flowGeometry.get(graph);
  if(!state){
   const layers=JSON.parse(graph.dataset.fccFlowLayers),links=paths.map(path=>({from:+path.dataset.fccFrom,to:+path.dataset.fccTo,color:path.getAttribute('stroke'),opacity:path.getAttribute('stroke-opacity'),label:path.textContent,marker:path.getAttribute('marker-end'),milestone:path.dataset.fccMilestone==='true'}));
   const stage=new Map(layers.flatMap((layer,i)=>layer.map(key=>[key,i]))),columns=layers.map(layer=>layer.map(key=>({key})));
   const forward=links.every(l=>stage.get(l.from)<stage.get(l.to));
   const topology=JSON.stringify([layers,links.map(l=>[l.from,l.to,l.milestone])]);
   let layouts=layoutCache.get(topology);if(!layouts){layouts=forward?[api.routeLayout(columns,links,true,{network:true}),api.routeLayout(columns,links,false,{network:true})]:[districtFlowLayout(layers,links,true),districtFlowLayout(layers,links,false)];if(layoutCache.size>=12)layoutCache.delete(layoutCache.keys().next().value);layoutCache.set(topology,layouts)}
   state={layouts,links,metrics:null,prior:null,key:''};flowGeometry.set(graph,state)
  }
  state.metrics=api.flowViewportMetrics(viewport,root,state.metrics);
  const {width}=state.metrics,height=viewport.classList.contains('fcc-mini-flow-scroll')?78:state.metrics.height,choice=graph.dataset.fccFlowChoice,key=width+'|'+height+'|'+choice;
  if(state.key===key)continue;state.key=key;
  const layout=api.chooseFlowLayout(state.layouts,width,height,choice,state.prior);state.prior=layout.direction;
  graph.dataset.flowDirection=layout.direction;
  const status=viewport.previousElementSibling?.querySelector('[data-flow-direction-status]');if(status)status.textContent=choice==='auto'?'Auto · '+layout.direction:'';
  Object.assign(graph.style,{width:layout.width+'px',height:layout.height+'px',transform:'scale('+layout.scale+')'});
  Object.assign(space.style,{width:Math.ceil(layout.width*layout.scale)+'px',height:Math.ceil(layout.height*layout.scale)+'px'});
  for(const box of layout.boxes){const node=graph.querySelector('[data-fcc-flow-node="'+box.key+'"]');if(node)Object.assign(node.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'})}
  svg.setAttribute('viewBox','0 0 '+layout.width+' '+layout.height);svg.setAttribute('width',String(layout.width));svg.setAttribute('height',String(layout.height));
  const markerBase=svg.querySelector('defs marker')?.id?.replace(/-source-\d+$/,'')||'fcc-arrow-'+ ++flowSequence;
  const definitions='<defs>'+[...new Map(state.links.map(l=>[l.from,l])).values()].map(l=>'<marker id="'+markerBase+'-source-'+l.from+'" markerWidth="5.6" markerHeight="5.6" viewBox="0 0 5 5" refX="5" refY="2.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L5 2.5 L0 5Z" fill="'+l.color+'"/></marker>').join('')+'</defs>';
  const allPaths=layout.bundles.length?layout.bundles.flatMap(bundle=>bundle.paths.map(path=>({from:bundle.key,to:path.edge?.to,points:path.points}))):layout.routes.map(route=>({from:route.edge.from,to:route.edge.to,points:route.points}));
  const segments=allPaths.flatMap(path=>path.points.slice(1).map((pt,i)=>({key:path.from,a:path.points[i],b:pt})));
  const colors=new Map(state.links.map(l=>[l.from,l]));
  for(const path of paths){const entry=colors.get(+path.dataset.fccFrom);if(entry)entry.opacity=path.getAttribute('stroke-opacity')||entry.opacity;}
  svg.innerHTML=definitions+allPaths.map(path=>{
   const link=colors.get(path.from),d=api.roundedPath(path.points,16,segments.filter(x=>x.key!==path.from));
   const terminal=path.to!==undefined,edge=terminal?state.links.find(l=>l.from===path.from&&l.to===path.to):null,desc=edge?.label||'Shared supply route';
   return '<path class="ratio-link-underlay" d="'+d+'"/><path class="ratio-link normal" data-fcc-from="'+path.from+'"'+(terminal?' data-fcc-to="'+path.to+'" marker-end="url(#'+markerBase+'-source-'+path.from+')"':'')+(edge?.milestone?' stroke-dasharray="4 3" data-fcc-milestone="true"':'')+' stroke="'+link.color+'" style="stroke:'+link.color+';stroke-opacity:'+link.opacity+'" stroke-opacity="'+link.opacity+'" d="'+d+'" fill="none"><title>'+esc(desc||'Supply route')+'</title></path>';
  }).join('')+(layout.bundles||[]).flatMap(bundle=>[bundle.source,...bundle.junctions,...bundle.terminals.map(t=>t.point)].map(pt=>'<circle class="ratio-flow-port normal" cx="'+pt.x+'" cy="'+pt.y+'" r="2.5" fill="'+colors.get(bundle.key).color+'"/>')).join('');

 }
}
function scheduleFlow(){if(!flowFrame)flowFrame=root.requestAnimationFrame(drawFlows)}
root.addEventListener('resize',scheduleFlow,{passive:true});
root.visualViewport?.addEventListener('resize',scheduleFlow,{passive:true});
function notchesMarkup(target){
 const step=Math.max(1,Math.ceil(target/36)),marks=[0];for(let n=step;n<target;n+=step)marks.push(n);marks.push(target);
 return '<div class="fcc-slider-notches" aria-hidden="true">'+marks.map(n=>'<i style="left:'+n/target*100+'%"'+(n===0?' class="fcc-notch-zero"':'')+'></i>').join('')+'</div>'+(step>1?'<small class="fcc-notch-key">One unit per step · grouped marks</small>':'');
}
function taskMarkup(p,r,j,i,dc,readonly){
 return '<div class="fcc-task" style="--district:'+dc+'" data-fcc-done="'+(r.built===r.target)+'" data-fcc-row="'+j+'"><div class="fcc-task-top">'+icon(itemId(r.product),32)+'<div class="fcc-task-name"><b>'+esc(r.product)+'</b><small>'+icon(machineId(r.machine),16)+esc(r.machine)+'</small></div><strong data-fcc-count>'+r.built+'<span>/'+r.target+'</span></strong></div><div class="fcc-destinations">'+destinationMarkup(r.destination)+'</div>'+(r.instructions?'<div class="fcc-task-instructions"><b>Build / configure</b> '+esc(r.instructions)+'</div>':'')+'<div class="fcc-block-wrap">'+blocksMarkup(r.target,r.built)+'</div>'+
 (readonly?'':'<div class="fcc-task-controls"><div class="fcc-notched-slider"><input aria-label="'+esc(r.product)+' built" type="range" min="0" max="'+r.target+'" step="1" value="'+r.built+'" data-sound-value="'+r.built+'" data-fcc-slider="'+esc(p.id)+'" data-d="'+i+'" data-r="'+j+'">'+notchesMarkup(r.target)+'</div><label class="fcc-check"><input type="checkbox" aria-label="Complete '+esc(r.product)+'" data-fcc-check="'+esc(p.id)+'" data-d="'+i+'" data-r="'+j+'" '+(r.built===r.target?'checked':'')+'> Done</label></div><div class="fcc-exact-row"><label>Exact built <input type="number" inputmode="numeric" min="0" max="'+r.target+'" step="1" value="'+r.built+'" data-fcc-exact="'+esc(p.id)+'" data-d="'+i+'" data-r="'+j+'" aria-label="Exact built '+esc(r.product)+'"></label><span>'+r.target+' planned</span></div>')+'</div>';
}
function districtMarkup(p,i,readonly){
 const d=p.districts[i],t=progress(d.rows),[dc,di]=districtStyle(d.name,i);
 return '<section class="fcc-active-district" data-fcc-district="'+i+'" style="--district:'+dc+'"><div class="fcc-district-head"><div class="fcc-district-title">'+icon(di,29)+'<div><small>DISTRICT '+(i+1)+' / '+p.districts.length+'</small><h3>'+esc(d.name)+'</h3></div><strong data-fcc-district-pct>'+percent(t)+'%</strong></div>'+bar(t)+'<small data-fcc-district-count>'+t.done+'/'+t.total+' objectives · '+t.built+'/'+t.target+' recorded units</small></div>'+
 (readonly?'':'<div class="fcc-actions"><button data-fcc-complete="'+esc(p.id)+'" data-d="'+i+'">✓ Complete district</button></div>')+
 '<div class="fcc-task-grid">'+d.rows.map((r,j)=>taskMarkup(p,r,j,i,dc,readonly)).join('')+'</div></section>';
}
function planMarkup(p,readonly=false){
 const s=progress(all(p)),active=Math.min(p.districts.length-1,selected.get(p.id)??Math.max(0,p.districts.findIndex(d=>progress(d.rows).done!==d.rows.length)));
 const mode=readonly?'focus':getView(p.id),mapMode=readonly?'grid':getMap(p.id);
 const map=mapMode==='web'?flowMap(p,active,readonly):'<div class="fcc-command-map">'+p.districts.map((d,i)=>districtNode(p,d,i,active,readonly)).join('')+'</div>';
 const hero='<div class="fcc-planet-hero"><div class="fcc-orb" aria-hidden="true"></div><div class="fcc-planet-title"><small>FCC / '+esc(p.planet.toUpperCase())+' OPERATIONS</small><h3>'+esc(p.name)+'</h3><small data-fcc-project-count>'+s.done+' / '+s.total+' objectives complete</small></div><div class="fcc-ring" style="--pct:'+completion(s)+'%" role="img" aria-label="'+percent(s)+' percent complete"><b data-fcc-project-pct>'+percent(s)+'%</b><small>BUILT</small></div></div>';
 const miniEnabled=miniPreferences.get(p.id)!==false,miniButton=mapMode==='web'?'<button type="button" class="fcc-mini-toggle" data-fcc-mini-toggle="'+esc(p.id)+'" aria-pressed="'+miniEnabled+'" aria-label="Show compact flowchart while scrolling">Map '+(miniEnabled?'▾':'▸')+'</button>':'';
 const sticky=readonly?'':'<div class="fcc-project-sticky" data-fcc-pinned="false"><div class="fcc-project-sticky-card"><div class="fcc-sticky-title"><div><small>PROJECT TOTAL</small><b>'+esc(p.name)+'</b></div>'+miniButton+'<strong data-fcc-sticky-pct>'+percent(s)+'%</strong></div>'+bar(s)+(mapMode==='web'?'<div class="fcc-mini-map" hidden>'+flowMap(p,active,false,true)+'</div>':'')+'</div></div>';
 const switcher=readonly?'':'<div class="fcc-view-controls"><label class="fcc-map-slider"><span>Grid</span><input type="range" min="0" max="1" step="1" value="'+(mapMode==='web'?1:0)+'" data-fcc-map-slider="'+esc(p.id)+'" aria-label="District map view: Grid or Flowchart" aria-valuetext="'+(mapMode==='web'?'Flowchart':'Grid')+'"><span>Flowchart</span></label><div role="group" aria-label="Construction view"><button data-fcc-view="'+esc(p.id)+'" data-mode="focus" aria-pressed="'+(mode==='focus')+'">Focused</button><button data-fcc-view="'+esc(p.id)+'" data-mode="all" aria-pressed="'+(mode==='all')+'">All districts</button></div></div>';
 const toolbar=readonly?'':'<div class="fcc-actions fcc-plan-tools"><button data-fcc-edit="'+esc(p.id)+'">Edit / add rows</button><button data-fcc-export="'+esc(p.id)+'">Export JSON</button><button data-fcc-delete="'+esc(p.id)+'">Delete</button></div>';
 const indices=mode==='all'?p.districts.map((_,i)=>i):[active];
 return '<article class="fcc-plan" data-fcc-plan-id="'+esc(p.id)+'" data-fcc-world="'+planetClass(p)+'" data-fcc-readonly="'+readonly+'">'+hero+sticky+
 '<div class="fcc-map-heading"><b>DISTRICT COMMAND MAP</b><small>Each objective contributes equally; partial builds count.</small></div>'+switcher+map+busMarkup(p.bus)+indices.map(i=>districtMarkup(p,i,readonly)).join('')+toolbar+(p.notes?'<details><summary>Planning notes</summary><p class="small">'+esc(p.notes)+'</p></details>':'')+'</article>';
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
 set(el,'[data-fcc-project-pct]',percent(x)+'%');set(el,'[data-fcc-sticky-pct]',percent(x)+'%');set(el,'[data-fcc-project-count]',x.done+' / '+x.total+' objectives complete');
 const ring=el.querySelector('.fcc-ring');if(ring){ring.style.setProperty('--pct',completion(x)+'%');ring.setAttribute('aria-label',percent(x)+' percent complete')}
 fill(el,'.fcc-project-sticky .fcc-track span',x);
 for(const goal of el.querySelectorAll('[data-fcc-goal]')){const done=x.total>0&&x.done===x.total;goal.classList.toggle('is-complete',done);goal.dataset.fccGoalDone=String(done);goal.setAttribute('aria-label',p.name+' · '+percent(x)+' percent complete');set(goal,'[data-fcc-goal-pct]',percent(x)+'%');set(goal,'[data-fcc-goal-count]',done?'✓ PROJECT COMPLETE':x.done+'/'+x.total+' objectives');fill(goal,'.fcc-track span',x)}
 p.districts.forEach((district,i)=>{
  const t=progress(district.rows),nodes=el.querySelectorAll('.fcc-map-node[data-d="'+i+'"]'),section=el.querySelector('[data-fcc-district="'+i+'"]');
  for(const node of nodes){node.classList.toggle('is-complete',t.done===t.total);node.setAttribute('aria-label',district.name+' · '+percent(t)+'% complete');set(node,'[data-fcc-node-pct]',percent(t)+'%');set(node,'[data-fcc-node-count]',t.done+'/'+t.total+(node.classList.contains('fcc-flow-card')?'':' objectives'));fill(node,'.fcc-track span',t)}
  for(const link of el.querySelectorAll('[data-fcc-from="'+i+'"]')){link.setAttribute('stroke-opacity',String(.45+.55*t.fraction));link.style.strokeOpacity=String(.45+.55*t.fraction)}
  if(section){set(section,'[data-fcc-district-pct]',percent(t)+'%');set(section,'[data-fcc-district-count]',t.done+'/'+t.total+' objectives · '+t.built+'/'+t.target+' recorded units');fill(section,'.fcc-district-head .fcc-track span',t)}
 });
 if(d!==undefined&&r!==undefined){
  const row=p.districts[d]?.rows[r],task=el.querySelector('[data-fcc-district="'+d+'"] [data-fcc-row="'+r+'"]');if(!row||!task)return;
  task.querySelector('[data-fcc-count]').innerHTML=row.built+'<span>/'+row.target+'</span>';task.querySelector('.fcc-block-wrap').innerHTML=blocksMarkup(row.target,row.built);task.dataset.fccDone=String(row.built===row.target);
  const range=task.querySelector('[data-fcc-slider]'),exact=task.querySelector('[data-fcc-exact]'),check=task.querySelector('[data-fcc-check]');
  if(range&&Number(range.value)!==row.built)range.value=String(row.built);
  if(exact&&document.activeElement!==exact)exact.value=String(row.built);
  if(check)check.checked=row.built===row.target;
 }
}
function selectDistrict(id,index){
 selected.set(id,index);const y=root.scrollY;render();root.scrollTo?.({top:y,behavior:'instant'});
 const district=getPlanNode(id)?.querySelector('[data-fcc-district="'+index+'"]');
 district?.scrollIntoView({behavior:'instant',block:'start'});updateSticky();if(getPlanNode(id)?.dataset.fccMiniVisible==='true')district?.scrollIntoView({behavior:'instant',block:'start'});scheduleSticky();
}
function render(){
 const plans=read();
 host.innerHTML='<input data-fcc-file-input type="file" accept=".json,application/json" hidden><p data-fcc-status role="status" class="small"></p><div data-fcc-preview></div>'+plans.map(p=>planMarkup(p)).join('')+(plans.length?'':'<p class="small">No imported districts yet. Load the included Vulcanus plan, or paste a plan from ChatGPT.</p>');
 const pv=host.querySelector('[data-fcc-preview]');
 if(preview!==null)pv.innerHTML='<div class="fcc-editor"><h3>'+ (editing?'Edit district plan':'Import / create district plan')+'</h3><p class="small">Paste or edit FCC JSON. The preview is validated before saving. Import appends a plan, never replaces your factory or existing projects.</p><details class="fcc-json-source" open><summary>Plan source · edit JSON</summary><textarea data-fcc-json rows="9" spellcheck="false" aria-label="District plan JSON">'+esc(preview)+'</textarea></details><div class="fcc-actions"><button data-fcc-validate>Preview</button><button data-fcc-save disabled>Save to Construction</button><button data-fcc-cancel>Cancel</button></div><div data-fcc-preview-summary class="small" role="status"></div><div data-fcc-preview-visual></div></div>';
 refreshHub();
}
function open(input,id=null){
 editing=id;preview=typeof input==='string'?input:JSON.stringify(input,null,2);if(!id)selectChoice('districts');render();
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
 try{const t=e.target;if(t.matches('[data-fcc-map-slider]')){setMap(t.dataset.fccMapSlider,t.value==='1'?'web':'grid');const y=root.scrollY;render();root.scrollTo?.({top:y,behavior:'instant'});}
 else if(t.matches('[data-fcc-slider]'))update(t.dataset.fccSlider,+t.dataset.d,+t.dataset.r,+t.value);
 else if(t.matches('[data-fcc-exact]')){const p=read().find(p=>p.id===t.dataset.fccExact),row=p?.districts[+t.dataset.d]?.rows[+t.dataset.r];if(!row)return;try{if(t.value.trim()==='')throw Error('Enter a whole built count.');const n=integer(Number(t.value),0,row.target,'built count');update(p.id,+t.dataset.d,+t.dataset.r,n);}catch(err){t.value=String(row.built);msg(err.message);}}
 else if(t.matches('[data-fcc-check]')){const row=read().find(p=>p.id===t.dataset.fccCheck)?.districts[+t.dataset.d]?.rows[+t.dataset.r];if(row)update(t.dataset.fccCheck,+t.dataset.d,+t.dataset.r,t.checked?row.target:0);}
 else if(t.matches('[data-fcc-file-input]')&&t.files[0]){if(t.files[0].size>300000)throw Error('Plan file is too large.');open(await t.files[0].text());}
 }catch(err){msg(err.message);}
});
host.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 try{
 if(b.dataset.fccMiniToggle){const id=b.dataset.fccMiniToggle,value=miniPreferences.get(id)===false;miniPreferences.set(id,value);b.setAttribute('aria-pressed',String(value));b.textContent='Map '+(value?'▾':'▸');updateSticky();}
 else if(b.dataset.fccFlowDirection){const plan=b.closest('[data-fcc-plan-id]'),graph=plan?.querySelector('.fcc-flow-scroll:not(.fcc-mini-flow-scroll) .fcc-flowchart');if(graph){flowDirections.set(plan.dataset.fccPlanId,b.dataset.fccFlowDirection);graph.dataset.fccFlowChoice=b.dataset.fccFlowDirection;plan.querySelectorAll('[data-fcc-flow-direction]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));scheduleFlow()}}
 else if(b.dataset.fccSelect){selectDistrict(b.dataset.fccSelect,+b.dataset.d);}
 else if(b.dataset.fccMap||b.dataset.fccView){if(b.dataset.fccMap)setMap(b.dataset.fccMap,b.dataset.mode);if(b.dataset.fccView)views.set(b.dataset.fccView,b.dataset.mode);const y=root.scrollY;render();root.scrollTo?.({top:y,behavior:'instant'});}
 else if(b.hasAttribute('data-fcc-new'))open({...template,id:uid()});
 else if(b.hasAttribute('data-fcc-file'))host.querySelector('[data-fcc-file-input]').click();
 else if(b.hasAttribute('data-fcc-vulcanus'))open(bundled);
 else if(b.hasAttribute('data-fcc-cancel')){preview=null;editing=null;render();}
 else if(b.hasAttribute('data-fcc-validate')){const p=previewValid(),s=progress(all(p));host.querySelector('[data-fcc-preview-summary]').textContent=p.name+' · '+p.planet+' · '+p.districts.length+' districts · '+s.total+' objectives · '+s.done+' complete'+(p.bus?' · '+busWidth(p.bus)+'-tile bus':'');host.querySelector('[data-fcc-save]').disabled=false;host.querySelector('[data-fcc-preview-visual]').innerHTML=planMarkup(p,true);host.querySelector('.fcc-json-source').open=false;}
 else if(b.hasAttribute('data-fcc-save')){const p=previewValid(),plans=read();preview=null;selected.delete(p.id);const id=editing;editing=null;choice='district:'+p.id;commit(id?plans.map(x=>x.id===id?p:x):[...plans,p]);selectChoice(choice);msg('Saved '+p.name+'. No actual inventory was changed.');}
 else if(b.dataset.fccEdit){const p=read().find(p=>p.id===b.dataset.fccEdit);if(p)open(p,p.id);}
 else if(b.dataset.fccExport){const p=read().find(p=>p.id===b.dataset.fccExport);if(p)download(p);}
 else if(b.dataset.fccDelete){const p=read().find(p=>p.id===b.dataset.fccDelete);if(p&&confirm('Delete this district checklist? Existing factory inventory and projects are unaffected.'))commit(read().filter(x=>x.id!==p.id));}
 else if(b.dataset.fccComplete){const plans=read(),d=plans.find(p=>p.id===b.dataset.fccComplete)?.districts[+b.dataset.d];if(d){d.rows.forEach(r=>r.built=r.target);commit(plans);root.NauvisSensory?.semantic?.('phase');}}
 }catch(err){const el=host.querySelector('[data-fcc-preview-summary]');if(el)el.textContent=err.message;else msg(err.message);}
});
root.FCCPlans={refresh:render,fromResult(result,planet){const p=fromResult(result,planet);activateWorkspace('factory',true);open(p);}};
render();
})(typeof window==='undefined'?globalThis:window);
