const pages=location.origin==='https://yumin0117.github.io';
const roomKey=pages?'tabi-japan-shopping-room':'tabi-room';
const apiBase=pages?'https://tabi-yumin-japan.yuminkim9815.chatgpt.site':location.origin;


const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={token:'',projects:[],folders:[],items:[],uploads:[],project:null,folder:null,query:'',status:'all',type:'all',aiEnabled:false};
const cache=new Map();let refreshing=false,toastTimer,revision=-1;
const modal=$('#modal');

const folders=project=>state.folders.filter(f=>f.projectId===project);

function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),5000);}
async function api(path,{method='GET',data,blob=false}={}){const r=await fetch(apiBase+'/api'+path,{method,headers:{'Content-Type':'application/json','X-Tabi-Room':state.token},...(data?{body:JSON.stringify(data)}:{})});if(!r.ok){const d=await r.json();throw Object.assign(new Error(d.error),{status:r.status});}return blob?r.blob():r.json();}
function route(){const p=new URLSearchParams(location.hash.slice(1));state.project=p.get('project');state.folder=p.get('folder')==='bought'?'bought':null;}
function navigate(project=null,folder=null){state.project=project;state.folder=folder;state.query='';$('#search').value='';state.type='all';const p=new URLSearchParams({room:state.token});if(project)p.set('project',project);if(folder)p.set('folder',folder);history.pushState(null,'','#'+p);render();window.scrollTo(0,0);}
async function refresh(){if(refreshing){await refreshing;return refresh();}refreshing=fetchState();return refreshing;}
async function fetchState(){try{const data=await api('/state');const changed=revision!==data.revision||state.aiEnabled!==data.aiEnabled;Object.assign(state,{schedule:data.schedule,projects:data.projects,folders:data.folders,items:data.items,uploads:data.uploads,aiEnabled:data.aiEnabled});revision=data.revision;$('#connection').textContent='온라인 저장';if(changed)render();}catch(e){$('#connection').textContent='연결 확인 중';if(revision<0)toast(e.message);}finally{refreshing=false;}}
function render(){
 const project=state.projects.find(p=>p.id===state.project);$('#home').hidden=!!project;$('#workspace').hidden=!project;
 $('#projects').innerHTML=state.projects.map((p,index)=>{const items=state.items.filter(i=>i.projectId===p.id);return `<div class="project-entry"><button class="project-card" data-project="${p.id}"><span class="project-icon c${index%4}">▱</span><strong>${esc(p.name)}</strong><span>${items.length}개 제품 · ${items.filter(i=>i.bought).length}개 구매</span><span class="project-arrow">↗</span></button><button class="rename-project" data-action="project-edit" data-id="${p.id}" aria-label="${esc(p.name)} 이름 변경">이름 변경</button></div>`;}).join('');
 if(!project)return;
 $('#project-name').textContent=project.name;const all=state.items.filter(i=>i.projectId===project.id);
 $('#folders').innerHTML=[{id:'',name:'구매 예정',count:all.filter(i=>!i.bought).length},{id:'bought',name:'구매완료',count:all.filter(i=>i.bought).length}].map(f=>`<button class="folder ${state.folder===f.id||!state.folder&&!f.id?'selected':''}" data-folder="${f.id}" aria-pressed="${state.folder===f.id||!state.folder&&!f.id}"><span>${f.id?'✓':'▱'}</span><strong>${f.name}</strong><small>${f.count}</small></button>`).join('');
 $('#folder-name').textContent=state.folder==='bought'?'구매완료':'구매 예정';
 const visible=all.filter(i=>Boolean(i.bought)===(state.folder==='bought')&&(i.note||'').toLowerCase().includes(state.query.toLowerCase()));
 $('#products').innerHTML=visible.map(i=>`<article class="product-card ${i.bought?'bought':''}" data-id="${i.id}"><button class="check ${i.bought?'checked':''}" data-action="check" aria-label="${esc(i.note||'사진')} 구매 체크" aria-pressed="${i.bought}">✓</button><button class="product-photo" data-action="detail" aria-label="${esc(i.note||'사진')} 상세"><img ${i.catalogImage?`src="${esc(new URL(i.catalogImage,apiBase).href)}"`:`data-image="${i.imageId}" ${cache.has(i.imageId)?`src="${cache.get(i.imageId)}"`:''}`} alt="${esc(i.note||'사진')}"></button><div class="product-info"><button class="note" data-action="detail">${esc(i.note||'＋ 메모')}</button></div></article>`).join('');
 $('#empty').hidden=visible.length>0;$('#empty p').textContent=state.query?'검색 결과가 없어요.':state.folder?'구매완료한 사진이 없어요.':'사진을 추가해 보세요.';
 $('#empty button').hidden=Boolean(state.folder||state.query);loadImages();
}

