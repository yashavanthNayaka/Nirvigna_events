/* Yashavanth Official × Nirvigna Events — admin panel (loaded only after the five-tap login).
   Edits a draft of site.json in the browser, then publishes it to your GitHub repository
   (one commit = backup of the old data + new photos + new site.json). Nothing else stores your data. */
(function(){
'use strict';
const K=window.NVK,$=id=>document.getElementById(id),esc=K.esc;
const VAULT='nvAdminVault',MAX_BACKUPS=40,MAX_TOTAL_MB=150;
const S={unlocked:false,token:null,repo:null,draft:null,baseText:'',baseRevision:'',tab:'services',dirty:false,pending:new Map(),form:null,gcat:'all',busy:false,log:[],liveState:null,backups:null};
const te=new TextEncoder(),td=new TextDecoder();
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
const clone=o=>JSON.parse(JSON.stringify(o));
const b64=u8=>{let s='';const n=0x8000;for(let i=0;i<u8.length;i+=n)s+=String.fromCharCode.apply(null,u8.subarray(i,i+n));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const blobB64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=()=>rej(r.error);r.readAsDataURL(blob)});

/* ================= secure token vault (AES-GCM, key from your passcode) ================= */
async function deriveKey(pass,salt){const km=await crypto.subtle.importKey('raw',te.encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function vaultSave(token,repo,pass){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await deriveKey(pass,salt),te.encode(token));localStorage.setItem(VAULT,JSON.stringify({v:1,salt:b64(salt),iv:b64(iv),ct:b64(new Uint8Array(ct)),repo}))}
const vaultGet=()=>{try{return JSON.parse(localStorage.getItem(VAULT)||'null')}catch(e){return null}};
async function vaultOpen(pass){const v=vaultGet();if(!v)throw new Error('No saved connection');const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(v.iv)},await deriveKey(pass,unb64(v.salt)),unb64(v.ct));return{token:td.decode(pt),repo:v.repo}}
function failState(){try{return JSON.parse(localStorage.getItem('nvAdminFail')||'{"n":0,"t":0}')}catch(e){return{n:0,t:0}}}
function lockedFor(){const f=failState();if(f.n<3)return 0;const wait=Math.min(300,Math.pow(2,f.n-2)*5)*1000;return Math.max(0,f.t+wait-Date.now())}
async function api(path,opt={}){
 const r=await fetch('https://api.github.com'+path,{method:opt.method||'GET',headers:Object.assign({'Authorization':'Bearer '+S.token,'Accept':opt.accept||'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},opt.body?{'Content-Type':'application/json'}:{}),body:opt.body?JSON.stringify(opt.body):undefined,cache:'no-store'});
 if(!r.ok){let m='';try{m=(await r.json()).message}catch(e){}const err=new Error('GitHub '+r.status+(m?': '+m:''));err.status=r.status;throw err}
 if(r.status===204)return null;return opt.text?r.text():r.json()}
const R=()=>`/repos/${S.repo.owner}/${S.repo.name}`;
async function readFile(path,ref){try{return await api(`${R()}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref)}`,{accept:'application/vnd.github.raw+json',text:true})}catch(e){if(e.status===404)return null;throw e}}
async function listBackups(ref){try{const l=await api(`${R()}/contents/backups?ref=${encodeURIComponent(ref)}`);return l.filter(x=>x.type==='file'&&/^site-.*\.json$/.test(x.name)).map(x=>x.name).sort()}catch(e){if(e.status===404)return[];throw e}}
function guessRepo(){const h=location.hostname;if(h.endsWith('.github.io')){const o=h.split('.')[0],p=location.pathname.split('/').filter(Boolean)[0];return{owner:o,name:p&&!/\.html?$/.test(p)?p:h,branch:'main'}}return{owner:'',name:'',branch:'main'}}
/* ================= data helpers ================= */
function fullNormalize(d){d=d&&typeof d==='object'?d:{};d.meta=d.meta||{};d.services=Array.isArray(d.services)?d.services:[];d.services.forEach(s=>{s.photos=Array.isArray(s.photos)?s.photos:[];s.videos=Array.isArray(s.videos)?s.videos:[]});d.settings=d.settings||{};d.texts=d.texts||{};d.social=Array.isArray(d.social)?d.social:[];d.layout=(d.layout&&Array.isArray(d.layout.hidden))?d.layout:{hidden:[]};d.booked=Array.isArray(d.booked)?d.booked:[];return d}
function touch(){S.dirty=true;K.setSite(S.draft);refreshBar()}
function refreshBar(){const d=$('admDirty');if(d)d.innerHTML=S.dirty?'<span class="adm-dirty">● Unpublished changes</span>':'<span class="adm-help">✓ No unpublished changes</span>';const f=$('admFab');if(f)f.classList.toggle('show',S.dirty&&!$('adminModal').classList.contains('open'));const pb=$('admPublishBtn');if(pb)pb.disabled=!S.dirty||S.busy}
window.addEventListener('beforeunload',e=>{if(S.dirty){e.preventDefault();e.returnValue=''}});
function referenced(d){return new Set((JSON.stringify(d).match(/uploads\/[^"\\]+/g)||[]))}
async function compress(file,edge){
 const bmp=await createImageBitmap(file,{imageOrientation:'from-image'});const s=Math.min(1,edge/Math.max(bmp.width,bmp.height));
 const c=document.createElement('canvas');c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
 return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('Could not process this image')),'image/jpeg',.82))}
function newPath(folder,ext){const d=new Date(),p=n=>String(n).padStart(2,'0');return `uploads/${folder}/${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${uid()}.${ext}`}
function toast(text,kind){const h=$('admMsg');if(!h)return;h.innerHTML=text?`<div class="adm-msg ${kind||''}">${text}</div>`:'';if(text&&h.scrollIntoView)h.scrollIntoView({block:'nearest'})}
const MAX_PHOTOS=6;
/* ================= services ================= */
function svcSummary(s){const p=Number(s.price)||0;return (s.hidden?'🙈 Hidden · ':'')+(s.delivery?'Quick booking · ':(p>0?K.money(p)+'/day · ':'Price to be confirmed · '))+(s.photos.length||0)+' photo(s)'+(s.videos.length?' · '+s.videos.length+' video link(s)':'')}
function renderServices(){
 $('admBody').innerHTML=`<div class="adm-card"><h3>🛎️ Services, prices & photos</h3><p class="adm-help">Change a price, description, photos or video links. Original services can be hidden; services you add yourself can also be deleted.</p>
 <div class="adm-list">${S.draft.services.map((s,i)=>`<div class="adm-row"><div><b>${esc(s.icon||'')} ${esc(s.name)}</b><small>${esc(svcSummary(s))}</small></div><div class="acts"><button class="adm-btn" data-ed="${i}">Edit</button></div></div>`).join('')||'<p class="adm-help">No services yet.</p>'}</div>
 <button class="adm-btn primary" id="addSvc">＋ Add a new service</button></div><div id="formHost"></div>`;
 $('admBody').onclick=e=>{const b=e.target.closest('[data-ed]');if(b)openForm(+b.dataset.ed);else if(e.target.id==='addSvc')openForm(-1)}}
function openForm(i){
 const isNew=i<0,s=isNew?{key:'',name:'',icon:'✨',desc:'',price:0,note:'',photos:[],videos:[],hidden:false,builtin:false,delivery:false}:clone(S.draft.services[i]);
 S.form={i,isNew,s};
 $('formHost').innerHTML=`<div class="adm-card" id="theForm"><h3>${isNew?'＋ New service':'✏️ Edit — '+esc(s.name)}</h3>
 <div class="form-row"><div class="field"><label for="f_name">Service name *</label><input id="f_name" value="${esc(s.name)}" ${isNew?'':'readonly'}>${isNew?'':'<small class="adm-help">The name cannot be changed after the service is created (delete and add again if needed).</small>'}</div><div class="field"><label for="f_icon">Icon (one emoji)</label><input id="f_icon" value="${esc(s.icon||'')}" maxlength="4"></div></div>
 <div class="field"><label for="f_desc">Short description</label><textarea id="f_desc">${esc(s.desc||'')}</textarea></div>
 ${s.delivery?'':`<div class="field"><label for="f_price">Price per day (₹) — 0 means “Price to be confirmed”</label><input id="f_price" type="number" min="0" step="1" inputmode="numeric" value="${esc(s.price)}"></div>`}
 <div class="field"><label for="f_note">Price note (optional, shown under the price)</label><input id="f_note" value="${esc(s.note||'')}" placeholder="e.g. Final travel charges to be confirmed"></div>
 <div class="field"><label>Photos of your work (up to ${MAX_PHOTOS})</label><div id="chips" class="adm-chips"></div><input id="f_files" type="file" accept="image/*" multiple></div>
 <div class="field"><label for="f_vid">YouTube video links (one per line)</label><textarea id="f_vid" placeholder="https://www.youtube.com/watch?v=…">${esc((s.videos||[]).join('\n'))}</textarea></div>
 <label class="chk"><input type="checkbox" id="f_hide" ${s.hidden?'checked':''}> <span>Hide this service from the website</span></label>
 <div class="adm-inline" style="margin-top:12px"><button class="adm-btn primary" id="saveBtn">Save</button><button class="adm-btn" id="cancelBtn">Cancel</button>${(!isNew&&!s.builtin)?'<button class="adm-btn danger" id="delBtn">Delete service</button>':''}</div></div>`;
 renderChips();
 $('f_files').onchange=async e=>{const files=[...e.target.files];e.target.value='';for(const f of files){if(S.form.s.photos.length>=MAX_PHOTOS){toast('Maximum '+MAX_PHOTOS+' photos per service.','err');break}
   if(!f.type.startsWith('image/')){toast(esc(f.name)+': only photos are allowed here. For videos paste a YouTube link.','err');continue}
   try{const blob=await compress(f,1400),path=newPath('services','jpg');S.pending.set(path,{blob});K.previews[path]=URL.createObjectURL(blob);S.form.s.photos.push(path)}catch(er){toast(esc(er.message),'err')}}renderChips()};
 $('cancelBtn').onclick=()=>{S.form=null;$('formHost').innerHTML=''};
 $('saveBtn').onclick=saveForm;const d=$('delBtn');if(d)d.onclick=()=>{if(!confirm('Delete “'+s.name+'”? This cannot be undone (but a backup is kept when you publish).'))return;S.draft.services.splice(i,1);S.form=null;touch();renderServices();toast('Deleted. Press <b>Publish</b> to apply.','ok')};
 $('theForm').scrollIntoView({block:'start'})}
function renderChips(){const h=$('chips');if(!h||!S.form)return;h.innerHTML=S.form.s.photos.map((p,n)=>`<div class="adm-chip"><div class="th"><img src="${esc(K.src(p))}" alt=""></div><button type="button" data-rm="${n}" aria-label="Remove">×</button></div>`).join('')||'<span class="adm-help">No photos yet.</span>';h.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{S.form.s.photos.splice(+b.dataset.rm,1);renderChips()})}
function saveForm(){
 const f=S.form,s=f.s;s.name=$('f_name').value.trim();s.icon=$('f_icon').value.trim()||'✨';s.desc=$('f_desc').value.trim();s.note=$('f_note').value.trim();
 if(!s.delivery)s.price=Math.max(0,Math.round(Number($('f_price').value)||0));
 s.hidden=$('f_hide').checked;
 const raw=$('f_vid').value.split('\n').map(x=>x.trim()).filter(Boolean);const bad=raw.find(u=>!K.ytId(u));if(bad)return toast('This is not a YouTube link: <code>'+esc(bad)+'</code>','err');s.videos=raw;
 if(!s.name)return toast('Enter the service name.','err');
 if(f.isNew){if(S.draft.services.some(x=>x.name.toLowerCase()===s.name.toLowerCase()))return toast('A service with this name already exists.','err');s.key=s.name;S.draft.services.push(s)}else S.draft.services[f.i]=s;
 S.form=null;touch();renderServices();toast('Saved in the editor. Press <b>Publish</b> to put it on the live website.','ok')}
/* ================= home texts & social links ================= */
const SOC_TYPES=[['instagram','Instagram'],['youtube','YouTube'],['facebook','Facebook'],['whatsapp','WhatsApp'],['other','Other']];
function renderHome(){
 const t=S.draft.texts,l=S.draft.social;
 $('admBody').innerHTML=`<div class="adm-card"><h3>✍️ Home & bottom texts</h3>
 <div class="field"><label>Banner main line</label><input data-tx="bannerMain" value="${esc(t.bannerMain||'')}"></div>
 <div class="field"><label>Banner small line</label><input data-tx="bannerSub" value="${esc(t.bannerSub||'')}"></div>
 <div class="field"><label>Thank-you line (bottom)</label><input data-tx="thanks" value="${esc(t.thanks||'')}"></div>
 <div class="field"><label>Follow caption (bottom)</label><input data-tx="caption" value="${esc(t.caption||'')}"></div></div>
 <div class="adm-card"><h3>🔗 Social media links (YouTube, Instagram…)</h3><p class="adm-help">These links appear on the home page, in “Follow & Connect” and at the bottom. A link must start with https://</p>
 ${l.map((x,i)=>`<div class="adm-row" style="display:block"><div class="form-row"><div class="field"><label>Platform</label><select data-sl="${i}:type">${SOC_TYPES.map(o=>`<option value="${o[0]}" ${x.type===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div><div class="field"><label>Name shown</label><input data-sl="${i}:name" value="${esc(x.name||'')}"></div></div><div class="form-row"><div class="field"><label>Handle (e.g. @name)</label><input data-sl="${i}:handle" value="${esc(x.handle||'')}"></div><div class="field"><label>Link (https://…)</label><input data-sl="${i}:url" value="${esc(x.url||'')}" autocapitalize="off"></div></div><div class="acts"><button class="adm-btn" data-sm="${i}:-1">↑</button><button class="adm-btn" data-sm="${i}:1">↓</button><button class="adm-btn danger" data-sd="${i}">Delete</button></div></div>`).join('')}
 <div class="adm-inline" style="margin-top:12px"><button class="adm-btn primary" id="sl_add">➕ Add social link</button></div><div id="slMsg"></div></div>`;
 const b=$('admBody');
 b.oninput=e=>{const d=e.target.dataset||{};if(d.tx){S.draft.texts[d.tx]=e.target.value;touch()}else if(d.sl){const[i,k]=d.sl.split(':');S.draft.social[+i][k]=e.target.value.trim();$('slMsg').innerHTML=S.draft.social.some(x=>x.url&&!K.httpsUrl(x.url))?'<div class="adm-msg warn">A link must start with https:// — others will not be shown.</div>':'';touch()}};
 b.onchange=e=>{if(e.target.dataset&&e.target.dataset.sl&&e.target.tagName==='SELECT'){const[i,k]=e.target.dataset.sl.split(':');S.draft.social[+i][k]=e.target.value;touch()}};
 b.onclick=e=>{const m=e.target.closest('[data-sm]'),d=e.target.closest('[data-sd]');
  if(m){const[i,s]=m.dataset.sm.split(':').map(Number),j=i+s;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];touch();renderHome()}
  else if(d){l.splice(+d.dataset.sd,1);touch();renderHome()}
  else if(e.target.id==='sl_add'){l.push({type:'youtube',name:'YouTube',handle:'',url:'https://'});touch();renderHome()}}}
/* ================= layout ================= */
function renderLayout(){
 const hid=new Set(S.draft.layout.hidden),groups=['Buttons','Sections','Footer'];
 $('admBody').innerHTML=`<div class="adm-card"><h3>🧩 Layout & Buttons</h3><p class="adm-help">Tick = shown on the website. Untick = hidden from visitors. Hidden items look faded here. Then press <b>Publish</b>. (To hide one service, use Services → Edit → Hide.)</p>${groups.map(g=>`<h4 style="margin:14px 0 6px;color:#ffe4a8">${g}</h4>`+K.LAYOUT_ITEMS.filter(i=>i[3]===g).map(i=>`<label class="chk"><input type="checkbox" data-lk="${i[0]}" ${hid.has(i[0])?'':'checked'}> <span>${esc(i[1])}</span></label>`).join('')).join('')}<p class="adm-help" style="margin-top:12px">The footer copyright line cannot be hidden (it opens this admin).</p></div>`;
 $('admBody').onchange=e=>{const c=e.target.closest('[data-lk]');if(!c)return;const h=new Set(S.draft.layout.hidden);c.checked?h.delete(c.dataset.lk):h.add(c.dataset.lk);S.draft.layout.hidden=[...h];touch()}}
/* ================= contact & travel ================= */
function renderSettings(){
 const s=S.draft.settings;
 $('admBody').innerHTML=`<div class="adm-card"><h3>📞 Contact & travel</h3><p class="adm-help">Numbers: digits only with country code, for example <code>919113229976</code>.</p>
 <div class="field"><label>WhatsApp number for “WhatsApp for booking” (delivery shoots)</label><input id="s_wa" inputmode="numeric" value="${esc(s.wa||'')}"></div>
 <div class="field"><label>WhatsApp number that receives booking details</label><input id="s_wa2" inputmode="numeric" value="${esc(s.wa2||'')}"></div>
 <div class="field"><label>Email for booking requests</label><input id="s_email" type="email" value="${esc(s.email||'')}" autocapitalize="off"></div>
 <div class="field"><label>UPI ID for payments (QR and Pay button)</label><input id="s_upi" value="${esc(s.upi||'7204384118@ybl')}" autocapitalize="off"></div>
 <div class="field"><label>Name shown in the UPI app</label><input id="s_upn" value="${esc(s.upn||'Nirvigna Events')}"></div>
 <div class="field"><label>Your UPI ID (where customers pay the advance)</label><input id="s_upi" value="${esc(s.upi||'')}" placeholder="name@ybl" autocapitalize="off"></div>
 <div class="field"><label>Name shown in the UPI app</label><input id="s_upn" value="${esc(s.upn||'')}" placeholder="Nirvigna Events"></div>
 <div class="field"><label>Travel calculation starting point</label><select id="s_base"><option value="Tumakuru" ${s.base!=='Hiriyur'?'selected':''}>Tumakuru</option><option value="Hiriyur" ${s.base==='Hiriyur'?'selected':''}>Hiriyur</option></select></div>
 <div class="adm-inline"><button class="adm-btn primary" id="s_save">Save</button></div></div>`;
 $('s_save').onclick=()=>{const wa=$('s_wa').value.trim(),wa2=$('s_wa2').value.trim(),em=$('s_email').value.trim();
  if(!/^\d{10,15}$/.test(wa)||!/^\d{10,15}$/.test(wa2))return toast('WhatsApp numbers must be 10–15 digits, no spaces or +.','err');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em))return toast('Enter a valid email address.','err');
  const upi=$('s_upi').value.trim(),upn=$('s_upn').value.trim();if(!/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(upi))return toast('Enter a valid UPI ID, for example name@ybl','err');if(!upn||upn.length>40)return toast('Enter the name (up to 40 characters).','err');Object.assign(S.draft.settings,{wa,wa2,email:em,upi,upn,base:$('s_base').value});touch();toast('Saved in the editor. Press <b>Publish</b> to apply.','ok')}}
/* ================= publish tab ================= */
function renderPublish(){
 const b=S.backups;
 const live={working:'⏳ Publishing…',waiting:'⏳ Waiting for the website to go live…',live:'✅ Live',timeout:'⚠ Saved to GitHub — live check timed out',failed:'✖ Last publish failed'}[S.liveState]||'';
 $('admBody').innerHTML=`
 <div class="adm-card"><h3>☁️ Publish to your live website</h3>
  <p class="adm-help">Press Publish to save everything to your GitHub repository <b>${esc(S.repo.owner)}/${esc(S.repo.name)}</b> (branch <code>${esc(S.repo.branch)}</code>). A backup of the previous data is stored automatically. It is shown as “live” only after the real website serves the new data. Netlify must be connected to this repository so it rebuilds the site.</p>
  <div class="adm-inline"><button class="adm-btn primary" id="pubNow" ${S.dirty&&!S.busy?'':'disabled'}>${S.busy?'Publishing…':'🚀 Publish now'}</button>${S.liveState==='timeout'?'<button class="adm-btn" id="recheck">Check again</button>':''}<b>${live}</b>${S.commitUrl?`<a class="adm-btn" href="${esc(S.commitUrl)}" target="_blank" rel="noopener noreferrer">View commit ↗</a>`:''}</div>
  ${S.log.length?`<pre class="adm-log" id="admLog">${esc(S.log.join('\n'))}</pre>`:''}</div>
 <div class="adm-card"><h3>🗄️ Backups</h3><p class="adm-help">A backup is created before every publish (newest ${MAX_BACKUPS} kept in the <code>backups/</code> folder).</p>
  <div class="adm-inline"><button class="adm-btn" id="dlDraft">⬇ Download current data (JSON)</button><button class="adm-btn" id="listBk">${b?'Refresh list':'Show backups to restore'}</button></div>
  ${b?`<div class="adm-list">${b.slice().reverse().map(n=>`<div class="adm-row"><b>${esc(n)}</b><div class="acts"><button class="adm-btn" data-rs="${esc(n)}">Restore into editor</button></div></div>`).join('')||'<p class="adm-help">No backups yet — the first one is created at your next publish.</p>'}</div>`:''}</div>
 <div class="adm-card"><h3>🔐 Connection & security</h3><p class="adm-help">Your GitHub key is stored encrypted in this browser only and unlocked with your passcode.</p>
  <div class="adm-inline"><button class="adm-btn" id="lockBtn">🔒 Lock admin</button><button class="adm-btn danger" id="forgetBtn">Forget this device</button></div></div>`;
 $('pubNow').onclick=publish;const rc=$('recheck');if(rc)rc.onclick=()=>{S.liveState='waiting';renderTab();verifyLive(S.baseRevision)};
 $('dlDraft').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S.draft,null,1)],{type:'application/json'}));a.download='nirvigna-site-'+new Date().toISOString().slice(0,10)+'.json';a.click()};
 $('listBk').onclick=loadBackups;document.querySelectorAll('[data-rs]').forEach(x=>x.onclick=()=>restore(x.dataset.rs));
 $('lockBtn').onclick=()=>{if(S.dirty&&!confirm('You have unpublished changes. Lock anyway and discard them?'))return;S.dirty=false;location.reload()};
 $('forgetBtn').onclick=()=>{if(!confirm('Remove the saved GitHub key from this device? You will need your token again to log in.'))return;try{localStorage.removeItem(VAULT)}catch(e){}S.dirty=false;location.reload()}}
/* ================= booked dates (public: date + service only, no customer data) ================= */
const todayIso=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function renderBooked(){
 const b=S.draft.booked.slice().sort((x,y)=>(x.date||'').localeCompare(y.date||''));
 $('admBody').innerHTML=`<div class="adm-card"><h3>📆 Booked dates</h3><p class="adm-help">Dates you add here are <b>blocked in the website booking form</b>: a customer who picks one sees “This date is already booked”. Only the date and service are published — never customer names or phone numbers.</p>
 <div class="form-row"><div class="field"><label for="bk_date">Date</label><input id="bk_date" type="date" min="${todayIso()}"></div><div class="field"><label for="bk_to">Until date (optional, for many days)</label><input id="bk_to" type="date" min="${todayIso()}"></div></div>
 <div class="form-row"><div class="field"><label for="bk_svc">Service</label><select id="bk_svc"><option value="">All services</option>${S.draft.services.filter(s=>!s.delivery).map(s=>`<option value="${esc(s.key)}">${esc(s.name)}</option>`).join('')}</select></div><div class="field"><label for="bk_tm">Time</label><select id="bk_tm"><option value="">Full day</option><option>Morning</option><option>Evening</option></select></div></div>
 <button class="adm-btn primary" id="bk_add">➕ Mark as booked</button><div class="adm-list" style="margin-top:14px">${b.map(x=>`<div class="adm-row"><div><b>${esc(x.date)}${x.date<todayIso()?' · past':''}</b><small>${esc(x.service||'All services')} · ${esc(x.timing||'Full day')}</small></div><div class="acts"><button class="adm-btn danger" data-bd="${esc(x.id)}">Remove</button></div></div>`).join('')||'<p class="adm-help">No booked dates yet.</p>'}</div>
 ${b.some(x=>x.date<todayIso())?'<button class="adm-btn" id="bk_clean">Remove past dates</button>':''}</div>`;
 $('bk_add').onclick=()=>{const d=$('bk_date').value,to=$('bk_to').value||d;if(!d)return toast('Choose a date.','err');if(to<d)return toast('“Until” date is before the start date.','err');
  let n=0,cur=d;while(cur<=to&&n<120){S.draft.booked.push({id:uid(),date:cur,service:$('bk_svc').value,timing:$('bk_tm').value});cur=nextDay(cur);n++}touch();renderBooked();toast(n+' date(s) added. Press <b>Publish</b> to apply.','ok')};
 $('admBody').onclick=e=>{const r=e.target.closest('[data-bd]');if(r){S.draft.booked=S.draft.booked.filter(x=>x.id!==r.dataset.bd);touch();renderBooked()}else if(e.target.id==='bk_clean'){S.draft.booked=S.draft.booked.filter(x=>x.date>=todayIso());touch();renderBooked()}}}
function nextDay(iso){const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
/* ================= bookings register (PRIVATE: stored only in this browser) ================= */
const BKEY='nvBookingsRegister',BSTAT=['Enquiry','Confirmed','Completed','Cancelled'],PSTAT=['Payment pending','Advance received','Fully paid'];
const bkLoad=()=>{try{const a=JSON.parse(localStorage.getItem(BKEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const bkSave=a=>{try{localStorage.setItem(BKEY,JSON.stringify(a));return true}catch(e){toast('Could not save in this browser (storage full or blocked).','err');return false}};
function renderBookings(){
 const a=bkLoad().sort((x,y)=>(x.date||'').localeCompare(y.date||''));
 $('admBody').innerHTML=`<div class="adm-card"><h3>📒 Bookings register</h3><p class="adm-help"><b>Private.</b> Customer names and phone numbers are kept only in this browser on this phone/computer. They are <b>not</b> put on GitHub or the website, because your repository can be public. Use “Download” regularly as your backup.</p>
 <div class="adm-inline"><button class="adm-btn primary" id="rb_new">➕ Add booking</button><button class="adm-btn" id="rb_csv">⬇ Download (CSV)</button><button class="adm-btn" id="rb_json">⬇ Backup (JSON)</button><label class="adm-btn" style="cursor:pointer">⬆ Restore backup<input id="rb_imp" type="file" accept=".json,application/json" hidden></label></div>
 <div class="adm-list" style="margin-top:12px">${a.map(x=>`<div class="adm-row"><div><b>${esc(x.date||'no date')} · ${esc(x.name||'—')}</b><small>${esc(x.service||'')} · ${esc(x.timing||'')} · ${esc(x.status||'')}${(x.total||x.amount)?' · ₹'+esc(x.total||x.amount):''}${x.advance?' (adv ₹'+esc(x.advance)+')':''}${x.pay?' · 💰 '+esc(x.pay):''}${x.phone?' · '+esc(x.phone):''}</small></div><div class="acts"><button class="adm-btn" data-re="${esc(x.id)}">Edit</button></div></div>`).join('')||'<p class="adm-help">No bookings recorded yet.</p>'}</div></div><div id="formHost"></div>`;
 $('rb_new').onclick=()=>bookingForm(null);
 $('rb_csv').onclick=()=>dl('bookings-'+todayIso()+'.csv','text/csv;charset=utf-8','\ufeff'+['Date,Timing,Service,Name,Phone,Place,Amount,Status,Payment,UTR,Note'].concat(a.map(x=>[x.date,x.timing,x.service,x.name,x.phone,x.place,x.amount,x.status,x.pay,x.utr,x.note].map(v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"').join(','))).join('\n'));
 $('rb_json').onclick=()=>dl('bookings-backup-'+todayIso()+'.json','application/json',JSON.stringify(a,null,1));
 $('rb_imp').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(!Array.isArray(j))throw 0;if(!confirm('Replace the register on this device with '+j.length+' bookings from the file?'))return;if(bkSave(j.map(x=>({...x,id:x.id||uid()}))))renderBookings()}catch(er){toast('That file is not a bookings backup.','err')}};
 $('admBody').onclick=e=>{const r=e.target.closest('[data-re]');if(r)bookingForm(r.dataset.re)}}
function dl(name,type,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function bookingForm(id){
 const all=bkLoad(),cur=id?all.find(x=>x.id===id):null,x=cur||{id:uid(),no:'',date:'',timing:'Morning',service:'',name:'',phone:'',place:'',total:'',advance:'',utr:'',amount:'',status:'Confirmed',note:''};
 const tot0=x.total||x.amount||'';
 $('formHost').innerHTML=`<div class="adm-card" id="theForm"><h3>${cur?'✏️ Edit booking':'＋ New booking'}</h3>
 <div class="form-row"><div class="field"><label>Customer name</label><input id="r_name" value="${esc(x.name)}"></div><div class="field"><label>Phone</label><input id="r_phone" inputmode="tel" value="${esc(x.phone)}"></div></div>
 <div class="form-row"><div class="field"><label>Event date</label><input id="r_date" type="date" value="${esc(x.date)}"></div><div class="field"><label>Timing</label><select id="r_tm">${['Morning','Evening','Full day'].map(o=>`<option ${x.timing===o?'selected':''}>${o}</option>`).join('')}</select></div></div>
 <div class="form-row"><div class="field"><label>Service</label><select id="r_svc"><option value="">—</option>${S.draft.services.map(s=>`<option value="${esc(s.name)}" ${x.service===s.name?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div><div class="field"><label>Place / village</label><input id="r_place" value="${esc(x.place)}"></div></div>
 <div class="form-row"><div class="field"><label>Booking total (₹)</label><input id="r_tot" inputmode="numeric" value="${esc(tot0)}"></div><div class="field"><label>Advance received (₹) <small class="adm-help">40% is suggested</small></label><input id="r_adv" inputmode="numeric" value="${esc(x.advance)}"></div></div>
 <div class="form-row"><div class="field"><label>UTR / transaction ID</label><input id="r_utr" value="${esc(x.utr||'')}" autocapitalize="characters"></div><div class="field"><label>Status</label><select id="r_st">${BSTAT.map(o=>`<option ${x.status===o?'selected':''}>${o}</option>`).join('')}</select></div></div>
 <div class="field"><label>Note</label><textarea id="r_note">${esc(x.note)}</textarea></div>
 <label class="chk"><input type="checkbox" id="r_block" ${cur?'':'checked'}> <span>Also block this date on the website (publishes only the date)</span></label>
 <div class="adm-card" style="background:#1a1322"><h3>🧾 Thank-you & bill card</h3><p class="adm-help">The website cannot check payments by itself. Check the money in your own bank / PhonePe app first, then tick below. The card is made only after you confirm.</p>
 <label class="chk"><input type="checkbox" id="r_ver" ${x.verified?'checked':''}> <span>✔ I checked in my bank app: the advance and the UTR are correct</span></label>
 <div class="adm-inline" style="margin-top:8px"><button class="adm-btn primary" id="r_card">🧾 Create thank-you card</button></div></div>
 <div class="adm-inline" style="margin-top:12px"><button class="adm-btn primary" id="r_save">Save</button><button class="adm-btn" id="r_cancel">Cancel</button>${cur?'<button class="adm-btn danger" id="r_del">Delete</button>':''}</div></div>`;
 $('r_cancel').onclick=()=>{$('formHost').innerHTML=''};
 $('r_tot').oninput=()=>{const t=+$('r_tot').value;if(t>0&&!$('r_adv').dataset.touched)$('r_adv').value=Math.ceil(t*0.4)};$('r_adv').oninput=()=>{$('r_adv').dataset.touched=1};
 const d=$('r_del');if(d)d.onclick=()=>{if(!confirm('Delete this booking record?'))return;if(bkSave(all.filter(y=>y.id!==x.id)))renderBookings()};
 function commit(){const o={id:x.id,no:x.no||'',name:$('r_name').value.trim(),phone:$('r_phone').value.trim(),date:$('r_date').value,timing:$('r_tm').value,service:$('r_svc').value,total:$('r_tot').value.trim(),advance:$('r_adv').value.trim(),utr:$('r_utr').value.trim(),verified:$('r_ver').checked,place:$('r_place').value.trim(),status:$('r_st').value,note:$('r_note').value.trim()};
  if(!o.name&&!o.phone){toast('Enter a name or phone.','err');return null}if(!o.date){toast('Choose the event date.','err');return null}
  if(o.total&&!(+o.total>=0)||o.advance&&!(+o.advance>=0)){toast('Amounts must be numbers.','err');return null}
  if(!o.no){const nums=all.map(y=>parseInt(String(y.no||'').replace(/\D/g,''))||0);o.no='NE-'+String(Math.max(0,...nums)+1).padStart(4,'0')}
  const list=cur||all.some(y=>y.id===o.id)?all.map(y=>y.id===o.id?o:y):all.concat(o);if(!bkSave(list))return null;
  if($('r_block').checked&&o.status!=='Cancelled'){const key=(S.draft.services.find(s=>s.name===o.service)||{}).key||'';const tm=o.timing==='Full day'?'':o.timing;if(!S.draft.booked.some(b=>b.date===o.date&&b.service===key&&b.timing===tm)){S.draft.booked.push({id:uid(),date:o.date,service:key,timing:tm});touch()}}
  return o}
 $('r_save').onclick=()=>{if(commit()){renderBookings();toast('Saved on this device.','ok')}};
 $('r_card').onclick=()=>{const o=commit();if(!o)return;if(!o.verified)return toast('Tick “I checked in my bank app” first. The card must not be made for an unchecked payment.','err');if(!(+o.advance>0)||!o.utr)return toast('Enter the advance amount and the UTR / transaction ID.','err');showCard(o)}}
/* ================= thank-you & bill card (PNG) ================= */
function fmtPhone(n){n=String(n||'');return /^91\d{10}$/.test(n)?'+91 '+n.slice(2,7)+' '+n.slice(7):'+'+n}
const inr=v=>'₹'+Math.round(Number(v)||0).toLocaleString('en-IN');
function fmtDate(iso){const d=new Date(iso+'T00:00:00');return isNaN(d)?iso:d.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}
function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function buildCard(o){
 const W=1080,H=1720,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
 const gold='#e7bd73',gold2='#ffe4a8',txt='#fbf7ff',muted='#b8adbf';
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#2d1c37');g.addColorStop(1,'#0d0a12');c.fillStyle=g;c.fillRect(0,0,W,H);
 c.strokeStyle=gold;c.lineWidth=4;roundRect(c,24,24,W-48,H-48,36);c.stroke();c.strokeStyle='rgba(231,189,115,.35)';c.lineWidth=2;roundRect(c,44,44,W-88,H-88,28);c.stroke();
 c.textAlign='center';c.fillStyle=gold;c.font='700 26px sans-serif';c.fillText('✦  YASHAVANTH OFFICIAL × NIRVIGNA EVENTS  ✦',W/2,120);
 c.fillStyle=gold2;c.font='800 92px serif';c.fillText('Thank You!',W/2,240);
 c.fillStyle=txt;c.font='400 34px sans-serif';c.fillText('Your booking is confirmed. Advance payment received.',W/2,300);
 // bill box
 const bx=90,bw=W-180;let y=350;c.fillStyle='rgba(255,255,255,.05)';roundRect(c,bx,y,bw,640,24);c.fill();c.strokeStyle='rgba(231,189,115,.4)';c.lineWidth=2;roundRect(c,bx,y,bw,640,24);c.stroke();
 c.textAlign='left';c.fillStyle=gold;c.font='800 30px sans-serif';c.fillText('BILL / RECEIPT',bx+36,y+56);c.textAlign='right';c.fillStyle=muted;c.font='400 26px sans-serif';c.fillText('No. '+(o.no||'—'),bx+bw-36,y+56);
 const rows=[['Customer',o.name||'—'],['Service',o.service||'—'],['Event date',fmtDate(o.date)+(o.timing?' · '+o.timing:'')],['Place',o.place||'—'],['Phone',o.phone||'—']];
 let ry=y+110;rows.forEach(r=>{c.textAlign='left';c.fillStyle=muted;c.font='400 26px sans-serif';c.fillText(r[0],bx+36,ry);c.textAlign='right';c.fillStyle=txt;c.font='600 28px sans-serif';let t=r[1];while(c.measureText(t).width>bw-300&&t.length>4)t=t.slice(0,-2);if(t!==r[1])t+='…';c.fillText(t,bx+bw-36,ry);ry+=54});
 ry+=6;c.strokeStyle='rgba(231,189,115,.35)';c.beginPath();c.moveTo(bx+36,ry-26);c.lineTo(bx+bw-36,ry-26);c.stroke();
 const tot=+o.total||0,adv=+o.advance||0,bal=Math.max(0,tot-adv);
 const money=[['Booking total',tot?inr(tot):'To be confirmed',0],['Advance paid',inr(adv),1],['Balance due',tot?inr(bal):'To be confirmed',0]];
 money.forEach(r=>{c.textAlign='left';c.fillStyle=r[2]?gold2:muted;c.font=(r[2]?'700':'400')+' 28px sans-serif';c.fillText(r[0],bx+36,ry+10);c.textAlign='right';c.fillStyle=r[2]?gold2:txt;c.font='700 32px sans-serif';c.fillText(r[1],bx+bw-36,ry+10);ry+=56});
 c.textAlign='left';c.fillStyle=muted;c.font='400 24px sans-serif';c.fillText('UTR / transaction ID: '+(o.utr||'—'),bx+36,ry+14);
 c.textAlign='right';c.fillStyle='#8fe3a8';c.font='700 24px sans-serif';c.fillText('✔ Payment verified',bx+bw-36,ry+14);
 // contact
 y=1030;c.textAlign='center';c.fillStyle=gold;c.font='800 30px sans-serif';c.fillText('CONTACT US',W/2,y);
 const st=S.draft.settings||{};c.fillStyle=txt;c.font='600 34px sans-serif';c.fillText('📞 WhatsApp  '+fmtPhone(st.wa||'919113229976'),W/2,y+56);c.fillStyle=muted;c.font='400 28px sans-serif';c.fillText('✉ '+(st.email||''),W/2,y+102);
 // social QR codes
 const soc=(S.draft.social||[]).filter(z=>K.httpsUrl(z.url));const pick=t=>soc.find(z=>z.type===t),list=[pick('instagram'),pick('youtube')].filter(Boolean);
 const qy=1190,qs=300;c.fillStyle=gold;c.font='800 30px sans-serif';c.textAlign='center';c.fillText('FOLLOW US — SCAN THE QR',W/2,qy);
 const n=list.length||1;list.forEach((z,i)=>{const cx=W/2+(i-(n-1)/2)*400,qc=window.NVQR.canvas(z.url,qs,'M');c.fillStyle='#fff';roundRect(c,cx-qs/2-14,qy+24,qs+28,qs+28,18);c.fill();c.drawImage(qc,cx-qs/2,qy+38,qs,qs);c.fillStyle=gold2;c.font='700 30px sans-serif';c.textAlign='center';c.fillText((z.type==='youtube'?'▶ YouTube':z.type==='instagram'?'◎ Instagram':z.name||'Follow'),cx,qy+qs+98);c.fillStyle=muted;c.font='400 24px sans-serif';c.fillText(z.handle||'',cx,qy+qs+134)});
 c.fillStyle=muted;c.font='italic 400 26px serif';c.textAlign='center';c.fillText('Made for moments worth remembering ✦',W/2,H-84);
 return cv}
function showCard(o){
 if(!window.NVQR){return toast('QR tools not loaded. Refresh the page and try again.','err')}
 const cv=buildCard(o);const old=$('cardBox');if(old)old.remove();
 const box=document.createElement('div');box.id='cardBox';box.className='adm-card';box.innerHTML='<h3>🧾 Thank-you & bill card</h3><p class="adm-help">Press and hold the picture to save, or use the buttons. Send it to your customer on WhatsApp.</p><img id="cardImg" alt="Thank-you card" style="width:100%;max-width:420px;display:block;margin:10px auto;border-radius:14px"><div class="adm-inline" style="justify-content:center"><button class="adm-btn primary" id="cd_dl">⬇ Download PNG</button><button class="adm-btn" id="cd_sh">📤 Share</button></div>';
 $('formHost').appendChild(box);
 cv.toBlob(b=>{const url=URL.createObjectURL(b);$('cardImg').src=url;const name='thank-you-'+(o.no||'card')+'.png';
  $('cd_dl').onclick=()=>{const a=document.createElement('a');a.href=url;a.download=name;a.click()};
  $('cd_sh').onclick=async()=>{try{const f=new File([b],name,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:'Thank you — Nirvigna Events'});else toast('Sharing is not supported here. Use Download, then send the picture on WhatsApp.','warn')}catch(e){}}},'image/png');
 box.scrollIntoView({block:'start'})}
/* ================= shell ================= */
const TABS=[['services','🛎️ Services'],['booked','📆 Booked Dates'],['bookings','📒 Bookings'],['home','🔗 Home & Social'],['layout','🧩 Layout & Buttons'],['settings','📞 Contact & Travel'],['publish','☁️ Publish & Backup']];
function renderPanel(){
 $('adminRoot').innerHTML=`<div class="adm-tabs" id="admTabs">${TABS.map(t=>`<button type="button" data-tab="${t[0]}" class="${S.tab===t[0]?'active':''}">${t[1]}</button>`).join('')}</div><div id="admMsg"></div><div id="admBody"></div>
 <div class="adm-bar"><div id="admDirty"></div><div class="adm-inline"><button class="adm-btn primary" id="admPublishBtn">🚀 Publish</button></div></div>`;
 $('admTabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab)};
 $('admPublishBtn').onclick=()=>{setTab('publish');publish()};refreshBar();renderTab()}
function setTab(t){S.tab=t;S.form=null;document.querySelectorAll('#admTabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));toast('');renderTab()}
function renderTab(){
 if(!$('admBody'))return;const bd=$('admBody');bd.oninput=bd.onclick=bd.onchange=null;const t=S.tab;
 if(t==='services')renderServices();else if(t==='booked')renderBooked();else if(t==='bookings')renderBookings();else if(t==='home')renderHome();else if(t==='layout')renderLayout();else if(t==='settings')renderSettings();else renderPublish()}

function logLine(t){S.log.push(new Date().toLocaleTimeString()+'  '+t);let l=$('admLog');if(!l&&S.tab==='publish'&&$('admBody')){renderPublish();l=$('admLog')}if(l){l.textContent=S.log.join('\n');l.scrollTop=l.scrollHeight}}
async function blobEntry(path,content,isBlob){const b=isBlob?await blobB64(content):b64(te.encode(content));const r=await api(`${R()}/git/blobs`,{method:'POST',body:{content:b,encoding:'base64'}});return{path,mode:'100644',type:'blob',sha:r.sha}}
async function publish(){
 if(S.busy||!S.dirty)return;{let tot=0;S.pending.forEach(v=>{tot+=(v.blob&&v.blob.size)||0});if(tot>MAX_TOTAL_MB*1048576){setTab('publish');return toast(`Too much new media at once (${(tot/1048576).toFixed(0)} MB). Publish in smaller parts (under ${MAX_TOTAL_MB} MB each time): remove some videos, press Publish, then add the rest.`,'err')}}S.busy=true;S.log=[];S.liveState='working';refreshBar();renderTab();
 try{
  const{owner,name,branch}=S.repo;logLine(`Connecting to GitHub (${owner}/${name}, branch ${branch})…`);
  const ref=await api(`${R()}/git/ref/heads/${encodeURIComponent(branch)}`),head=ref.object.sha;
  const hc=await api(`${R()}/git/commits/${head}`);
  logLine('Checking nobody changed the website data in the meantime…');
  const curText=await readFile('site.json',head);let curRev='';try{curRev=JSON.parse(curText).meta.revision||''}catch(e){}
  if(curText&&curRev!==S.baseRevision)throw new Error('The website data was changed somewhere else after you opened the admin panel (current revision “'+curRev+'”). Nothing was published. Reload the page, open admin again and redo your last edits.');
  const stamp=new Date().toISOString().replace(/\..+/,'').replace(/[-:]/g,'').replace('T','-');const tree=[];
  if(curText){logLine('Backing up the current website data → backups/site-'+stamp+'.json');tree.push(await blobEntry(`backups/site-${stamp}.json`,curText))}
  const used=referenced(S.draft);let n=0;
  for(const[path,{blob}]of S.pending){if(!used.has(path))continue;n++;logLine(`Uploading ${path} (${(blob.size/1024).toFixed(0)} KB)…`);tree.push(await blobEntry(path,blob,true))}
  const rev=stamp+'-'+uid();S.draft.meta={version:'1.0',revision:rev,updatedAt:new Date().toISOString()};const text=JSON.stringify(S.draft,null,1);
  tree.push(await blobEntry('site.json',text));
  const bk=await listBackups(head);const old=bk.slice(0,Math.max(0,bk.length-(MAX_BACKUPS-1)));old.forEach(nm=>tree.push({path:'backups/'+nm,mode:'100644',type:'blob',sha:null}));
  logLine('Creating the commit…');
  const nt=await api(`${R()}/git/trees`,{method:'POST',body:{base_tree:hc.tree.sha,tree}});
  const cm=await api(`${R()}/git/commits`,{method:'POST',body:{message:`Admin update ${stamp} (Nirvigna): ${n} new media file(s)`,tree:nt.sha,parents:[head]}});
  await api(`${R()}/git/refs/heads/${encodeURIComponent(branch)}`,{method:'PATCH',body:{sha:cm.sha}});
  S.baseRevision=rev;S.baseText=text;S.dirty=false;S.pending.clear();S.backups=null;
  logLine('✔ Saved to GitHub (commit '+cm.sha.slice(0,7)+'). Waiting for the website to go live…');S.liveState='waiting';S.commitUrl=`https://github.com/${owner}/${name}/commit/${cm.sha}`;S.busy=false;refreshBar();renderTab();
  await verifyLive(rev)
 }catch(e){S.busy=false;S.liveState='failed';logLine('✖ '+(e.message||e));toast('<b>Publishing failed — nothing was changed on the website.</b><br>'+esc(e.message||String(e)),'err');refreshBar();renderTab()}}
async function verifyLive(rev){
 for(let i=0;i<40;i++){
  try{const r=await fetch('site.json?cb='+Date.now(),{cache:'no-store'});if(r.ok){const j=await r.json();if(j&&j.meta&&j.meta.revision===rev){S.liveState='live';logLine('✔ Confirmed: the live website now serves your update.');renderTab();toast('<b>✅ Published and live.</b> Visitors now see your changes (they may need to refresh once).','ok');return}}}catch(e){}
  if(i===0)logLine('Hosting is rebuilding the site (usually 30–90 seconds)…');await new Promise(r=>setTimeout(r,5000))}
 S.liveState='timeout';logLine('⚠ Saved to GitHub, but the live website has not shown the update yet.');renderTab();
 toast('<b>Saved to GitHub, but not confirmed live yet.</b> Hosting can take a few minutes. Press “Check again” below. If it never appears, see the troubleshooting section in PUBLISHING.md.','warn')}
async function loadBackups(){try{S.backups=await listBackups(S.repo.branch)}catch(e){S.backups=[];toast('Could not list backups: '+esc(e.message),'err')}renderTab()}
async function restore(nm){
 if(!confirm('Load backup “'+nm+'” into the editor?\nYour current unpublished edits will be replaced. Nothing goes live until you press Publish.'))return;
 try{const t=await readFile('backups/'+nm,S.repo.branch);S.draft=fullNormalize(JSON.parse(t));S.dirty=true;K.setSite(S.draft);refreshBar();toast('Backup loaded into the editor. Review it, then press <b>Publish</b>.','ok')}catch(e){toast('Could not load the backup: '+esc(e.message),'err')}}
function loginHtml(){
 const v=vaultGet();if(v){const wait=lockedFor();return `<div class="adm-card"><h3>🔐 Admin login</h3><p class="adm-help">Connected to <b>${esc(v.repo.owner)}/${esc(v.repo.name)}</b>. Enter your admin passcode.</p><div class="field"><label for="lg_pass">Passcode</label><input id="lg_pass" type="password" autocomplete="current-password"></div><div class="adm-inline"><button class="adm-btn primary" id="lg_go">Unlock</button><button class="adm-btn danger" id="lg_reset">Forget this device</button></div><div id="admMsg">${wait?`<div class="adm-msg err">Too many wrong attempts. Try again in ${Math.ceil(wait/1000)} s.</div>`:''}</div></div>`}
 const g=guessRepo();return `<div class="adm-card"><h3>🔐 First-time setup (once per device)</h3><p class="adm-help">The website is published through your GitHub repository. Create a <b>fine-grained personal access token</b> limited to <b>this one repository</b> with <b>Contents: Read and write</b>. Steps are in PUBLISHING.md. The token is encrypted with a passcode of your choice and never leaves this browser except to talk to GitHub.</p>
 <div class="form-row"><div class="field"><label for="su_owner">GitHub user / organisation</label><input id="su_owner" value="${esc(g.owner)}" autocapitalize="off"></div><div class="field"><label for="su_repo">Repository name</label><input id="su_repo" value="${esc(g.name)}" autocapitalize="off"></div></div>
 <div class="field"><label for="su_branch">Branch</label><input id="su_branch" value="${esc(g.branch)}" autocapitalize="off"></div>
 <div class="field"><label for="su_token">GitHub token</label><input id="su_token" type="password" autocomplete="off" placeholder="github_pat_…"></div>
 <div class="form-row"><div class="field"><label for="su_pass">Choose an admin passcode (8+ characters)</label><input id="su_pass" type="password" autocomplete="new-password"></div><div class="field"><label for="su_pass2">Repeat passcode</label><input id="su_pass2" type="password" autocomplete="new-password"></div></div>
 <div class="adm-inline"><button class="adm-btn primary" id="su_go">Connect & save</button></div><div id="admMsg"></div></div>`}
function renderLogin(){
 if(!window.crypto||!crypto.subtle){$('adminRoot').innerHTML='<div class="adm-msg err"><b>Admin login needs a secure address.</b> Open your website with <code>https://</code> (for example your website address), not as a file or plain http.</div>';return}
 $('adminRoot').innerHTML=loginHtml();
 const go=$('lg_go');
 if(go){const run=async()=>{const w=lockedFor();if(w)return toast('Too many wrong attempts. Try again in '+Math.ceil(w/1000)+' s.','err');toast('Unlocking…');
   try{const o=await vaultOpen($('lg_pass').value);localStorage.removeItem('nvAdminFail');S.token=o.token;S.repo=o.repo;await startSession()}
   catch(e){const f=failState();f.n++;f.t=Date.now();try{localStorage.setItem('nvAdminFail',JSON.stringify(f))}catch(x){}toast('Wrong passcode.','err')}};go.onclick=run;$('lg_pass').addEventListener('keydown',e=>{if(e.key==='Enter')run()});$('lg_pass').focus();
   $('lg_reset').onclick=()=>{if(confirm('Remove the saved GitHub key from this device?')){localStorage.removeItem(VAULT);renderLogin()}}}
 const su=$('su_go');
 if(su)su.onclick=async()=>{const owner=$('su_owner').value.trim(),name=$('su_repo').value.trim(),branch=$('su_branch').value.trim()||'main',token=$('su_token').value.trim(),p1=$('su_pass').value,p2=$('su_pass2').value;
  if(!owner||!name||!token)return toast('Fill in the repository and token.','err');if(p1.length<8)return toast('Passcode must be at least 8 characters.','err');if(p1!==p2)return toast('The two passcodes do not match.','err');
  toast('Checking your GitHub access…');S.token=token;S.repo={owner,name,branch};
  try{const r=await api(R());if(!r.permissions||!r.permissions.push)throw new Error('This token can read the repository but cannot write to it. Give it “Contents: Read and write”.');await api(`${R()}/branches/${encodeURIComponent(branch)}`);await vaultSave(token,S.repo,p1);await startSession()}
  catch(e){S.token=null;if(!e.status)return toast('<b>Could not reach GitHub.</b> Check your internet. Admin login only works on your real website address (https://…). It does not work inside a preview page or when index.html is opened as a file.','err');toast('<b>Could not connect.</b> '+esc(e.status===404?'Repository or branch not found (or the token has no access to it).':e.status===401?'GitHub rejected the token.':e.message),'err')}}}
async function startSession(){
 toast('Loading your website data from GitHub…');
 try{const t=await readFile('site.json',S.repo.branch);if(t==null)throw new Error('site.json was not found in the repository — upload all the website files first (see PUBLISHING.md).');S.baseText=t;S.draft=fullNormalize(JSON.parse(t));S.baseRevision=S.draft.meta.revision||''}
 catch(e){S.token=null;S.unlocked=false;return toast('<b>Could not load data.</b> '+esc(e.message),'err')}
 S.unlocked=true;S.dirty=false;K.setAdminMode(true);K.setSite(S.draft);
 if(!$('admFab')){const f=document.createElement('button');f.id='admFab';f.className='adm-fab';f.type='button';f.textContent='● Publish changes';f.onclick=()=>{$('adminModal').classList.add('open');setTab('publish')};document.body.appendChild(f)}
 renderPanel()}
const closeObserver=new MutationObserver(()=>refreshBar());closeObserver.observe($('adminModal'),{attributes:true,attributeFilter:['class']});
window.KdhAdmin={show(){if(S.unlocked)renderPanel();else renderLogin()}};
})();
