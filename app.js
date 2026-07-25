const colors={red:'#ee5c4d',orange:'#ec8b3c',yellow:'#efc94b',green:'#70b869',blue:'#5999d6',purple:'#9a74d4',pink:'#db79a6',grey:'#92958e'};
const defaultTypes={red:'Story',orange:'Script',yellow:'Essay',green:'Poem',blue:'Presentation',purple:'Skit',pink:'Art',grey:'Note'};
let folders=[{id:1,name:'Stories in progress',updated:'2 days ago'},{id:2,name:'For someday',updated:'Last week'}];
let ideas=[
 {id:1,title:'The city that forgets you',type:'Story',color:'red',updated:'12 min ago',folderId:1},
 {id:2,title:'Why we keep old receipts',type:'Essay',color:'yellow',updated:'Yesterday'},
 {id:3,title:'Small rituals',type:'Poem',color:'green',updated:'3 days ago'},
 {id:4,title:'A room made of weather',type:'Art',color:'pink',updated:'Last week',folderId:2}
];
let selectedColor='red',currentIdea=null,selectedItem=null,contextTarget=null,activeFolderId=null,pendingClearCanvas=false,zoom=1,cameraX=0,cameraY=0;
const $=s=>document.querySelector(s);
const library=$('#libraryView'),board=$('#boardView'),ideaGrid=$('#ideaGrid'),folderGrid=$('#folderGrid');

