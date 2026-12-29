// Harvard data: x, y, community, label, topic neighbors, patent-group neighbors.
(() => {
  const colors = ['#536d9f', '#bb7892', '#9482ba', '#61979e', '#d2a361'];
  const workspace = document.querySelector('#loop .workspace');
  const [graph,focus] = workspace.querySelectorAll('canvas');
  const target = workspace.querySelector('.target');
  const nodes = harvard.nodes.map(([x,y,c,label,topics,groups],i) =>
    ({x,y,c,label,topics,groups,i,degree:topics+groups}));
  const story = nodes.find(n => n.label === target.querySelector('span').textContent);
  document.getElementById('story-total').textContent = story.degree;
  document.getElementById('story-counts').textContent =
    story.topics+' topics · '+story.groups+' patent group'+(story.groups===1?'':'s');

  function dot(ctx, n) {
    ctx.fillStyle = colors[n.c];
    ctx.beginPath();
    ctx.arc(n.x,n.y,n.r,0,2*Math.PI);
    ctx.fill();
  }
  function drawEdge(ctx, {a,b,cx,cy}) {
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.quadraticCurveTo(cx,cy,b.x,b.y);
    ctx.stroke();
  }

  // Both layers use the actual Gephi window size, including after a case switch.
  function resize() {
    const w=workspace.clientWidth, h=workspace.clientHeight;
    if(!w || !h) return;
    const dpr = Math.min(2.5, Math.max(1.75, window.devicePixelRatio));
    for(const canvas of [graph,focus]) {
      canvas.width = w*dpr; canvas.height = h*dpr;
      canvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
    }
    const ctx=graph.getContext('2d'), local=focus.getContext('2d');
    const size = Math.max(.62, Math.min(1.45, Math.sqrt(w*h)/720));
    const points = nodes.map(n => ({
      ...n,
      x:(n.x*.85+130)*w/1000,
      y:(n.y*.93+33)*h/1000,
      r:(1+Math.pow(n.degree,.91)*.045+Math.sin(n.i*137)*.44)*size
    }));
    const hub = points[story.i];
    const lines = harvard.edges.map(([i,j],k)=>{
      const a=points[i], b=points[j], dx=b.x-a.x, dy=b.y-a.y;
      const bend = .35*Math.sin(k*997.31);
      return {a,b,cx:(a.x+b.x)*.5+dy*bend, cy:(a.y+b.y)*.5-dx*bend,
              far: Math.hypot(dx/w,dy/h)>.30, key:k};
    });
    ctx.lineWidth = w<470 ? .57 : .78*size;
    for(const line of lines){
      const {a,b,far,key}=line;
      if(far && key%3===0) continue;
      ctx.strokeStyle=colors[a.c];
      ctx.globalAlpha=(far ? .107 : a.c===b.c ? .212 : .139)*(.7+.6*(key%23)/22);
      drawEdge(ctx,line);
    }
    for(const n of points) {
      ctx.globalAlpha = n.degree>30 ? .94 : .58+.39*(n.i%29)/28;
      dot(ctx,n);
    }
    local.strokeStyle=colors[hub.c];
    local.lineWidth=.92;
    for(const link of lines){
      if(link.a!==hub && link.b!==hub)continue;
      local.globalAlpha=.38;
      drawEdge(local,link);
      local.globalAlpha=1;
      dot(local,link.a===hub ? link.b : link.a);
    }
    const x=hub.x/w*100+'%', y=hub.y/h*100+'%';
    target.style.left=x;
    target.style.top=y;
    graph.style.transformOrigin=focus.style.transformOrigin=x+' '+y;
  }
  new ResizeObserver(resize).observe(workspace);
})();
