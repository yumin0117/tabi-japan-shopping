const pages=location.origin==='https://yumin0117.github.io';
const roomKey=pages?'tabi-japan-shopping-room':'tabi-room';
const mappedRoomKey=roomKey+'-last-map';
const apiBase=pages?'https://tabi-yumin-japan.yuminkim9815.chatgpt.site':location.origin;


const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={token:'',projects:[],folders:[],items:[],uploads:[],project:null,folder:null,query:'',status:'all',type:'all',aiEnabled:false};
const cache=new Map();let refreshing=false,toastTimer,revision=-1;
const modal=$('#modal');

const folders=project=>state.folders.filter(f=>f.projectId===project);

function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),5000);}
async function api(path,{method='GET',data,blob=false}={}){const r=await fetch(apiBase+'/api'+path,{method,headers:{'Content-Type':'application/json','X-Tabi-Room':state.token},...(data?{body:JSON.stringify(data)}:{})});if(!r.ok){const d=await r.json();throw Object.assign(new Error(d.error),{status:r.status});}return blob?r.blob():r.json();}
function route(){const p=new URLSearchParams(location.hash.slice(1));state.project=p.get('project');state.folder=p.get('folder')||null;}
function navigate(project=null,folder=null){state.project=project;state.folder=folder;state.query='';$('#search').value='';state.type='all';const p=new URLSearchParams({room:state.token});if(project)p.set('project',project);if(folder)p.set('folder',folder);history.pushState(null,'','#'+p);render();window.scrollTo(0,0);}
async function refresh(){if(refreshing){await refreshing;return refresh();}refreshing=fetchState();return refreshing;}
async function fetchState(){try{const data=await api('/state');const changed=revision!==data.revision||state.aiEnabled!==data.aiEnabled;Object.assign(state,{notes:data.notes,schedule:data.schedule,projects:data.projects,folders:data.folders,items:data.items,uploads:data.uploads,aiEnabled:data.aiEnabled});revision=data.revision;
 if(data.schedule?.text && readTrip(data.schedule.text).days.some(day=>day[2].length)){
  localStorage.setItem(mappedRoomKey,state.token);
 }
 $('#connection').textContent='온라인 저장';if(changed){
 render();
 if(modal.open)document.querySelectorAll('[data-note]').forEach(el=>{
  el.textContent=state.notes?.[el.dataset.note]?.text||'메모 남기기';
 });
}}catch(e){$('#connection').textContent='연결 확인 중';if(revision<0)toast(e.message);}finally{refreshing=false;}}
function render(){
 const project=state.projects.find(p=>p.id===state.project);$('#home').hidden=!!project;$('#workspace').hidden=!project;
 $('#projects').innerHTML=state.projects.map((p,index)=>{const items=state.items.filter(i=>i.projectId===p.id);return `<div class="project-entry"><button class="project-card" data-project="${p.id}"><span class="project-icon c${index%4}">▱</span><strong>${esc(p.name)}</strong><span>${items.length}개 제품 · ${items.filter(i=>i.bought).length}개 구매</span><span class="project-arrow">↗</span></button><button class="rename-project" data-action="project-edit" data-id="${p.id}" aria-label="${esc(p.name)} 이름 변경">이름 변경</button></div>`;}).join('');
 if(!project)return;
 $('#project-name').textContent=project.name;const all=state.items.filter(i=>i.projectId===project.id);
 const custom=folders(project.id);
 const active=custom.find(f=>f.id===state.folder);
 const bought=state.folder==='bought';
 if(!active&&!bought)state.folder=null;
 const groups=new Map([['',[]],['bought',[]],...custom.map(f=>[f.id,[]])]);
 for(const item of all){
  const key=item.bought?'bought':(item.folderId||'');
  (groups.get(key)||groups.get('')).push(item);
 }
 const tabs=[{id:'',name:'구매 예정'},{id:'bought',name:'구매완료'},...custom]
  .map(f=>({...f,count:groups.get(f.id).length}));
 $('#folders').innerHTML=tabs.map(f=>`<button class="folder ${(state.folder||'')===f.id?'selected':''}" data-folder="${esc(f.id)}" aria-pressed="${(state.folder||'')===f.id}"><span>${f.id==='bought'?'✓':'▱'}</span><strong>${esc(f.name)}</strong><small>${f.count}</small></button>`).join('')+
  '<button class="folder new-folder" data-action="folder-new">＋ 폴더 추가</button>';
 $('#folder-name').textContent=active?.name||(bought?'구매완료':'구매 예정');
 $('#folder-tools').hidden=!active;
 const visible=groups.get(state.folder||'').filter(i=>(i.note||'').toLowerCase().includes(state.query.toLowerCase()));
 $('#products').innerHTML=visible.map(i=>`<article class="product-card ${i.bought?'bought':''}" data-id="${i.id}"><button class="check ${i.bought?'checked':''}" data-action="check" aria-label="${esc(i.note||'사진')} 구매 체크" aria-pressed="${i.bought}">✓</button><button class="product-photo" data-action="detail" aria-label="${esc(i.note||'사진')} 상세"><img ${i.catalogImage?`src="${esc(new URL(i.catalogImage,apiBase).href)}"`:`data-image="${i.imageId}" ${cache.has(i.imageId)?`src="${cache.get(i.imageId)}"`:''}`} alt="${esc(i.note||'사진')}"></button><div class="product-info"><button class="note" data-action="detail">${esc(i.note||'＋ 메모')}</button></div></article>`).join('');
 $('#empty').hidden=visible.length>0;$('#empty p').textContent=state.query?'검색 결과가 없어요.':bought?'구매완료한 사진이 없어요.':'사진을 추가해 보세요.';
 $('#empty button').hidden=Boolean(bought||state.query);loadImages();
}