function render(){
 const activeFolder=folders.find(f=>f.id===activeFolderId);
 $('#libraryTitle').textContent=activeFolder?.name||'All ideas';$('#libraryBreadcrumb').textContent=activeFolder?`idea for ya / ${activeFolder.name}`:'idea for ya / Personal';
 $('#folderBack').classList.toggle('hidden',!activeFolder);$('#libraryIntro').classList.toggle('hidden',!!activeFolder);$('#foldersSection').classList.toggle('hidden',!!activeFolder);$('#ideasHeading').textContent=activeFolder?'Ideas in this folder':'Loose ideas';
 folderGrid.innerHTML=folders.map(f=>{const count=ideas.filter(i=>i.folderId===f.id).length;return `<article class="folder-card" data-id="${f.id}"><div class="folder-shape"></div><div class="folder-info"><h4>${escapeHtml(f.name)}</h4><p>${count} ${count===1?'idea':'ideas'} · Updated ${f.updated}</p></div><span class="folder-arrow">↗</span></article>`}).join('');
 const query=$('#searchInput').value.trim().toLowerCase();
 const shown=ideas.filter(i=>(activeFolder?i.folderId===activeFolder.id:!i.folderId)&&(i.title.toLowerCase().includes(query)||i.type.toLowerCase().includes(query)));
 ideaGrid.innerHTML=shown.map(i=>`<article class="idea-card" draggable="true" data-id="${i.id}" style="--card-color:${colors[i.color]}"><span class="idea-type">${escapeHtml(i.type)}</span><h4>${escapeHtml(i.title)}</h4><div class="idea-meta">Updated ${i.updated}<span>↗</span></div></article>`).join('');
 $('#folderCount').textContent=folders.length; $('#ideaCount').textContent=shown.length;
 document.querySelectorAll('.idea-card').forEach(card=>{
  card.addEventListener('click',()=>openBoard(+card.dataset.id));
  card.addEventListener('dragstart',e=>e.dataTransfer.setData('text/idea-id',card.dataset.id));
 });
 document.querySelectorAll('.folder-card').forEach(card=>{
  card.addEventListener('click',()=>{activeFolderId=+card.dataset.id;$('#searchInput').value='';render()});
  card.addEventListener('dragover',e=>{e.preventDefault();card.classList.add('drag-over')});
  card.addEventListener('dragleave',()=>card.classList.remove('drag-over'));
  card.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();card.classList.remove('drag-over');const id=+e.dataTransfer.getData('text/idea-id');const idea=ideas.find(i=>i.id===id);if(!idea)return;const f=folders.find(x=>x.id===+card.dataset.id);idea.folderId=f.id;render();toast(`Moved “${idea.title}” to ${f.name}`)});
 });
}
function escapeHtml(s){const d=document.createElement('div');d.textContent=s;return d.innerHTML}
function toast(message){const t=$('#toast');t.textContent=message;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200)}
function showIdeaModal(){selectedColor='red';$('#ideaName').value='';$('#typeName').value=defaultTypes.red;renderColors();$('#ideaDialog').showModal();setTimeout(()=>$('#ideaName').focus(),80)}
function renderColors(){
 $('#colorPicker').innerHTML=Object.entries(colors).map(([name,value])=>`<button type="button" class="color-choice ${name===selectedColor?'selected':''}" data-color="${name}" style="--swatch:${value}" aria-label="${name}"><span></span></button>`).join('');
 $('#selectedColorDot').style.background=colors[selectedColor];
 document.querySelectorAll('.color-choice').forEach(b=>b.onclick=()=>{selectedColor=b.dataset.color;$('#typeName').value=defaultTypes[selectedColor];renderColors()});
}
function showFolderModal(){$('#folderName').value='';$('#folderDialog').showModal();setTimeout(()=>$('#folderName').focus(),80)}
function canvasItems(){return [...document.querySelectorAll('#canvas .canvas-item')]}
function saveCanvas(){if(!currentIdea)return;currentIdea.camera={x:cameraX,y:cameraY};currentIdea.canvas=canvasItems().map(item=>({type:item.dataset.type,left:parseFloat(item.style.left)||0,top:parseFloat(item.style.top)||0,width:parseFloat(item.style.width)||item.offsetWidth,height:parseFloat(item.style.height)||item.offsetHeight,angle:Number(item.dataset.angle)||0,html:item.isContentEditable?item.innerHTML:'',src:item.dataset.src||''}))}
function clearCanvasItems(){canvasItems().forEach(item=>item.remove());selectItem(null)}
function loadCanvas(data=[]){clearCanvasItems();data.forEach(saved=>addCanvasItem(saved.type,saved.left,saved.top,{...saved,loading:true}));selectItem(null)}
function openBoard(id){
 if(currentIdea&&!board.classList.contains('hidden'))saveCanvas();
 currentIdea=ideas.find(i=>i.id===id)||{id:Date.now(),title:'Untitled idea',type:'Note',color:'grey'};
 cameraX=currentIdea.camera?.x||0;cameraY=currentIdea.camera?.y||0;updateCamera();loadCanvas(currentIdea.canvas||[]);$('#boardTitle').value=currentIdea.title;$('#boardDot').style.background=colors[currentIdea.color];library.classList.add('hidden');board.classList.remove('hidden');
}
function closeBoard(){if(currentIdea){saveCanvas();currentIdea.title=$('#boardTitle').value||'Untitled idea';render()}board.classList.add('hidden');library.classList.remove('hidden')}
function addCanvasItem(type,x,y,data={}){
 const item=document.createElement('div');item.className=`canvas-item ${type}`;item.dataset.type=type;item.style.left=`${x}px`;item.style.top=`${y}px`;
 const angle=data.angle||0;item.dataset.angle=angle;item.style.setProperty('--angle',`${angle}deg`);item.style.setProperty('--item-scale',zoom);if(data.width)item.style.width=`${data.width}px`;
 if(type==='note'){item.contentEditable='true';item.innerHTML=data.html??'Write something…'}else if(type==='box'||type==='circle'){item.contentEditable='true';item.innerHTML=data.html??'Add text'}
 if(type==='line'||type==='arrow'){item.classList.add('linear');item.innerHTML='<span class="endpoint start" aria-label="Resize from start"></span><span class="endpoint end" aria-label="Resize from end"></span>'}
 if(type==='photo'){item.dataset.src=data.src;item.style.height=`${data.height||190}px`;const img=document.createElement('img');img.alt='Canvas photo';img.draggable=false;const handle=document.createElement('span');handle.className='photo-resize';handle.setAttribute('aria-label','Resize photo');item.append(img,handle);let fallbackTried=false;img.addEventListener('error',()=>{if(!fallbackTried){fallbackTried=true;img.src=`https://wsrv.nl/?url=${encodeURIComponent(data.src)}&output=webp`;return}item.classList.add('load-failed');img.alt='Image unavailable';if(!data.loading)toast('This link points to a webpage or a protected image. Try copying the image address itself.')});img.addEventListener('load',()=>item.classList.remove('load-failed'));img.src=data.src}
 $('#canvasWorld').appendChild(item);selectItem(item);makeDraggable(item);if(item.classList.contains('linear'))makeLinearResizable(item);if(type==='photo')makePhotoResizable(item);if(item.isContentEditable&&!data.loading){item.focus();document.execCommand('selectAll',false,null)}
}
function selectItem(item){document.querySelectorAll('.canvas-item').forEach(i=>i.classList.remove('selected'));selectedItem=item;if(item)item.classList.add('selected');updateInspector()}
function updateInspector(){
 const inspector=$('#elementInspector'),isText=selectedItem?.isContentEditable;
 inspector.classList.toggle('hidden',!isText);$('#textControls').classList.toggle('hidden',!isText);
}
function makeDraggable(item){
 let active=false,ox=0,oy=0;
 item.addEventListener('pointerdown',e=>{if(e.target.classList.contains('endpoint')||e.target.classList.contains('photo-resize'))return;selectItem(item);if(e.detail===2&&item.isContentEditable)return;const r=$('#canvas').getBoundingClientRect();active=true;ox=e.clientX-r.left-cameraX-item.offsetLeft;oy=e.clientY-r.top-cameraY-item.offsetTop;item.setPointerCapture(e.pointerId)});
 item.addEventListener('pointermove',e=>{if(!active)return;const r=$('#canvas').getBoundingClientRect();item.style.left=`${e.clientX-r.left-cameraX-ox}px`;item.style.top=`${e.clientY-r.top-cameraY-oy}px`});
 item.addEventListener('pointerup',()=>active=false);
}
function makeLinearResizable(item){
 item.querySelectorAll('.endpoint').forEach(handle=>{
  let fixed=null;
  handle.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();selectItem(item);const left=parseFloat(item.style.left),top=parseFloat(item.style.top),length=item.offsetWidth*zoom,angle=(Number(item.dataset.angle)||0)*Math.PI/180;const start={x:left,y:top},end={x:left+Math.cos(angle)*length,y:top+Math.sin(angle)*length};fixed=handle.classList.contains('start')?end:start;handle.setPointerCapture(e.pointerId)});
  handle.addEventListener('pointermove',e=>{if(!fixed)return;const r=$('#canvas').getBoundingClientRect(),point={x:e.clientX-r.left-cameraX,y:e.clientY-r.top-cameraY};const start=handle.classList.contains('start')?point:fixed,end=handle.classList.contains('start')?fixed:point,dx=end.x-start.x,dy=end.y-start.y;item.style.left=`${start.x}px`;item.style.top=`${start.y}px`;item.style.width=`${Math.max(24,Math.hypot(dx,dy)/zoom)}px`;const angle=Math.atan2(dy,dx)*180/Math.PI;item.dataset.angle=angle;item.style.setProperty('--angle',`${angle}deg`)});
  handle.addEventListener('pointerup',()=>fixed=null);handle.addEventListener('pointercancel',()=>fixed=null);
 });
}
function makePhotoResizable(item){
 const handle=item.querySelector('.photo-resize');let start=null;
 handle.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();selectItem(item);start={x:e.clientX,width:item.offsetWidth,height:item.offsetHeight};handle.setPointerCapture(e.pointerId)});
 handle.addEventListener('pointermove',e=>{if(!start)return;const width=Math.max(80,start.width+(e.clientX-start.x)/zoom),ratio=start.height/start.width;item.style.width=`${width}px`;item.style.height=`${Math.max(55,width*ratio)}px`});
 handle.addEventListener('pointerup',()=>start=null);handle.addEventListener('pointercancel',()=>start=null);
}
function updateCamera(){const world=$('#canvasWorld');if(!world)return;world.style.transform=`translate(${cameraX}px,${cameraY}px)`;$('#canvas').style.backgroundPosition=`${cameraX}px ${cameraY}px`;$('#canvas').classList.add('panning');clearTimeout(window.panTimer);window.panTimer=setTimeout(()=>$('#canvas').classList.remove('panning'),180)}

