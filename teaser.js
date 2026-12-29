(() => {
  const canvas = document.querySelector('#teaser');
  const texture = document.querySelector('.paper');
  const motion = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = window.THREE && canvas.getContext('webgl2',{alpha:true,antialias:true});
  if (!gl) {
    canvas.hidden = motion.hidden = true;
    texture.classList.add('still-frame');
    return;
  }

  const renderer = new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const camera = new THREE.PerspectiveCamera(38,1,.1,40);
  const scene = new THREE.Scene();
  const phase = {value:0};
  const scale = {value:1};
  // Each row is a strand. The vertex shader bends it around the same knot,
  // then twists its cross section so the two halves pass in front of each other.
  const rows=96, cols=1270, points=new Float32Array(rows*cols*3);
  let seed=926;
  function noise() {
    seed = seed*16807%2147483647;
    return seed/2147483647;
  }
  for (let j=0; j<rows; j++) {
    const offset=noise();
    for(let i=0; i<cols; i++){
      const k=(j*cols+i)*3;
      points[k]=(i+offset)/cols*2*Math.PI;
      points[k+1]=2*j/(rows-1)-1;
      points[k+2]=noise();
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const material = new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{phase,scale},
    vertexShader:`
      uniform float phase,scale;
      varying vec4 ink;
      void main(){
        float v=position.y;
        float u=position.x + phase*.085 + .015*sin(phase*.6+v*6.);
        float drift=sin(phase*.33);
        float w= .92 + .13*drift;
        vec3 p=vec3(w*sin(u)+1.88*sin(2.*u),w*cos(u)-1.88*cos(2.*u),-1.25*sin(3.*u));
        vec3 dir=normalize(vec3(w*cos(u)+3.76*cos(2.*u),-w*sin(u)+3.76*sin(2.*u),-3.75*cos(3.*u)));
        vec3 normal=normalize(cross(dir,vec3(0.,0.,1.)));
        vec3 side=cross(dir,normal);
        float twist=u*2. + phase*.24+sin(3.*u+phase*.16)*.86;
        float width=.64+.17*cos(3.*u+phase*.27);
        float fuzz=(position.z-.5)*(.013+pow(abs(v),10.)*.36);
        p+=normal*(v*width*cos(twist)+fuzz)+side*(v*width*sin(twist)+.13*sin(v*4.+2.*u+phase*.34));
        p.y += .21;
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        float tone=.5+.5*sin(u+1.2);
        vec3 color=mix(vec3(.14,.25,.56),vec3(.35,.59,.75),smoothstep(.1,.86,tone));
        color=mix(color,vec3(.71,.50,.65),smoothstep(.57,.98,sin(u+.28)+v*.22));
        color=mix(color,vec3(.86,.62,.38),smoothstep(.92,1.23,cos(u-1.18)+v*.3));
        float band=.5+.5*cos(v*31.41);
        float opacity=(.33+.42*band)*(.9+.14*p.z)*(.66+.34*position.z);
        float glint=pow(.5+.5*cos(7.*u-phase*1.9+v*1.45),28.);
        gl_PointSize=max(1.0, scale*(1.68+.85*band+glint*1.1)*(1.+p.z*.1));
        ink=vec4(color, opacity+.1*glint);
      }`,
    fragmentShader:`
      varying vec4 ink;
      void main() {
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(ink.rgb,ink.a*(1.-smoothstep(.24,.5,r)));
      }`
  });
  const ribbon = new THREE.Points(geometry,material);
  ribbon.frustumCulled=false;
  scene.add(ribbon);

  let playing=!reduced.matches, visible=false, last=0, frame=0;
  let x=0,y=0,aimX=0,aimY=0;
  function draw() {
    ribbon.rotation.set(.21+.11*Math.sin(phase.value*.21)+y,
                        -.23+.15*Math.cos(phase.value*.19)+x,
                        -.22+.1*Math.sin(phase.value*.14));
    renderer.render(scene,camera);
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.position.z=11.4/Math.min(1,camera.aspect);
    camera.updateProjectionMatrix();
    scale.value=Math.max(.61,Math.min(w,h)/680)*ratio;
    const ctx=texture.getContext('2d');
    texture.width=w;texture.height=h;
    const paper=ctx.createImageData(w,h);
    for(let i=0;i<paper.data.length;i+=4){
      const grain=(noise()-.5)*19;
      paper.data[i]=242+grain;paper.data[i+1]=245+grain;
      paper.data[i+2]=251+grain;paper.data[i+3]=255;
    }
    ctx.putImageData(paper,0,0);
    draw();
  }
  function tick(t){
    if(!last || t-last>=32){
      phase.value+=last?Math.min(.08,(t-last)/1000):0;
      last=t;
      x+=(aimX-x)*.075;y+=(aimY-y)*.075;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    last=0;
    motion.classList.toggle('playing-off',!playing);
    motion.title=(playing?'Pause':'Play')+' animation';
    motion.setAttribute('aria-label',motion.title);
    if(playing && visible && !document.hidden) frame=requestAnimationFrame(tick);
  }
  canvas.addEventListener('pointermove',e=>{
    if(!playing || e.pointerType==='touch')return;
    aimX=(e.offsetX/canvas.clientWidth-.5)*.8;
    aimY=(e.offsetY/canvas.clientHeight-.5)*.66;
  });
  canvas.addEventListener('pointerleave',()=>{aimX=aimY=0});
  motion.onclick=()=>{playing=!playing;sync()};
  reduced.addEventListener('change',()=>{playing=!reduced.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  resize();sync();
})();