async function imageURL(id){if(!cache.has(id))cache.set(id,URL.createObjectURL(await api(`/images/${id}`,{blob:true})));return cache.get(id);}
async function loadImages(){for(const element of document.querySelectorAll('img[data-image]')){try{element.src=await imageURL(element.dataset.image);}catch{}}}
function heading(title){return `<div class="modal-heading"><h2>${title}</h2><button data-action="close" aria-label="닫기">×</button></div>`;}
function open(html){$('#modal-content').innerHTML=html;if(!modal.open)modal.showModal();}
function close(){
 if(modal.open && $('#memo-form'))return $('#cancel-note').click();
 modal.close();
}
modal.addEventListener('cancel',event=>{
 if($('#memo-form')){
  event.preventDefault();
  close();
 }
});
function error(e){const el=$('#form-error');if(el)el.textContent=e.message;else toast(e.message);}
function nameForm(kind,edit=false,projectId=state.project){const project=state.projects.find(p=>p.id===projectId),folder=state.folders.find(f=>f.id===state.folder),target=kind==='project'?project:folder;open(`${heading(`${kind==='project'?'공간':'폴더'} ${edit?'이름 변경':'만들기'}`)}<form id="name-form"><label>이름<input name="name" required maxlength="40" placeholder="${kind==='project'?'예: 유민의 공간':'예: 돈키호테'}" value="${esc(edit?target.name:'')}"></label><p id="form-error" role="alert"></p><button class="primary" type="submit">${edit?'저장':'만들기'}</button></form>`);if(edit)$('#name-form input').select();$('#name-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const data={name:new FormData(e.currentTarget).get('name'),projectId};const result=await api(`/${kind}s${edit?'/'+target.id:''}`,{method:edit?'PATCH':'POST',data});await refresh();close();if(!edit)navigate(kind==='project'?result.id:projectId,kind==='folder'?result.id:null);}catch(e){error(e);}finally{b.disabled=false;}};}
function showDetail(id){const i=state.items.find(i=>i.id===id);if(!i)return;open(`${heading('사진 메모')}<img class="detail-image" ${i.catalogImage?`src="${esc(new URL(i.catalogImage,apiBase).href)}"`:`data-image="${i.imageId}"`} alt="${esc(i.nameKo)}"><form id="detail-form"><label>${i.bought?'체크 해제 시 돌아갈 폴더':'폴더'}<select name="folderId"><option value="">구매 예정</option>${folders(i.projectId).map(f=>`<option value="${esc(f.id)}" ${i.folderId===f.id?'selected':''}>${esc(f.name)}</option>`).join('')}</select></label><label>메모<textarea name="note" maxlength="2000" placeholder="가격, 매장, 수량 등을 적어 보세요.">${esc(i.note)}</textarea></label><p id="form-error" role="alert"></p><div class="actions"><button type="button" class="danger" data-action="delete" data-id="${id}">삭제</button><button class="primary" type="submit">완료</button></div></form>`);loadImages();$('#detail-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await api(`/items/${id}`,{method:'PATCH',data:{...Object.fromEntries(new FormData(e.currentTarget)),version:i.version}});await refresh();close();}catch(e){error(e);}finally{b.disabled=false;}};}
function readFile(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('사진을 읽지 못했어요.'));r.readAsDataURL(blob);});}

async function upload(files){const projectId=state.project,folderId=folders(projectId).find(f=>f.id===state.folder)?.id||null;if(!projectId)return;for(const file of files){try{if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('JPG, PNG, WEBP 사진을 올려 주세요.');if(file.size>8*1024*1024)throw new Error('사진 한 장은 8MB 이하로 올려 주세요.');$('#connection').textContent='사진 저장 중';const saved=await api('/photos',{method:'POST',data:{image:await readFile(file),projectId,folderId}});await refresh();
 if(state.project===projectId&&!modal.open&&(state.folder==='bought'||state.folder===folderId)){
   if(state.folder==='bought'||state.query)navigate(projectId,folderId);
   if(files.length===1)showDetail(saved.id);
 }}catch(e){toast(e.message);}}$('#file-input').value='';}
function readTrip(text){
 try{
  const v=JSON.parse(text);
  if(v.tabi===1&&v.days.length===4&&v.days.every(d=>Array.isArray(d)&&Array.isArray(d[2])&&d[2].every(Array.isArray)))return v;
 }catch{}
 return {tabi:1,trip:'여행 일정표',legacy:text,days:Array.from({length:4},()=>['','',[]])};
}
const landmarks={
 '도쿄역':[35.68124,139.76712],'긴자':[35.6717,139.765],'도쿄타워':[35.65858,139.74543],
 '도쿄 디즈니씨':[35.6267,139.888],'시부야':[35.6595,139.7005],'신주쿠':[35.6896,139.7006],
 '아사쿠사':[35.712,139.7964],'아키하바라':[35.69835,139.7731]
};
let routeMap;
function clearMap(){routeMap?.remove();routeMap=null;}
modal.addEventListener('close',clearMap);
function drawRoute(points,shopping=false){
 if(!points.length||!window.L)return;
 const map=routeMap=L.map('route-map',{scrollWheelZoom:false,attributionControl:false});
 L.control.attribution({prefix:false}).addTo(map);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:19
 }).addTo(map);
 const coords=points.map(p=>p.coord);
 if(points.length>1){
  L.polyline(coords,{color:'#b64b30',weight:4,dashArray:'7 7'}).addTo(map);
  map.fitBounds(shopping?points.filter(p=>p.shop).map(p=>p.coord):coords,{padding:[32,32],maxZoom:16});
 }else map.setView(coords[0],15);
 const locations=new Map();
 points.forEach(({coord,label},i)=>{
  const key=coord.join(',');
  if(!locations.has(key))locations.set(key,{coord,visits:[]});
  locations.get(key).visits.push({number:i+1,label});
 });
 for(const {coord,visits} of locations.values()){
  const repeated=visits.length>1;
  const title=repeated?visits.map(v=>v.number+'번 '+v.label).join(' / '):visits[0].label;
  const numbers=visits.map(v=>v.number).join(' · ');
  const icon=L.divIcon({html:numbers,className:repeated?'route-pin repeat-pin':'route-pin',iconSize:[repeated?24*visits.length+8:28,28]});
  const marker=L.marker(coord,{title,icon,zIndexOffset:repeated?500:0}).addTo(map);
  marker.bindTooltip(esc(title),{permanent:points.length<=3,direction:coord[1]>map.getCenter().lng?'left':'right',offset:[4,0]});
 }
}
function mapPreview(){
  open(`${heading('도쿄 지도 미리보기')}
   <div id="route-map" aria-label="도쿄 미리보기 지도"></div>
   <form id="join-trip">
    <label>공유받은 여행 일정 열기
     <input type="url" required autocomplete="off" placeholder="전체 공유 링크 붙여넣기">
    </label>
    <p id="form-error" role="alert"></p>
    <button class="primary">여행 지도 열기</button>
   </form>`);
  drawRoute(['긴자','도쿄타워','시부야'].map(label=>({label,coord:landmarks[label]})));
  $('#join-trip').onsubmit=e=>{
    e.preventDefault();
    try{
      const url=new URL(e.currentTarget.querySelector('input').value.trim());
      const key=new URLSearchParams(url.hash.slice(1)).get('room');
      if(![apiBase,'https://yumin0117.github.io'].includes(url.origin)||!key||!/^[a-f0-9]{64}$/.test(key))throw Error();
      location.replace(location.pathname+'?view=map#room='+key);
      if(key===state.token)location.reload();
    }catch{error(new Error('공유 버튼으로 복사한 전체 링크를 입력해 주세요.'))}
  };
}
function showSchedule(index=0){
 clearMap();
 const trip=readTrip(state.schedule?.text||''), [date,title,events]=trip.days[index];
 const previous=localStorage.getItem(mappedRoomKey);
 const canReturn=previous!==state.token && /^[a-f0-9]{64}$/.test(previous||'');
 const empty=!trip.days.some(day=>day[2].length);
 if(empty && !canReturn && !Object.keys(state.notes||{}).length && !trip.legacy)return mapPreview();
 const points=[];
 const memo=(key,label)=>{
  const note=state.notes?.[key]?.text;
  return `<button class="memo" data-note="${key}" aria-label="${esc(label)} 메모">${note?esc(note):'메모 남기기'}</button>`;
 };
 const list=events.map(([time,place,info={}],j)=>{
  const label=String(place).replace(/ 도착$/,'');
  const coord=info.coord||(Object.hasOwn(landmarks,label)?landmarks[label]:null);
  if(coord)points.push({coord,label,shop:info.shop});
  return `<li><span>${esc(time||'시간 미정')}</span><strong>${coord?`<b>${points.length}</b>`:''}${esc(place)}${info.detail?`<small class="tip">${esc(info.detail)}</small>`:''}${info.query?`<a class="locate" rel="noopener noreferrer" target="_blank" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(info.query)}">지도에서 보기</a>`:''}${memo(index+'-'+(info.id??j),place)}</strong></li>`;
 }).join('');
 open(`${heading(esc(trip.trip))}
 ${empty?`<div class="map-help"><p>이 공간에는 아직 지도 일정이 없어요. 기존 여행의 전체 공유 링크를 열어 주세요.</p>${canReturn?'<button id="last-map" class="primary">최근 지도 일정 열기</button>':''}</div>`:''}
 <nav class="days"  aria-label="여행 날짜">${trip.days.map(([day],i)=>`<button aria-pressed="${index===i}" data-day="${i}">${i+1}일차<small>${esc(day)}</small></button>`).join('')}</nav>
 <section class="day-plan"><h3>${esc(title||'일정 준비 중')}${events.some(([time])=>time==='후보')?'<em>미정</em>':''}</h3>
 ${points.length?`<div id="route-map" aria-label="방문 장소 지도"></div>`:''}
 <div class="daily"><b>${index+1}일차 메모</b>${memo(String(index),(index+1)+'일차')}</div>
 <ol>${list}</ol>
 </section>`);
 if($('#last-map'))$('#last-map').onclick=()=>{
  location.hash=new URLSearchParams({room:previous,view:'map'}).toString();
 };
 modal.scrollTop=0;
 document.querySelectorAll('[data-day]').forEach(btn=>btn.onclick=()=>showSchedule(Number(btn.dataset.day)));
 document.querySelectorAll('[data-note]').forEach(btn=>btn.onclick=()=>editMemo(index,btn.dataset.note,btn.getAttribute('aria-label'),modal.scrollTop));
 const shops=points.filter(p=>p.shop);
 drawRoute(points,shops.length>1);
 if(shops.length>1&&routeMap){
  const control=document.createElement('button');
  control.className='quiet';
  let zoomed=true;
  control.textContent='전체 동선 보기';
  control.onclick=()=>{
   zoomed=!zoomed;
   routeMap.fitBounds((zoomed?shops:points).map(p=>p.coord),{padding:[32,32],maxZoom:16});
   control.textContent=zoomed?'전체 동선 보기':'쇼핑 동선 보기';
  };
  $('#route-map').after(control);
 }
}
function editMemo(index,key,label,scroll){
 clearMap();
 const saved=state.notes?.[key]||{version:0,text:''};
 open(`${heading(esc(label))}<form id="memo-form"><textarea aria-label="메모" maxlength="1000" rows="5" placeholder="기억할 내용을 적어 주세요.">${esc(saved.text)}</textarea><p id="form-error" role="alert"></p><div class="actions"><button type="button" id="cancel-note">취소</button><button class="primary">저장</button></div></form>`);
 const back=()=>{
  showSchedule(index);
  document.querySelector('[data-note="'+key+'"]')?.focus({preventScroll:true});
  modal.scrollTop=scroll;
 };
 $('#cancel-note').onclick=back;
 $('#memo-form textarea').focus();
 $('#memo-form').onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,btn=e.submitter;
  btn.disabled=true;
  try{
   const note=await api('/trip-notes/'+key,{method:'PATCH',data:{text:form.querySelector('textarea').value,version:saved.version}});
   (state.notes??={})[key]=note;
   if(form.isConnected&&modal.open)back();
  }catch(err){error(err);btn.disabled=false;}
 };
}
function share(){const url=`https://yumin0117.github.io/tabi-japan-shopping/?view=map#room=${state.token}`;open(`${heading('공간 공유')}<p>이 전체 링크를 친구에게 보내세요. 두 사람 모두 같은 폴더와 사진, 메모, 일정을 보고 수정할 수 있어요.</p><textarea id="share-url" aria-label="공유 링크" readonly>${esc(url)}</textarea><p class="muted">링크를 가진 누구나 수정하거나 삭제할 수 있으니 공개하지 마세요.</p><div class="actions"><button class="quiet" data-action="copy-url">링크 복사</button><button class="primary" data-action="copy">링크 공유</button></div>`);}
document.addEventListener('click',async e=>{const p=e.target.closest('[data-project]');if(p){navigate(p.dataset.project);return;}const f=e.target.closest('[data-folder]');if(f){navigate(state.project,f.dataset.folder||null);return;}const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const id=b.dataset.id||b.closest('[data-id]')?.dataset.id;try{switch(b.dataset.action){
 case'home':navigate();break;case'close':close();break;case'project-new':nameForm('project');break;case'project-edit':nameForm('project',true,id);break;case'folder-new':nameForm('folder');break;case'folder-edit':nameForm('folder',true);break;
 case'schedule':showSchedule();break; case'upload':$('#file-input').click();break;case'share':share();break;case'copy-url':{const field=$('#share-url');try{await navigator.clipboard.writeText(field.value);b.textContent='복사 완료';}catch{field.select();b.textContent='선택한 링크를 복사해 주세요';}break;}case'copy':{const url=$('#share-url').value;if(navigator.share){try{await navigator.share({title:'tabi · 여행 공간',url});}catch(e){if(e.name!=='AbortError')throw e;}}else{await navigator.clipboard.writeText(url);toast('링크를 복사했어요.');}break;}
 case'detail':showDetail(id);break;case'check':{const i=state.items.find(i=>i.id===id);b.disabled=true;await api(`/items/${id}`,{method:'PATCH',data:{version:i.version,bought:!i.bought}});await refresh();break;}
 case'folder-delete':if(!state.folder)break;open(`${heading('폴더 삭제')}<p>폴더만 삭제할까요? 사진과 메모는 구매 상태에 따라 구매 예정 또는 구매완료에 남아요.</p><div class="actions"><button data-action="close">취소</button><button class="danger" data-action="folder-delete-confirm" data-id="${esc(state.folder)}">폴더 삭제</button></div>`);break;
 case'folder-delete-confirm':await api(`/folders/${id}`,{method:'DELETE'});state.folder=null;close();await refresh();navigate(state.project);break;
 case'delete':case'upload-delete':open(`${heading('사진 삭제')}<p>이 사진과 기록을 삭제할까요?</p><div class="actions"><button data-action="close">취소</button><button class="danger" data-action="delete-confirm" data-kind="${b.dataset.action==='delete'?'items':'uploads'}" data-id="${id}">삭제</button></div>`);break;
 case'delete-confirm':await api(`/${b.dataset.kind}/${id}`,{method:'DELETE'});close();await refresh();break;

 }}catch(e){error(e);b.disabled=false;if(e.status===409)await refresh();}});
