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
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const deck = document.querySelector('.work-deck');
  const panels = [...deck.querySelectorAll('.chapter')];
  const panelIds = panels.map(panel => panel.id);
  const stops = panels.map(() => {
    const marker = document.createElement('span');
    marker.className = 'work-stop';
    marker.tabIndex = -1;
    deck.prepend(marker);
    return marker;
  });
  const sectionIds = chapters.map(chapter => chapter.id).concat('about','contact','top');
  let glide, lastSlide, horizontal, reducedMotion;
  const ease = value => { const t = clamp(value); return t*t*(3-2*t); };
  const galleryPalette = [[42,29,29],[21,51,38],[47,30,65]];

  function configureLayout() {
    const wide = document.documentElement.clientWidth>=980 && innerHeight>=640 && !reduced.matches;
    if(wide===horizontal && reduced.matches===reducedMotion)return;
    const anchor=location.hash && document.getElementById(location.hash.slice(1));
    const realign=anchor && Math.abs(anchor.getBoundingClientRect().top)<3;
    horizontal=wide;
    reducedMotion=reduced.matches;
    lastSlide=undefined;
    deck.classList.toggle('horizontal',horizontal);
    panels.forEach((panel,i) => {
      const marker = stops[i];
      marker.hidden = !horizontal;
      if (horizontal) {
        panel.removeAttribute('id');
        marker.id = panelIds[i];
        marker.style.top = (i*115)+'svh';
      } else {
        marker.removeAttribute('id');
        panel.id = panelIds[i];
        panel.inert = false;
      }
    });
    glide?.destroy();
    glide = undefined;
    if (window.Lenis && !reduced.matches) {
      glide = new Lenis({autoRaf:true,lerp:.115,smoothWheel:true,syncTouch:false,
        prevent:node => node === directory});
    }
    if(realign)restoreHash();
    schedule();
  }

  function galleryState() {
    if (!horizontal) return null;
    const rect = deck.getBoundingClientRect();
    const unit = deck.querySelector('.work-window').offsetHeight;
    const time = clamp(-rect.top / Math.max(1,unit),0,2.9);
    const segment = Math.min(2,Math.floor(time/1.15));
    const local = time - segment*1.15;
    const slide = segment + (segment===2 ? 0 : ease((local-.40)/.75));
    const current = Math.round(slide);
    if(slide===lastSlide)return {slide,current,time};
    lastSlide=slide;
    const left = Math.floor(slide), right = Math.min(2,left+1);
    const rgb = galleryPalette[left].map((v,i)=>Math.round(mix(v,galleryPalette[right][i],slide-left)));
    deck.style.setProperty('--gallery-color','rgb('+rgb.join(',')+')');
    deck.style.setProperty('--gallery-x',(-slide*100)+'%');
    panels.forEach((panel,i)=>{
      const offset = clamp(i-slide,-1,1);
      panel.classList.toggle('is-current',i===current);
      panel.style.setProperty('--type-x',(-offset*50)+'px');
      panel.style.setProperty('--art-x',(-offset*110)+'px');
      panel.style.setProperty('--art-size',1-.06*Math.abs(offset));
      panel.style.setProperty('--panel-alpha',1-.60*Math.abs(offset));
    });
    return {slide,current,time};
  }

  const scenes = [...chapters, reprise].map(section => {
    const holder = section.querySelector('.drawing');
    const canvas = holder.querySelector('canvas');
    const image = holder.querySelector('img');
    if (image) {
      image.addEventListener('load', schedule);
      image.addEventListener('error', schedule);
    }
    const scene={section,holder,canvas,image,ctx:canvas.getContext('2d'),last:'',pointer:null};
    if (['vision','route','retrieval','matrix'].includes(section.dataset.type)) {
      holder.addEventListener('pointermove',event=>{
        if(!finePointer.matches || reduced.matches || event.pointerType==='touch')return;
        const rect=holder.getBoundingClientRect(),scale=Math.min(rect.width/820,rect.height/620);
        scene.pointer={
          x:Math.round((event.clientX-rect.left-(rect.width-820*scale)/2)/scale),
          y:Math.round((event.clientY-rect.top-(rect.height-620*scale)/2)/scale)
        };
        schedule();
      });
      holder.addEventListener('pointerleave',()=>{scene.pointer=null;schedule();});
    }
    return scene;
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
  const routeNodes = [
    {x:94, y:391, label:'Grower A'}, {x:229, y:323, label:'Grower B'},
    {x:325, y:222, label:'Packing shed'}, {x:480, y:279, label:'Depot'},
    {x:620, y:217, label:'Market'}
  ];
  const deliveryPath = [[94,391],[145,387],[229,323],[266,316],[325,222],
    [382,235],[428,263],[480,279],[532,264],[572,240],[620,217]];
  const distances = deliveryPath.slice(1).map(([x,y],i) =>
    Math.hypot(x-deliveryPath[i][0],y-deliveryPath[i][1]));
  const routeLength = distances.reduce((sum,n)=>sum+n,0);
  function route(c,p,image,pointer) {
    const pale='#efffc2', citrus='#d6ff78', deep='#142f28';
    c.drawImage(image,37,74,746,457);
    c.fillStyle='#0c292d27'; c.fillRect(37,74,746,457);
    line(c,[[94,391],[192,258],[325,222],[435,153],[523,190],[620,217]],'#f3f6d5bd',2,[6,8]);
    line(c,deliveryPath,'#163524',8);
    line(c,deliveryPath,'#cfdeac',3);
    let remaining = (.035+.93*p)*routeLength, step=0;
    while(step<distances.length-1 && remaining>distances[step]) remaining-=distances[step++];
    const [x0,y0]=deliveryPath[step], [x1,y1]=deliveryPath[step+1];
    const progress=remaining/distances[step];
    const tip=[mix(x0,x1,progress),mix(y0,y1,progress)];
    line(c,[...deliveryPath.slice(0,step+1),tip],citrus,5);
    for (const node of routeNodes) {
      dot(c,node.x,node.y,9,deep); ellipse(c,node.x,node.y,8,8,0,pale);
      dot(c,node.x,node.y,3.5,citrus);
    }
    c.save();c.translate(...tip);c.rotate(Math.atan2(y1-y0,x1-x0));
    c.fillStyle=pale;c.strokeStyle=deep;c.lineWidth=2;
    c.beginPath();c.moveTo(12,0);c.lineTo(-9,7);c.lineTo(-5,0);c.lineTo(-9,-7);c.closePath();c.fill();c.stroke();c.restore();
    const near = pointer && routeNodes.find(n => Math.hypot(n.x-pointer.x,n.y-pointer.y)<56);
    if(near) {
      ellipse(c,near.x,near.y,22,22,0,citrus,[4,4]);
      const label=near.label.toUpperCase();
      c.fillStyle=deep;c.fillRect(near.x-3,near.y+25,label.length*11+22,32);
      type(c,label,near.x+8,near.y+47,pale,18);
    } else {
      type(c,'GROWERS',58,434,pale,19);
      line(c,[[620,207],[643,168],[727,168]],pale,1.5);
      type(c,'MARKET',647,159,pale,19);
    }
    line(c,[[45,557],[94,557]],citrus,4);type(c,'Delivery route',107,564,pale,18);
    line(c,[[350,557],[401,557]],pale,2,[6,6]);type(c,'Alternate',414,564,pale,18);
  }
  function matrix(c,p,image,pointer) {
    const words=['def','f','(','x',')',':','return','x','+','1']; const cell=37,x=208,y=119;
    const over=pointer && pointer.x>=x && pointer.x<x+cell*10 && pointer.y>=y && pointer.y<y+cell*10;
    const active=over?Math.floor((pointer.y-y)/cell):Math.min(9,Math.floor(p*10));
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
  const signal = new Image();
  signal.addEventListener('load',schedule);
  signal.src = 'assets/sensor-signal.webp';
  function vision(c,p,image,pointer) {
    const x=45,y=73,w=730,h=487,ink='#dfffbb',green='#b3ffd9';
    const cut=pointer ? clamp((pointer.x-x)/w,.03,.97) : mix(.22,.80,p);
    const split=x+w*cut;
    c.drawImage(image,x,y,w,h);
    c.save();c.beginPath();c.rect(x,y,w*cut,h);c.clip();
    if(signal.naturalWidth) c.drawImage(signal,x,y,w,h);
    else { c.fillStyle='#0d453ca0';c.fillRect(x,y,w,h); }
    c.restore();
    // The sample flower's two connected color-mask regions are in image coordinates.
    for(const [n,[bx,by,bw,bh]] of [[.264,.204,.433,.637],[.452,.881,.256,.119]].entries()) {
      const l=x+bx*w,t=y+by*h,r=l+bw*w,b=t+bh*h;
      const reveal=clamp((p+.2-n*.25)*1.65);
      if(!reveal)continue;
      line(c,[[l,t+(b-t)*reveal],[l,t],[r,t],[r,t+(b-t)*reveal]],'#cfff9b',2.5);
      if(reveal>.98)line(c,[[l,b],[r,b]],'#cfff9b',2.5);
      c.fillStyle='#10382e';c.fillRect(l,t-27,106,27);
      type(c,'BLOOM 0'+(n+1),l+8,t-8,ink,17);
    }
    line(c,[[split,y],[split,y+h]],ink,3);
    c.fillStyle=ink;c.fillRect(split-19,y+h/2-15,38,30);
    line(c,[[split-6,y+h/2-5],[split-12,y+h/2],[split-6,y+h/2+5]],'#173e39',2);
    line(c,[[split+6,y+h/2-5],[split+12,y+h/2],[split+6,y+h/2+5]],'#173e39',2);
    type(c,'01 / SIMULATED SIGNAL',x,y-16,green,18);
    c.textAlign='right';type(c,'02 / RGB REFERENCE',x+w,y-16,green,18);c.textAlign='left';
  }
  function retrieval(c,p,image,pointer) {
    const pale='#e5f0fa',blue='#a7d7fd',navy='#143152';
    const x=65,w=690;
    c.fillStyle='#0c223a';c.fillRect(x,63,w,111);
    c.strokeStyle='#80b2d8';c.lineWidth=1;c.strokeRect(x+.5,63.5,w-1,110);
    type(c,'PLAIN-LANGUAGE QUERY',x+22,94,blue,17);
    c.fillStyle=pale;c.font='32px Georgia,serif';c.fillText('Find reports from spring 2025',x+22,144);
    line(c,[[x+29,174],[x+29,212],[x+56,212]],blue,1.5);
    for(const [i,label] of ['Term / Spring','Year / 2025'].entries()){
      const bx=x+58+i*206;
      c.fillStyle=p>=.17+i*.13?'#345e82':'#253f5b';c.fillRect(bx,193,188,38);
      type(c,label,bx+14,218,pale,19);
    }
    const titles=['Term summary','Course enrollment','Program review'];
    for(let i=0;i<titles.length;i++){
      const phase=ease((p-.06-i*.08)/.65);
      const left=x+27+i*19+Math.round((1-phase)*(2-i)*16);
      const top=269+i*(40+phase*31);
      const over=pointer && pointer.x>=left && pointer.x<=left+w-84 &&
        pointer.y>=top && pointer.y<=top+(i===2?104:40+phase*31);
      const lift=over?5:0;
      c.fillStyle=over?'#f4edd1':['#dce5df','#bfd0d3','#adc0c8'][i];
      c.fillRect(left,top-lift,w-84,103);
      c.strokeStyle=navy;c.lineWidth=1.5;c.strokeRect(left,top-lift,w-84,103);
      type(c,'0'+(i+1),left+18,top+33-lift,navy,16);
      c.fillStyle=navy;c.font='26px Georgia,serif';c.fillText(titles[i],left+65,top+35-lift);
      type(c,'SPR 2025',left+w-204,top+32-lift,navy,16);
    }
    line(c,[[x,550],[x+69,550]],blue);type(c,'03 MATCHING RECORDS',x+82,556,blue,17);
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
    const pointer=reduced.matches ? null : scene.pointer;
    const key=[width,height,dpr,p.toFixed(4),pointer?.x,pointer?.y,section.dataset.type==='vision' && signal.naturalWidth].join('/');
    if(scene.last===key)return;
    scene.last=key;
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
    const scale=Math.min(w/820,h/620);
    c.setTransform(scale,0,0,scale,(w-820*scale)/2,(h-620*scale)/2);
    c.save();draw[section.dataset.type](c,p,image,pointer);c.restore();
    holder.classList.add('rendered');
  }

  let queued=0;
  function schedule(){if(!queued)queued=requestAnimationFrame(update);}
  const previousColors={vision:'47,30,65',retrieval:'7,62,66',records:'21,40,69',mandarin:'59,41,37'};
  function update() {
    queued=0;
    const h=innerHeight, y=window.scrollY, end=reprise.offsetTop;
    if(!reduced.matches && y>=end-.75 && end>0 && directory.hidden){
      if(location.hash)history.replaceState(null,'',location.pathname+location.search);
      if(glide)glide.scrollTo(Math.max(0,y-end),{immediate:true,force:true});
      else window.scrollTo({top:Math.max(0,y-end),behavior:'instant'});
      schedule();return;
    }
    const gallery=galleryState();
    let active=0;
    sections.forEach((el,i)=>{
      if(gallery && panels.includes(el)){
        if(el===panels[gallery.current] && deck.getBoundingClientRect().top<=h*.38)active=i;
      } else if(el.offsetHeight && el.getBoundingClientRect().top<=h*.38)active=i;
    });
    const atProfile=active===chapters.length;
    nav.classList.toggle('dark-text',atProfile && directory.hidden);
    nav.querySelectorAll('nav a').forEach((a,i)=>{
      const match=[active>=1&&active<=3,active>=4&&active<=7,atProfile][i];
      if(match)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    for(const scene of scenes){
      const r=scene.section.getBoundingClientRect();
      if(r.top>h+32||r.bottom<0)continue;
      const i=panels.indexOf(scene.section);
      if(gallery && i!==-1){
        if(Math.abs(gallery.slide-i)<1.04)
          paint(scene,clamp((gallery.time-i*1.15+.20)/.87));
        continue;
      }
      const p=reduced.matches ? 1 : clamp((h*.6-r.top)/(Math.max(1,r.height-h)+h*.7));
      paint(scene,scene.section.dataset.type==='cover' ? (reduced.matches?0:clamp(-r.top/Math.max(1,r.height))) : p);
      const arrival=reduced.matches?0:clamp(r.top/h);
      const exit=reduced.matches?0:clamp((h-r.bottom)/h);
      const style=scene.section.style;
      style.setProperty('--copy-shift',(34*arrival-30*exit)+'px');
      style.setProperty('--plate-shift',(76*arrival-58*exit)+'px');
      style.setProperty('--plate-scale',1+.045*arrival-.045*exit);
      const previous=previousColors[scene.section.dataset.type];
      if(previous)style.setProperty('--previous-wash','rgba('+previous+','+(.78*ease(arrival))+')');
    }
    const target=(active+1)%sections.length;
    next.href='#'+sectionIds[target];
    next.firstChild.textContent=groups[target]+' ';
    travel.style.setProperty('--travel-progress',clamp(y/(end || document.documentElement.scrollHeight-h)));
  }
  function setDirectory(open,restore=true){
    directory.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    toggle.querySelector('span:last-child').textContent=open?'Close':'Index';
    for(const el of [document.querySelector('main'),footer])el.inert=open;
    document.body.classList.toggle('index-open',open);
    if(open){glide?.stop();directory.querySelector('a').focus();}
    else {glide?.start();if(restore)toggle.focus({preventScroll:true});}
    schedule();
  }
  toggle.addEventListener('click',()=>setDirectory(directory.hidden));
  function moveTo(target,immediate) {
    const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
    const y=Math.max(0,scrollY+target.getBoundingClientRect().top-margin);
    if(glide)glide.scrollTo(y,{immediate,duration:.85,lerp:0});
    else window.scrollTo({top:y,behavior:'instant'});
  }
  document.addEventListener('click',event=>{
    if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    const a=event.target.closest('a[href^="#"]');
    if(!a)return;
    const target=document.getElementById(a.hash.slice(1));
    if(!target)return;
    event.preventDefault();
    if(!directory.hidden)setDirectory(false,false);
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    const chapter=horizontal && panels[panelIds.indexOf(target.id)];
    const focus=chapter || target;
    focus.tabIndex=-1;focus.focus({preventScroll:true});
    // A nearby chapter glides into position. Long index jumps land directly.
    moveTo(target,Math.abs(target.getBoundingClientRect().top)>2*innerHeight);
  });
  deck.addEventListener('focusin',event=>{
    if(!horizontal || !event.target.matches('a'))return;
    const i=panels.indexOf(event.target.closest('.chapter'));
    if(i>=0 && !panels[i].classList.contains('is-current')) moveTo(stops[i],true);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && !directory.hidden)setDirectory(false);
  });
  function restoreHash(){
    if(!location.hash)return;
    const target=document.getElementById(location.hash.slice(1));
    if(target)moveTo(target,true);
  }
  reduced.addEventListener('change',configureLayout);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',()=>{configureLayout();schedule();});
  addEventListener('hashchange',restoreHash);
  addEventListener('pageshow',()=>{configureLayout();schedule();});
  document.fonts?.ready.then(schedule);
  if('ResizeObserver' in window){const ro=new ResizeObserver(schedule);scenes.forEach(s=>ro.observe(s.holder));}
  travel.hidden=false;
  configureLayout();
  restoreHash();
})();
