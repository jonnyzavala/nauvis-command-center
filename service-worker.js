/* NAUVIS Command Center offline shell. Does not cache private cloud API responses. */
const VERSION='nauvis-shell-v10142';
const RELEASE='1.1.42';
const STATIC=['./','./index.html','./release-updates.js','./startup-intro.js','./release.json','./sync/cloud-sync.js','./quick-add.js','./quick-add.css','./recipe-ratios.js','./space-age-recipes.js','./district-plans.js','./district-plans.css','./fcc-vulcanus-plan.json','./common-ratios.js','./common-ratios.css','./power-console.js','./power-console.css','./recipe-ratios.css','./ratio-flow.js','./ratio-flow.css','./projects.js','./project-export.js','./projects.css','./item-icons.js','./item-icons.css','./journal.js','./workspace-ui.js','./workspace-v025.css','./production-presets.js','./preset-v026.css','./inventory-v027.css','./factory-reset.js','./factory-onboarding.js','./factory-onboarding.css','./factory-milestones.js','./factory-milestones.css','./sensory-feedback.js','./sensory-feedback.css','./factory-coach.js','./factory-coach.css','./focus-mode.js','./focus-mode.css','./header-polish.css','./production-effects.js','./machine-upgrades.js','./advanced-v028.css','./logistics.js','./logistics.css'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(STATIC.map(path=>new Request(new URL(/\.(js|css)$/.test(path)?path+'?v='+RELEASE:path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nauvis-shell-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 const scope=new URL(self.registration.scope);
 if(!url.pathname.startsWith(scope.pathname))return;
 if(url.pathname===new URL('./release.json',scope).pathname){event.respondWith(fetch(req,{cache:'no-store'}));return;}
 if(req.mode==='navigate'){
  event.respondWith(fetch(req,{cache:'no-store'}).then(res=>{
   if(res.ok){const copy=res.clone();event.waitUntil(caches.open(VERSION).then(cache=>cache.put('./index.html',copy)));}
   return res;
  }).catch(()=>caches.match('./index.html').then(x=>x||Response.error())));
 }else{
  // Versioned assets are immutable within a release; never fall back to a different URL.
  if(url.searchParams.get('v')===RELEASE&&/\.(js|css)$/.test(url.pathname)){
   event.respondWith(caches.open(VERSION).then(async cache=>{const hit=await cache.match(req);if(hit)return hit;const res=await fetch(req,{cache:'no-store'});if(res.ok)await cache.put(req,res.clone());return res}));return;
  }
  event.respondWith(fetch(req,{cache:'no-store'}).then(res=>{
   if(res.ok){const copy=res.clone();event.waitUntil(caches.open(VERSION).then(cache=>cache.put(req,copy)));}
   return res;
  }).catch(()=>caches.match(req).then(hit=>hit||Response.error())));
 }
});
