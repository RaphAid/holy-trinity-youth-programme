'use strict';
/* Independent local-only bulletin studio. No write endpoint, registration collection, or account required. */
window.createBulletinStudio=function(ctx){
const {P,events,esc,render,toast,download:downloadPublic}=ctx;
const $=s=>document.querySelector(s);
const STORAGE_KEY='holy-trinity-society.public-bulletins.v1';
let localEditions=[],storageNotice='';

const button=(label,action,id='',cls='secondary')=>'<button type="button" class="button '+(cls==='primary'?'dark':cls)+'" data-studio-action="'+esc(action)+'" data-studio-id="'+esc(id)+'">'+esc(label)+'</button>';
const download=(text,name,type)=>downloadPublic(name,text,type);
const outlineList=()=>P.serviceOutlines||[];
const allEvents=()=>events;
const editEnabled=()=>true;
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fmtDate=new Intl.DateTimeFormat('en-CA',{dateStyle:'long',timeZone:'UTC'});
const dateOf=d=>new Date(d+'T12:00:00Z');
const templateClock=(start,offset)=>{let [h,m]=start.split(':').map(Number);const n=h*60+m+offset;h=Math.floor(n/60)%24;m=n%60;return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')+(n>=1440?' (next day)':'');};
const PDF_URL='./member-registration-form.pdf';
const WHATSAPP_QR={url:"https://chat.whatsapp.com/Hzjmy4cjULeGO8mOUR0QA4?s=sw&p=a&iam=2",image:'./whatsapp-group-qr.png'}; // Configure only after verified church group invitation and QR PNG are provided.
const PDF_PUBLIC_URL='https://raphaid.github.io/holy-trinity-youth-programme/member-registration-form.pdf';
const BULLETIN_TYPES=['Sunday Worship Service','Half-night prayer','Other programme'];
const BULLETIN_PAPERS=['A4','A5','Letter','Half-letter','Legal'];
const BULLETIN_ORGS=['Methodist Youth Fellowship',"Methodist Girls' Fellowship",'Brigade'];
const BULLETIN_MINISTRIES=['Echoes of Praise Band','Teaching & Preaching','Technical','Media & Publicity','Ushering','Welfare / Hospitality','Prayer','Outreach'];
const STUDIO={draft:null,dirty:false,saving:false,error:''};
const studioClone=o=>JSON.parse(JSON.stringify(o));
function studioTemplate(id){
 const o=outlineList().find(x=>x.id===id);
 return o?{start:o.start,rows:studioClone(o.items)}:{start:'08:30',rows:[{duration:5,activity:'Welcome and opening prayer',lead:'',notes:''},{duration:15,activity:'Main programme',lead:'',notes:''},{duration:5,activity:'Closing prayer',lead:'',notes:''}]};
}
function studioNew(template='sunday'){
 const t=studioTemplate(template),upcoming=allEvents().find(e=>e.kind==='sunday'&&e.date>=today());
 STUDIO.draft={id:'',type:template==='half-night'?'Half-night prayer':template==='blank'?'Other programme':'Sunday Worship Service',paper:'Letter',layout:'booklet',orientation:'landscape',includeNotes:false,date:upcoming?.date||'2027-01-03',start:t.start,title:template==='half-night'?'Half-Night Prayer':template==='blank'?'Special Programme':'Sunday Worship Service',theme:'',scripture:'',minister:'',venue:'',coverNote:'',rows:t.rows,prayers:['Give thanks for God’s grace and provision.','Pray for the Church, young people and families.','Pray for the sick, those in need, peace and our community.'],groups:[...BULLETIN_ORGS,...BULLETIN_MINISTRIES],invitation:'Discover a place to belong, grow and serve. Speak with a ministry leader to learn more.',extra:''};
 STUDIO.dirty=true;STUDIO.error='';
}
function studioLoad(id,duplicate=false){
 const d=localEditions.find(x=>x.id===id);if(!d)return;
 STUDIO.draft=studioClone(d);STUDIO.draft.layout=STUDIO.draft.layout||'pages';STUDIO.draft.includeNotes=typeof STUDIO.draft.includeNotes==='boolean'?STUDIO.draft.includeNotes:STUDIO.draft.layout!=='booklet';if(STUDIO.draft.type==='Sunday church service')STUDIO.draft.type='Sunday Worship Service';if(STUDIO.draft.title==='Sunday Church Service')STUDIO.draft.title='Sunday Worship Service';if(duplicate){STUDIO.draft.id='';STUDIO.draft.title+=' (copy)';}STUDIO.dirty=duplicate;STUDIO.error='';
}
const studioInput=(label,name,value,type='text',extra='')=>'<label class="studio-field"><span>'+esc(label)+'</span><input name="'+esc(name)+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const studioArea=(label,name,value,max=1200)=>'<label class="studio-field wide"><span>'+esc(label)+'</span><textarea maxlength="'+max+'" name="'+esc(name)+'">'+esc(value)+'</textarea></label>';
const studioSelect=(label,name,values,value)=>'<label class="studio-field"><span>'+esc(label)+'</span><select name="'+esc(name)+'">'+values.map(v=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(name==='layout'?(v==='booklet'?'Folded booklet (front/back, 2-up)':'Individual pages'):v)+'</option>').join('')+'</select></label>';
const studioGroup=(group,d)=>'<label class="studio-check"><input type="checkbox" name="group" value="'+esc(group)+'" '+(d.groups.includes(group)?'checked':'')+'><span>'+esc(group)+'</span></label>';
function studioList(){
 const editions=localEditions.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.updatedAt.localeCompare(a.updatedAt));
 return '<div class="studio-editions"><div class="sectionTitle"><div><h2>Saved editions</h2><p class="sub">Choose a dated edition, or start a new one from an existing template.</p></div>'+button('New bulletin','studioNew','sunday','primary',true)+'</div><p class="mini">'+esc(storageNotice||'Saved editions live only on this browser and device.')+'</p><div class="actions studio-import"><label class="studio-field"><span>Import previously exported edition (.json)</span><input type="file" id="studioImport" accept="application/json,.json"></label></div>'+(editions.length?'<div class="studio-edition-grid">'+editions.map(d=>'<article class="studio-edition '+(STUDIO.draft?.id===d.id?'current':'')+'"><span class="smalllabel">'+esc(fmtDate.format(dateOf(d.date)))+' · '+esc(d.type)+'</span><h3>'+esc(d.title)+'</h3><p>'+esc(d.paper)+' · '+esc(d.orientation)+' · '+d.rows.length+' programme rows</p><div class="actions">'+button('Open / edit','studioOpen',d.id)+button('Duplicate','studioDuplicate',d.id,'secondary',true)+button('Remove local copy','studioDelete',d.id,'danger')+'</div></article>').join('')+'</div>':'<div class="empty">No saved bulletins yet. Choose a template to create your first edition.</div>')+'</div>';
}
function bulletin(){
 if(!STUDIO.draft){studioNew('sunday');STUDIO.dirty=false;}
 const d=STUDIO.draft,known=[...BULLETIN_ORGS,...BULLETIN_MINISTRIES],other=d.groups.filter(g=>!known.includes(g));
 const rows=d.rows.map((r,i)=>'<div class="studio-row"><div class="studio-row-top"><strong>Programme item '+(i+1)+'</strong><div class="actions">'+button('↑','studioUp',String(i))+button('↓','studioDown',String(i))+button('Remove','studioRemove',String(i),'danger',true)+'</div></div><div class="studio-fields row-fields">'+studioInput('Minutes','r'+i+'duration',r.duration,'number','min="1" max="180" required')+studioInput('Activity','r'+i+'activity',r.activity,'text','maxlength="180" required')+studioInput('Lead / responsibility','r'+i+'lead',r.lead,'text','maxlength="120"')+studioArea('Programme notes (optional)','r'+i+'notes',r.notes,250)+'</div></div>').join('');
 const qrNote='The QR opens the public registration landing page, with a blank printable form to return directly to the church welcome team. Online submission is not available yet.';
 return '<div class="program-hero studio-hero"><span class="eyebrow">Create · edit · preview · print</span><h2>Bulletin &amp; Programme Studio</h2><p>Prepare dated service programmes with a church-branded cover, order of service, weekly prayers and ministries. Save in this browser, or print a clean PDF.</p><div class="actions">'+button('Sunday Worship Service','studioNew','sunday','primary',true)+button('First Sunday','studioNew','first-sunday','primary',true)+button('Half-night prayer','studioNew','half-night','primary',true)+button('Other programme','studioNew','blank','primary',true)+'</div></div>'+
 '<div class="notice studio-privacy"><div><strong>Your draft stays in this browser.</strong> No account, cloud sync or submission. Anyone using this browser profile may see locally saved editions. Export a JSON backup before clearing browser storage; never include personal registration details or confidential pastoral information.</div></div>'+studioList()+'<div class="studio-workspace"><div class="studio-editor"><div class="sectionTitle"><div><span class="smalllabel">EDITOR</span><h2>'+esc(d.id?'Edit saved edition':'New bulletin draft')+'</h2><p id="studioDirty" class="sub">'+(STUDIO.dirty?'Unsaved draft':d.id?'Saved locally':'New unsaved draft')+'</p></div></div><div id="studioError" class="error" role="alert">'+esc(STUDIO.error)+'</div><form id="studioForm"><fieldset '+(!editEnabled()?'disabled':'')+'><div class="studio-print-settings"><h3>Print layout &amp; physical sheet</h3><div class="studio-fields">'+studioSelect('Layout','layout',['booklet','pages'],d.layout||'pages')+studioSelect('Physical sheet size','paper',BULLETIN_PAPERS,d.paper)+studioSelect('Orientation (individual pages)','orientation',['portrait','landscape'],d.layout==='booklet'?'landscape':d.orientation)+'</div><label class="studio-check print-notes-choice"><input type="checkbox" name="includeNotes" '+((d.includeNotes??d.layout!=='booklet')?'checked':'')+'><span>Include programme notes in printed programme (may add continuation pages)</span></label><p class="mini">Booklet: two logical pages per side, landscape physical sheet. Print double-sided, <b>flip on short edge</b>, then fold in half. Individual pages: choose portrait or landscape. More than four logical pages are automatically padded to complete booklet sheets; preview shows the exact front/back order.</p></div><details class="studio-block" open><summary><span>01</span> Cover page</summary><div class="studio-fields">'+studioSelect('Document type','type',BULLETIN_TYPES,d.type)+studioInput('Bulletin title','title',d.title,'text','maxlength="180" required')+studioInput('Date','date',d.date,'date','required')+studioInput('Start time (Montréal)','start',d.start,'time','required')+studioInput('Theme','theme',d.theme,'text','maxlength="220"')+studioInput('Scripture reference','scripture',d.scripture,'text','maxlength="180"')+studioInput('Minister / service lead','minister',d.minister,'text','maxlength="180"')+studioInput('Venue','venue',d.venue,'text','maxlength="180"')+studioArea('Cover message (optional)','coverNote',d.coverNote,350)+'</div></details><details class="studio-block" open><summary><span>02</span> Main programme</summary><div class="studio-template-toolbar"><div class="studio-fields"><label class="studio-field"><span>Start from a reusable outline</span><select id="studioTemplate"><option value="sunday">Sunday Worship Service</option><option value="first-sunday">First-Sunday Communion coordination</option><option value="half-night">Half-night prayer</option><option value="blank">Basic programme</option></select></label></div>'+button('Load template','studioApplyTemplate','','secondary',true)+'</div>'+rows+'<div class="actions">'+button('+ Add programme item','studioAdd','','primary',true)+'</div></details><details class="studio-block" open><summary><span>03</span> Prayers for the week</summary>'+studioArea('One prayer focus per line','prayers',d.prayers.join('\n'),2400)+'</details><details class="studio-block" open><summary><span>04</span> Joining organizations &amp; ministries</summary><h3>Church organizations</h3><div class="studio-choices">'+BULLETIN_ORGS.map(g=>studioGroup(g,d)).join('')+'</div><h3>Ministries &amp; teams</h3><div class="studio-choices">'+BULLETIN_MINISTRIES.map(g=>studioGroup(g,d)).join('')+'</div>'+studioArea('Other organizations / ministries, one per line','otherGroups',other.join('\n'),1200)+studioArea('Invitation to serve','invitation',d.invitation,400)+ '<p class="mini">'+esc(qrNote)+'</p><a class="button secondary small" href="'+PDF_URL+'" download>Download blank registration form (PDF)</a></details><details class="studio-block"><summary><span>05</span> Optional announcements page</summary>'+studioArea('Announcements, next steps or other approved information','extra',d.extra,1200)+'</details></fieldset></form><div class="studio-savebar">'+button(STUDIO.saving?'Saving…':'Save locally','studioSave','','primary',true)+button('Print / Save as PDF','studioPrint')+button('Download printable HTML','studioDownload')+button('Export editable JSON','studioExport')+'</div><p class="mini">Your local draft is never sent to the church. Do not include confidential pastoral records, sensitive prayer requests or personal details of new members in a bulletin.</p></div><div class="studio-preview-wrap"><div class="sectionTitle"><div><span class="smalllabel">LIVE PREVIEW</span><h2>Printable programme</h2></div>'+button('Print / Save PDF','studioPrint')+'</div><div id="studioPreview"></div></div></div>';
}
function studioCollect(){
 const d=STUDIO.draft,form=$('#studioForm');if(!d||!form||!editEnabled())return d;
 const f=new FormData(form),v=Object.fromEntries(f);for(const n of ['title','type','paper','orientation','layout','date','start','theme','scripture','minister','venue','coverNote','invitation','extra'])d[n]=String(v[n]??(n==='orientation'?'landscape':''));
 d.rows=d.rows.map((r,i)=>({duration:Number(v['r'+i+'duration']),activity:String(v['r'+i+'activity']??''),lead:String(v['r'+i+'lead']??''),notes:String(v['r'+i+'notes']??'')}));
 const lines=s=>String(s||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(d.layout==='booklet')d.orientation='landscape';d.layout=d.layout==='booklet'?'booklet':'pages';d.includeNotes=f.has('includeNotes');const orient=form.querySelector('[name=orientation]');if(orient){orient.value=d.orientation;orient.disabled=d.layout==='booklet';}d.prayers=lines(v.prayers);d.groups=[...new Set([...f.getAll('group'),...lines(v.otherGroups)])];return d;
}
function studioChanged(){if(!editEnabled())return;studioCollect();STUDIO.dirty=true;STUDIO.error='';const label=$('#studioDirty');if(label)label.textContent='Unsaved draft';const err=$('#studioError');if(err)err.textContent='';studioPreview();}
function studioValidate(d){
 if(!d.title.trim()||!d.date||!Number.isFinite(Date.parse(d.date+'T00:00:00Z'))||!new Date(d.date+'T00:00:00Z').toISOString().startsWith(d.date)||! /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(d.start))throw Error('Enter the title, date and start time.');
 if(!d.rows.length||d.rows.length>30||d.rows.some(r=>!r.activity.trim()||!Number.isInteger(r.duration)||r.duration<1||r.duration>180))throw Error('Each programme row requires an activity and 1–180 minutes (max. 30 rows).');
 if(d.rows.reduce((n,r)=>n+r.duration,0)>480)throw Error('The entire programme must be eight hours or shorter.');
 if(d.prayers.length>12||d.groups.length>24)throw Error('Use up to 12 prayer focuses and 24 organizations/ministries.');
 if(!BULLETIN_TYPES.includes(d.type)||!BULLETIN_PAPERS.includes(d.paper)||!['portrait','landscape'].includes(d.orientation))throw Error('Select valid document type, paper size and orientation.');
}
function studioPaperClass(d){return 'paper-'+d.paper.toLowerCase().replace(/[^a-z0-9]/g,'')+'-'+(d.layout==='booklet'?'landscape':d.orientation);}
function studioBrand(){
 const logos=[...document.querySelectorAll('.brand-logos img')];return '<div class="bulletin-logos">'+logos.map(img=>'<img src="'+esc(img.src)+'" alt="'+esc(img.alt)+'">').join('')+'</div><div class="bulletin-brand"><strong>Ghana Methodist Church</strong><span>North American Diocese</span><span>Youth Development Ministry</span><strong>Holy Trinity Society</strong><span>Montréal</span></div>';
}
function studioWhatsAppQR(){if(!/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]+(?:\?.*)?$/.test(WHATSAPP_QR.url)||!WHATSAPP_QR.image)return '';return '<div class="bulletin-qr whatsapp-qr"><img src="'+esc(WHATSAPP_QR.image)+'" alt="Scan to join Holy Trinity church WhatsApp group"><div><h3>Church WhatsApp group</h3><p>Scan to join the church group.</p><a href="'+esc(WHATSAPP_QR.url)+'">Open group invitation</a></div></div>';}
function studioDocument(d){
 const total=d.rows.reduce((a,r)=>a+(Number.isFinite(r.duration)?r.duration:0),0);let elapsed=0;
 const date=d.date&&Number.isFinite(Date.parse(d.date+'T12:00:00Z'))?fmtDate.format(dateOf(d.date)):'Date to confirm';
 const clock=offset=>/^\d{2}:\d{2}$/.test(d.start)?templateClock(d.start,offset):'—';
 const booklet=d.layout==='booklet',includeNotes=d.includeNotes??!booklet;
 const compactClock=offset=>{if(!/^\d{2}:\d{2}$/.test(d.start))return '—';const [h,m]=d.start.split(':').map(Number),n=h*60+m+offset;return String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+(n>=1440?'+':'');};
 const rows=d.rows.map((r,i)=>{const from=booklet?compactClock(elapsed):clock(elapsed);elapsed+=Number.isFinite(r.duration)?r.duration:0;const to=booklet?compactClock(elapsed):clock(elapsed);return '<tr><td><span class="row-time">'+esc(from)+(booklet?'–':' – ')+esc(to)+'</span>'+(booklet?'':'<small>'+esc(r.duration||0)+' min</small>')+'</td><td><b>'+esc(r.activity||'Programme item')+'</b>'+(includeNotes&&r.notes?'<p>'+esc(r.notes)+'</p>':'')+'</td><td>'+esc(r.lead||'—')+'</td></tr>';});
 const page=(name,body)=>'<section class="bulletin-page"><header class="bulletin-page-head"><span>HOLY TRINITY SOCIETY</span><span>'+esc(date)+'</span></header><h2>'+esc(name)+'</h2>'+body+'<footer class="bulletin-foot">Ghana Methodist Church · Youth Development Ministry · Montréal</footer></section>';
 const org=d.groups.filter(g=>BULLETIN_ORGS.includes(g)),ministries=d.groups.filter(g=>!BULLETIN_ORGS.includes(g));
 const list=items=>items.length?'<ul>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p>No selections listed for this edition.</p>';

 const cover='<section class="bulletin-page cover-page'+((d.title+d.theme+d.scripture+d.minister+d.venue+d.coverNote).length>300?' cover-dense':'')+'">'+studioBrand()+'<div class="cover-divider"></div><div class="cover-inner"><span class="cover-kicker">'+esc(d.type==='Sunday Worship Service'?'Weekly worship bulletin':d.type)+'</span><h1>'+esc(d.title||'Church programme')+'</h1>'+(d.theme?'<h2>'+esc(d.theme)+'</h2>':'')+(d.scripture?'<p class="cover-scripture">'+esc(d.scripture)+'</p>':'')+'<div class="cover-date">'+esc(date)+'<span>'+esc(clock(0))+' · Montréal (ET)</span></div>'+(d.venue?'<p><b>Venue:</b> '+esc(d.venue)+'</p>':'')+(d.minister?'<p><b>Minister / service lead:</b> '+esc(d.minister)+'</p>':'')+(d.coverNote?'<p class="cover-note">'+esc(d.coverNote)+'</p>':'')+'</div><div class="cover-art"><img src="./youth-worship.webp" alt="" aria-hidden="true"><div class="cover-art-edge"></div><span class="cover-art-caption">Worship · Word · Fellowship</span></div><div class="cover-bottom">Welcome to Holy Trinity Society · Montréal</div></section>';

 const small=['A5','Half-letter'].includes(d.paper);
 // Compact standard editions remain four logical pages. Longer items get continuation pages; no content dropped.
 const programmeLimit=includeNotes?(small?4:6):(small?7:10),prayerLimit=small?4:7;
 const pack=(items,limit,budget,weight)=>{const out=[];let group=[],used=0;items.forEach((item,i)=>{const n=weight(item,i);if(group.length&&(group.length>=limit||used+n>budget)){out.push(group);group=[];used=0;}group.push(item);used+=n;});if(group.length)out.push(group);return out.length?out:[[]];};
 const rowChunks=booklet?pack(rows,programmeLimit,includeNotes?(small?560:900):(small?500:800),(_,i)=>d.rows[i].activity.length+d.rows[i].lead.length+(includeNotes?d.rows[i].notes.length:0)):[rows];
 const programmes=rowChunks.map((rs,i)=>page('Order of service'+(rowChunks.length>1?' · '+(i+1)+'/'+rowChunks.length:''),'<div class="bulletin-meta"><span>'+esc(clock(0))+' – '+esc(clock(total))+' · Montréal (ET)</span><b>'+total+' minutes</b></div>'+(booklet?'<p class="compact-time-note">Montréal local time (24-hour); + indicates next day.</p>':'')+'<table class="bulletin-table'+(booklet&&!includeNotes?' compact-programme':'')+'"><thead><tr><th>'+ (booklet?'Time (ET · 24h)':'Time') +'</th><th>Programme</th><th>Lead</th></tr></thead><tbody>'+rs.join('')+'</tbody></table>'));
 const prayerChunks=booklet?pack(d.prayers,prayerLimit,small?470:800,p=>p.length):[d.prayers];
 const prayers=prayerChunks.map((ps,i)=>page('Prayers for the week'+(prayerChunks.length>1?' · '+(i+1)+'/'+prayerChunks.length:''),ps.length?'<ol class="prayer-list">'+ps.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ol>':'<p>Prayer focuses to be provided by the service leader.</p>'));
 let ministryChunks=booklet?pack(ministries,small?8:12,small?290:500,m=>m.length):[ministries];
 const ministryPages=ministryChunks.map((ms,i)=>page(i===ministryChunks.length-1?'Find your place. Grow & serve.':'Ministries & teams · continued','<p>'+esc(d.invitation)+'</p><div class="bulletin-join"><div><h3>Church organizations</h3>'+list(org)+'</div><div><h3>Ministries & teams</h3>'+list(ms)+'</div></div>'+(i===ministryChunks.length-1?'<div class="bulletin-qr-pair">'+'<div class="bulletin-qr"><img src="./member-registration-qr.png" alt="Scan for member registration / printable form"><div><h3>New members — welcome!</h3><p>Scan for the printable registration form. Return it to the church welcome team.</p><a href="https://raphaid.github.io/holy-trinity-youth-programme/registration.html">Open registration page</a></div></div>'+studioWhatsAppQR()+'</div>':'')));
 const extraTexts=d.extra.trim()?(booklet?pack(d.extra.trim().split(/\s+/),999,small?450:800,w=>w.length+1).map(words=>words.join(' ')):[d.extra]):[];const extra=extraTexts.map((text,i)=>page('Announcements & next steps'+(extraTexts.length>1?' · '+(i+1)+'/'+extraTexts.length:''),'<div class="bulletin-extra">'+esc(text)+'</div>'));
 const pages=[cover,...programmes,...prayers,...extra,...ministryPages];
 if(!booklet)return '<div class="bulletin-document '+studioPaperClass(d)+'">'+pages.join('')+'</div>';
 const back=pages.pop();while((pages.length+1)%4!==0)pages.push('<section class="bulletin-page booklet-blank" aria-label="Intentional blank booklet panel"></section>');pages.push(back);
 const sides=[];const n=pages.length;
 function side(sheet,label,left,right){return '<div class="booklet-side-wrap"><div class="booklet-side-label">Sheet '+sheet+' · '+label+' · pages '+(left+1)+' & '+(right+1)+'</div><div class="booklet-side" data-booklet-left="'+(left+1)+'" data-booklet-right="'+(right+1)+'"><div class="booklet-panel">'+pages[left]+'</div><div class="booklet-panel">'+pages[right]+'</div></div></div>';}
 for(let i=0;i<n/4;i++){sides.push(side(i+1,'front',n-1-2*i,2*i),side(i+1,'back',2*i+1,n-2-2*i));}
 return '<div class="bulletin-document booklet-document '+studioPaperClass(d)+'">'+sides.join('')+'</div>';

}
function studioPreview(){const root=$('#studioPreview');if(!root||!STUDIO.draft)return;const orient=document.querySelector('#studioForm [name=orientation]');if(orient){orient.disabled=STUDIO.draft.layout==='booklet';if(orient.disabled)orient.value='landscape';}root.innerHTML='<div class="studio-print-note">'+esc(STUDIO.draft.paper)+' · '+esc(STUDIO.draft.layout==='booklet'?'Landscape folded booklet (2-up)':'Individual pages · '+STUDIO.draft.orientation)+' · '+'Local draft · registration QR (printable form)'+'</div>'+studioDocument(STUDIO.draft);}
const studioDiscard=()=>!STUDIO.dirty||confirm('Discard this unsaved bulletin draft?');
function studioPrint(){
 const d=studioCollect();studioValidate(d);const root=$('#bulletinPrintRoot');root.innerHTML=studioDocument(d);root.removeAttribute('aria-hidden');document.body.classList.add('printing-bulletin');
 const clean=()=>{document.body.classList.remove('printing-bulletin');root.setAttribute('aria-hidden','true');root.innerHTML='';};
 window.addEventListener('afterprint',clean,{once:true});
 try{window.print()}catch(e){clean();throw e}
}
async function studioDownload(){
 const d=studioCollect();studioValidate(d);
 const [r,...logoResponses]=await Promise.all([fetch('./bulletin.css'),fetch('./methodist-church.jpeg'),fetch('./north-america-diocese.jpeg'),fetch('./youth-worship.webp'),fetch('./member-registration-qr.png'),...(studioWhatsAppQR()?[fetch(WHATSAPP_QR.image)]:[])]);
 if(!r.ok||logoResponses.some(x=>!x.ok))throw Error('Unable to prepare printable assets. Try printing instead.');
 const css=await r.text();let doc=studioDocument(d);
 const imgs=[...document.querySelectorAll('.brand-logos img')];
 for(let i=0;i<logoResponses.length;i++){const bytes=new Uint8Array(await logoResponses[i].arrayBuffer());let binary='';for(let j=0;j<bytes.length;j+=8192)binary+=String.fromCharCode(...bytes.subarray(j,j+8192));doc=doc.replace(i<2?esc(imgs[i].src):i===2?'./youth-worship.webp':i===3?'./member-registration-qr.png':esc(WHATSAPP_QR.image),'data:image/'+(i<2?'jpeg':i===2?'webp':'png')+';base64,'+btoa(binary));}
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(d.title)+'</title><style>'+css.replace(/<\/style/gi,'<\\/style')+'</style></head><body class="standalone-bulletin"><div class="studio-print-note">Open browser Print / Save PDF. Select '+esc(d.paper)+' · '+esc(d.layout==='booklet'?'landscape, double-sided, flip on short edge':d.orientation)+'.</div>'+doc+'</body></html>';
 download(html,'Holy_Trinity_'+d.date+'_bulletin.html','text/html;charset=utf-8');
}
function studioNormalize(raw,keepId=false){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid bulletin edition.');
 const take=(v,n)=>typeof v==='string'?v.slice(0,n):'';
 const list=(v,max,n)=>Array.isArray(v)?v.slice(0,max).map(x=>take(x,n)).filter(Boolean):[];
 const out={id:keepId?take(raw.id,64):'',type:raw.type==='Sunday church service'?'Sunday Worship Service':take(raw.type,50),paper:take(raw.paper,20),orientation:raw.layout==='booklet'?'landscape':take(raw.orientation,20),layout:raw.layout==='booklet'?'booklet':'pages',includeNotes:typeof raw.includeNotes==='boolean'?raw.includeNotes:raw.layout!=='booklet',date:take(raw.date,10),start:take(raw.start,5),title:raw.title==='Sunday Church Service'?'Sunday Worship Service':take(raw.title,180),theme:take(raw.theme,220),scripture:take(raw.scripture,180),minister:take(raw.minister,180),venue:take(raw.venue,180),coverNote:take(raw.coverNote,350),rows:Array.isArray(raw.rows)?raw.rows.map(x=>({duration:Number(x?.duration),activity:take(x?.activity,180),lead:take(x?.lead,120),notes:take(x?.notes,250)})):[],prayers:list(raw.prayers,12,220),groups:list(raw.groups,24,120),invitation:take(raw.invitation,400),extra:take(raw.extra,1200),createdAt:take(raw.createdAt,40),updatedAt:take(raw.updatedAt,40)};
 studioValidate(out);return out;
}
function studioPersist(next){
 if(next.length>75)throw Error('This browser has reached the 75-edition limit. Export and remove old editions.');
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next));}catch{throw Error('Could not save to this browser. Export the editable JSON instead.');}
 localEditions=next;storageNotice='';
}
async function studioImport(file){
 try{if(!file)return;if(file.size>100000)throw Error('File too large for a bulletin edition.');const raw=JSON.parse(await file.text());if(raw.format!=='holy-trinity-bulletin-v1')throw Error('Choose a JSON edition exported by this studio.');if(!studioDiscard())return;STUDIO.draft=studioNormalize(raw.edition);STUDIO.dirty=true;STUDIO.error='';render();toast('Edition imported as a new local draft. Save locally when ready.');}
 catch(e){const err=$('#studioError');if(err)err.textContent=e.message;else toast(e.message);}
}
async function studioAction(a,id){
 if(STUDIO.saving)return;
 try{
  if(['studioNew','studioOpen','studioDuplicate'].includes(a)){if(!studioDiscard())return;if(a==='studioNew'){if(!editEnabled())return;studioNew(id)}else {if(a==='studioDuplicate'&&!editEnabled())return;studioLoad(id,a==='studioDuplicate');}render();return;}
  if(a==='studioPrint'){studioPrint();return;}if(a==='studioDownload'){await studioDownload();return;}
  if(!editEnabled())return;
  const d=studioCollect();
  if(a==='studioSave'){
   studioValidate(d);const now=new Date().toISOString(),value=studioNormalize(d,true);
   value.id=d.id||('B'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(16).slice(2)));value.createdAt=d.createdAt||now;value.updatedAt=now;
   const next=localEditions.filter(x=>x.id!==value.id);next.unshift(value);studioPersist(next);
   STUDIO.draft=studioClone(value);STUDIO.dirty=false;STUDIO.error='';render();toast('Edition saved in this browser.');return;
  }
  if(a==='studioExport'){studioValidate(d);download(JSON.stringify({format:'holy-trinity-bulletin-v1',edition:studioNormalize(d)},null,2),'Holy_Trinity_'+d.date+'_bulletin.json','application/json');toast('Editable edition exported.');return;}
  if(a==='studioDelete'){if(!confirm('Remove this edition from this browser? Download a JSON backup first if needed.'))return;studioPersist(localEditions.filter(x=>x.id!==id));if(STUDIO.draft?.id===id)studioNew();render();toast('Local edition removed.');return;}
  if(a==='studioApplyTemplate'){if(!confirm('Replace current programme rows and start time with the selected reusable outline?'))return;const t=studioTemplate($('#studioTemplate').value);d.rows=t.rows;d.start=t.start;}
  if(a==='studioAdd'&&d.rows.length<30)d.rows.push({duration:5,activity:'',lead:'',notes:''});
  const i=Number(id);if(a==='studioRemove'&&d.rows.length>1)d.rows.splice(i,1);
  if(a==='studioUp'&&i>0)[d.rows[i-1],d.rows[i]]=[d.rows[i],d.rows[i-1]];
  if(a==='studioDown'&&i<d.rows.length-1)[d.rows[i+1],d.rows[i]]=[d.rows[i],d.rows[i+1]];
  STUDIO.dirty=true;STUDIO.error='';render();
 }catch(e){STUDIO.saving=false;STUDIO.error=e.message;const form=$('#studioForm');if(form&&editEnabled())form.querySelector('fieldset').disabled=false;const saveBtn=document.querySelector('[data-studio-action=studioSave]');if(saveBtn){saveBtn.disabled=!editEnabled();saveBtn.textContent='Save locally';}const x=$('#studioError');if(x){x.textContent=e.message;x.scrollIntoView({block:'nearest'});}else toast(e.message);}
}

try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed)&&parsed.length<=75)localEditions=parsed.map(x=>studioNormalize(x,true));else throw Error('Invalid saved format.');}}catch(e){storageNotice='Local edition storage is unavailable or invalid. Export a JSON copy to keep your work.';}
return {view:bulletin,preview:studioPreview,action:studioAction,changed:studioChanged,importFile:studioImport,newTemplate:id=>{if(!studioDiscard())return false;studioNew(id);return true;}};
};
