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
 if(cv)cv.remove();cv=NVQR.canvas(u.uri,320,'M');cv.id='nvUpiCanvas';cv.style.cssText='width:min(100%,320px);height:auto;display:block;margin:12px auto';cv.setAttribute('aria-label','UPI payment QR code with the advance amount');if(img){img.style.display='';img.parentNode.insertBefore(cv,img);if(!$('nvQrAlt')){const l=document.createElement('p');l.id='nvQrAlt';l.style.cssText='color:#444;font-size:.85rem;margin:6px 0';l.textContent='Backup QR (if the amount QR above is declined): scan this one and type the amount yourself.';img.parentNode.insertBefore(l,img)}}
 const q=$('qrAdvanceAmount');if(q)q.textContent=money(u.adv);const note=[...box.querySelectorAll('p')].find(p=>/static payment QR|already filled/.test(p.textContent));if(note)note.textContent='Scan with PhonePe, Google Pay or any UPI app. The amount '+money(u.adv)+' is already filled in — just confirm and pay.'}
(function(){const b=$('showPaymentQr');if(b)b.addEventListener('click',()=>setTimeout(showDynamicQr,0))})();
/* ---------- payment help (PhonePe/Google Pay can decline website links to personal UPI IDs) ---------- */
const advNum=()=>{const t=($('advanceAmount')||{}).textContent||'';const n=parseInt(t.replace(/[^\d]/g,''));return n>0?n:0};
function copyText(t,btn,done){const ok=()=>{if(btn){const o=btn.textContent;btn.textContent=done||'Copied ✓';setTimeout(()=>btn.textContent=o,1600)}};try{navigator.clipboard.writeText(t).then(ok,()=>prompt('Copy this:',t))}catch(e){prompt('Copy this:',t)}}
function setupPayHelp(){const pa=document.querySelector('#paymentPanel .payment-actions');if(!pa||$('nvPayHelp'))return;
 const qrBtn=$('showPaymentQr'),dir=$('payDirectUpi');if(qrBtn&&dir){pa.insertBefore(qrBtn,dir);qrBtn.classList.remove('ghost');dir.classList.add('ghost');dir.textContent='📱 OPEN UPI APP (PhonePe / Google Pay)'}
 const h=document.createElement('div');h.id='nvPayHelp';h.className='notice';h.style.marginTop='14px';
 h.innerHTML='<strong>If PhonePe / Google Pay says “declined for security reasons”</strong><br>Use <b>SCAN QR CODE</b> above, or pay manually: open your UPI app → <b>To mobile number / UPI ID</b> → pay <b id="nvHelpAmt">the advance</b> to <b id="nvHelpUpi"></b>.<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn ghost" id="nvCopyUpi" style="padding:9px 14px">Copy UPI ID</button><button type="button" class="btn ghost" id="nvCopyAmt" style="padding:9px 14px">Copy amount</button></div>';
 pa.parentNode.insertBefore(h,pa.nextSibling);
 $('nvCopyUpi').onclick=e=>copyText(NV.upi,e.target);$('nvCopyAmt').onclick=e=>copyText(String(advNum()),e.target);refreshPayHelp()}
