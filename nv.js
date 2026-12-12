/* Yashavanth Official × Nirvigna Events — live data layer.
   Reads site.json (prices, photos, links, layout) and applies it to the existing page.
   Admin tools (admin.js) are loaded only after five taps on the footer line. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let SITE=null,ADMIN=false;const previews={};
const src=p=>previews[p]||p;
const ytId=u=>{const m=String(u||'').match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);return m?m[1]:''};
const httpsUrl=u=>/^https:\/\/[^\s]+\.[^\s]+$/i.test(String(u||'').trim());
const money=v=>'₹'+Math.round(Number(v)||0).toLocaleString('en-IN');
const LAYOUT_ITEMS=[
['offer','Offer badge “UP TO 30% OFF”','.offer-badge','Buttons'],
['homeSocials','Home buttons: YouTube / Instagram','.home-socials','Buttons'],
['followButtons','Bottom buttons: Follow / Subscribe','.final-follow-buttons','Buttons'],
['homeBrand','Home: name & title','.home-brand','Sections'],
['homeBanner','Home: banner (Your moment. Our craft.)','.home-banner','Sections'],
['services','Services section','#services','Sections'],
['social','Follow & Connect section','#socialMediaLinks','Sections'],
['finalCta','Thank you / follow section','#finalFollowCTA','Sections'],
['footerNote','Footer: security note','.footer .small','Footer']];
function normalize(d){d=d&&typeof d==='object'?d:{};const a=v=>Array.isArray(v)?v:[];
 return{meta:d.meta||{},services:a(d.services),settings:d.settings||{},texts:d.texts||null,social:Array.isArray(d.social)?d.social:null,layout:(d.layout&&Array.isArray(d.layout.hidden))?d.layout:{hidden:[]},booked:a(d.booked)}}
const svc=key=>SITE&&SITE.services.find(s=>s.key===key);
/* ---------- services ---------- */
function bindCard(card){
 card.addEventListener('click',e=>{if(e.target.closest('a'))return;selectEvent(card)});
 card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===card){e.preventDefault();selectEvent(card)}});
 const b=card.querySelector('.select-event');if(b)b.addEventListener('click',e=>{e.stopPropagation();selectEvent(card)})}
function applyServices(){
 const grid=$('serviceGrid');if(!grid||!SITE)return;
 grid.querySelectorAll('.event-card[data-nv-new]').forEach(c=>c.remove());
 const tpl=grid.querySelector('.event-card:not(.delivery-shoot-card)');
 SITE.services.forEach(s=>{
  let card=[...grid.querySelectorAll('.event-card')].find(c=>c.dataset.service===s.key);
  if(!card){if(!tpl||s.builtin)return;card=tpl.cloneNode(true);card.dataset.nvNew='1';card.dataset.service=s.key;card.classList.remove('selected');card.setAttribute('aria-pressed','false');grid.appendChild(card);bindCard(card)}
  if(s.icon)card.querySelector('.icon').textContent=s.icon;
  if(!s.builtin)card.querySelector('h3').textContent=s.name;
  if(s.desc){card.querySelector('p').textContent=s.desc;descriptions[s.key]=s.desc}
  const price=Math.max(0,Number(s.price)||0);card.dataset.price=String(price);
  const pill=card.querySelector('.pill');if(pill&&!s.delivery)pill.textContent=price>0?money(price)+'/day · Service details':'Price to be confirmed';
  card.classList.toggle('kdh-off',!!s.hidden&&!ADMIN);card.classList.toggle('kdh-off-preview',!!s.hidden&&ADMIN)});
 eventCards=document.querySelectorAll('.event-card');
 const cur=typeof selectedService!=='undefined'&&selectedService;if(cur&&svc(cur)){const c=[...eventCards].find(x=>x.dataset.service===cur);if(c){basePrice=Number(c.dataset.price)||0;afterSelect(cur,true)}}}
