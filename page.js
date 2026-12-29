const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded',open);
  nav.classList.toggle('visible',open);
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('visible'));
document.addEventListener('click',event=>{
  if(!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && nav.classList.contains('visible')){
    toggleMenu(false);menu.focus();
  }
});
const links=[...nav.querySelectorAll('a')];
const sections=links.map(link=>document.querySelector(link.hash));
const progress=document.querySelector('.progress');
const loop=document.getElementById('loop');
const pinned=loop.querySelector('.sequence');
const steps=[...loop.querySelectorAll('.steps button')];
const screens=[...loop.querySelectorAll('.screen>div')];
function showStep(i){
  if(+loop.dataset.step===i) return;
  loop.dataset.step=i;
  steps.forEach((button,index)=>{
    if(i===index) button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
    screens[index].hidden=i!==index;
  });
}
const header=document.querySelector('header');
steps.forEach((button,i)=>{
  button.addEventListener('click',()=>{
    const distance=loop.clientHeight-pinned.offsetHeight;
    if(distance>1) {
      const start=window.scrollY+loop.getBoundingClientRect().top-header.offsetHeight;
      window.scrollTo({top:start+distance*i/(steps.length-1),behavior:'instant'});
    }
    showStep(i);
  });
  button.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const next=steps[i+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1)];
    if(next){next.focus({preventScroll:true});next.click()}
  });
});
function showLocation(){
  const distance=loop.clientHeight-pinned.offsetHeight;
  if(distance>1){
    const position=(header.offsetHeight-loop.getBoundingClientRect().top)/distance;
    showStep(Math.round(Math.max(0,Math.min(1,position))*(steps.length-1)));
  }
  const fraction=window.scrollY/Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
  progress.style.transform='scaleX('+Math.max(0,Math.min(1,fraction))+')';
  const atEnd=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-4;
  let current=0;
  sections.forEach((section,i)=>{
    if(section.getBoundingClientRect().top<window.innerHeight*.27) current=i;
  });
  if(atEnd) current=sections.length-1;
  links.forEach((link,i)=>{
    if(i===current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',showLocation,{passive:true});
window.addEventListener('resize',showLocation);
showLocation();
const charts=document.querySelector('.charts');
const bars=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  charts.classList.add('entered');
  bars.disconnect();
},{threshold:.25});
bars.observe(charts);

const apps=document.querySelectorAll('.workspace-map button');
const paths=document.querySelectorAll('.workspace-map path');
const promptText=document.querySelector('.workspace-map figcaption span');
const questions=[
  promptText.textContent,
  '“Which interviews mention losing track of a decision?”',
  '“Which sketch makes the last decision easier to find?”',
  '“Does the prototype save the note with the action?”',
  '“Does this paragraph describe what we actually built?”'
];
function application(i){
  apps.forEach((app,j)=>{
    app.setAttribute('aria-pressed',i===j);
    paths[j].classList.toggle('active',i===j);
  });
  promptText.textContent=questions[i];
}
apps.forEach((app,i)=>{
  app.onclick=()=>application(i);
  app.onpointerenter=e=>{if(e.pointerType==='mouse')application(i)};
});
application(0);

const film=document.querySelector('.film video');
document.querySelector('.primary').addEventListener('click',event=>{
  if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
  event.preventDefault();
  history.pushState(null,'','#video');
  film.scrollIntoView({block:'center',behavior:'instant'});
  film.play().catch(()=>film.focus({preventScroll:true}));
});
const chapters=[...document.querySelectorAll('.film [data-time]')];
let pendingChapter=null;
function seekChapter(){
  if(pendingChapter===null || film.readyState===HTMLMediaElement.HAVE_NOTHING)return;
  film.currentTime=pendingChapter;
  pendingChapter=null;
}
film.addEventListener('loadedmetadata',seekChapter);
chapters.forEach(button=>button.onclick=()=>{
  const box=film.getBoundingClientRect();
  if(box.top<header.offsetHeight || box.bottom>innerHeight)film.scrollIntoView({block:'center',behavior:'instant'});
  pendingChapter=Number(button.dataset.time);
  seekChapter();
  film.play().catch(()=>film.focus());
});
film.addEventListener('timeupdate',()=>{
  const current=chapters.findLast(button=>Number(button.dataset.time)<=film.currentTime);
  const end=Number(chapters[chapters.indexOf(current)+1]?.dataset.time) || film.duration;
  chapters.forEach(button=>{
    if(button===current){
      button.setAttribute('aria-current','time');
      const start=Number(button.dataset.time);
      button.style.setProperty('--played',(film.currentTime-start)/(end-start));
    }
    else button.removeAttribute('aria-current');
  });
});

const tabs=[...document.querySelectorAll('[role=tab]')];
function activate(tab){
  tabs.forEach(t=>{
    const active=t===tab;
    t.setAttribute('aria-selected',active);
    t.tabIndex=active?0:-1;
    document.getElementById(t.getAttribute('aria-controls')).hidden=!active;
  });
}
tabs.forEach((t,i)=>{
  t.onclick=()=>activate(t);
  t.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const dest=tabs[e.key==='Home'?0:e.key==='End'?1:1-i];
    activate(dest);dest.focus();
  };
});

const examples=[
  ['Explain the baseline','Guo and colleagues kept the model constant and varied how the agent learned about a selection. In the baseline, researchers had to describe it themselves.','7.1.2','11'],
  ['Report a preference','All eight literature researchers gave the Parallax draft a higher overall quality rating than the baseline draft. Their ratings tell us which output they preferred, not whether every citation was accurate.','7.3.1','13'],
  ['Describe a workflow','A researcher selected a cluster in Gephi. Parallax passed the selected nodes to the agent, so it could plot the number of nodes in each group without asking for a list of IDs.','7.3.2','13']
];
const passages=[...document.querySelectorAll('.passages button')];
const readingCLI=createTerminal('literature','/literature-context','/literature-synthesis');
let passage=0;
function highlight(i){
  passage=(i+passages.length)%passages.length;
  passages.forEach((button,k)=>button.setAttribute('aria-pressed',passage===k));
  const [use,draft,sec,page]=examples[passage];
  document.getElementById('selected-passage').textContent='Highlight '+(passage+1)+' of '+passages.length+' · §'+sec+' · p. '+page;
  document.getElementById('use').textContent=use;
  document.getElementById('draft').textContent=draft;
  const source=document.getElementById('source');
  source.href='https://arxiv.org/pdf/2612.33706#page='+page;
  source.textContent='Guo et al. (2027), §'+sec;
  readingCLI('Zotero / Parallax\nGuo et al. (2027), §'+sec+' · p. '+page+
    '\n\nHighlight\n'+passages[passage].querySelector('mark').textContent);
}
passages.forEach((b,i)=>b.onclick=()=>highlight(i));
document.querySelector('#literature .prev').onclick=()=>highlight(passage-1);
document.querySelector('#literature .next').onclick=()=>highlight(passage+1);
highlight(0);

// A file: URL may navigate instead of honoring a download from another file.
const bib=document.getElementById('bib').textContent;
if(location.protocol==='file:'){
  document.querySelector('.download').href='data:text/plain;charset=utf-8,'+encodeURIComponent(bib+'\n');
}
const copy=document.getElementById('copy');
let timer;
copy.onclick=async()=>{
  const citation=document.getElementById('bib');
  let copied=false;
  try {
    await navigator.clipboard.writeText(bib);
    copied=true;
  } catch {
    const selection=window.getSelection();
    const range=document.createRange();
    range.selectNodeContents(citation);
    selection.removeAllRanges();
    selection.addRange(range);
    copied=document.execCommand('copy');
    if(copied) selection.removeAllRanges();
  }
  copy.classList.toggle('copied',copied);
  copy.querySelector('span').textContent=copied?'Copied':'Selected';
  clearTimeout(timer);
  timer=setTimeout(()=>{
    copy.classList.remove('copied');
    copy.querySelector('span').textContent='Copy';
  },2300);
};
