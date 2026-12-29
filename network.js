// The data file contains [x, y, community, label, topic neighbors,
// classification neighbors, local document count, isTopic, domain].
(() => {
  const colors = ['#536d9f', '#bb7892', '#9482ba', '#61979e', '#d2a361'];
  const nodes = harvard.nodes.map(([x,y,c,label,topics,groups,count,topic,field], i) =>
    ({x,y,c,label,topics,groups,count,topic,field,i,degree:topics+groups}));
  const index = label => nodes.findIndex(n => n.label.startsWith(label));
  const tour = ['CRISPR and', 'Nanowire Synthesis', 'Advanced Fluorescence', 'Pluripotent Stem', 'Microfluidic and', "Alzheimer's disease"].map(index);
  let selected = tour[0], previous;
  const updateCLI = createTerminal('network','/gephi-context','/gephi-analyze');
  const story = nodes[tour[0]];
  const counts = n => n.topics+' topic'+(n.topics===1?'':'s')+' · '+n.groups+' patent group'+(n.groups===1?'':'s');
  document.getElementById('story-total').textContent=story.degree;
  document.getElementById('story-counts').textContent=counts(story);
  function createPlot(element) {
    const [base,overlay] = element.querySelectorAll('canvas');
    const ctx = base.getContext('2d'), ink = overlay.getContext('2d');
    let w=0, h=0, points=[], lines=[], hover=-1, size;
    // Anchor the keyboard-accessible examples to the same coordinates as the canvas.
    const labels=[
      ['CRISPR','upper-left'],['Nanowires','above'],['Fluorescence','left'],
      ['Stem cells','lower-left'],['Microfluidics','lower-right'],["Alzheimer’s",'below']
    ];
    const pins=tour.map((id,i)=>{
      const node=nodes[id];
      const button=document.createElement('button');
      button.className='pin';
      button.textContent=labels[i][0];
      button.dataset.side=labels[i][1];
      button.title=node.label;
      button.setAttribute('aria-label',node.label);
      button.style.setProperty('--community',colors[node.c]);
      button.onclick=()=>select(id);
      element.append(button);
      return button;
    });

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
      const sx = .85, sy=.93;
      points = nodes.map(n=>{
        const x=(n.x*sx+130)*w/1000;
        const y=(n.y*sy+33)*h/1000;
        const r=(1+Math.pow(n.degree,.91)*.045+Math.sin(n.i*137)*.44)*size;
        return {...n,x,y,r};
      });
      pins.forEach((pin,i)=>{
        const p=points[tour[i]];
        pin.style.left=p.x+'px';
        pin.style.top=p.y+'px';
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
      {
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
    function mark() {
      if(!w||!h||!points.length) return;
      ink.clearRect(0,0,w,h);
      const n=points[selected];
      {
        ink.lineWidth=.85;
        for(const line of lines) {
          if(line.a!==n && line.b!==n) continue;
          ink.globalAlpha=line.far ? .24 : .44;
          ink.strokeStyle=colors[n.c];
          drawEdge(ink,line);
        }
        ink.globalAlpha=1;
      }
      const r=Math.max(8,n.r+2);
      dot(ink,n.x,n.y,r+6,colors[n.c]+'3a');
      dot(ink,n.x,n.y,r+1,'#101116');
      dot(ink,n.x,n.y,r,'white');
      dot(ink,n.x,n.y,r*.61,colors[n.c]);
      if(hover>=0 && hover!==selected){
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
      base.title=id>=0?nodes[id].label:'';
      base.style.cursor=hover>=0?'pointer':'default';
      mark();
    }
    base.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      preview(find(e));
    });
    base.addEventListener('pointerleave',e=>{
      preview(-1);
    });
    base.addEventListener('click',e=>{
      const i=find(e);
      if(i>=0) {
        hover=-1;
        select(i);
      }
    });
    new ResizeObserver(resize).observe(element);
    return ()=>{
      pins.forEach((pin,i)=>pin.setAttribute('aria-pressed',tour[i]===selected));
      mark();
    };
  }
  const showSelection=createPlot(document.querySelector('#example-graph'));
  const displayName=n=>n.topic ? n.label : 'CPC '+n.label;
  function compare(current,last) {
    const diff=current.degree-last.degree;
    const label=diff===0?'Same number of neighbors':
      Math.abs(diff)+(diff>0?' more':' fewer')+' neighbor'+(Math.abs(diff)===1?'':'s');
    document.querySelector('.comparison h4').textContent=label;
    const scale=Math.max(1,current.degree,last.degree);
    document.querySelectorAll('.comparison div').forEach((row,i)=>{
      const node=i===0?current:last;
      row.querySelector('span').textContent=displayName(node);
      row.querySelector('b').textContent=node.degree;
      row.style.setProperty('--length',node.degree/scale);
    });
  }
  function select(id) {
    if(!nodes[id]) return;
    if(selected!==id) previous=nodes[selected];
    selected=id;
    showSelection();
    const n=nodes[id];
    const set=(id,value)=>document.getElementById(id).textContent=value;
    const name=displayName(n);
    set('selected-node',name);
    document.getElementById('selected-node').style.setProperty('--community',colors[n.c]);
    set('node-name',name);
    const noun=n.topic?'paper':'patent';
    const documents=n.count.toLocaleString('en-US')+' '+noun+(n.count===1?'':'s');
    const field=n.topic?n.field:'CPC section '+n.field;
    set('node-details',field+' · '+documents);
    set('node-total',n.degree+' distinct neighbor'+(n.degree===1?'':'s'));
    const distribution=document.querySelector('.distribution');
    distribution.hidden=!n.degree;
    distribution.style.setProperty('--topics',(n.topics/(n.degree||1)*100)+'%');
    set('topic-count',n.topics);set('group-count',n.groups);
    if(previous)compare(n,previous);
    updateCLI('Harvard / Gephi\n4,397 nodes · 23,883 edges\n\nSelected '+(n.topic?'research topic':'patent classification group')+
      '\n'+n.label+'\n'+field+' · '+documents,Boolean(previous));
  }
  const cycle = step => {
    const i=tour.indexOf(selected);
    select(tour[i<0?0:(i+step+tour.length)%tour.length]);
  };
  document.querySelector('#network .prev').onclick=()=>cycle(-1);
  document.querySelector('#network .next').onclick=()=>cycle(1);
  select(selected);
})();
