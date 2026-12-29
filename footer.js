(() => {
  const email = document.getElementById('lab-email');
  const status = document.querySelector('.lab-social [role=status]');
  let timeout;
  email.addEventListener('click', async event => {
    if (!navigator.clipboard || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(email.href.slice('mailto:'.length));
      status.textContent = 'Email copied';
      clearTimeout(timeout);
      timeout = setTimeout(() => { status.textContent = ''; }, 1800);
    } catch {
      location.href = email.href;
    }
  });

  // Staggered halftone rows form the lab's wave. Redraw only when the footer resizes.
  const canvas = document.querySelector('.lab-wave');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const colors = ['#accbe0','#91b4cc','#729bbd','#4d70a5','#2e3f8f','#1e2964','#151f51'];
  const clamp = value => Math.max(0,Math.min(1,value));
  function draw() {
    const {width,height} = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio,2);
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    const spacing = 4.8;
    for (let row=0;row*4<=height+2;row++) {
      const y = row*4;
      const depth = y/height;
      for (let x=(row%2)*spacing/2;x<width+spacing;x+=spacing) {
        const crest = Math.sin(x/120+depth*5)*.05 + Math.sin(x/46-depth*4)*.035
          + Math.sin(x/30+depth*7)*.016;
        const wave = clamp((depth-.14+crest)*1.1);
        if (wave===0) continue;
        const shade = clamp((wave-.33)*1.54 + Math.sin(x/133+depth*14)*.08);
        ctx.fillStyle = colors[Math.round(shade*(colors.length-1))];
        ctx.globalAlpha = clamp(wave*1.55);
        ctx.beginPath();
        ctx.arc(x,y,.48+2.1*wave-.24*wave*wave,0,Math.PI*2);
        ctx.fill();
      }
    }
  }
  new ResizeObserver(draw).observe(canvas);
})();