async function imageURL(id){if(!cache.has(id))cache.set(id,URL.createObjectURL(await api(`/images/${id}`,{blob:true})));return cache.get(id);}
async function loadImages(){for(const element of document.querySelectorAll('img[data-image]')){try{element.src=await imageURL(element.dataset.image);}catch{}}}
function heading(title){return `<div class="modal-heading"><h2>${title}</h2><button data-action="close" aria-label="닫기">×</button></div>`;}
function open(html){$('#modal-content').innerHTML=html;if(!modal.open)modal.showModal();}
function close(){modal.close();}
function error(e){const el=$('#form-error');if(el)el.textContent=e.message;else toast(e.message);}
function nameForm(kind,edit=false,projectId=state.project){const project=state.projects.find(p=>p.id===projectId),folder=state.folders.find(f=>f.id===state.folder),target=kind==='project'?project:folder;open(`${heading(`${kind==='project'?'공간':'폴더'} ${edit?'이름 변경':'만들기'}`)}<form id="name-form"><label>이름<input name="name" required maxlength="40" placeholder="${kind==='project'?'예: 유민의 공간':'예: 돈키호테'}" value="${esc(edit?target.name:'')}"></label><p id="form-error" role="alert"></p><button class="primary" type="submit">${edit?'저장':'만들기'}</button></form>`);if(edit)$('#name-form input').select();$('#name-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const data={name:new FormData(e.currentTarget).get('name'),projectId};const result=await api(`/${kind}s${edit?'/'+target.id:''}`,{method:edit?'PATCH':'POST',data});await refresh();close();if(!edit)navigate(kind==='project'?result.id:state.project,kind==='folder'?result.id:null);}catch(e){error(e);}finally{b.disabled=false;}};}
function showDetail(id){const i=state.items.find(i=>i.id===id);if(!i)return;open(`${heading('사진 메모')}<img class="detail-image" ${i.catalogImage?`src="${esc(new URL(i.catalogImage,apiBase).href)}"`:`data-image="${i.imageId}"`} alt="${esc(i.nameKo)}"><form id="detail-form"><label>메모<textarea name="note" maxlength="2000" placeholder="가격, 매장, 수량 등을 적어 보세요.">${esc(i.note)}</textarea></label><p id="form-error" role="alert"></p><div class="actions"><button type="button" class="danger" data-action="delete" data-id="${id}">삭제</button><button class="primary" type="submit">완료</button></div></form>`);loadImages();$('#detail-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await api(`/items/${id}`,{method:'PATCH',data:{...Object.fromEntries(new FormData(e.currentTarget)),version:i.version}});await refresh();close();}catch(e){error(e);}finally{b.disabled=false;}};}
function readFile(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('사진을 읽지 못했어요.'));r.readAsDataURL(blob);});}

async function upload(files){const projectId=state.project,folderId=null;if(!projectId)return;for(const file of files){try{if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('JPG, PNG, WEBP 사진을 올려 주세요.');if(file.size>8*1024*1024)throw new Error('사진 한 장은 8MB 이하로 올려 주세요.');$('#connection').textContent='사진 저장 중';const saved=await api('/photos',{method:'POST',data:{image:await readFile(file),projectId,folderId}});await refresh();
 if(state.project===projectId&&!modal.open){
   if(state.folder||state.query)navigate(projectId);
   if(files.length===1)showDetail(saved.id);
 }}catch(e){toast(e.message);}}$('#file-input').value='';}
function readTrip(text){
 try{
  const v=JSON.parse(text);
  if(v.tabi===1&&v.days.length===4&&v.days.every(d=>Array.isArray(d)&&Array.isArray(d[2])&&d[2].every(Array.isArray)))return v;
 }catch{}
 return {tabi:1,trip:'여행 일정표',legacy:text,days:Array.from({length:4},()=>['','',[]])};
}
function showSchedule(index=0){
 const saved=state.schedule||{version:0,text:''};
 const trip=readTrip(saved.text), [date,title,events]=trip.days[index];
 const tentative=events.some(([time])=>time==='후보');
 open(`${heading(esc(trip.trip))}
 <nav class="days" aria-label="여행 날짜">${trip.days.map(([day],i)=>`<button aria-pressed="${index===i}" data-day="${i}">${i+1}일차<small>${esc(day)}</small></button>`).join('')}</nav>
 <section class="day-plan"><h3>${esc(title||'일정을 정해 보세요')}${tentative?'<em>미정</em>':''}</h3>
 <ol>${events.map(([time,place])=>`<li><span>${esc(time||'시간 미정')}</span><strong>${esc(place)}</strong></li>`).join('')}</ol>
 <button class="primary" id="edit-plan">${index+1}일차 일정 ${events.length?'편집':'추가'}</button>
 ${trip.legacy?`<details><summary>이전 메모</summary><p>${esc(trip.legacy)}</p></details>`:''}</section>`);
 modal.scrollTop=0;
 document.querySelectorAll('[data-day]').forEach(btn=>btn.onclick=()=>showSchedule(Number(btn.dataset.day)));
 $('#edit-plan').onclick=()=>{
  const row=([time='',place=''])=>`<div class="stop"><input aria-label="시간" placeholder="시간 미정" maxlength="15" value="${esc(time)}"><input aria-label="장소 또는 일정" required placeholder="장소 또는 일정" maxlength="160" value="${esc(place)}"><button type="button" aria-label="항목 삭제">×</button></div>`;
  open(`${heading((index+1)+'일차 편집')}<form id="day-edit">
  <label>날짜<input name="day" maxlength="12" value="${esc(date)}" placeholder="월/일"></label>
  <label>주요 코스<input name="route" maxlength="80" value="${esc(title)}"></label>
  <div id="stops">${(events.length?events:[[]]).map(row).join('')}</div>
  <button type="button" class="quiet" id="append-stop">＋ 일정 추가</button>
  <p role="alert" id="form-error"></p><div class="actions"><button type="button" id="back-day">취소</button><button class="primary">저장</button></div></form>`);
  $('#stops').onclick=e=>{if(e.target.matches('button'))e.target.parentElement.remove()};
  $('#append-stop').onclick=()=>{$('#stops').insertAdjacentHTML('beforeend',row([]));$('#stops .stop:last-child input').focus()};
  $('#back-day').onclick=()=>showSchedule(index);
  $('#day-edit').onsubmit=async e=>{
   e.preventDefault();
   const form=e.currentTarget,button=e.submitter;
   const rows=Array.from(form.querySelectorAll('.stop'),el=>Array.from(el.querySelectorAll('input'),input=>input.value.trim()));
   if(rows.some(r=>!r[1]))return error(new Error('장소 또는 일정을 입력해 주세요.'));
   trip.days[index]=[form.elements.day.value.trim(),form.elements.route.value.trim(),rows];
   button.disabled=true;
   try{
    state.schedule=await api('/schedule',{method:'PATCH',data:{text:JSON.stringify(trip),version:saved.version}});
    if(form.isConnected&&modal.open)showSchedule(index);
   }catch(err){error(err);button.disabled=false;}
  };
 };
}
function share(){const url=`https://yumin0117.github.io/tabi-japan-shopping/#room=${state.token}`;open(`${heading('공간 공유')}<p>이 링크로 들어오면 같은 공간 목록이 열립니다. 각자 이름의 공간에서 제품을 추가하고 구매한 사진을 체크하세요.</p><textarea id="share-url" aria-label="공유 링크" readonly>${esc(url)}</textarea><p class="muted">비밀번호 없이 링크를 가진 사람이 공간을 보고 수정할 수 있어요.</p><button class="primary" data-action="copy">링크 공유</button>`);}
document.addEventListener('click',async e=>{const p=e.target.closest('[data-project]');if(p){navigate(p.dataset.project);return;}const f=e.target.closest('[data-folder]');if(f){navigate(state.project,f.dataset.folder||null);return;}const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const id=b.dataset.id||b.closest('[data-id]')?.dataset.id;try{switch(b.dataset.action){
 case'home':navigate();break;case'close':close();break;case'project-new':nameForm('project');break;case'project-edit':nameForm('project',true,id);break;case'folder-new':nameForm('folder');break;case'folder-edit':nameForm('folder',true);break;
 case'schedule':showSchedule();break; case'upload':$('#file-input').click();break;case'share':share();break;case'copy':{const url=$('#share-url').value;if(navigator.share){try{await navigator.share({title:'tabi · 여행 공간',url});}catch(e){if(e.name!=='AbortError')throw e;}}else{await navigator.clipboard.writeText(url);toast('링크를 복사했어요.');}break;}
 case'detail':showDetail(id);break;case'check':{const i=state.items.find(i=>i.id===id);b.disabled=true;await api(`/items/${id}`,{method:'PATCH',data:{version:i.version,bought:!i.bought}});await refresh();break;}
 case'folder-delete':open(`${heading('폴더 삭제')}<p>제품은 이 공간의 ‘폴더 없음’으로 옮겨집니다.</p><div class="actions"><button data-action="close">취소</button><button class="danger" data-action="folder-delete-confirm">폴더 삭제</button></div>`);break;
 case'folder-delete-confirm':await api(`/folders/${state.folder}`,{method:'DELETE'});state.folder=null;close();await refresh();navigate(state.project);break;
 case'delete':case'upload-delete':open(`${heading('사진 삭제')}<p>이 사진과 기록을 삭제할까요?</p><div class="actions"><button data-action="close">취소</button><button class="danger" data-action="delete-confirm" data-kind="${b.dataset.action==='delete'?'items':'uploads'}" data-id="${id}">삭제</button></div>`);break;
 case'delete-confirm':await api(`/${b.dataset.kind}/${id}`,{method:'DELETE'});close();await refresh();break;

 }}catch(e){error(e);b.disabled=false;if(e.status===409)await refresh();}});
$('#file-input').onchange=e=>upload([...e.target.files]);$('#search').oninput=e=>{state.query=e.target.value;render();};
document.addEventListener('paste',e=>{if(!modal.open&&state.project&&e.clipboardData?.files.length){e.preventDefault();upload([...e.clipboardData.files]);}});document.addEventListener('dragover',e=>{if(state.project&&!modal.open)e.preventDefault();});document.addEventListener('drop',e=>{if(state.project&&!modal.open){e.preventDefault();upload([...e.dataTransfer.files]);}});
window.addEventListener('popstate',()=>{route();render();});window.addEventListener('hashchange',()=>{const token=new URLSearchParams(location.hash.slice(1)).get('room');if(token&&token!==state.token)location.reload();else{route();render();}});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!document.hidden)refresh();},5000);
try{const p=new URLSearchParams(location.hash.slice(1)),token=p.get('room')||localStorage.getItem(roomKey);state.token=token&&/^[a-f0-9]{64}$/.test(token)?token:(await api('/rooms',{method:'POST',data:{}})).token;localStorage.setItem(roomKey,state.token);p.set('room',state.token);history.replaceState(null,'','#'+p);route();await refresh();}catch(e){toast(e.message);$('#connection').textContent='연결 실패';}