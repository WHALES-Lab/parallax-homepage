// The data file contains [x, y, community, label, topic neighbors,
// classification neighbors, local document count, isTopic, domain].
(() => {
  const colors = ['#174bff', '#ff431a', '#5960f4', '#009899', '#ffa307'];
  const nodes = harvard.nodes.map(([x,y,c,label,topics,groups,count,topic,field], i) =>
    ({x,y,c,label,topics,groups,count,topic,field,i,degree:topics+groups}));
  const index = label => nodes.findIndex(n => n.label.startsWith(label));
  const tour = ['CRISPR and', 'Nanowire Synthesis', 'Advanced Fluorescence', 'Pluripotent Stem', 'Microfluidic and', "Alzheimer's disease"].map(index);
  let selected = tour[0];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches;
  const updateCLI = createTerminal('network','/gephi-context','/gephi-analyze');
  const visual = document.querySelector('.visual');
  const previewCLI = visual.querySelector('.preview');
  const typed = document.getElementById('typed');
  const summary = document.getElementById('summary');
  const question = '/gephi-analyze Count neighbors';
  let touring = playing, tourTime = 0, previewed = -1, shown = -1;
  const story = nodes[tour[0]];
  const counts = n => n.topics+' topic'+(n.topics===1?'':'s')+' · '+n.groups+' patent group'+(n.groups===1?'':'s');
  document.getElementById('story-total').textContent=story.degree;
  document.getElementById('story-counts').textContent=counts(story);
  let visible = false;
  let frame, t = 0, lastTick = 0;
  const title = document.querySelector('#selected-title');
  const motion = document.querySelector('#motion');
  let opening = playing && !location.hash;

  function texture() {
    const canvas = visual.querySelector('.paper');
    const w = canvas.width = visual.clientWidth;
    const h = canvas.height = visual.clientHeight;
    const ctx = canvas.getContext('2d');
    const grain = ctx.createImageData(w,h);
    for(let i=0;i<grain.data.length;i+=4){
      const shade=(Math.random()-.5)*22;
      grain.data[i]=239+shade;
      grain.data[i+1]=243+shade;
      grain.data[i+2]=250+shade;
      grain.data[i+3]=255;
    }
    ctx.putImageData(grain,0,0);
    ctx.fillStyle='#18376427';
    for(let y=12;y<h;y+=24)for(let x=12;x<w;x+=24)ctx.fillRect(x,y,1.5,1.5);
  }
  new ResizeObserver(texture).observe(visual);

  // A cloud shaped like the shell prompt resolves into the graph on first load.
  function promptOrigin(i,w,h){
    const s=Math.min(w,h*1.4)*.43;
    const jitter=(k)=>Math.sin(k*i)*.035;
    const u=(i%401)/400;
    const x=i%3===0 ? -.02+.48*u : -.45+.32*(1-Math.abs(2*u-1));
    const y=i%3===0 ? .23 : (u-.5)*.6;
    return {x:w*.5+(x+jitter(17))*s,y:h*.51+(y+jitter(49))*s};
  }

  function createPlot(element, hero) {
    const [base,overlay] = element.querySelectorAll('canvas');
    const ctx = base.getContext('2d'), ink = overlay.getContext('2d');
    let w=0, h=0, points=[], lines=[], hover=-1, size;
    const getActive = () => points[hover !== -1 ? hover :
      touring ? tour[Math.floor(tourTime / 7800) % tour.length] : selected];

    function resize() {
      w=element.clientWidth; h=element.clientHeight;
      if(!w || !h) return;
      const dpr = Math.min(2.5, Math.max(1.75, window.devicePixelRatio));
      for(const canvas of [base,overlay]) {
        canvas.width = w*dpr; canvas.height = h*dpr;
        canvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
      }
      size = Math.max(.62, Math.min(1.45, Math.sqrt(w*h)/720));
      const compact = w<470;
      const sx = hero ? .97 : .85, sy=hero ? .96 : .93;
      points = nodes.map(n=>{
        const x=(n.x*sx+(hero ? 28:130))*w/1000;
        const y=(n.y*sy+(hero ? 19:33))*h/1000;
        const r=(1+Math.pow(n.degree,.91)*.045+Math.sin(n.i*137)*.44)*size;
        return {...n,x,y,r,origin:hero&&opening ? promptOrigin(n.i,w,h) : null};
      });
      lines = harvard.edges.map(([i,j],k)=>{
        const a=points[i], b=points[j], dx=b.x-a.x, dy=b.y-a.y;
        const bend = .35*Math.sin(k*997.31);
        return {a,b,cx:(a.x+b.x)*.5+dy*bend, cy:(a.y+b.y)*.5-dx*bend,
                far: Math.hypot(dx/w,dy/h)>.30, key:k};
      });
      ctx.lineWidth = compact ? .57 : .78*size;
      for(const line of lines){
        const {a,b,far,key}=line;
        if(far && key%3===0) continue;
        ctx.strokeStyle=colors[a.c];
        ctx.globalAlpha=(far ? .107 : a.c===b.c ? .212 : .139)*(.7+.6*(key%23)/22);
        drawEdge(ctx,line);
      }
      for (const n of points) {
        ctx.globalAlpha = n.degree>30 ? .94 : .58+.39*(n.i%29)/28;
        dot(ctx,n.x,n.y,n.r,colors[n.c]);
      }
      ctx.globalAlpha=1;
      if (!hero) {
        // Reuse this rendering for the walkthrough, with its own fixed selection.
        const [graph,focus]=document.querySelectorAll('.workspace canvas');
        graph.width=base.width;graph.height=base.height;
        graph.getContext('2d').drawImage(base,0,0);
        focus.width=base.width;focus.height=base.height;
        const local=focus.getContext('2d');
        local.setTransform(dpr,0,0,dpr,0,0);
        const hub=points[story.i];
        local.strokeStyle=colors[hub.c];
        local.lineWidth=.92;
        for(const link of lines){
          if(link.a!==hub && link.b!==hub)continue;
          const other=link.a===hub ? link.b : link.a;
          local.globalAlpha=.38;
          drawEdge(local,link);
          local.globalAlpha=1;
          dot(local,other.x,other.y,other.r,colors[other.c]);
        }
        const target=document.querySelector('.target');
        const originX=hub.x/w*100+'%', originY=hub.y/h*100+'%';
        target.style.left=originX;
        target.style.top=originY;
        graph.style.transformOrigin=focus.style.transformOrigin=originX+' '+originY;
      }
      mark();
      if (hero) animateIfNeeded();
    }

    function dot(context,x,y,r,color) {
      context.fillStyle=color;
      context.beginPath();context.arc(x,y,r,0,2*Math.PI);context.fill();
    }
    function drawEdge(context, {a,b,cx,cy}) {
      context.beginPath();
      context.moveTo(a.x,a.y);
      context.quadraticCurveTo(cx,cy,b.x,b.y);
      context.stroke();
    }
    function labelPoint(n) {
      const elapsed = touring && hover<0 ? tourTime % 7800 : 7800;
      const length = Math.min(question.length, Math.floor(elapsed/40));
      if(typed.textContent.length!==length) typed.textContent=question.slice(0,length);
      if(previewed!==n.i){
        previewed=n.i;
        summary.textContent=n.degree+' = '+counts(n).replace(' · ',' + ');
      }
      const ready=elapsed>=1440;
      if(shown!==ready){
        shown=ready;
        summary.classList.toggle('ready',ready);
      }
      // Send the selected node to the CLI along a thin routing line.
      const endX=Math.max(w*.22,Math.min(n.x,w*.78));
      const route=new Path2D();
      route.moveTo(n.x,n.y);
      route.bezierCurveTo(n.x,h*.76,endX,h*.75,endX,h);
      ink.lineWidth=3;ink.strokeStyle='#ffffffca';ink.stroke(route);
      ink.lineWidth=1.3;ink.strokeStyle=colors[n.c];ink.stroke(route);
      if(playing){
        ink.setLineDash([12,650]);
        ink.lineDashOffset=-(t*.22%662);
        ink.lineWidth=3;ink.strokeStyle='#101116';ink.stroke(route);
        ink.setLineDash([]);
      }
      if(title.textContent!==n.label) title.textContent=n.label;
      const boxW=title.offsetWidth, boxH=title.offsetHeight;
      const x=Math.max(8,Math.min(w-boxW-8, n.x+(n.x>w*.57?-boxW-58*size:58*size)));
      // Prefer a close label, but keep the other tour nodes tappable on narrow screens.
      const positions=[-78*size-boxH,75*size,-135*size-boxH,30*size,-30*size-boxH]
        .map(offset=>n.y+offset).filter(y=>y>5 && y+boxH<h-28);
      const clear=top=>tour.every(i=>{
        const p=points[i];
        return p.x<x-14 || p.x>x+boxW+14 || p.y<top-14 || p.y>top+boxH+14;
      });
      const y=positions.find(clear) ?? positions[0] ?? 8;
      title.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
      ink.beginPath(); ink.moveTo(n.x,n.y);
      ink.lineTo(Math.max(x+1,Math.min(x+boxW-1,n.x)),y<n.y?y+boxH-1:y);
      ink.lineWidth=1.1; ink.strokeStyle='#10131f'; ink.stroke();
    }
    function mark() {
      if(!w||!h||!points.length) return;
      ink.clearRect(0,0,w,h);
      const n=hero ? getActive() : points[selected];
      if(!n) return;
      if(hero && opening){
        if(t<1640 && playing){
          title.hidden=true;
          summary.classList.remove('ready');
          shown=false;
          typed.textContent=question.slice(0,Math.floor(t/48));
          base.style.opacity=Math.max(0,(t-840)/800);
          ink.globalAlpha=1-Number(base.style.opacity);
          for(const p of points){
            const u=Math.min(1,Math.max(0,(t-240-p.i%360)/1040));
            const f=u*u*(3-2*u);
            const dx=p.x-p.origin.x,dy=p.y-p.origin.y;
            const curve=f*(1-f)*.76;
            dot(ink,p.origin.x+dx*f+dy*curve,p.origin.y+dy*f-dx*curve,
                (1-f)*Math.max(1,size*1.75)+p.r*f,colors[p.c]);
          }
          ink.globalAlpha=1;
          return;
        }
        opening=false;
        base.style.opacity=1;
        tourTime=1640;
      }
      if(hero && (n.x<0 || n.x>w || n.y<0 || n.y>h)){
        title.hidden=true;
        return;
      }
      if(hero) title.hidden=false;
      if(!hero || hover>=0) {
        ink.lineWidth=.85;
        for(const line of lines) {
          if(line.a!==n && line.b!==n) continue;
          ink.globalAlpha=line.far ? .24 : .44;
          ink.strokeStyle=colors[n.c];
          drawEdge(ink,line);
        }
        ink.globalAlpha=1;
      }
      if(hero && playing) {
        for(let i=0;i<lines.length;i+=57) {
          const {a,b,cx,cy}=lines[i];
          const u=(t*(.00012+.000027*(i%4))+i*.347)%1,v=1-u;
          ink.globalAlpha=.8*Math.sin(u*Math.PI);
          dot(ink,v*v*a.x+2*v*u*cx+u*u*b.x,v*v*a.y+2*v*u*cy+u*u*b.y,1.75*size,colors[b.c]);
        }
        ink.globalAlpha=1;
      }
      if(hero) labelPoint(n);
      const r=Math.max(7,n.r+1);
      if(hero && playing) {
        const phase=(t%3200)/3200;
        ink.globalAlpha=.32*(1-phase);
        dot(ink,n.x,n.y,r*(1+phase*2.7),colors[n.c]);
        ink.globalAlpha=1;
      }
      dot(ink,n.x,n.y,r+1,'#101116');
      dot(ink,n.x,n.y,r,'white');
      dot(ink,n.x,n.y,r*.61,colors[n.c]);
      if(!hero && hover>=0 && hover!==selected){
        const target=points[hover];
        ink.beginPath();
        ink.arc(target.x,target.y,target.r+4,0,2*Math.PI);
        ink.strokeStyle='#191b24';ink.lineWidth=1.5;ink.stroke();
      }
    }
    function find(ev) {
      const rect=base.getBoundingClientRect();
      let best=Infinity, hit=-1;
      for(const n of points) {
        if(n.x<0 || n.x>w || n.y<0 || n.y>h)continue;
        const d = Math.hypot((ev.clientX-rect.left)*w/rect.width-n.x,(ev.clientY-rect.top)*h/rect.height-n.y)-n.r;
        if(d<best && d<(ev.pointerType==='touch'?22:9)){best=d;hit=n.i}
      }
      return hit;
    }
    function preview(id) {
      if(hover===id) return;
      hover=id;
      if(!hero) base.title=id>=0?nodes[id].label:'';
      base.style.cursor=hover>=0?'pointer':'default';
      mark();
    }
    base.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      if(hero && playing) {
        element.style.translate=(e.offsetX/w-.5)*-16+'px '+(e.offsetY/h-.5)*-10+'px';
      }
      preview(find(e));
    });
    base.addEventListener('pointerleave',e=>{
      if(hero && (e.relatedTarget===title || previewCLI.contains(e.relatedTarget)))return;
      preview(-1);
    });
    if(hero) visual.addEventListener('pointerleave',()=>{
      element.style.translate='';preview(-1);
    });
    base.addEventListener('click',e=>{
      if(hero && opening)return;
      const i=find(e);
      if(i>=0) {
        hover=-1;
        select(i);
        if(hero) openDemo();
      }
    });
    new ResizeObserver(resize).observe(element);
    return {resize,mark};
  }
  const cover=createPlot(document.querySelector('#cover'),true);
  const demo=createPlot(document.querySelector('#example-graph'),false);
  function select(id) {
    if(!nodes[id]) return;
    touring=false;
    selected=id;
    cover.mark();demo.mark();
    const n=nodes[id];
    const set=(id,value)=>document.getElementById(id).textContent=value;
    set('node-name',n.topic ? n.label : 'CPC '+n.label);
    const noun=n.topic?'paper':'patent';
    set('node-details',n.count.toLocaleString('en-US')+' '+noun+(n.count===1?'':'s')+
        ' in the Harvard dataset '+(n.count===1?'falls':'fall')+' under this '+
        (n.topic ? 'research topic.' : 'patent classification group.'));
    set('node-total',n.degree===1 ? 'It has one distinct neighbor.' : 'It has '+n.degree+' distinct neighbors.');
    set('topic-count',n.topics);set('group-count',n.groups);
    updateCLI('Harvard / Gephi\n4,397 nodes · 23,883 edges\n\nSelected '+(n.topic?'research topic':'patent classification group')+
      '\n'+n.label+'\n'+(n.topic?n.field:'CPC section '+n.field)+' · '+n.count.toLocaleString('en-US')+' '+noun+(n.count===1?'':'s'));
  }
  function openDemo() {
    document.getElementById('network-tab').click();
    location.hash='demo';
  }
  for(const link of [title,previewCLI,document.querySelector('.primary')]){
    link.addEventListener('click',()=>{
      opening=false;
      document.querySelector('#cover canvas').style.opacity=1;
      select(previewed>=0?previewed:selected);
      document.getElementById('network-tab').click();
    });
  }
  const cycle = step => {
    const i=tour.indexOf(selected);
    select(tour[i<0?0:(i+step+tour.length)%tour.length]);
  };
  document.querySelector('#network .prev').onclick=()=>cycle(-1);
  document.querySelector('#network .next').onclick=()=>cycle(1);
  function animateIfNeeded(){
    cancelAnimationFrame(frame);
    lastTick=0;
    if(playing&&visible&&!document.hidden) frame=requestAnimationFrame(tick);
  }
  function tick(now) {
    if(!lastTick || now-lastTick>38) {
      const dt=lastTick ? Math.min(now-lastTick,100) : 0;
      t+=dt;
      if(touring && (tourTime%7800<1600 || !visual.matches(':hover, :has(a:focus-visible)'))) tourTime+=dt;
      lastTick=now;
      cover.mark();
    }
    frame=requestAnimationFrame(tick);
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;animateIfNeeded();
  }).observe(document.getElementById('cover'));
  function reflectMotion(){
    if(!playing && touring) tourTime=Math.floor(tourTime/7800)*7800+Math.max(1600,tourTime%7800);
    visual.classList.toggle('still',!playing);
    motion.classList.toggle('playing-off',!playing);
    motion.title=playing?'Pause network animation':'Play network animation';
    motion.setAttribute('aria-label',motion.title);
    animateIfNeeded();cover.mark();
  }
  motion.onclick=()=>{playing=!playing;reflectMotion()};
  document.addEventListener('visibilitychange',animateIfNeeded);
  document.fonts.ready.then(()=>cover.mark());
  reduced.addEventListener('change',()=>{playing=!reduced.matches;reflectMotion()});
  select(selected);touring=playing;reflectMotion();
})();