function refreshPayHelp(){const a=$('nvHelpAmt'),u=$('nvHelpUpi');if(u)u.textContent=NV.upi;if(a){const n=advNum();a.textContent=n?money(n):'the advance'}}
/* ---------- e-bill receipt picture (shared by the website and the admin) ---------- */
const fmtPhone=n=>{n=String(n||'');return /^91\d{10}$/.test(n)?'+91 '+n.slice(2,7)+' '+n.slice(7):(n?'+'+n:'')};
const inr=v=>'₹'+Math.round(Number(v)||0).toLocaleString('en-IN');
const fmtDate=iso=>{const d=new Date(iso+'T00:00:00');return isNaN(d)?(iso||'—'):d.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})};
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function buildReceipt(o,opt){opt=opt||{};
 const W=1080,H=1760,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
 const gold='#e7bd73',gold2='#ffe4a8',txt='#fbf7ff',muted='#b8adbf';
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#2d1c37');g.addColorStop(1,'#0d0a12');c.fillStyle=g;c.fillRect(0,0,W,H);
 c.strokeStyle=gold;c.lineWidth=4;rrect(c,24,24,W-48,H-48,36);c.stroke();c.strokeStyle='rgba(231,189,115,.35)';c.lineWidth=2;rrect(c,44,44,W-88,H-88,28);c.stroke();
 c.textAlign='center';c.fillStyle=gold;c.font='700 26px sans-serif';c.fillText('✦  YASHAVANTH OFFICIAL × NIRVIGNA EVENTS  ✦',W/2,120);
 c.fillStyle=gold2;c.font='800 92px serif';c.fillText('Thank You!',W/2,240);
 c.fillStyle=txt;c.font='400 34px sans-serif';c.fillText(opt.adminSide?'Thank you for choosing Nirvigna Events.':'Your booking request is received.',W/2,300);
 const bx=90,bw=W-180;let y=350;const rows=[['Customer',o.name||'—'],['Phone',o.phone||'—'],['Service',o.service||'—'],['Event date',fmtDate(o.date)+(o.timing?' · '+o.timing:'')+(o.days&&+o.days>1?' · '+o.days+' days':'')],['Place',o.place||'—']];
 const hasUtr=!!o.utr,boxH=110+rows.length*54+190+(hasUtr?44:0);
 c.fillStyle='rgba(255,255,255,.05)';rrect(c,bx,y,bw,boxH,24);c.fill();c.strokeStyle='rgba(231,189,115,.4)';c.lineWidth=2;rrect(c,bx,y,bw,boxH,24);c.stroke();
 c.textAlign='left';c.fillStyle=gold;c.font='800 30px sans-serif';c.fillText('BILL / RECEIPT',bx+36,y+56);c.textAlign='right';c.fillStyle=muted;c.font='400 26px sans-serif';c.fillText('No. '+(o.no||'—')+(o.issued?'  ·  '+o.issued:''),bx+bw-36,y+56);
 let ry=y+110;rows.forEach(r=>{c.textAlign='left';c.fillStyle=muted;c.font='400 26px sans-serif';c.fillText(r[0],bx+36,ry);c.textAlign='right';c.fillStyle=txt;c.font='600 28px sans-serif';let t=String(r[1]);while(c.measureText(t).width>bw-300&&t.length>4)t=t.slice(0,-2);if(t!==String(r[1]))t+='…';c.fillText(t,bx+bw-36,ry);ry+=54});
 c.strokeStyle='rgba(231,189,115,.35)';c.lineWidth=2;c.beginPath();c.moveTo(bx+36,ry-26);c.lineTo(bx+bw-36,ry-26);c.stroke();ry+=6;
 const tot=+o.total||0,adv=+o.advance||0,bal=tot?Math.max(0,tot-adv):0;
 [['Booking total',tot?inr(tot):'To be confirmed',0],[o.advLabel||'Advance (40%)',adv?inr(adv):'—',1],['Balance',tot&&adv?inr(bal):'—',0]].forEach(r=>{c.textAlign='left';c.fillStyle=r[2]?gold2:muted;c.font=(r[2]?'700':'400')+' 28px sans-serif';c.fillText(r[0],bx+36,ry+10);c.textAlign='right';c.fillStyle=r[2]?gold2:txt;c.font='700 32px sans-serif';c.fillText(r[1],bx+bw-36,ry+10);ry+=56});
 if(hasUtr){c.textAlign='left';c.fillStyle=muted;c.font='400 24px sans-serif';c.fillText('UTR / transaction ID: '+o.utr,bx+36,ry+14)}
 y=y+boxH+60;const st=(SITE&&SITE.settings)||{};c.textAlign='center';c.fillStyle=gold;c.font='800 30px sans-serif';c.fillText('CONTACT US',W/2,y);
 c.fillStyle=txt;c.font='600 34px sans-serif';c.fillText('📞 WhatsApp  '+fmtPhone(st.wa||NV.wa),W/2,y+56);c.fillStyle=muted;c.font='400 28px sans-serif';c.fillText('✉ '+(st.email||NV.email),W/2,y+102);
 const soc=((SITE&&SITE.social)||[]).filter(z=>httpsUrl(z.url));const pick=t=>soc.find(z=>z.type===t),list=[pick('instagram'),pick('youtube')].filter(Boolean);
 const qy=y+170,qs=290;if(list.length&&window.NVQR){c.fillStyle=gold;c.font='800 30px sans-serif';c.textAlign='center';c.fillText('FOLLOW US — SCAN THE QR',W/2,qy);
  list.forEach((z,i)=>{const cx=W/2+(i-(list.length-1)/2)*400,qc=NVQR.canvas(z.url,qs,'M');c.fillStyle='#fff';rrect(c,cx-qs/2-14,qy+24,qs+28,qs+28,18);c.fill();c.drawImage(qc,cx-qs/2,qy+38,qs,qs);c.fillStyle=gold2;c.font='700 30px sans-serif';c.textAlign='center';c.fillText(z.type==='youtube'?'▶ YouTube':z.type==='instagram'?'◎ Instagram':z.name||'Follow',cx,qy+qs+98);c.fillStyle=muted;c.font='400 24px sans-serif';c.fillText(z.handle||'',cx,qy+qs+134)})}
 c.fillStyle=muted;c.font='italic 400 26px serif';c.textAlign='center';c.fillText(opt.adminSide?'Made for moments worth remembering ✦':'Our manager will contact you to confirm your booking.  ✦',W/2,H-84);
 return cv}
