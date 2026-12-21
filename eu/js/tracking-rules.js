(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EntropiaTrackingRules=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const normal=value=>String(value||'').replace(/\s+/g,' ').trim().toLowerCase();
function names(value){return [...new Set((Array.isArray(value)?value:String(value||'').split(/[\n,;]+/)).map(x=>String(x).replace(/\s+/g,' ').trim().slice(0,100)).filter(Boolean))].slice(0,50);}
function parseGlobal(line){
 const channel=/\[Globals\]\s*(.*)$/i.exec(String(line||''));if(!channel)return null;
 const body=channel[1].replace(/^\s*\[\s*\]\s*/, '').trim();
 const event=/^(.+?)\s+(?:(?:has\s+)?(?:killed|defeated)|received|found|discovered|was awarded|manufactured|crafted)\b/i.exec(body);
 const amount=/\b(\d[\d,]*(?:\.\d+)?)\s*PED\b/i.exec(body);if(!event||!amount)return null;
 const ped=Number(amount[1].replace(/,/g,''));if(!Number.isFinite(ped)||ped<=0)return null;
 const detail=body.slice(event[0].length),mob=/\b(?:killed|defeated)\s+(?:a\s+)?creature\s*\(([^)]+)\)/i.exec(body)||/\b(?:killed|defeated)\s+(?:a|an)\s+(.+?)\s+(?:with|worth|for)\b/i.exec(body);
 return {kind:/hall\s+of\s+fame|\bHoF\b/i.test(detail)?'hof':'global',avatarName:event[1].trim(),ped,mob:mob?mob[1].trim():''};
}
function normalizeAnnouncer(value={}){value=value&&typeof value==='object'?value:{};return {globals:value.globals!==false,hofs:value.hofs!==false,minPED:Math.max(0,Math.min(1e9,Number(value.minPED)||0)),allMobs:value.allMobs!==false,mobs:names(value.mobs),allPlayers:value.allPlayers!==false,players:names(value.players)};}
function matches(event,settings){
 if(!event)return false;const p=normalizeAnnouncer(settings);
 if(event.kind==='hof'?!p.hofs:!p.globals)return false;
 if(event.ped<p.minPED)return false;
 if(!p.allPlayers&&!p.players.some(n=>normal(n)===normal(event.avatarName)))return false;
 if(!p.allMobs&&!p.mobs.some(n=>normal(event.mob)===normal(n)||normal(event.mob).startsWith(normal(n)+' ')))return false;
 return true;
}
return {normal,names,parseGlobal,normalizeAnnouncer,matches};
});
