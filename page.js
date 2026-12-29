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
const header=document.querySelector('header');
const cases=[...loop.querySelectorAll('.cases button')];
const windows=[...loop.querySelectorAll('.app-window')];
const steps=[...loop.querySelectorAll('ol button')];
const screens=[...loop.querySelectorAll('.screen>div')];
const descriptions=steps.map(button=>button.parentElement.querySelectorAll('p'));
loop.style.setProperty('--frames',screens.length);
let frame=-1;

// One continuous scroll track: finish Gephi before starting Zotero.
function showFrame(index){
  if(index===frame) return;
  frame=index;
  const chapter=Math.floor(frame/steps.length);
  const step=frame%steps.length;
  loop.dataset.step=step;
  cases.forEach((button,i)=>{
    button.setAttribute('aria-pressed',i===chapter);
    windows[i].hidden=i!==chapter;
    descriptions.forEach(pair=>pair[i].hidden=i!==chapter);
  });
  steps.forEach((button,i)=>{
    if(i===step) button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  });
  screens.forEach((screen,i)=>screen.hidden=i!==frame);
}
function stride(){
  return (loop.clientHeight-pinned.offsetHeight)/screens.length;
}
function jumpTo(index){
  const start=window.scrollY+loop.getBoundingClientRect().top-header.offsetHeight;
  window.scrollTo({top:start+stride()*(index+.5),behavior:'instant'});
  showFrame(index);
}
cases.forEach((button,i)=>button.onclick=()=>jumpTo(i*steps.length));
steps.forEach((button,i)=>{
  button.onclick=()=>jumpTo(frame-frame%steps.length+i);
  button.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const next=frame-frame%steps.length+i+(['ArrowDown','ArrowRight'].includes(e.key)?1:-1);
    if(!screens[next])return;
    jumpTo(next);
    steps[next%steps.length].focus({preventScroll:true});
  };
});
function showLocation(){
  const distance=header.offsetHeight-loop.getBoundingClientRect().top;
  const index=Math.floor(distance/stride());
  showFrame(Math.max(0,Math.min(screens.length-1,index)));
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
// Preserve links shared before the separate demo was folded into the loop.
function redirectDemo(){
  if(location.hash!=='#demo')return;
  history.replaceState(null,'','#loop');
  loop.scrollIntoView({behavior:'instant'});
}
window.addEventListener('hashchange',redirectDemo);
redirectDemo();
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