function receiptFromForm(){const f=$('bookingForm'),d=f?Object.fromEntries(new FormData(f).entries()):{};const t=x=>(($(x)||{}).textContent||'').replace(/[^\d]/g,'');const dt=new Date(),p=n=>String(n).padStart(2,'0');
 const place=[d.village,d.taluk,d.district].filter(Boolean).join(', ')||d.landmark||'';
 return{no:'NE-'+String(dt.getFullYear()).slice(2)+p(dt.getMonth()+1)+p(dt.getDate())+'-'+String(Math.floor(100+Math.random()*900)),issued:dt.toLocaleDateString('en-IN'),name:d.name,phone:d.phone,service:typeof selectedService!=='undefined'?selectedService:'',date:d.date,timing:d.eventTime,days:d.duration,place,total:t('paymentGrandTotal'),advance:t('advanceAmount')}}
function openReceipt(){const o=receiptFromForm();if(!window.NVQR)return false;const cv=buildReceipt(o);const old=$('nvRcpModal');if(old)old.remove();
 const m=document.createElement('div');m.id='nvRcpModal';m.style.cssText='position:fixed;inset:0;z-index:1700;background:#050308f2;overflow:auto;padding:14px;box-sizing:border-box';
 m.innerHTML='<div style="max-width:460px;margin:10px auto;background:#17111f;border:1px solid #9b7b43;border-radius:20px;padding:16px;color:#fbf7ff"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0;color:#f0cf7a">Your e-bill receipt</h3><button class="btn ghost" id="nvRcpX" type="button" style="padding:6px 12px">✕</button></div><p style="color:#b8adbf;font-size:.9rem;margin:8px 0">Step 1: tap <b>Send receipt on WhatsApp</b> and choose WhatsApp.<br>Step 2: pick our chat ('+esc(fmtPhone(NV.wa2))+') and tap Send.</p><img id="nvRcpImg" alt="E-bill receipt" style="width:100%;border-radius:14px;display:block"><div style="display:grid;gap:8px;margin-top:12px"><button class="btn" id="nvRcpShare" type="button">📤 Send receipt on WhatsApp</button><button class="btn ghost" id="nvRcpSave" type="button">⬇ Save receipt picture</button><button class="btn ghost" id="nvRcpChat" type="button">💬 Open WhatsApp chat with us</button></div><p id="nvRcpMsg" style="color:#b8adbf;font-size:.85rem" aria-live="polite"></p></div>';
 document.body.appendChild(m);$('nvRcpX').onclick=()=>m.remove();
 cv.toBlob(b=>{const url=URL.createObjectURL(b),name='receipt-'+o.no+'.png';$('nvRcpImg').src=url;
  const save=()=>{const a=document.createElement('a');a.href=url;a.download=name;a.click()};
  const short='Hello! I want to book '+(o.service||'a service')+' on '+(o.date||'')+'. My e-bill receipt '+o.no+' is attached.';
  $('nvRcpSave').onclick=()=>{save();$('nvRcpMsg').textContent='Saved. Now open WhatsApp and attach the picture from your gallery.'};
  $('nvRcpChat').onclick=()=>window.open('https://wa.me/'+NV.wa2+'?text='+encodeURIComponent(short),'_blank','noopener,noreferrer');
  $('nvRcpShare').onclick=async()=>{const f=new File([b],name,{type:'image/png'});try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:short});$('nvRcpMsg').textContent='Thank you! We will contact you soon.'}else{save();window.open('https://wa.me/'+NV.wa2+'?text='+encodeURIComponent(short),'_blank','noopener,noreferrer');$('nvRcpMsg').textContent='Receipt saved. In WhatsApp tap the + / 📎 and attach it from your gallery, then Send.'}}catch(e){}}},'image/png');
 return true}