function renderGallery(key){
 const s=svc(key),g=$('serviceGallery'),h=$('galleryHeading'),i=$('galleryIntro');if(!g)return;
 const ph=(s&&s.photos||[]).filter(Boolean).slice(0,6),vd=(s&&s.videos||[]).map(ytId).filter(Boolean).slice(0,6);
 g.innerHTML='';
 ph.forEach((p,n)=>{const b=document.createElement('div');b.className='work-photo';b.style.cssText='padding:6px;overflow:hidden';const im=document.createElement('img');im.src=src(p);im.alt=(s.name||key)+' photo '+(n+1);im.loading='lazy';im.style.cssText='width:100%;height:190px;object-fit:cover;border-radius:11px';b.appendChild(im);g.appendChild(b)});
 vd.forEach(v=>{const b=document.createElement('div');b.className='work-photo';b.style.cssText='padding:6px;overflow:hidden';const a=document.createElement('a');a.href='https://www.youtube.com/watch?v='+v;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;position:relative';a.innerHTML='<img alt="Video" loading="lazy" src="https://i.ytimg.com/vi/'+v+'/hqdefault.jpg" style="width:100%;height:190px;object-fit:cover;border-radius:11px"><span style="position:absolute;inset:0;display:grid;place-items:center;font-size:2.6rem;color:#fff;text-shadow:0 2px 12px #000">▶</span>';b.appendChild(a);g.appendChild(b)});
 const show=g.children.length>0;g.hidden=!show;if(h)h.hidden=!show;if(i){i.hidden=!show;if(show)i.textContent='Photos and videos of our completed work.'}}
function afterSelect(key,keep){
 const s=svc(key);if(!s)return;
 if(s.note){const n=$('detailPriceNote');if(n)n.textContent=s.note}
 if(s.desc){const d=$('detailDescription');if(d)d.textContent=s.desc}
 if(!s.builtin){const t=$('detailTitle');if(t)t.textContent=s.name;const bt=$('bookingServiceTitle');if(bt)bt.textContent=s.name}
 if(keep){const p=Number(s.price)||0;const dp=$('detailPrice'),dl=$('detailPriceLarge');if(dp&&dl&&!s.delivery){dp.textContent=dl.textContent=p>0?money(p)+'/day':'Price to be confirmed'}if(typeof calculate==='function'){try{calculate()}catch(e){}}}
 renderGallery(key)}
function wrapSelect(){if(typeof selectEvent!=='function'||window.__nvWrapped)return;window.__nvWrapped=1;const o=selectEvent;window.selectEvent=function(c){o(c);afterSelect(c.dataset.service)}}
/* ---------- text, social, layout, settings ---------- */
function applyTexts(){const t=SITE.texts;if(!t)return;const set=(sel,v)=>{const e=document.querySelector(sel);if(e&&v!=null&&v!=='')e.textContent=v};
 set('.banner-copy strong',t.bannerMain);set('.banner-copy small',t.bannerSub);set('.final-follow-thanks',t.thanks);set('.final-follow-caption',t.caption)}
const ICON={youtube:'▶',instagram:'◎',facebook:'f',whatsapp:'✆',other:'↗'};
function applySocial(){const l=(SITE.social||null);if(!l)return;const ok=l.filter(x=>x&&httpsUrl(x.url));const ic=x=>ICON[x.type]||ICON.other;
 const A=(h,t,cls)=>`<a ${cls?'class="'+cls+'" ':''}href="${esc(h)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
 const home=document.querySelector('.home-socials');if(home)home.innerHTML=ok.map(x=>A(x.url,ic(x)+' '+esc(x.type==='youtube'?'YouTube Channel':x.type==='instagram'?'Instagram Profile':x.name)+' ↗','')).join('');
 const sb=document.querySelector('.social-buttons');if(sb)sb.innerHTML=ok.map(x=>A(x.url,`<span class="social-icon" aria-hidden="true">${ic(x)}</span><span><strong>${esc(x.name||x.type)}</strong><small>${esc(x.handle||'')}</small></span><span class="social-arrow" aria-hidden="true">↗</span>`,'social-button')).join('');
 const fb=document.querySelector('.final-follow-buttons');if(fb)fb.innerHTML=ok.map(x=>A(x.url,ic(x)+' '+esc(x.type==='youtube'?'Subscribe on YouTube':x.type==='instagram'?'Follow on Instagram':'Follow on '+(x.name||x.type))+' ↗','final-follow-button')).join('')}
function applyLayout(){const hid=new Set(SITE.layout.hidden);LAYOUT_ITEMS.forEach(it=>document.querySelectorAll(it[2]).forEach(el=>{const off=hid.has(it[0]);el.classList.toggle('kdh-off',off&&!ADMIN);el.classList.toggle('kdh-off-preview',off&&ADMIN)}))}
function applySettings(){const s=SITE.settings||{};const num=v=>/^\d{10,15}$/.test(String(v||''));if(/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(s.upi||''))NV.upi=s.upi;if(s.upn&&s.upn.length<=40)NV.upn=s.upn;
 if(num(s.wa))NV.wa=s.wa;if(num(s.wa2))NV.wa2=s.wa2;if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email||''))NV.email=s.email;if(/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(s.upi||'')){NV.upi=s.upi;const u=$('upiIdDisplay');if(u)u.textContent=s.upi}if(s.upn)NV.upn=s.upn;
 if(s.base==='Tumakuru'||s.base==='Hiriyur'){const ch=NV.base!==s.base||(typeof selectedBaseLocation!=='undefined'&&selectedBaseLocation!==s.base);NV.base=s.base;if(typeof selectedBaseLocation!=='undefined'&&selectedBaseLocation!==s.base){selectedBaseLocation=s.base;if(ch&&typeof calculate==='function'){try{calculate()}catch(e){}}}}}
/* ---------- booked dates: block the booking form ---------- */
const pad=n=>String(n).padStart(2,'0');
function addDays(iso,n){const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function bookedConflict(){const di=$('date');if(!di||!di.value||!SITE)return false;const n=Math.max(1,parseInt(($('duration')||{}).value)||1),tm=($('eventTime')||{}).value||'',sv=typeof selectedService!=='undefined'?selectedService:'';
 for(let i=0;i<n;i++){const day=addDays(di.value,i);if(SITE.booked.some(b=>b&&b.date===day&&(!b.service||b.service===sv)&&(!b.timing||!tm||b.timing===tm||n>1)))return true}return false}
function checkBooked(){const di=$('date');if(!di)return;let m=$('nvBookedMsg');if(!m){m=document.createElement('small');m.id='nvBookedMsg';m.style.cssText='color:#ffb4a2;display:none;font-weight:700';di.parentNode.appendChild(m)}
 const bad=bookedConflict();di.setCustomValidity(bad?'This date is already booked.':'');m.style.display=bad?'block':'none';m.textContent=bad?'⚠ This date is already booked. Please choose another date or contact us.':''}
['date','eventTime','duration'].forEach(id=>{const e=$(id);if(e){e.addEventListener('change',checkBooked);e.addEventListener('input',checkBooked)}});
/* ---------- payment: QR with the exact advance amount + payment proof ---------- */
let qrLib=null;function loadQr(){return qrLib||(qrLib=new Promise((res,rej)=>{if(window.qrcode)return res();const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)}))}
function advanceNow(){try{const c=calculate();return c&&c.total!=null?Math.ceil(c.total*0.4):null}catch(e){return null}}
async function showAmountQr(){
 const adv=advanceNow(),img=document.querySelector('#qrPaymentDetails img'),note=document.querySelector('#qrPaymentDetails p:last-of-type'),id=$('upiIdDisplay');if(id)id.textContent=NV.upi;if(!img||adv==null)return;
 const uri='upi://pay?'+new URLSearchParams({pa:NV.upi,pn:NV.upn,am:adv.toFixed(2),cu:'INR',tn:'40% booking advance - '+(typeof selectedService!=='undefined'?selectedService:'Event')}).toString();
 const q=[...document.querySelectorAll('#qrPaymentDetails p')].find(p=>/static payment QR|already contains/.test(p.textContent));
 try{await loadQr();const qr=qrcode(0,'M');qr.addData(uri);qr.make();img.src=qr.createDataURL(6,10);img.alt='UPI payment QR with the amount '+money(adv);if(q)q.textContent='This QR already contains the amount '+money(adv)+'. Scan it, check the amount and pay.'}
 catch(e){if(q)q.textContent='Please enter exactly '+money(adv)+' in your UPI app after scanning.'}}
(function(){const b=$('showPaymentQr');if(b)b.addEventListener('click',showAmountQr);
 const s=$('sendUtr');if(s)s.addEventListener('click',()=>{const u=($('utrInput').value||'').trim(),m=$('utrMsg');if(!/^[A-Za-z0-9]{8,30}$/.test(u)){m.textContent='Enter the UTR / transaction ID from your UPI app (letters and numbers only).';return}
  const adv=advanceNow();const body=(typeof bookingText!=='undefined'&&bookingText?bookingText+'\n\n':'')+'PAYMENT DONE: '+(adv!=null?money(adv):'advance')+'\nUTR / Transaction ID: '+u+'\nPlease verify and confirm my booking.';
  window.open('https://wa.me/'+NV.wa2+'?text='+encodeURIComponent(body),'_blank','noopener,noreferrer');m.textContent='WhatsApp opened. Tap Send. Your booking is confirmed after we verify the payment.'})})();
/* ---------- scan-to-pay QR with the advance amount already filled in ---------- */
function upiUri(){let calc;try{calc=calculate()}catch(e){return null}if(!calc||calc.total===null)return null;const adv=Math.ceil(calc.total*0.4);
 return{adv,uri:'upi://pay?'+new URLSearchParams({pa:NV.upi,pn:NV.upn,am:adv.toFixed(2),cu:'INR',tn:'Advance '+((typeof selectedService!=='undefined'&&selectedService)||'booking').slice(0,30)}).toString()}}
function showDynamicQr(){const box=$('qrPaymentDetails');if(!box||!window.NVQR)return;const u=upiUri();const img=box.querySelector('img');let cv=$('nvUpiCanvas');
 if(!u){if(cv)cv.remove();if(img)img.style.display='';return}
 if(cv)cv.remove();cv=NVQR.canvas(u.uri,320,'M');cv.id='nvUpiCanvas';cv.style.cssText='width:min(100%,320px);height:auto;display:block;margin:12px auto';cv.setAttribute('aria-label','UPI payment QR code with the advance amount');if(img){img.style.display='none';img.parentNode.insertBefore(cv,img)}
 const q=$('qrAdvanceAmount');if(q)q.textContent=money(u.adv);const note=[...box.querySelectorAll('p')].find(p=>/static payment QR|already filled/.test(p.textContent));if(note)note.textContent='Scan with PhonePe, Google Pay or any UPI app. The amount '+money(u.adv)+' is already filled in — just confirm and pay.'}
(function(){const b=$('showPaymentQr');if(b)b.addEventListener('click',()=>setTimeout(showDynamicQr,0))})();
function renderAll(){if(!SITE)return;wrapSelect();checkBooked();applyServices();applyTexts();applySocial();applyLayout();applySettings()}
/* ---------- admin entry: five taps on the footer line ---------- */
function openAdmin(){const m=$('adminModal');m.classList.add('open');if(window.KdhAdmin){window.KdhAdmin.show();return}
 const s=document.createElement('script');s.src='admin.js?v=1.0';s.onload=()=>window.KdhAdmin.show();s.onerror=()=>{$('adminRoot').innerHTML='<p class="adm-help">Could not load the admin tools. Check your internet and try again.</p>'};document.head.appendChild(s)}
(function(){const t=$('adminTrigger');if(!t)return;let first=0,n=0;
 function tap(e){if(e)e.preventDefault();const now=Date.now();if(!first||now-first>5000){first=now;n=1;return}n++;if(n>=5){first=0;n=0;openAdmin()}}
 t.addEventListener('click',tap);t.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')tap(e)});
 const q=new URLSearchParams(location.search);if(q.get('admin')==='qr'){q.delete('admin');history.replaceState({},document.title,location.pathname+(q.toString()?'?'+q:'')+location.hash);window.addEventListener('load',openAdmin)}})();
window.NVK={LAYOUT_ITEMS,getSite:()=>SITE,setSite:d=>{SITE=normalize(d);renderAll()},renderAll,previews,setAdminMode:v=>{ADMIN=!!v;renderAll()},esc,src,ytId,httpsUrl,money};
(async function boot(){
 try{const r=await fetch('site.json?cb='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error(r.status);SITE=normalize(await r.json())}
 catch(e){console.warn('site.json not loaded — showing the built-in page.',e);SITE=normalize(null)}
 renderAll()})();
})();