$('#file-input').onchange=e=>upload([...e.target.files]);$('#search').oninput=e=>{state.query=e.target.value;render();};
document.addEventListener('paste',e=>{if(!modal.open&&state.project&&e.clipboardData?.files.length){e.preventDefault();upload([...e.clipboardData.files]);}});document.addEventListener('dragover',e=>{if(state.project&&!modal.open)e.preventDefault();});document.addEventListener('drop',e=>{if(state.project&&!modal.open){e.preventDefault();upload([...e.dataTransfer.files]);}});
window.addEventListener('popstate',()=>{route();render();});window.addEventListener('hashchange',()=>{const token=new URLSearchParams(location.hash.slice(1)).get('room');if(token&&token!==state.token)location.reload();else{route();render();}});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!document.hidden)refresh();},5000);
try{
 const p=new URLSearchParams(location.hash.slice(1));
 const mapEntry=new URLSearchParams(location.search).get('view')==='map'||p.get('view')==='map'||(!p.has('room')&&!p.has('project'));
 const recent=mapEntry?localStorage.getItem(mappedRoomKey):null;
 const token=p.get('room')||recent||localStorage.getItem(roomKey);
 state.token=token&&/^[a-f0-9]{64}$/.test(token)?token:(await api('/rooms',{method:'POST',data:{}})).token;
 localStorage.setItem(roomKey,state.token);
 p.set('room',state.token);
 p.delete('view');
 history.replaceState(null,'',location.pathname+'#'+p);
 route();
 await refresh();
 if(mapEntry && revision>=0)showSchedule();
}catch(e){toast(e.message);$('#connection').textContent='연결 실패';}