(function(){const sk=$('skipPaymentContactManager');if(!sk)return;sk.addEventListener('click',e=>{if(typeof bookingText!=='undefined'&&!bookingText)return;if(window.NVQR){e.stopImmediatePropagation();e.preventDefault();openReceipt()}},true)})();
/* ---------- keep the booking when the customer switches to the UPI app and comes back ---------- */
const SNAP='nvPendingPayment',FORM='nvBookingForm';
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};const lsDel=k=>{try{localStorage.removeItem(k)}catch(e){}};
function saveSnapshot(){const n=advNum();if(!n)return;lsSet(SNAP,{t:Date.now(),service:(typeof selectedService!=='undefined'&&selectedService)||'',adv:n,total:($('paymentGrandTotal')||{}).textContent||'',text:(typeof bookingText!=='undefined'&&bookingText)||''});}
function watchPayment(){const pp=$('paymentPanel');if(!pp)return;new MutationObserver(()=>{if(!pp.hidden){refreshPayHelp();saveSnapshot();hideResume()}}).observe(pp,{attributes:true,attributeFilter:['hidden']})}
const FORM_IDS=['name','phone','date','eventTime','duration','landmark'];
function watchForm(){FORM_IDS.forEach(id=>{const e=$(id);if(e)e.addEventListener('input',()=>{const o=lsGet(FORM)||{};o[id]=e.value;o.t=Date.now();lsSet(FORM,o)})});
 const o=lsGet(FORM);if(o&&Date.now()-(o.t||0)<48*3600e3)FORM_IDS.forEach(id=>{const e=$(id);if(e&&!e.value&&o[id]!=null)e.value=o[id]})}
function hideResume(){const b=$('nvResume');if(b)b.remove()}
function showResume(){const sn=lsGet(SNAP);if(!sn||Date.now()-sn.t>48*3600e3||$('nvResume'))return;const pp=$('paymentPanel');if(pp&&!pp.hidden)return;
 const b=document.createElement('div');b.id='nvResume';b.style.cssText='position:fixed;left:10px;right:10px;bottom:10px;z-index:1500;background:#17111f;border:1px solid #e7bd73;border-radius:16px;padding:12px 14px;box-shadow:0 10px 40px #000c;color:#fbf7ff;display:flex;gap:10px;align-items:center;flex-wrap:wrap';
 b.innerHTML='<div style="flex:1;min-width:200px"><b>💳 Your booking is waiting for payment</b><br><small style="color:#b8adbf">'+esc(sn.service)+' · advance '+money(sn.adv)+'</small></div><button class="btn" id="nvResumeGo" type="button" style="padding:10px 14px">Continue</button><button class="btn ghost" id="nvResumeX" type="button" style="padding:10px 12px" aria-label="Dismiss">✕</button>';
 document.body.appendChild(b);$('nvResumeGo').onclick=openResume;$('nvResumeX').onclick=()=>{if(confirm('Remove this saved booking from this phone?')){lsDel(SNAP);hideResume()}}}