$('#todayLabel').textContent=new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric'}).format(new Date()).toUpperCase();
$('#newIdeaBtn').onclick=$('#quickAdd').onclick=$('#startWriting').onclick=showIdeaModal;
$('#newFolderBtn').onclick=showFolderModal;$('#searchInput').oninput=render;$('#backBtn').onclick=closeBoard;$('#folderBack').onclick=()=>{activeFolderId=null;$('#searchInput').value='';render()};
$('#ideaForm').addEventListener('submit',e=>{e.preventDefault();const title=$('#ideaName').value.trim();if(!title)return;const idea={id:Date.now(),title,type:$('#typeName').value.trim()||defaultTypes[selectedColor],color:selectedColor,updated:'Just now',folderId:activeFolderId||undefined};ideas.unshift(idea);$('#ideaDialog').close();render();openBoard(idea.id)});
$('#folderForm').addEventListener('submit',e=>{e.preventDefault();const name=$('#folderName').value.trim();if(!name)return;folders.unshift({id:Date.now(),name,updated:'just now'});$('#folderDialog').close();render();toast('Folder created')});
document.addEventListener('contextmenu',e=>{if(library.classList.contains('hidden')||e.target.closest('input,button'))return;e.preventDefault();const card=e.target.closest('.idea-card,.folder-card');contextTarget=card?{kind:card.classList.contains('idea-card')?'idea':'folder',id:+card.dataset.id}:null;document.querySelectorAll('.create-action').forEach(b=>b.classList.toggle('hidden',!!contextTarget));document.querySelectorAll('.item-action').forEach(b=>b.classList.toggle('hidden',!contextTarget));const m=$('#contextMenu');m.style.left=`${Math.min(e.clientX,innerWidth-225)}px`;m.style.top=`${Math.min(e.clientY,innerHeight-(contextTarget?100:100))}px`;m.classList.remove('hidden')});
document.addEventListener('click',e=>{if(!e.target.closest('#contextMenu'))$('#contextMenu').classList.add('hidden')});
$('#contextMenu').onclick=e=>{const action=e.target.closest('button')?.dataset.action;if(!action)return;$('#contextMenu').classList.add('hidden');if(action==='idea')showIdeaModal();if(action==='folder')showFolderModal();if(action==='rename'&&contextTarget){const item=(contextTarget.kind==='idea'?ideas:folders).find(x=>x.id===contextTarget.id);if(!item)return;$('#renameEyebrow').textContent=`RENAME ${contextTarget.kind.toUpperCase()}`;$('#renameInput').value=contextTarget.kind==='idea'?item.title:item.name;$('#renameDialog').showModal();setTimeout(()=>{$('#renameInput').focus();$('#renameInput').select()},80)}if(action==='delete'&&contextTarget){const item=(contextTarget.kind==='idea'?ideas:folders).find(x=>x.id===contextTarget.id);if(!item)return;const name=contextTarget.kind==='idea'?item.title:item.name;$('#deleteMessage').textContent=`“${name}” will be permanently deleted.`;$('#deleteDialog').showModal()}};
$('#renameForm').addEventListener('submit',e=>{e.preventDefault();if(!contextTarget)return;const value=$('#renameInput').value.trim();if(!value)return;const item=(contextTarget.kind==='idea'?ideas:folders).find(x=>x.id===contextTarget.id);if(!item)return;if(contextTarget.kind==='idea')item.title=value;else item.name=value;$('#renameDialog').close();render();toast(`${contextTarget.kind==='idea'?'Idea':'Folder'} renamed`)});
$('#deleteForm').addEventListener('submit',e=>{e.preventDefault();if(pendingClearCanvas){clearCanvasItems();if(currentIdea)currentIdea.canvas=[];pendingClearCanvas=false;$('#deleteDialog').close();toast('Canvas cleared');return}if(!contextTarget)return;if(contextTarget.kind==='idea')ideas=ideas.filter(x=>x.id!==contextTarget.id);else{ideas.forEach(i=>{if(i.folderId===contextTarget.id)delete i.folderId});folders=folders.filter(x=>x.id!==contextTarget.id);if(activeFolderId===contextTarget.id)activeFolderId=null}$('#deleteDialog').close();render();toast(`${contextTarget.kind==='idea'?'Idea':'Folder'} deleted`);contextTarget=null});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#searchInput').focus()}if(e.key==='Delete'&&selectedItem&&!selectedItem.isContentEditable){selectedItem.remove();selectItem(null)}if(!document.querySelector('dialog[open]')&&e.key.toLowerCase()==='n'&&!library.classList.contains('hidden'))showIdeaModal();const editing=document.activeElement?.matches('input,textarea,[contenteditable="true"]');if(!board.classList.contains('hidden')&&!editing&&!document.querySelector('dialog[open]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const step=e.shiftKey?240:120;if(e.key==='ArrowLeft')cameraX+=step;if(e.key==='ArrowRight')cameraX-=step;if(e.key==='ArrowUp')cameraY+=step;if(e.key==='ArrowDown')cameraY-=step;updateCamera()}});
$('#boardTitle').oninput=()=>{$('.save-state').textContent='Saving…';clearTimeout(window.saveTimer);window.saveTimer=setTimeout(()=>$('.save-state').textContent='Saved',500)};
$('#addNoteBtn').onclick=()=>addCanvasItem('note',220+Math.random()*120,170+Math.random()*100);
$('#addPhoto').onclick=()=>{$('#photoUrl').value='';$('#photoDialog').showModal();setTimeout(()=>$('#photoUrl').focus(),80)};
$('#photoUrl').addEventListener('input',()=>$('#photoUrl').setCustomValidity(''));
$('#photoForm').addEventListener('submit',e=>{e.preventDefault();let url;try{url=new URL($('#photoUrl').value.trim());if(!['http:','https:'].includes(url.protocol))throw new Error();const nested=url.searchParams.get('imgurl')||url.searchParams.get('media');if(nested){const extracted=new URL(nested);if(['http:','https:'].includes(extracted.protocol))url=extracted}}catch{$('#photoUrl').setCustomValidity('Paste a valid http or https image link.');$('#photoUrl').reportValidity();return}$('#photoUrl').setCustomValidity('');$('#photoDialog').close();const r=$('#canvas').getBoundingClientRect();addCanvasItem('photo',r.width/2-cameraX-140,r.height/2-cameraY-95,{src:url.href})});
$('#canvas').addEventListener('dblclick',e=>{if(e.target===$('#canvas')||e.target===$('#canvasWorld')){const r=e.currentTarget.getBoundingClientRect();addCanvasItem('note',e.clientX-r.left-cameraX,e.clientY-r.top-cameraY)}});
document.querySelectorAll('[data-tool]').forEach(tool=>{tool.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/tool',tool.dataset.tool);e.dataTransfer.effectAllowed='copy';tool.classList.add('is-dragging');document.body.classList.add('dragging-tool')});tool.addEventListener('dragend',()=>{tool.classList.remove('is-dragging');document.body.classList.remove('dragging-tool');$('#canvas').classList.remove('accepting-drop')})});
$('#canvas').addEventListener('dragenter',e=>{if([...e.dataTransfer.types].includes('text/tool'))e.currentTarget.classList.add('accepting-drop')});
$('#canvas').addEventListener('dragleave',e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.classList.remove('accepting-drop')});
$('#canvas').addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'});$('#canvas').addEventListener('drop',e=>{e.preventDefault();e.currentTarget.classList.remove('accepting-drop');document.body.classList.remove('dragging-tool');const type=e.dataTransfer.getData('text/tool');if(type){const r=e.currentTarget.getBoundingClientRect();addCanvasItem(type,e.clientX-r.left-cameraX,e.clientY-r.top-cameraY)}});
$('#canvas').onclick=e=>{if(e.target===$('#canvas')||e.target===$('#canvasWorld'))selectItem(null)};$('#deleteSelected').onclick=()=>{if(selectedItem){selectedItem.remove();selectItem(null)}};
$('#clearCanvas').onclick=()=>{if(!canvasItems().length){toast('The canvas is already empty');return}pendingClearCanvas=true;contextTarget=null;$('#deleteMessage').textContent='Every text box, shape, line, and arrow on this canvas will be permanently deleted.';$('#deleteDialog').showModal()};
$('#deleteDialog').addEventListener('close',()=>{pendingClearCanvas=false});
function formatText(command,value=null){if(!selectedItem?.isContentEditable)return;selectedItem.focus();document.execCommand(command,false,value);$('#boldBtn').classList.toggle('active',document.queryCommandState('bold'));$('#underlineBtn').classList.toggle('active',document.queryCommandState('underline'))}
$('#boldBtn').onmousedown=e=>{e.preventDefault();formatText('bold')};$('#underlineBtn').onmousedown=e=>{e.preventDefault();formatText('underline')};
document.querySelectorAll('.text-color').forEach(button=>button.onmousedown=e=>{e.preventDefault();formatText('foreColor',button.dataset.textColor)});
$('#zoomIn').onclick=()=>setZoom(Math.min(1.4,zoom+.1));$('#zoomOut').onclick=()=>setZoom(Math.max(.6,zoom-.1));function setZoom(v){zoom=v;$('#zoomLabel').textContent=`${Math.round(v*100)}%`;document.querySelectorAll('.canvas-item').forEach(i=>i.style.setProperty('--item-scale',v))}
render();
