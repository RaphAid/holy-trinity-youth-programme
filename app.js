(() => {
  'use strict';
  const P = window.MINISTRY_PLAN;
  if (!P) { document.querySelector('#view').textContent='Programme data could not load.'; return; }
  const $=s=>document.querySelector(s);
  const $$=s=>[...document.querySelectorAll(s)];
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const months=P.months;
  const events=[...months.flatMap(m=>m.weeks.map(e=>({...e,type:'Sunday session',kind:'sunday'}))),...P.special.map(e=>({...e,kind:e.id.startsWith('N')?'course':(e.type==='Personal development training'||P.development.events.some(d=>d.id===e.id))?'training':e.afterService?'fellowship':'special'}))].sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start)||a.id.localeCompare(b.id));
  const byId=Object.fromEntries(events.map(e=>[e.id,e]));
  const courseById=Object.fromEntries(P.newcomer.weeks.map(e=>[e.id,e]));
  const trainingById=Object.fromEntries(P.development.events.map(e=>[e.id,e]));
  const pillarById=Object.fromEntries(P.pillars.map(p=>[p.id,p]));
  const BASE_URL='https://raphaid.github.io/holy-trinity-youth-programme/';
  const CALENDAR_URL=BASE_URL+'calendar.ics';
  const viewNames={overview:'Overview',calendar:'Annual calendar',reminders:'Calendar & reminders',discover:'Discover Jesus',development:'Grow & lead',vision:'Vision & strategy',carols:'Carols Day',bulletin:'Bulletin & Programme Studio',resources:'Resources'};
  const kindLabels={sunday:'Sunday worship',course:'Discover Jesus',training:'Training / career',fellowship:'Fellowship / networking',special:'Special programme'};
  const shortKind={sunday:'Youth worship',course:'Jesus course',training:'Training',fellowship:'Fellowship',special:'Special'};
  const state={view:'overview',month:1,query:'',kind:'all',pillar:'all',calendarView:'calendar',motionPaused:window.matchMedia('(prefers-reduced-motion: reduce)').matches};
  const fmtDate=(iso,opts={month:'short',day:'numeric',year:'numeric'})=>new Intl.DateTimeFormat('en-CA',{...opts,timeZone:'UTC'}).format(new Date(iso+'T12:00:00Z'));
  const fmtTime=t=>{const [h,m]=t.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM')};
  const timeRange=e=>fmtTime(e.start)+' – '+fmtTime(e.end);
  const fullDate=e=>fmtDate(e.date,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const dateMonth=e=>Number(e.date.slice(5,7));
  const pillar=e=>pillarById[e.pillar]?.name||'Formation';
  const kind=e=>kindLabels[e.kind];
  const teg=e=>'<span class="tag '+esc(e.kind==='sunday'?e.pillar:e.kind)+'">'+esc(kind(e))+'</span>';
  const tag=(label,cls='')=>'<span class="tag '+esc(cls)+'">'+esc(label)+'</span>';
  const goButton=(text,view,cls='button secondary')=>'<button type="button" class="'+cls+'" data-go="'+esc(view)+'">'+esc(text)+'</button>';
  const notice=(text,head='Planning note')=>'<div class="notice"><span class="notice-icon" aria-hidden="true">ⓘ</span><div><b>'+esc(head)+'</b> '+esc(text)+'</div></div>';
  const heading=(eyebrow,title,description)=>'<div class="page-heading"><div class="eyebrow">'+esc(eyebrow)+'</div><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p></div>';
  const section=(title,sub,body,extra='')=>'<section class="panel"><div class="section-title"><div><h2>'+esc(title)+'</h2>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+extra+'</div>'+body+'</section>';
  function eventCount(items){
    const seen=new Map();let clashes=0;
    for(const e of items){if(!seen.has(e.date))seen.set(e.date,[]);seen.get(e.date).push(e)}
    for(const list of seen.values()){list.sort((a,b)=>a.start.localeCompare(b.start));for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)if(list[i].start<list[j].end&&list[j].start<list[i].end)clashes++}
    return clashes;
  }
  const clashes=eventCount(events);
  function metric(label,note,num,c,view,filter='all'){return '<button type="button" class="metric metric-link" style="--c:'+esc(c)+'" data-metric-view="'+esc(view)+'" data-metric-filter="'+esc(filter)+'"><span class="metric-label">'+esc(label)+'</span><strong>'+num+'</strong><small>'+esc(note)+' <span aria-hidden="true">↗</span></small></button>'}
  const eventCard=e=>'<article class="event-card"><div class="date-tile"><small>'+esc(fmtDate(e.date,{month:'short'}))+'</small><strong>'+esc(e.date.slice(8))+'</strong><small>'+esc(fmtDate(e.date,{weekday:'short'}))+'</small></div><div>'+ '<div class="tag-row">'+teg(e)+(e.joint?tag('First Sunday','proposed'):'')+(e.afterService?tag('After worship','fellowship'):'')+(e.mode?tag(e.mode,e.mode==='Online'?'course':'training'):'')+'</div><h3>'+esc(e.title)+'</h3><div class="event-time">'+esc(timeRange(e))+' · Montréal (ET)</div></div><button type="button" class="event-open" aria-label="View details for '+esc(e.title)+'" data-event="'+esc(e.id)+'">View details ↗</button></article>';
  const pathwayPhotos={foundation:'worship',knowledge:'study',fellowship:'fellowship',service:'mentoring'};
  const pathwayIcons={foundation:'✧',knowledge:'◇',fellowship:'◎',service:'↗'};
  function pathwayCards(){
    return '<div class="pathway-grid">'+P.pillars.map((p,index)=>'<article class="pathway-card '+esc(p.id)+'"><div class="pathway-photo photo-'+esc(pathwayPhotos[p.id]||'worship')+'" aria-hidden="true"><span>0'+(index+1)+'</span></div><div class="pathway-stage"><div class="pathway-face front" aria-hidden="false"><span class="pathway-icon" aria-hidden="true">'+esc(pathwayIcons[p.id]||'✧')+'</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p></div><div class="pathway-face back" aria-hidden="true" inert><span class="eyebrow">What growth looks like</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.outcome)+'</p></div></div><button class="pathway-toggle" type="button" data-flip="'+esc(p.id)+'" aria-pressed="false" aria-label="Show intended outcome for '+esc(p.name)+'"><span class="flip-label">Explore outcome</span><span aria-hidden="true" class="flip-icon">↻</span></button></article>').join('')+'</div>';
  }
  function overview(){
    const counts={sunday:events.filter(e=>e.kind==='sunday').length,special:events.filter(e=>e.kind!=='sunday').length};
    const firstSunday=events.find(e=>e.kind==='sunday'),firstOnline=events.find(e=>e.mode==='Online'),firstNetworking=events.find(e=>e.afterService);
    const rhythms='<section class="rhythm-grid" aria-label="Weekly and monthly programme rhythm"><button type="button" class="rhythm-card" data-metric-view="calendar" data-metric-filter="sunday"><span class="rhythm-symbol" aria-hidden="true">✧</span><div><small>WEEKLY · SUNDAY</small><strong>'+esc(timeRange(firstSunday))+'</strong><p>Youth service · In person</p></div><span class="rhythm-arrow" aria-hidden="true">↗</span></button>'+(firstOnline?'<button type="button" class="rhythm-card" data-metric-view="calendar" data-metric-filter="online"><span class="rhythm-symbol" aria-hidden="true">◎</span><div><small>DESIGNATED DATES · ONLINE</small><strong>'+esc(fmtTime(firstOnline.start))+'</strong><p>Teaching &amp; training</p></div><span class="rhythm-arrow" aria-hidden="true">↗</span></button>':'')+(firstNetworking?'<button type="button" class="rhythm-card" data-metric-view="calendar" data-metric-filter="after-service"><span class="rhythm-symbol" aria-hidden="true">◇</span><div><small>THIRD SUNDAY · MONTHLY</small><strong>After church</strong><p>Fellowship &amp; networking</p></div><span class="rhythm-arrow" aria-hidden="true">↗</span></button>':'')+'</section>';
    return '<div class="church-identity"><div class="identity-logos"><img src="./methodist-church.jpeg" alt="Ghana Methodist Church original logo"><img src="./north-america-diocese.jpeg" alt="North America Diocese original seal"></div><div class="identity-text"><span>Ghana Methodist Church</span><span>North American Diocese</span><span>Youth Development Ministry</span><strong>Holy Trinity Society</strong><small>Montréal</small></div></div><section class="hero hero-cinematic hero-video-immersive"><video class="hero-bg" id="heroVideo" autoplay loop muted playsinline preload="auto" poster="./ministry-motion-poster.jpg" aria-hidden="true"><source src="./ministry-motion.mp4" type="video/mp4"></video><div class="hero-content"><div class="hero-kicker"><span class="gold-orb"></span><span>2027 · A year of purpose</span></div><div class="eyebrow">Holy Trinity Montréal · Youth Development Ministry</div><h1>Rooted in Christ.<br><em>Ready for life.</em></h1><p>'+esc(P.theme)+'. A proposed annual journey of faith, friendship, learning and service for every young person.</p><div class="hero-actions">'+goButton('Explore programme','calendar','button primary')+goButton('Discover Jesus','discover','button hero-secondary')+goButton('Calendar & reminders','reminders','button hero-secondary')+'</div></div><div class="hero-video-caption"><span>Faith · Fellowship · Purpose</span><small>Illustrative motion imagery</small></div><button id="motionToggle" type="button" class="motion-toggle" aria-label="Pause background motion" aria-pressed="false">Ⅱ &nbsp; Pause motion</button></section>'+
      '<nav class="overview-jumps" aria-label="Programme quick links">'+goButton('Worship & calendar','calendar','jump-link')+goButton('Faith foundations','discover','jump-link')+goButton('Career & leadership','development','jump-link')+goButton('Service outlines','resources','jump-link')+goButton('Create church bulletin','bulletin','jump-link')+goButton('Vision & mission','vision','jump-link')+'</nav>'+rhythms+
      '<div class="metrics-grid">'+metric('Sunday sessions','Weekly discipleship',counts.sunday,'#427bab','calendar','sunday')+metric('Special activities','Including course & training',counts.special,'#b78a45','calendar','non-sunday')+metric('Discover Jesus','Annual six-week journey',P.newcomer.weeks.length,'#8b5999','discover')+metric('Grow & lead','Hands-on training events',P.development.events.length,'#338270','development')+'</div>'+
      '<section class="calendar-promo"><div><span class="eyebrow">Make time for what matters</span><h2>Keep the youth programme in your calendar.</h2><p>Download all '+events.length+' tentative activities, subscribe for updates, or set your own reminders.</p></div>'+goButton('Get calendar & reminders','reminders','button dark')+'</section>'+
      '<div class="shortcuts"><article class="feature discover photo-feature"><div class="feature-photo photo-study" aria-hidden="true"></div><div class="feature-copy"><span class="eyebrow">New to faith?</span><h3>Discover Jesus</h3><p>A six-week welcome for new believers, newcomers and anyone with questions about Jesus.</p>'+goButton('Explore curriculum','discover','button primary small')+'</div></article><article class="feature skills photo-feature"><div class="feature-photo photo-mentoring" aria-hidden="true"></div><div class="feature-copy"><span class="eyebrow">Learn by doing</span><h3>Personal development, leadership &amp; career</h3><p>Practical workshops, mentoring and networking to help youth thrive in church and everyday life.</p>'+goButton('Explore training','development','button primary small')+'</div></article></div>'+
      section('Four pathways. One mission.','Choose a card to discover what growth looks like.',pathwayCards(),goButton('Vision & strategy','vision','button secondary small'))+
      section('The quarterly journey','From faith foundations to Christian service.','<div class="quarter-grid">'+P.quarters.map(q=>'<article class="quarter"><span>'+esc(q.months)+'</span><strong>'+esc(q.label)+'</strong><p>'+esc(q.goal)+'</p><small>'+esc(q.review)+'</small></article>').join('')+'</div>')+
      section('First programmes in 2027','Start with worship, listening and faith exploration. All dates remain proposed.','<div class="event-list">'+events.slice(0,5).map(eventCard).join('')+'</div>',goButton('See full calendar','calendar','button secondary small'))+
      notice('The '+events.length+' scheduled programme items have '+clashes+' internal time overlaps. They have not been cleared against the church/circuit calendar or venue bookings. Every event is provisional.','Schedule review');
  }
  function calendar(){
    return heading('2027 programme · Montréal local time','Annual calendar','Explore the full year of worship, Bible study, fellowship, outreach, the annual Discover Jesus course and practical skills training.')+
      '<div class="stat-strip"><div class="stat-pill"><strong>'+events.length+'</strong><small>Planned activities</small></div><div class="stat-pill"><strong>'+clashes+'</strong><small>Internal overlaps</small></div><div class="stat-pill"><strong>ET</strong><small>Montréal EST/EDT</small></div></div>'+
      notice(P.schedule.rule+' '+P.schedule.sunday,'Proposed, not confirmed')+
      '<section class="calendar-promo compact"><div><h2>Add the programme to your calendar</h2><p>Download or subscribe in Google Calendar and Outlook. Check reminders after importing.</p></div>'+goButton('Calendar & reminders','reminders','button dark')+'</section>'+
      '<section class="panel"><div class="section-title"><div><h2>Find a programme</h2><p>Browse by month, topic or ministry pathway.</p></div><div class="badge-row"><button class="button secondary small" id="exportVisibleCalendar" type="button">Export visible (.ics)</button><button class="button secondary small" id="printCalendar" type="button">Print</button></div></div>'+
      '<div class="toolbar"><div class="field wide"><label for="searchEvents">SEARCH PROGRAMME</label><input id="searchEvents" type="search" placeholder="Try career, prayer or Jesus" value="'+esc(state.query)+'"></div>'+
      '<div class="field"><label for="typeFilter">PROGRAMME TYPE</label><select id="typeFilter"><option value="all">All programmes</option><option value="non-sunday" '+(state.kind==='non-sunday'?'selected':'')+'>All special activities</option><option value="online" '+(state.kind==='online'?'selected':'')+'>Online teaching &amp; training</option><option value="after-service" '+(state.kind==='after-service'?'selected':'')+'>After-church networking</option>'+Object.entries(kindLabels).map(([k,v])=>'<option value="'+k+'" '+(k===state.kind?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></div>'+
      '<div class="field"><label for="pillarFilter">PATHWAY</label><select id="pillarFilter"><option value="all">All pathways</option>'+P.pillars.map(p=>'<option value="'+esc(p.id)+'" '+(state.pillar===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></div></div>'+
      '<div class="month-tabs" role="group" aria-label="Choose month"><button class="month-tab '+(state.month===0?'active':'')+'" data-month="0" aria-pressed="'+(state.month===0)+'">All year</button>'+months.map(m=>'<button class="month-tab '+(m.number===state.month?'active':'')+'" data-month="'+m.number+'" aria-pressed="'+(m.number===state.month)+'">'+esc(m.month.slice(0,3))+'</button>').join('')+'</div>'+
      '<div class="view-toggle" role="group" aria-label="Calendar display"><button data-calview="calendar" type="button" class="'+(state.calendarView==='calendar'&&state.month?'active':'')+'" aria-pressed="'+(state.calendarView==='calendar'&&!!state.month)+'">▦ Calendar</button><button data-calview="list" type="button" class="'+(state.calendarView==='list'||!state.month?'active':'')+'" aria-pressed="'+(state.calendarView==='list'||!state.month)+'">☷ List</button></div><div id="calendarResults"></div></section>'+
      section('Time coordination','How the proposed schedule was built.','<div class="section-copy"><p><strong>Sunday youth worship:</strong> '+esc(P.schedule.sunday)+'</p><p><strong>Discover Jesus:</strong> '+esc(P.schedule.course)+'</p><p><strong>Training workshops:</strong> '+esc(P.schedule.training)+'</p><p><strong>Whole-church coordination:</strong> '+esc(P.schedule.buffer)+'</p></div>');
  }
  function reminderControls(prefix){
    return '<fieldset class="reminder-options"><legend>Reminder preferences for downloaded events</legend><label><input type="checkbox" id="'+prefix+'Day" checked> 1 day before</label><label><input type="checkbox" id="'+prefix+'Hour" checked> 1 hour before</label><p class="small-note">Calendar apps may ignore these preferences. Verify notifications in your own calendar after importing.</p></fieldset>';
  }
  function selectedAlarms(prefix){
    return [$('#'+prefix+'Day')?.checked?'-P1D':null,$('#'+prefix+'Hour')?.checked?'-PT1H':null].filter(Boolean);
  }
  function reminders(){
    const options=[['all','All '+events.length+' programme items'],...Object.entries(kindLabels).map(([k,v])=>[k,v+' ('+events.filter(e=>e.kind===k).length+')'])];
    const url=CALENDAR_URL;
    return '<header class="program-hero"><span class="eyebrow">Stay connected · 2027 planning draft</span><h1>Calendar &amp; reminders</h1><p>Bring the proposed youth programme into your own calendar. Import a snapshot, subscribe for updates, or add a single event to Google Calendar or Outlook.</p><div class="tag-row"><span class="hero-tag">'+events.length+' proposed events</span><span class="hero-tag">Montréal time (EST/EDT)</span><span class="hero-tag">1-day &amp; 1-hour reminders</span></div></header>'+
      notice('These are proposed events, not confirmed bookings or invitations. Your calendar app controls notifications; subscribed-calendar updates can be delayed. Verify the latest programme and your reminder settings.','Before you add')+
      '<section class="panel"><div class="section-title"><div><h2>1. Download a calendar file</h2><p>Import a snapshot into your phone, Google Calendar, Outlook or Apple Calendar.</p></div></div><div class="calendar-download"><div class="field"><label for="downloadTrack">PROGRAMME SELECTION</label><select id="downloadTrack">'+options.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')+'</select></div>'+reminderControls('full')+'<div class="badge-row"><button class="button dark" id="downloadSelected" type="button">Download selected (.ics)</button><a class="button secondary" href="./calendar.ics" download="holy-trinity-society-2027-proposed.ics">Full programme (.ics)</a></div><p class="small-note">The full file always contains all '+events.length+' events and both default reminders. Imported files do not refresh when the programme changes. Avoid repeated imports into the same calendar to reduce duplicate entries.</p></div></section>'+
      '<section class="panel"><div class="section-title"><div><h2>2. Subscribe for programme updates</h2><p>Use the public calendar URL to follow the full proposed schedule. Subscription is read-only.</p></div></div><label class="subscribe-label" for="subscriptionUrl">Public calendar subscription link</label><div class="subscription-row"><input id="subscriptionUrl" type="url" readonly value="'+esc(url)+'"><button type="button" class="button dark" id="copySubscription">Copy link</button></div><div class="calendar-platforms"><article class="platform-card"><div class="platform-top"><span class="platform-icon google-mark" aria-hidden="true">G</span><div><h3>Google Calendar</h3><small>Subscribe from a computer browser</small></div></div><ol><li>Open Google Calendar on a computer.</li><li>Next to Other calendars, select the + button, then From URL.</li><li>Paste the copied link and select Add calendar.</li></ol><div class="badge-row"><a class="button secondary small" href="https://calendar.google.com/calendar/" target="_blank" rel="noopener noreferrer">Open Google Calendar ↗</a><a class="inline-link" href="https://support.google.com/calendar/answer/37100" target="_blank" rel="noopener noreferrer">Google instructions ↗</a></div></article><article class="platform-card"><div class="platform-top"><span class="platform-icon outlook-mark" aria-hidden="true">O</span><div><h3>Outlook</h3><small>Subscribe from Outlook on the web</small></div></div><ol><li>Open the Calendar tab in Outlook on the web.</li><li>Select Add calendar, then Subscribe from web.</li><li>Paste the copied link, name the calendar and import/save.</li></ol><div class="badge-row"><a class="button secondary small" href="https://outlook.live.com/calendar/" target="_blank" rel="noopener noreferrer">Open Outlook Calendar ↗</a><a class="inline-link" href="https://support.microsoft.com/en-us/outlook/import-or-subscribe-to-a-calendar-in-outlook-com-or-outlook-on-the-web" target="_blank" rel="noopener noreferrer">Microsoft instructions ↗</a></div></article></div><p class="small-note">Subscriptions may take hours or more than a day to refresh. On Google, adding a new subscription requires a computer browser. Depending on your app/account, subscriptions may not support event alerts. If needed, use an imported or individually saved event to set personal reminders.</p></section>'+
      section('3. Confirm your notifications','Notifications are managed by the calendar app, not by this dashboard.','<div class="section-copy"><ul><li>Open an imported or individually saved event and check its notification settings.</li><li>Add a reminder 1 day before and another 1 hour before, if your calendar supports both.</li><li>Allow notifications in your device or browser settings. For subscription calendars, use calendar-level notifications when your app offers them.</li></ul><p><a href="https://support.google.com/calendar/answer/37242" target="_blank" rel="noopener noreferrer">Google Calendar notification help ↗</a></p></div>');
  }
  function filtered(){
    let q=state.query.trim().toLowerCase();
    return events.filter(e=>(!state.month||dateMonth(e)===state.month)&&(state.kind==='all'||(state.kind==='non-sunday'?e.kind!=='sunday':state.kind==='online'?e.mode==='Online':state.kind==='after-service'?!!e.afterService:e.kind===state.kind))&&(state.pillar==='all'||e.pillar===state.pillar)&&(!q||[e.title,e.scripture,e.outcome,e.type,e.track,e.lead,e.format,e.mode,e.afterService?'after worship fellowship':'',pillar(e),kind(e),e.date].filter(Boolean).join(' ').toLowerCase().includes(q)));
  }
  function renderMonthGrid(items){
    const m=state.month;const year=P.year;const first=new Date(Date.UTC(year,m-1,1)).getUTCDay();const days=new Date(Date.UTC(year,m,0)).getUTCDate();const prevDays=new Date(Date.UTC(year,m-1,0)).getUTCDate();const cells=Math.ceil((first+days)/7)*7;
    let html='<div class="calendar-grid">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(v=>'<div class="weekday">'+v+'</div>').join('');
    for(let i=0;i<cells;i++){let d=i-first+1,inside=d>=1&&d<=days;const label=d<1?prevDays+d:d>days?d-days:d;const ev=inside?items.filter(e=>Number(e.date.slice(8))===d):[];
      html+='<div class="day '+(!inside?'off':(ev.length?'has-event':''))+'"><span>'+label+'</span>'+ev.map(e=>'<button class="event-chip" data-kind="'+e.kind+'" data-event="'+esc(e.id)+'" aria-label="'+esc(e.title+', '+fmtDate(e.date)+', '+timeRange(e))+'"><span class="cell-long">'+esc(e.title)+'</span><span class="cell-short">'+esc(shortKind[e.kind])+'</span></button>').join('')+'</div>'}
    return html+'</div>';
  }
  function refreshCalendar(){
    const target=$('#calendarResults');if(!target)return;
    const items=filtered(),m=months.find(m=>m.number===state.month);
    let html='<div class="nav-month"><div><h2>'+esc(m?m.month+' '+P.year:'All of '+P.year)+'</h2><p>'+esc(m?m.theme:'The complete annual programme')+'</p></div><div class="month-actions"><button type="button" class="month-button" data-step="-1" aria-label="Previous month" '+(!m||state.month===1?'disabled':'')+'>‹</button><button type="button" class="month-button" data-step="1" aria-label="Next month" '+(!m||state.month===12?'disabled':'')+'>›</button></div></div>';
    if(state.calendarView==='calendar'&&m)html+=renderMonthGrid(items);
    html+='<div class="list-heading"><h3>'+esc(state.month?'Programmes this month':'All matching programmes')+'</h3><span role="status">'+items.length+' result'+(items.length!==1?'s':'')+'</span></div><div class="event-list">';
    html+=items.length?items.map(eventCard).join(''):'<div class="empty">No matching programmes. Try another keyword, pathway or month.</div>';
    target.innerHTML=html+'</div>';
  }
  function discover(){
    const n=P.newcomer;
    return '<header class="program-hero purple"><span class="eyebrow">Discipleship · Annual six-week course</span><h1>Discover Jesus</h1><p>'+esc(n.subtitle)+'</p><div class="tag-row"><span class="hero-tag">'+n.weeks.length+' weekly sessions</span><span class="hero-tag">'+esc(fmtDate(n.weeks[0].date,{month:'short',day:'numeric'}))+' – '+esc(fmtDate(n.weeks.at(-1).date,{month:'short',day:'numeric',year:'numeric'}))+'</span><span class="hero-tag">'+esc(timeRange(n.weeks[0]))+' ET · '+esc(n.weeks[0].mode||'Proposed')+'</span></div></header>'+
      section('A welcoming first step','For seekers, newcomers and new believers.','<div class="two-col"><div class="section-copy"><h3>Who is this for?</h3><p>'+esc(n.audience)+'</p><h3>Why it matters</h3><p>'+esc(n.purpose)+'</p></div><div class="section-copy"><h3>What to expect</h3><p>'+esc(n.format)+'</p><h3>After six weeks</h3><p>'+esc(n.followup)+'</p></div></div>')+
      notice(n.scheduling,'Proposed annual cohort')+
      '<div class="list-heading"><h3>The six-week curriculum</h3><span>Scripture · discussion · practice</span></div><div class="course-grid">'+n.weeks.map((w,i)=>'<article class="module-card"><div class="module-top"><div class="module-number">'+String(i+1).padStart(2,'0')+'</div><div class="module-date">'+esc(fmtDate(w.date,{weekday:'short',month:'short',day:'numeric'}))+'<br>'+esc(timeRange(w))+' ET · '+esc(w.mode||'Proposed')+'</div></div><h2>'+esc(w.title)+'</h2><div class="scripture">'+esc(w.scripture)+'</div><div class="section-copy"><p>'+esc(w.bigIdea)+'</p><span class="label">Learning outcome</span><p>'+esc(w.outcome)+'</p><span class="label">Meeting format</span><p>'+esc(w.format)+'</p><div class="practice"><strong>Practice this week</strong><br>'+esc(w.practice)+'</div><details><summary>Discussion prompts</summary><ul>'+w.discussion.map(q=>'<li>'+esc(q)+'</li>').join('')+'</ul></details></div><button type="button" class="button secondary small" data-event="'+w.id+'" style="margin-top:12px">View calendar detail</button></article>').join('')+'</div>'+
      section('Course outcomes','Growth at each person’s own pace.','<div class="section-copy"><ul>'+n.outcomes.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p><strong>Care and safeguarding:</strong> '+esc(n.safeguards)+'</p></div>');
  }
  function development(){
    const d=P.development;
    return '<header class="program-hero teal"><span class="eyebrow">Practical formation · Monthly opportunities</span><h1>Personal Development, Leadership &amp; Career</h1><p>'+esc(d.purpose)+'</p><div class="tag-row"><span class="hero-tag">'+d.events.length+' hands-on events</span><span class="hero-tag">'+d.events.filter(x=>x.mode==='Online').length+' online sessions</span><span class="hero-tag">'+d.events.filter(x=>x.mode==='In person').length+' in-person forum</span></div></header>'+
      section('Three ways to grow','A dedicated track, complementing worship and discipleship.','<div class="training-tracks">'+d.tracks.map(t=>'<div class="track"><h3>'+esc(t.name)+'</h3><p>'+esc(t.description)+'</p></div>').join('')+'</div><div class="section-copy" style="margin-top:12px"><p>'+esc(d.format)+'</p></div>')+
      notice(P.schedule.training+' Facilitator availability, venues and final times are subject to church confirmation.','Proposed training calendar')+
      '<div class="list-heading"><h3>Workshops &amp; training programmes</h3><span>Practical take-home outputs</span></div><div class="training-grid">'+d.events.map((e,i)=>'<article class="workshop-card"><div class="module-top"><div class="module-number">'+String(i+1).padStart(2,'0')+'</div><div class="module-date">'+esc(fmtDate(e.date,{weekday:'short',month:'short',day:'numeric'}))+'<br>'+esc(timeRange(e))+' ET · '+esc(e.mode||'Proposed')+'</div></div><div class="tag-row">'+tag(e.track,'training')+'</div><h2>'+esc(e.title)+'</h2><div class="scripture">'+esc(e.scripture)+'</div><div class="section-copy"><span class="label">Learning goal</span><p>'+esc(e.outcome)+'</p><span class="label">Hands-on activity</span><p>'+esc(e.format)+'</p><div class="output"><strong>Practical output</strong><br>'+esc(e.output)+'</div></div><p class="small-meta">Proposed facilitator: '+esc(e.lead)+'</p><button class="button secondary small" type="button" data-event="'+esc(e.id)+'">View calendar detail</button></article>').join('')+'</div>'+
      section('Review & follow-up','Help each participant take a meaningful next step.','<div class="section-copy"><ul>'+d.indicators.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></div>');
  }
  function vision(){
    return heading('Our proposed identity','Vision & strategy','Growing in Christ, Serving the Church, Transforming Society.')+
      '<div class="two-col"><article class="panel"><span class="eyebrow">Vision</span><h2 style="margin:8px 0">Who we hope to become</h2><div class="section-copy">'+esc(P.vision)+'</div></article><article class="panel"><span class="eyebrow">Mission</span><h2 style="margin:8px 0">What we do together</h2><div class="section-copy">'+esc(P.mission)+'</div></article></div>'+
      section('One church, a youth-shaped ministry','','<div class="section-copy"><p>'+esc(P.purpose)+'</p></div>')+
      section('Four pathways','Faith, knowledge, belonging and service. Select a card to reveal its intended outcome.',pathwayCards())+
      section('Programme rhythm','','<div class="adapt-list">'+P.rhythms.map(r=>'<div class="adapt-item"><strong>'+esc(r.name)+'</strong><p>'+esc(r.detail)+'</p></div>').join('')+'</div>')+
      section('Quarterly growth journey','','<div class="quarter-grid">'+P.quarters.map(q=>'<article class="quarter"><span>'+esc(q.months)+'</span><strong>'+esc(q.label)+'</strong><p>'+esc(q.goal)+'</p><small>'+esc(q.review)+'</small></article>').join('')+'</div>')+
      section('Proposed evaluation measures','','<div class="adapt-list">'+P.measures.map(m=>'<div class="adapt-item"><strong>'+esc(m.name)+'</strong><p>'+esc(m.target)+'</p><p>'+esc(m.method)+'</p></div>').join('')+'</div>')+
      section('Care and safeguarding','','<div class="section-copy"><ul>'+P.guardrails.map(g=>'<li>'+esc(g)+'</li>').join('')+'</ul></div>');
  }
  function carols(){
    const c=P.carols,e=events.find(e=>e.id==='E10');
    return '<header class="program-hero"><span class="eyebrow">Christmas celebration · Proposed</span><h1>'+esc(c.title)+'</h1><p>Join in worship, Scripture, choirs and fellowship as we celebrate the birth of Jesus Christ.</p><div class="tag-row"><span class="hero-tag">'+esc(fullDate(e))+'</span><span class="hero-tag">'+esc(timeRange(e))+' ET</span></div></header>'+
      notice(c.note,'Subject to approval')+
      section('Proposed event schedule','Montréal local time. '+esc(e.timeNote||''),'<div class="timeline">'+c.items.map(([time,title,role])=>'<article class="timeline-row"><time>'+esc(time)+'</time><strong>'+esc(title)+'</strong><span class="role">'+esc(role)+'</span></article>').join('')+'<div class="timeline-row"><time>'+esc(fmtTime(e.end))+'</time><strong>Proposed end of fellowship</strong><span class="role">All participants</span></div></div>', '<button class="button secondary small" type="button" onclick="window.print()">Print programme</button>');
  }
  function outlineTime(minute){
    const hh=Math.floor(minute/60)%24, mm=minute%60;
    return fmtTime(String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0'))+(minute>=1440?' (next day)':'');
  }
  function outlineDetails(o){
    let minute=o.start.split(':').map(Number).reduce((h,m)=>h*60+m);
    const start=minute;
    const rows=o.items.map(i=>{const from=minute;minute+=i.duration;return {...i,from:outlineTime(from),to:outlineTime(minute)}});
    return {rows,total:minute-start,range:outlineTime(start)+' – '+outlineTime(minute)};
  }
  function outlineTable(o){
    const {rows}=outlineDetails(o);
    return '<div class="outline-table"><table><thead><tr><th scope="col">Time · Montréal</th><th scope="col">Order of service</th><th scope="col">Suggested lead</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><strong>'+esc(r.from)+' – '+esc(r.to)+'</strong><small>'+r.duration+' min</small></td><td><strong>'+esc(r.activity)+'</strong><p>'+esc(r.notes)+'</p></td><td>'+esc(r.lead)+'</td></tr>').join('')+'</tbody></table></div>';
  }
  function serviceOutlines(){
    return '<section class="panel outline-section"><div class="section-title"><div><h2>Reusable worship & prayer outlines</h2><p>Practical reference templates for preparing a Sunday youth gathering, first-Sunday Communion coordination and half-night prayer meeting.</p></div></div>'+notice('These templates are not booked events and do not add dates to the annual calendar. Leaders update the master outlines in their private ministry workspace. Use these references as starting points in the public Bulletin Studio; its drafts stay in your browser.','Leader reference')+ '<nav class="outline-index" aria-label="Jump to service outline">'+(P.serviceOutlines||[]).map(o=>'<button class="jump-link" type="button" data-jump-outline="'+esc(o.id)+'">'+esc(o.name)+'</button>').join('')+'</nav><div class="outline-list">'+(P.serviceOutlines||[]).map(o=>{
      const d=outlineDetails(o);return '<article class="outline-card" data-outline-card="'+esc(o.id)+'" tabindex="-1"><header><div class="eyebrow">Reusable planning template</div><h3>'+esc(o.name)+'</h3><div class="tag-row">'+tag(d.total+' minutes','training')+tag(d.range+' · Montréal (ET)','proposed')+'</div><p>'+esc(o.context)+'</p><div class="badge-row"><button type="button" class="button dark small" data-print-outline="'+esc(o.id)+'">Print outline</button><button type="button" class="button secondary small" data-download-outline="'+esc(o.id)+'">Download printable copy (.html)</button><button type="button" class="button dark small" data-studio-template="'+esc(o.id)+'">Create bulletin from template</button></div></header><details open><summary>Order of service · '+d.rows.length+' segments</summary>'+outlineTable(o)+'</details></article>';
    }).join('')+'</div></section>';
  }
  function printOutline(id){
    const card=document.querySelector('[data-outline-card="'+id+'"]');
    if(!card)return;
    const details=card.querySelector('details'),wasOpen=details.open;
    details.open=true;card.classList.add('outline-print-target');document.body.classList.add('printing-outline');
    try{window.print()}finally{document.body.classList.remove('printing-outline');card.classList.remove('outline-print-target');details.open=wasOpen}
  }
  function outlineFile(o){
    const d=outlineDetails(o);
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(o.name)+'</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#172c3d;margin:32px auto;padding:0 16px;max-width:900px}h1{font-size:24px}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;border-bottom:1px solid #aabcc6;padding:10px}th{background:#e6edf2}td p{margin:4px 0}td small{display:block;color:#476477}tr{break-inside:avoid}@media print{button{display:none}body{margin:0;padding:0}@page{margin:13mm}}@media(max-width:600px){body{margin:15px auto}th,td{padding:6px;font-size:12px}}</style></head><body><header><strong>Ghana Methodist Church</strong><br>North American Diocese<br>Youth Development Ministry<br>Holy Trinity Society · Montréal</header><h1>'+esc(o.name)+'</h1><p><strong>'+esc(d.range)+' · Montréal (ET) · '+d.total+' minutes</strong></p><p>'+esc(o.context)+'</p><p>Public reusable planning template. Not a booked event. Master updates belong in the private ministry workspace.</p><button onclick="window.print()">Print / Save PDF</button>'+outlineTable(o)+'</body></html>';
  }
  function resources(){
    return heading('Reference centre','Resources & original draft','Trace how the original November–December 2026 proposal informed the 2027 programme. Find reusable worship and prayer templates, source references and the public calendar.')+
      '<section class="calendar-promo"><div><span class="eyebrow">Create · preview · print</span><h2>Bulletin &amp; Programme Studio</h2><p>Make your own local printable programme edition with a cover, order of service, weekly prayers and ministry invitations. No account required.</p></div>'+goButton('Open Bulletin Studio','bulletin','button dark')+'</section>'+
      '<section class="panel"><div class="section-title"><div><h2>Join our church organizations &amp; ministries</h2><p>Download the blank new-member and ministry registration form. Complete it and return it directly to the church welcome team; this website does not collect or submit responses. Scan the registration QR or open the public registration page for the blank printable form; online submission is not available yet.</p></div></div><a class="button dark" href="./member-registration-form.pdf" download>Download blank registration form (PDF)</a> <a class="button secondary" href="./registration.html">Open registration page</a></section>'+
      serviceOutlines()+
      section('Original outline retained','The starting points from the draft and where they appear in 2027.','<div class="adapt-list">'+P.adaptation.map(a=>'<div class="adapt-item"><strong>'+esc(a.original)+'</strong><p>'+esc(a.adapted)+'</p></div>').join('')+'</div>')+
      section('Reference links','Official church and calendar references; confirm local church timings.','<div class="resource-list">'+P.sources.map(s=>'<a class="resource-item" href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+' ↗</a>').join('')+'</div>')+
      section('Share or save the public proposal','The downloadable calendar is a set of tentative events, not a booking or official church calendar.','<div class="badge-row"><button type="button" class="button dark" data-go="calendar">Explore calendar</button><button class="button secondary" data-go="reminders" type="button">Calendar &amp; reminders</button><button class="button secondary" id="downloadPlan" type="button">Save public programme (.json)</button></div>')+
      notice('The programme is a public read-only proposal. Bulletin editions are saved locally in your browser only. No registration responses, youth personal data, attendance records, finances or leadership decision log are collected or exposed.','Privacy');
  }
  const studio=window.createBulletinStudio?window.createBulletinStudio({P,events,esc,render,toast,download}):null;
  function render(){
    const views={overview,calendar,reminders,discover,development,vision,carols,resources,bulletin:()=>studio?studio.view():notice('The Bulletin Studio could not load. Refresh this page.','Unavailable')};
    $('#view').innerHTML='<div class="view-enter">'+views[state.view]()+'</div>';
    $$('[data-view]').forEach(b=>{const on=b.dataset.view===state.view;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    document.title='Holy Trinity Society · '+viewNames[state.view]+' | 2027';
    const crumb=$('#currentView');if(crumb)crumb.textContent=viewNames[state.view];
    $('.shell').classList.toggle('motion-off',state.motionPaused);
    if(state.view==='overview')setupMotion();
    if(state.view==='calendar')refreshCalendar();
    if(state.view==='bulletin'&&studio)studio.preview();
  }
  function closeMenu(){
    $('.shell').classList.remove('menu-open');$('#menuButton').setAttribute('aria-expanded','false');$('#mobileBackdrop').hidden=true;
  }
  function navigate(view){
    if(!viewNames[view])view='overview';
    if(state.view!==view){state.view=view;history.replaceState(null,'','#'+view);render();window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
    closeMenu();
  }
  function setupMotion(){
    const v=$('#heroVideo'),b=$('#motionToggle');if(!v||!b)return;
    v.muted=true;v.defaultMuted=true;
    const update=()=>{$('.shell').classList.toggle('motion-off',state.motionPaused);b.textContent=state.motionPaused?'▶  Play motion':'Ⅱ  Pause motion';b.setAttribute('aria-label',state.motionPaused?'Play background motion':'Pause background motion');b.setAttribute('aria-pressed',String(state.motionPaused))};
    const apply=()=>{if(state.motionPaused){v.pause();v.removeAttribute('autoplay')}else{v.setAttribute('autoplay','');const playing=v.play();if(playing&&playing.catch)playing.catch(()=>{state.motionPaused=true;v.removeAttribute('autoplay');update()})}update()};
    b.addEventListener('click',()=>{state.motionPaused=!state.motionPaused;apply()});
    v.addEventListener('error',()=>{state.motionPaused=true;update()});
    apply();
  }
  function openEvent(id){
    const e=byId[id];if(!e)return;
    const w=courseById[id],d=trainingById[id];
    let details=[['Date',fullDate(e)],['Time',timeRange(e)+' · '+P.schedule.timezoneLabel],['Mode',e.mode],['Timing note',e.afterService?'Immediately following Sunday youth worship':null],['Pathway',pillar(e)],['Format',e.format||e.type],['Intended outcome',e.outcome],['Proposed team / lead',e.lead],['Scripture',e.scripture],['Practical output',d?.output],['Weekly practice',w?.practice],['Discussion',w?.discussion?.join(' • ')]];
    $('#dialogContent').innerHTML='<div class="tag-row">'+teg(e)+tag('Proposed','proposed')+'</div><h2 id="dialogTitle">'+esc(e.title)+'</h2><dl>'+details.filter(([,v])=>v).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'+notice((e.timeNote?e.timeNote+' ':'')+(e.joint?'First-Sunday youth service; coordinate Communion with the minister. ':'')+'Church leadership, venue and programme confirmation required.','Planning draft')+
      '<div class="divider"></div><h3>Add this event to your calendar</h3>'+reminderControls('event')+
      '<div class="badge-row"><button class="button dark small" type="button" data-calendar-event="'+esc(e.id)+'">Download event (.ics)</button><a class="button secondary small" href="'+esc(googleEventLink(e))+'" target="_blank" rel="noopener noreferrer">Google Calendar draft ↗</a><a class="button secondary small" href="'+esc(outlookEventLink(e))+'" target="_blank" rel="noopener noreferrer">Outlook event draft ↗</a></div><p class="small-note">Google and Outlook links open prefilled event drafts. Review before saving; set reminders manually. The dashboard does not create events in your account.</p>'+
      '<div class="badge-row">'+(e.kind==='course'?goButton('Course curriculum','discover','button secondary small'):e.kind==='training'?goButton('Training track','development','button secondary small'):e.id==='E10'?goButton('Carols Day schedule','carols','button secondary small'):'')+'</div>';
    $('#eventDialog').showModal();
  }
  function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('visible'),2800)}
  function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  function foldLine(line){const bytes=new TextEncoder();let chunk='',result=[];for(const c of line){if(bytes.encode(chunk+c).length>73){result.push(chunk);chunk=' '+c}else chunk+=c}result.push(chunk);return result.join('\r\n')}
  function localUtc(date,time){
    // Convert Montréal wall time to an absolute instant; Intl uses IANA DST.
    const [year,month,day]=date.split('-').map(Number),[hour,minute]=time.split(':').map(Number);
    const wall=Date.UTC(year,month-1,day,hour,minute);
    let utc=wall;
    const tz=new Intl.DateTimeFormat('en-US',{timeZone:'America/Toronto',timeZoneName:'longOffset'});
    for(let i=0;i<3;i++){
      const offset=tz.formatToParts(new Date(utc)).find(p=>p.type==='timeZoneName')?.value||'';
      const m=offset.match(/^GMT([+-])(\d{2}):(\d{2})$/);
      if(!m)throw new Error('Unable to determine Montréal time-zone offset');
      const mins=(Number(m[2])*60+Number(m[3]))*(m[1]==='-'?-1:1);
      const corrected=wall-mins*60000;
      if(corrected===utc)break;utc=corrected;
    }
    return new Date(utc);
  }
  const utcICS=(d,t)=>localUtc(d,t).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  function calendarDescription(e){
    return 'Ghana Methodist Church · North American Diocese · Youth Development Ministry · Holy Trinity Society (Montréal). Planning draft; subject to church approval. '+(e.mode?'Mode: '+e.mode+'. ':'')+(e.afterService?'Immediately after youth worship. ':'')+(e.outcome||'')+' '+(e.scripture?'Scripture: '+e.scripture+'. ':'')+'Programme: '+BASE_URL+'#calendar';
  }
  function googleEventLink(e){
    const params=new URLSearchParams({action:'TEMPLATE',text:'[PROPOSED] '+e.title,dates:utcICS(e.date,e.start)+'/'+utcICS(e.date,e.end),ctz:'America/Toronto',details:calendarDescription(e)});
    return 'https://calendar.google.com/calendar/render?'+params.toString();
  }
  function outlookEventLink(e){
    const params=new URLSearchParams({path:'/calendar/action/compose',rru:'addevent',subject:'[PROPOSED] '+e.title,startdt:localUtc(e.date,e.start).toISOString(),enddt:localUtc(e.date,e.end).toISOString(),body:calendarDescription(e)});
    return 'https://outlook.live.com/calendar/0/deeplink/compose?'+params.toString();
  }
  function icsText(items,alarms=['-P1D','-PT1H']){
    const safe=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
    // No METHOD: this is an ordinary downloadable/subscription calendar, not an invitation.
    // All instants are UTC, calculated from the programme's America/Toronto wall times.
    const result=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ghana Methodist Church//Holy Trinity Society Youth Development Ministry 2027//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Holy Trinity Society Youth Development Ministry 2027 (PROPOSED)','X-WR-TIMEZONE:America/Toronto','X-PUBLISHED-TTL:PT12H'];
    const publishedStamp='20261230T000000Z';
    for(const e of items){
      result.push('BEGIN:VEVENT','UID:holy-trinity-youth-2027-'+e.id+'@programme.local','DTSTAMP:'+publishedStamp,'SEQUENCE:1','DTSTART:'+utcICS(e.date,e.start),'DTEND:'+utcICS(e.date,e.end),'STATUS:TENTATIVE','TRANSP:TRANSPARENT','SUMMARY:'+safe('[PROPOSED] '+e.title),'DESCRIPTION:'+safe(calendarDescription(e)));
      if(e.mode==='Online')result.push('LOCATION:Online (link to be confirmed)');
      for(const alarm of [...new Set(alarms)].filter(a=>a==='-P1D'||a==='-PT1H')){
        result.push('BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:'+alarm,'DESCRIPTION:'+safe('Proposed programme reminder: '+e.title),'END:VALARM');
      }
      result.push('END:VEVENT');
    }
    result.push('END:VCALENDAR');return result.map(foldLine).join('\r\n')+'\r\n';
  }
  async function copySubscription(){
    try{await navigator.clipboard.writeText(CALENDAR_URL);toast('Subscription link copied.')}catch(e){
      const input=$('#subscriptionUrl');if(input){input.focus();input.select();try{if(document.execCommand('copy')){toast('Subscription link copied.');return}}catch{}}
      toast('Link selected. Copy it using your device’s copy command.');
    }
  }
  async function share(){
    const url=location.href;
    if(navigator.share){try{await navigator.share({title:'Holy Trinity Youth · 2027 proposed programme',url});return}catch(e){if(e.name==='AbortError')return}}
    try{await navigator.clipboard.writeText(url);toast('Link copied. Ready to share.')}catch(e){const input=document.createElement('textarea');input.value=url;document.body.append(input);input.select();try{if(document.execCommand('copy'))toast('Link copied. Ready to share.');else toast('Use your browser to copy this page link.')}catch{toast('Use your browser to copy this page link.')}input.remove()}
  }
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.studioAction&&studio){studio.action(b.dataset.studioAction,b.dataset.studioId);return;}
    if(b.dataset.studioTemplate&&studio){if(studio.newTemplate(b.dataset.studioTemplate))navigate('bulletin');return;}
    if(b.dataset.view) navigate(b.dataset.view);
    if(b.dataset.metricView){if(b.dataset.metricView==='calendar'){state.month=0;state.calendarView='list';state.kind=b.dataset.metricFilter||'all';state.pillar='all';state.query=''}navigate(b.dataset.metricView)}
    if(b.dataset.go){if($('#eventDialog').open)$('#eventDialog').close();navigate(b.dataset.go)}
    if(b.dataset.event)openEvent(b.dataset.event);
    if(b.dataset.flip){const card=b.closest('.pathway-card'),turned=b.getAttribute('aria-pressed')!=='true';if(card){card.classList.toggle('flipped',turned);b.setAttribute('aria-pressed',String(turned));b.querySelector('.flip-label').textContent=turned?'Back to overview':'Explore outcome';b.setAttribute('aria-label',(turned?'Return to description for ':'Show intended outcome for ')+card.querySelector('.front h3').textContent);const front=card.querySelector('.front'),back=card.querySelector('.back');front.inert=turned;back.inert=!turned;front.setAttribute('aria-hidden',String(turned));back.setAttribute('aria-hidden',String(!turned));}}
    if(b.dataset.month!==undefined){state.month=Number(b.dataset.month);if(!state.month)state.calendarView='list';render()}
    if(b.dataset.calview){state.calendarView=b.dataset.calview;if(state.calendarView==='calendar'&&!state.month)state.month=1;render()}
    if(b.dataset.step){state.month=Math.max(1,Math.min(12,state.month+Number(b.dataset.step)));render()}
    if(b.dataset.calendarEvent){const e=byId[b.dataset.calendarEvent];if(e){download('holy-trinity-'+e.id+'-proposed.ics',icsText([e],selectedAlarms('event')),'text/calendar;charset=utf-8');toast('Tentative calendar event downloaded.')}}
    if(b.id==='exportVisibleCalendar'){const items=filtered();if(!items.length){toast('No matching events to export.')}else{download('holy-trinity-youth-2027-filtered.ics',icsText(items),'text/calendar;charset=utf-8');toast(items.length+' tentative events downloaded.')}}
    if(b.id==='downloadSelected'){const selection=$('#downloadTrack')?.value||'all';const items=selection==='all'?events:events.filter(e=>e.kind===selection);download('holy-trinity-youth-2027-'+selection+'-proposed.ics',icsText(items,selectedAlarms('full')),'text/calendar;charset=utf-8');toast(items.length+' tentative events downloaded.')}
    if(b.id==='copySubscription')copySubscription();
    if(b.id==='printCalendar')window.print();
    if(b.dataset.jumpOutline){const card=document.querySelector('[data-outline-card="'+b.dataset.jumpOutline+'"]');if(card){card.querySelector('details').open=true;card.scrollIntoView({block:'start',behavior:state.motionPaused?'auto':'smooth'});card.focus({preventScroll:true});}}
    if(b.dataset.printOutline)printOutline(b.dataset.printOutline);
    if(b.dataset.downloadOutline){const o=P.serviceOutlines.find(o=>o.id===b.dataset.downloadOutline);if(o){download('holy-trinity-'+o.id+'-outline.html',outlineFile(o),'text/html;charset=utf-8');toast('Printable outline downloaded.')}}
    if(b.id==='downloadPlan'){download('holy-trinity-youth-2027-public-proposal.json',JSON.stringify(P,null,2),'application/json');toast('Public programme saved.')}
  });
  document.addEventListener('submit',ev=>{if(ev.target.id==='studioForm'&&studio){ev.preventDefault();studio.action('studioSave','');}});
  document.addEventListener('input',ev=>{if(studio&&ev.target.closest?.('#studioForm'))studio.changed();if(ev.target.id==='searchEvents'){state.query=ev.target.value;refreshCalendar()}});
  document.addEventListener('change',ev=>{if(studio&&ev.target.id==='studioImport'){studio.importFile(ev.target.files[0]);return;}if(studio&&ev.target.closest?.('#studioForm'))studio.changed();if(ev.target.id==='typeFilter'){state.kind=ev.target.value;refreshCalendar()}if(ev.target.id==='pillarFilter'){state.pillar=ev.target.value;refreshCalendar()}});
  $('#shareButton').addEventListener('click',share);
  $('#menuButton').addEventListener('click',()=>{const shell=$('.shell'),open=shell.classList.toggle('menu-open');$('#menuButton').setAttribute('aria-expanded',String(open));$('#mobileBackdrop').hidden=!open;if(open)$('[data-view].active')?.focus()});
  $('#mobileBackdrop').addEventListener('click',closeMenu);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.shell').classList.contains('menu-open')){closeMenu();$('#menuButton').focus()}});
  $('#closeDialog').addEventListener('click',()=>$('#eventDialog').close());
  $('#eventDialog').addEventListener('click',ev=>{if(ev.target===$('#eventDialog'))$('#eventDialog').close()});
  window.addEventListener('hashchange',()=>{const view=location.hash.slice(1);if(viewNames[view]&&state.view!==view){state.view=view;render();window.scrollTo(0,0);closeMenu()}});
  window.matchMedia('(min-width: 821px)').addEventListener('change',e=>{if(e.matches)closeMenu()});
  const initial=location.hash.slice(1);if(viewNames[initial])state.view=initial;
  render();
})();