function openResume(){const sn=lsGet(SNAP);if(!sn)return;const old=$('nvResumeModal');if(old)old.remove();
 const m=document.createElement('div');m.id='nvResumeModal';m.style.cssText='position:fixed;inset:0;z-index:1600;background:#050308f2;overflow:auto;padding:14px;box-sizing:border-box';
 m.innerHTML='<div style="max-width:460px;margin:10px auto;background:#17111f;border:1px solid #9b7b43;border-radius:20px;padding:18px;color:#fbf7ff"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0;color:#f0cf7a">Continue your payment</h3><button class="btn ghost" id="nvRmClose" type="button" style="padding:6px 12px">✕</button></div><p style="color:#b8adbf;margin:8px 0">'+esc(sn.service)+' · Total '+esc(sn.total||'—')+'<br><b style="color:#ffe4a8">Pay now (40% advance): '+money(sn.adv)+'</b></p><div id="nvRmQr" style="background:#fff;border-radius:14px;padding:10px;text-align:center"></div><p style="color:#b8adbf;font-size:.85rem">Scan this QR with PhonePe / Google Pay. The amount is filled in. UPI ID: <b id="nvRmUpi"></b></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="nvRmCopyUpi" type="button" style="padding:9px 14px">Copy UPI ID</button><button class="btn ghost" id="nvRmCopyAmt" type="button" style="padding:9px 14px">Copy amount</button><button class="btn ghost" id="nvRmOpen" type="button" style="padding:9px 14px">Open UPI app</button></div><div style="margin-top:16px;border-top:1px solid #4a3d28;padding-top:14px"><b>✅ Already paid?</b><p style="color:#b8adbf;font-size:.85rem;margin:6px 0">Type the UTR / transaction ID from your UPI app and send it to us on WhatsApp. We check it in our bank app, then confirm your booking.</p><input id="nvRmUtr" placeholder="UTR / transaction ID" maxlength="30" style="margin-bottom:8px"><button class="btn" id="nvRmSend" type="button" style="width:100%">Send booking + UTR on WhatsApp</button><p id="nvRmMsg" style="color:#b8adbf;font-size:.85rem" aria-live="polite"></p></div></div>';
 document.body.appendChild(m);$('nvRmUpi').textContent=NV.upi;
 if(window.NVQR){const uri='upi://pay?'+new URLSearchParams({pa:NV.upi,pn:NV.upn,am:sn.adv.toFixed(2),cu:'INR',tn:'Advance '+(sn.service||'booking').slice(0,30)}).toString();const c=NVQR.canvas(uri,300,'M');c.style.cssText='width:min(100%,300px);height:auto';$('nvRmQr').appendChild(c);$('nvRmOpen').onclick=()=>{location.href=uri}}else $('nvRmOpen').style.display='none';
 $('nvRmClose').onclick=()=>m.remove();$('nvRmCopyUpi').onclick=e=>copyText(NV.upi,e.target);$('nvRmCopyAmt').onclick=e=>copyText(String(sn.adv),e.target);
 $('nvRmSend').onclick=()=>{const u=$('nvRmUtr').value.trim();if(u.length<6)return $('nvRmMsg').textContent='Please type the UTR / transaction ID (at least 6 characters).';
  const body=(sn.text||('Service: '+sn.service)).replace(/Booking status:.*$/m,'Booking status: PENDING — awaiting payment verification / manager confirmation.')+'\n\nAdvance paid: '+money(sn.adv)+'\nUTR / transaction ID: '+u+'\n\nPlease verify the payment and confirm my booking.';
  window.open('https://wa.me/'+NV.wa2+'?text='+encodeURIComponent(body),'_blank','noopener,noreferrer');$('nvRmMsg').textContent='WhatsApp opened. Please tap Send. Your booking is confirmed only after we verify the payment.'}}
window.addEventListener('pageshow',()=>showResume());document.addEventListener('visibilitychange',()=>{if(!document.hidden)showResume()});
setupPayHelp();watchPayment();watchForm();showResume();
function renderAll(){if(!SITE)return;wrapSelect();refreshPayHelp();checkBooked();applyServices();applyTexts();applySocial();applyLayout();applySettings()}
/* ---------- admin entry: five taps on the footer line ---------- */
function openAdmin(){const m=$('adminModal');m.classList.add('open');if(window.KdhAdmin){window.KdhAdmin.show();return}
 const s=document.createElement('script');s.src='admin.js?v=1.0';s.onload=()=>window.KdhAdmin.show();s.onerror=()=>{$('adminRoot').innerHTML='<p class="adm-help">Could not load the admin tools. Check your internet and try again.</p>'};document.head.appendChild(s)}
(function(){const t=$('adminTrigger');if(!t)return;let first=0,n=0;
 function tap(e){if(e)e.preventDefault();const now=Date.now();if(!first||now-first>5000){first=now;n=1;return}n++;if(n>=5){first=0;n=0;openAdmin()}}
 t.addEventListener('click',tap);t.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')tap(e)});
 const q=new URLSearchParams(location.search);if(q.get('admin')==='qr'){q.delete('admin');history.replaceState({},document.title,location.pathname+(q.toString()?'?'+q:'')+location.hash);window.addEventListener('load',openAdmin)}})();
window.NVK={buildReceipt,LAYOUT_ITEMS,getSite:()=>SITE,setSite:d=>{SITE=normalize(d);renderAll()},renderAll,previews,setAdminMode:v=>{ADMIN=!!v;renderAll()},esc,src,ytId,httpsUrl,money};
(async function boot(){
 try{const r=await fetch('site.json?cb='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error(r.status);SITE=normalize(await r.json())}
 catch(e){console.warn('site.json not loaded — showing the built-in page.',e);SITE=normalize(null)}
 renderAll()})();
})();
