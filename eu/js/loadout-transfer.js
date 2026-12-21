(()=>{'use strict';
const desktop=new URLSearchParams(location.search).get('host')==='companion'&&window.parent!==window;
let serial=0,checking=false,lastCheck=0,seenRequest='',sourceDialog=null;const replies=new Map();
window.addEventListener('message',event=>{if(event.source!==window.parent||event.data?.type!=='pixelb8-entropia-loadouts')return;const pending=replies.get(event.data.id);if(!pending)return;replies.delete(event.data.id);clearTimeout(pending.timer);pending.resolve(event.data.result);});
function call(value){return new Promise((resolve,reject)=>{const id='loadouts-'+Date.now()+'-'+(++serial),timer=setTimeout(()=>{replies.delete(id);reject(Error('Companion did not respond.'));},10000);replies.set(id,{resolve,timer});window.parent.postMessage({type:'pixelb8-entropia-host',operation:'loadouts',id,value},'*');});}
function dialog(title,text){const el=document.createElement('dialog');el.style.cssText='max-width:560px;width:calc(100vw - 48px);padding:22px;border:1px solid #406274;border-radius:12px;background:#0b1822;color:#e8fbff';const heading=document.createElement('h3');heading.textContent=title;const info=document.createElement('p');info.textContent=text;const status=document.createElement('p');status.setAttribute('role','status');const controls=document.createElement('div');controls.style.cssText='display:flex;gap:8px;flex-wrap:wrap';el.append(heading,info,controls,status);document.body.append(el);el.addEventListener('close',()=>el.remove(),{once:true});return {el,status,button(label,fn){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;b.onclick=fn;controls.append(b);return b;}};}
async function openImport(fileImport,importPayload,kind='loadouts'){
 const d=dialog('Import '+kind,'Choose a JSON export, or make a one-time copy from your connected website tab. Existing entries and history are kept.'+(kind==='waypoints'?' The website’s current category and status filters select which waypoints are shared.':''));let transfer=null,cancelled=false;
 d.el.addEventListener('close',()=>{cancelled=true;if(transfer)void call({operation:'cancel',id:transfer}).catch(()=>{});});
 d.button('Choose JSON file',()=>{d.el.close();fileImport();});
 const web=d.button('Fetch from website',async()=>{
  web.disabled=true;try{const request=await call({operation:'request',kind});if(!request?.ok)throw Error(request?.error||'Could not request web '+kind);transfer=request.id;if(cancelled){void call({operation:'cancel',id:transfer});return;}
   d.status.textContent='In your website tab, approve “Share '+kind+' with Companion”. Waiting up to 90 seconds…';
   while(!cancelled){await new Promise(resolve=>setTimeout(resolve,750));if(cancelled)return;const result=await call({operation:'status',id:transfer});if(!result?.ok)throw Error(result?.error||'Transfer failed');
    if(result.state==='ready'){transfer=null;const imported=importPayload(result.payload,{skipIdentical:true});d.status.textContent=`Imported ${imported.imported}; skipped ${imported.skipped} identical ${kind}. Nothing was overwritten.`;return;}
    if(result.state==='declined')throw Error('Sharing was declined in the website tab.');if(result.state==='expired')throw Error('Request expired. Open the updated website and try again.');
   }
  }catch(error){if(!cancelled){d.status.textContent=String(error?.message||error);web.disabled=false;}}
 });web.disabled=true;d.button('Close',()=>d.el.close());d.el.showModal();
 try{const result=await call({operation:'availability'});web.disabled=!result?.connected;d.status.textContent=result?.connected?'Website connected.':'Open the updated website with its Companion bridge connected to enable web import. JSON import is always available.';}catch(error){d.status.textContent=String(error?.message||error);}
}
async function check(base){
 if(desktop||checking||Date.now()-lastCheck<3000||!base||sourceDialog)return;checking=true;lastCheck=Date.now();
 try{const r=await fetch(base+'/loadouts/request',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)return;const data=await r.json(),request=data.request;if(!request||request.id===seenRequest)return;seenRequest=request.id;
  const kind=request.kind||'loadouts';if(!['loadouts','waypoints'].includes(kind))return;
  const api=kind==='waypoints'?window.EntropiaWaypoints:window.EntropiaLoadouts;
  const payload=api?.exportPayload?.();const count=payload?.[kind]?.length||0;
  const d=dialog('Share '+kind+' with Companion?',`Your Companion requested a one-time copy of this website’s ${count} ${kind==='waypoints'?'currently filtered waypoints':'saved loadouts'}. Only ${kind} will be sent to your local Companion profile; other history and credentials are excluded.`);sourceDialog=d.el;let answered=false;
  const send=async body=>{const response=await fetch(base+'/loadouts/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:request.id,...body}),signal:AbortSignal.timeout(10000)});const result=await response.json();if(!response.ok||!result.ok)throw Error(result.error||'Sharing failed');};
  const share=d.button('Share '+kind,async()=>{share.disabled=true;try{await send({payload});answered=true;d.el.close();window.showAppToast?.(kind+' sent to Companion.','success');}catch(error){d.status.textContent=String(error?.message||error);share.disabled=false;}});share.disabled=count===0;
  d.button('Not now',()=>d.el.close());d.el.addEventListener('close',()=>{sourceDialog=null;if(!answered)void send({decline:true}).catch(()=>{});});d.el.showModal();
 }catch{}finally{checking=false;}
}
window.EntropiaLoadoutTransfer={desktop,openImport,check};
})();
