/* The page remains a native document. Scroll position supplies the time for
   each illustration, so every gesture, key press or anchor works normally. */
(() => {
  const chapters = [...document.querySelectorAll('.chapter')];
  const nav = document.querySelector('.atlas-head');
  const about = document.querySelector('#about');
  const footer = document.querySelector('#contact');
  const directory = document.querySelector('.directory');
  const travel = document.querySelector('.travel');
  const toggle = travel.querySelector('.index-toggle');
  const next = travel.querySelector('.next-chapter');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const mix = (from, to, t) => from + (to - from) * t;
  const groups = ['Introduction','Orbit determination','Last-mile delivery','Vulnerability detection',
    'imec','Yale Dean’s Office','Library automation','Beijing fellowship','About','Contact','Introduction'];
  const reprise = chapters[0].cloneNode(true);
  reprise.removeAttribute('id');
  reprise.classList.add('reprise');
  reprise.inert = true;
  reprise.setAttribute('aria-hidden', 'true');
  reprise.querySelector('h1').outerHTML = '<h2 class="repeat-name">José María<br><em>Salvador.</em></h2>';
  footer.after(reprise);
  const sections = [...chapters, about, footer, reprise];
  const scenes = [...chapters, reprise].map(section => {
    const holder = section.querySelector('.drawing');
    const canvas = holder.querySelector('canvas');
    const image = holder.querySelector('img');
    if (image) {
      image.addEventListener('load', schedule);
      image.addEventListener('error', schedule);
    }
    return { section, holder, canvas, image, ctx: canvas.getContext('2d'), last: '' };
  });

  // All scene geometry is expressed on the same 820 by 620 drawing surface.
  function line(c, points, ink, width=1, dash=[]) {
    c.beginPath(); c.strokeStyle=ink; c.lineWidth=width; c.setLineDash(dash);
    points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.stroke(); c.setLineDash([]);
  }
  function dot(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function ellipse(c,x,y,rx,ry,tilt,ink,dash=[]) {
    c.strokeStyle=ink;c.lineWidth=1.2;c.setLineDash(dash);
    c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,tau);c.stroke();c.setLineDash([]);
  }
  function type(c,text,x,y,color,size=14) {
    c.fillStyle=color;c.font=size+'px monospace';c.fillText(text,x,y);
  }
  function orbitPoint(t,rx,ry,tilt,cx=410,cy=306) {
    const x=rx*Math.cos(t),y=ry*Math.sin(t);
    return [cx+x*Math.cos(tilt)-y*Math.sin(tilt),cy+x*Math.sin(tilt)+y*Math.cos(tilt)];
  }
  function bitmap(c,image,x,y,size,angle=0) {
    if(!image?.naturalWidth)return;
    c.save();c.translate(x,y);c.rotate(angle);c.drawImage(image,-size/2,-size/2,size,size);c.restore();
  }
  function stars(c) {
    for(let i=1;i<=170;i++) {
      const x=((i*311.712)%811),y=((i*i*27.27)%593);
      c.fillStyle=i%5?'#f2f1de5c':'#fbffae';c.fillRect(x,y,i%5?1.4:2.7,i%5?1.4:2.7);
    }
  }
  function cover(c,p,image) {
    stars(c);
    const cream='#f1efd4', lime='#effd8a', cx=419,cy=294;
    for(let i=0;i<96;i++){
      const t=i*tau/96;
      const a=orbitPoint(t,271,271,0,cx,cy),b=orbitPoint(t,i%8?274:281,i%8?274:281,0,cx,cy);
      line(c,[a,b],i%8?'#d3d7ff63':cream);
    }
    ellipse(c,cx,cy,350,143,-.39,'#e9ecf4b0');
    ellipse(c,cx,cy,363,153,-.39,'#d8dfffaa',[2,6]);
    ellipse(c,cx,cy,223,267,-.64,'#a3baff88',[4,8]);
    bitmap(c,image,cx+18*Math.sin(p*3),cy-18*p,390+42*p,.12+p*.3);
    c.lineWidth=1.6;c.strokeStyle=cream;c.beginPath();c.ellipse(cx,cy,350,143,-.39,.22,2.48);c.stroke();
    for(let i=0;i<3;i++){const q=orbitPoint(.37+i*2.07+p*.55,350,143,-.39,cx,cy);dot(c,...q,i?3.5:5,lime);}
    line(c,[[523,188],[573,133],[661,133]],lime);
    type(c,'1985 JA',580,124,lime,16);
    type(c,'3553 MERA',79,505,cream,14);
    line(c,[[81,516],[172,516],[197,487]],'#eaecc591');
    for(const [x,y] of [[110,114],[725,406]]){line(c,[[x-5,y],[x+5,y]],cream);line(c,[[x,y-5],[x,y+5]],cream);}
  }
  function asteroid(c,p,image) {
    stars(c);
    const rx=310,ry=164,tilt=-.34,cx=409,cy=299;
    for(let i=1;i<=4;i++)ellipse(c,360,309,70*i,42*i,tilt,'#e6c4aa4a',[3,7]);
    ellipse(c,cx,cy,rx,ry,tilt,'#edba92');
    const a=1.9+p*tau;
    const trail=Array.from({length:40},(_,i)=>orbitPoint(a-.9+i*.9/39,rx,ry,tilt,cx,cy));
    line(c,trail,'#ffad60',3);
    dot(c,330,321,24,'#ff9c3820');dot(c,330,321,11,'#ffb065');type(c,'SUN',308,365,'#f5d0a5');
    for(let i=0;i<3;i++){const [x,y]=orbitPoint(i*2+.4,rx,ry,tilt,cx,cy);ellipse(c,x,y,8,8,0,'#f0c79d');type(c,'0'+(i+1),x+12,y+4,'#ead2bd');}
    const [x,y]=orbitPoint(a,rx,ry,tilt,cx,cy);
    bitmap(c,image,x,y,116+p*11,p*1.6);type(c,'1985 JA',clamp(x-24,15,693),y-66,'#ffcb98',17);
  }
  function route(c,p,image) {
    if(image?.naturalWidth){c.save();c.globalAlpha=.39;c.drawImage(image,0,55,820,506);c.restore();}
    const points=[[76,397],[170,367],[243,220],[394,294],[504,167],[603,235],[713,122]];
    const candidates=[[131,168],[335,110],[407,450],[534,389],[702,357]];
    candidates.forEach((a,i)=>{line(c,[points[i],a,points[i+2]],'#d8faaa60',1.4,[3,5]);dot(c,...a,4,'#bfcda6')});
    line(c,points,'#d6e7c04d',2);
    const k=(.12+.88*p)*(points.length-1),i=Math.min(5,Math.floor(k));
    const end=[mix(points[i][0],points[i+1][0],k-i),mix(points[i][1],points[i+1][1],k-i)];
    line(c,[...points.slice(0,i+1),end],'#e4ff87',4);
    points.forEach((a,j)=>{dot(c,...a,8,'#19382b');ellipse(c,...a,8,8,0,'#dafd86');if(j<=i)dot(c,...a,4,'#dafd86')});
    dot(c,...end,7,'#f4ffc0');type(c,'PICKUP',55,431,'#e4ff87');type(c,'DELIVERY',664,100,'#e4ff87');
  }
  function matrix(c,p) {
    const words=['def','f','(','x',')',':','return','x','+','1']; const active=Math.min(9,Math.floor(p*10)); const cell=37,x=208,y=119;
    for(let r=0;r<10;r++){
      type(c,words[r],x-81,y+r*cell+22,r===active?'#fcf3d2':'#c7b2e2',17);
      for(let j=0;j<10;j++){
        const weight=r===j?.87:(Math.sin(r*2.1+j*4.37)**8)*.7+.08;
        c.fillStyle='rgba(208,170,255,'+(weight*(r===active?1:.7))+')';c.fillRect(x+j*cell,y+r*cell,cell-4,cell-4);
      }
    }
    c.strokeStyle='#f4dcff';c.lineWidth=2;c.strokeRect(x-4,y+active*cell-3,cell*10+3,cell+1);
    type(c,'TOKEN × TOKEN',x,85,'#ead8ff');
    type(c,'QUERY',x+390,y+active*cell+22,'#f3e9ff');
  }
  function vision(c,p,image) {
    if(!image?.naturalWidth)return;
    const x=45,y=72,w=730,h=487;
    c.drawImage(image,x,y,w,h);
    const scan=clamp(.08+p*1.08);
    c.fillStyle='#061d2770';c.fillRect(x,y+h*scan,w,h*(1-scan));
    for(const box of [[.264,.204,.433,.637],[.452,.881,.256,.119]]) {
      const [bx,by,bw,bh]=box,visible=clamp((scan-by)/bh);
      if(!visible)continue;
      const l=x+bx*w,t=y+by*h,r=l+bw*w,b=t+bh*h;
      line(c,[[l,t+visible*bh*h],[l,t],[r,t],[r,t+visible*bh*h]],'#bdff91',3);
      if(visible>.97)line(c,[[l,b],[r,b]],'#bdff91',3);
      c.fillStyle='#bdff91';c.fillRect(l,t-24,111,24);type(c,'BLOOM '+(by<.5?'01':'02'),l+7,t-6,'#092b23',15);
    }
    line(c,[[x,y+h*scan],[x+w,y+h*scan]],'#bbffb8',1.8);
    type(c,'RGB  /  COLOR MASK',x,y-15,'#b2ffe4');
  }
  function retrieval(c,p) {
    const txt='#d8ebff',accent='#b6e3ff';
    c.fillStyle='#11253a';c.fillRect(70,100,680,83);
    type(c,'QUERY',92,128,accent,14);type(c,'Find reports by term',92,158,txt,24);
    for(let i=0;i<4;i++){
      const on=p*4.8+.2>i,y=249+i*67;
      line(c,[[122,183],[122,y],[184,y]],on?accent:'#617f99',1.5);
      dot(c,122,y,4,on?accent:'#617f99');
      c.fillStyle=on?'#739ec238':'#12273c';c.fillRect(185,y-24,502,47);
      type(c,'RECORD   0'+(i+1),201,y+6,on?txt:'#92a1ac',15);
      line(c,[[351,y],[on?589:445,y]],on?accent:'#85929c',3);
    }
  }
  function records(c,p) {
    for(let i=4;i>=0;i--){
      const f=clamp(p*2.2-i*.24),x=170+i*37+f*(112-i*37),y=88+i*49-f*i*25;
      c.fillStyle=i%2?'#dbb187':'#eed5ac';c.strokeStyle='#47362e';c.lineWidth=2;
      c.fillRect(x,y,312,246);c.strokeRect(x,y,312,246);
      type(c,i%2?'TICKET':'REPORT',x+20,y+36,'#44352b',18);
      for(let j=0;j<4;j++)line(c,[[x+22,y+73+j*25],[x+233-(j%2)*45,y+73+j*25]],'#846e55',2);
      if(f>.47){c.strokeStyle='#315c41';c.strokeRect(x+179,y+192,108,31);type(c,'PROCESSED',x+188,y+213,'#315c41',15);}
    }
  }
  function mandarin(c,p) {
    const ink='#ffddae',dark='#6d271f',s=254,x=137,y=152;
    c.save();c.translate(0,-p*8);
    for(let i=0;i<2;i++) {
      const l=x+i*(s+18);
      c.fillStyle=dark;c.fillRect(l,y,s,s);c.strokeStyle='#e7ac89';c.lineWidth=1;c.strokeRect(l,y,s,s);
      for(const pts of [[[l,y+s/2],[l+s,y+s/2]],[[l+s/2,y],[l+s/2,y+s]],[[l,y],[l+s,y+s]],[[l+s,y],[l,y+s]]])line(c,pts,'#e7ac8950',1,[4,5]);
      c.font='196px "Noto Serif CJK SC","Songti SC","SimSun",serif';c.textAlign='center';c.textBaseline='middle';
      const glyph=i?'京':'北';
      c.fillStyle='#e3a38750';c.fillText(glyph,l+s/2,y+s*.52);
      c.save();c.beginPath();c.rect(l,y,s,s*clamp((.19+p*1.5-i*.27)));c.clip();c.fillStyle=ink;c.fillText(glyph,l+s/2,y+s*.52);c.restore();
      c.textAlign='left';c.textBaseline='alphabetic';type(c,i?'jīng':'běi',l,y+s+35,ink,21);
    }
    c.restore();type(c,'汉语  /  MANDARIN',x,100,ink,18);
  }
  const draw={cover,orbit:asteroid,route,matrix,vision,retrieval,records,mandarin};
  function paint(scene,p) {
    const {ctx:c,canvas,holder,image,section}=scene;
    if(!c || (image && !image.naturalWidth))return;
    const width=holder.clientWidth,height=holder.clientHeight;
    if(!width||!height)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const key=[width,height,dpr,p.toFixed(4)].join('/');
    if(scene.last===key)return;
    scene.last=key;
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
    const scale=Math.min(w/820,h/620);
    c.setTransform(scale,0,0,scale,(w-820*scale)/2,(h-620*scale)/2);
    c.save();draw[section.dataset.type](c,p,image);c.restore();
    holder.classList.add('rendered');
  }

  let queued=0;
  function schedule(){if(!queued)queued=requestAnimationFrame(update);}
  function update() {
    queued=0;
    const h=innerHeight, y=window.scrollY;
    const end=reprise.offsetTop;
    if(!reduced.matches && y>=end && end>0 && directory.hidden){
      if(location.hash)history.replaceState(null,'',location.pathname+location.search);
      window.scrollTo({top:y-end,behavior:'instant'});
      schedule();return;
    }
    let active=0;
    sections.forEach((el,i)=>{if(el.getBoundingClientRect().top<=h*.38 && el.offsetHeight)active=i;});
    const atProfile=active===chapters.length;
    nav.classList.toggle('dark-text',atProfile && directory.hidden);
    nav.querySelectorAll('nav a').forEach((a,i)=>{
      const match=[active>=1&&active<=3,active>=4&&active<=7,atProfile][i];
      if(match)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    for(const s of scenes){
      const r=s.section.getBoundingClientRect();
      if(r.top>h+32||r.bottom<0)continue;
      const p=reduced.matches ? 1 : clamp((h*.6-r.top)/(Math.max(1,r.height-h)+h*.7));
      paint(s,s.section.dataset.type==='cover' ? (reduced.matches?0:clamp(-r.top/Math.max(1,r.height))) : p);
      // As the next page arrives, move its type and plate at different speeds.
      const arrival = reduced.matches ? 0 : clamp(r.top / h);
      const exit = reduced.matches ? 0 : clamp((h - r.bottom) / h);
      s.section.style.setProperty('--copy-shift', (42 * arrival - 38 * exit) + 'px');
      s.section.style.setProperty('--plate-shift', (72 * arrival - 62 * exit) + 'px');
      s.section.style.setProperty('--plate-scale', 1 + .06 * arrival - .07 * exit);
    }
    const target=(active+1)%sections.length;
    next.href='#'+(sections[target].id||'top');
    next.firstChild.textContent=groups[target]+' ';
    travel.style.setProperty('--travel-progress',clamp(y/(end || document.documentElement.scrollHeight-h)));
  }
  function setDirectory(open,restore=true){
    directory.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    toggle.querySelector('span:last-child').textContent=open?'Close':'Index';
    for(const el of [document.querySelector('main'),footer])el.inert=open;
    document.body.classList.toggle('index-open',open);
    if(open)directory.querySelector('a').focus();
    else if(restore)toggle.focus({preventScroll:true});
    schedule();
  }
  toggle.addEventListener('click',()=>setDirectory(directory.hidden));
  function closeOnLink(event){
    const a=event.target.closest('a');
    if(!a||directory.hidden)return;
    setDirectory(false,false);
    if(a.hash){const target=document.getElementById(a.hash.slice(1));if(target){target.tabIndex=-1;target.focus({preventScroll:true});}}
  }
  directory.addEventListener('click',closeOnLink);
  nav.addEventListener('click',closeOnLink);
  next.addEventListener('click',closeOnLink);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!directory.hidden)setDirectory(false);});
  reduced.addEventListener('change',schedule);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('pageshow',schedule);
  document.fonts?.ready.then(schedule);
  if('ResizeObserver' in window){const ro=new ResizeObserver(schedule);scenes.forEach(s=>ro.observe(s.holder));}
  travel.hidden=false;schedule();
})();
