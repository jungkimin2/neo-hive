'use strict';

const one = (selector, root = document) => root.querySelector(selector);
const many = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const localFile = location.protocol === 'file:';
const previewMode = localFile || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const menu = one('.hamburger');
const nav = one('nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
});
const navLinks = many('a',nav);
const watchSections = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const link = navLinks.find(a => a.hash === '#' + entry.target.id);
    if (entry.isIntersecting) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}, { rootMargin: '-20% 0px -60%' });
navLinks.forEach(a => watchSections.observe(one(a.hash)));

// Buttons, photos and invitation options share display order. Film cuts are keyed separately.
const sports = [
  ['오늘 운동,','같이 할래요?','함께할 땐 팀으로, 혼자 할 땐 내 페이스로.','함께 운동하고, 함께 성장하는 커뮤니티.','같이 달릴래요?','목요일 저녁 7시','한강공원'],
  ['하이록스,','함께 도전해요.','러닝과 썰매 밀기를 번갈아 가며','서로의 페이스에 맞춰 완주를 준비해요.','하이록스 같이 준비해요!','토요일 오전 9시','동네 트레이닝 센터'],
  ['오늘도 같이,','한 세트 더!','내 주변 센터에서 운동 메이트를 만나요.','팀을 꾸리고 서로의 꾸준함을 응원해요.','헬스 같이 가요!','월요일 저녁 7시','스포츠센터 로비'],
  ['이번 주말,','골프 어때요?','연습장에서 한 번 더, 필드에서 한 홀 더.','서로의 첫 버디를 응원할 골프 친구를 만나요.','같이 골프 칠래요?','토요일 오전 10시','동네 골프 연습장'],
  ['아침 요가,','함께할까요?','같은 공간에서 각자의 속도로.','깊게 숨을 내쉬며 함께 하루를 시작해요.','같이 요가 할래요?','일요일 오전 8시','공원 잔디광장'],
  ['필라테스,','같이 가요.','혼자라면 미뤘을 오늘의 수업.','함께할 친구가 있으면 한 번 더 가게 되죠.','필라테스 같이 가요!','화요일 오후 6시','필라테스 스튜디오'],
  ['이번 주말,','테니스 쳐요?','혼자 연습하던 서브가 복식 한 게임으로.','내 페이스에 맞는 파트너를 찾아보세요.','테니스 한 게임 할까요?','토요일 오후 4시','동네 테니스장'],
  ['오늘 저녁,','탁구 한 게임?','처음엔 가볍게, 랠리는 길게.','공을 주고받다 보면 어느새 단골 파트너.','탁구 한 게임 할까요?','금요일 저녁 7시','생활체육관 탁구장'],
  ['오늘 복싱,','준비됐나요?','첫 줄넘기부터 마지막 라운드까지.','지칠 때 서로 힘을 주는 운동 친구가 돼요.','복싱 같이 배워요!','수요일 저녁 8시','우리 동네 복싱장']
];
const sportsButtons=many('.sports button');
const photos=many('.hero-art img');
const hero=one('.hero'), copy=one('.slide-copy'), sportSelect=one('#sport');
const reel=one('.showreel'), motionToggle=one('.motion-toggle');
const mediaTools=one('.hero-tools'),soundToggle=one('.sound-toggle');
const expandToggle=one('.expand-toggle'),exitReel=one('.exit-reel');
let expanded=false, includeEnding=false;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const reelFps=24;
const storyChapters=JSON.parse(one('#reel-chapters').textContent);
const clips=new Map();
storyChapters.forEach(([start,scene,label],i)=>{
  if(label)return;
  const button=sportsButtons.find(btn=>btn.dataset.scene===scene);
  const end=storyChapters[i+1][0];
  if(button){
    button.dataset.frame=String(start);
    clips.set(scene,{start,end,index:sportsButtons.indexOf(button)});
  }
});
const filmContext=one('.film-context');
function storyLabel(clock){
  // The cookie title moves with the fixed signature. Never toggle the logo itself.
  const hideContext=clock<60 || clock>=62.3;
  if(filmContext.hidden!==hideContext)filmContext.hidden=hideContext;
  const frame=Math.round(clock*reelFps);
  // Search by frame, never by the order of the nine category buttons.
  let i=0;
  while(i+1<storyChapters.length && storyChapters[i+1][0]<=frame)i++;
  const [,scene,label]=storyChapters[i];
  if(label){showLabel(-1-i);return}
  index=clips.get(scene).index;
  showLabel(index);
}
const pauseForData=!!navigator.connection?.saveData;
let index=0, customInvite=false, lastShown=null, selectedSport=false;
let mode='photo', visible=true, activeClip=null, frameRequest=0;
let pendingSeek=null, stoppedByUser=false;
function showLabel(i) {
  if(lastShown===i)return;
  lastShown=i;
  const current=sportsButtons[i];
  const chapter=storyChapters[-i-1];
  hero.dataset.scene=current?.dataset.scene || chapter[1];
  one('.scene-label').textContent=current?.textContent.trim() || chapter[2];
  one('.scene-en').textContent=current?.dataset.en || '';
  sportsButtons.forEach((btn,j)=>btn.setAttribute('aria-pressed',j===i));
}
function copyFor(i) {
  const [title,punch,line1,line2]=sports[i];
  if(one('h1',copy).textContent===title+punch)return;
  one('h1',copy).replaceChildren(title,document.createElement('br'),Object.assign(document.createElement('em'),{textContent:punch}));
  one('p',copy).replaceChildren(line1,document.createElement('br'),line2);
  copy.classList.remove('swap');
  void copy.offsetWidth;
  copy.classList.add('swap');
}
function choosePhoto(i) {
  photos.forEach((img,j)=>img.classList.toggle('active',i===j));
}
function setMode(state) {
  mode=state;
  const playing=mode==='auto'||mode==='clip';
  motionToggle.classList.toggle('resume',!playing);
  motionToggle.title=playing?'영상 일시정지':'영상 재생';
  motionToggle.setAttribute('aria-label',motionToggle.title);
  if(mode==='photo'){hero.classList.remove('has-reel');filmContext.hidden=true}
}
function settle() {
  reel.pause();
  pendingSeek=null;
  activeClip=null;
  setMode('photo');
  choosePhoto(index);showLabel(index);
}
function followFrame(clock) {
  if(reel.seeking || pendingSeek!==null)return;
  if(mode==='clip'){
    // A queued callback can still describe the old shot just after a new seek.
    const frame=Math.round(clock*reelFps);
    if(frame>=activeClip.end-1 && reel.currentTime*reelFps>=activeClip.end-1.5)settle();
    return;
  }
  if(mode!=='auto')return;
  // The silent preview loops at the logo. An active viewer gets the extra scene.
  if(!includeEnding && clock>=60){reel.currentTime=0;return}
  storyLabel(clock);
}
// Poll only during playback on browsers without video frame callbacks.
const frameUpdates=typeof reel.requestVideoFrameCallback==='function';
function scheduleFrame(){
  frameRequest=frameUpdates ? reel.requestVideoFrameCallback(onFrame) : requestAnimationFrame(onFrame);
}
function cancelFrame(){
  if(frameUpdates)reel.cancelVideoFrameCallback(frameRequest);
  else cancelAnimationFrame(frameRequest);
}
function onFrame(_now,meta){
  followFrame(meta?.mediaTime ?? reel.currentTime);
  if(!reel.paused)scheduleFrame();
}
reel.addEventListener('playing',()=>{cancelFrame();scheduleFrame()});
reel.addEventListener('pause',cancelFrame);
function applySeek() {
  if(pendingSeek==null||reel.readyState<1)return;
  reel.currentTime=pendingSeek; pendingSeek=null;
}
reel.addEventListener('loadedmetadata',applySeek);
// A paused seek has no playback frame callback to refresh the scene on exit.
reel.addEventListener('seeked',()=>{
  if(mode==='paused' && pendingSeek===null)storyLabel(reel.currentTime);
});
function allowed(){return (visible || expanded) && !document.hidden && !one('dialog[open]')}
function syncReel(){
  if(!allowed() || !['auto','clip'].includes(mode)){reel.pause();return}
  if(!reel.hasAttribute('src'))reel.src=reel.dataset.src;
  applySeek();
  reel.play().catch(error=>{
    if(error.name==='AbortError'||!allowed())return;
    settle();
  });
}
reel.addEventListener('playing',()=>{if(mode==='auto'||mode==='clip')hero.classList.add('has-reel')});
reel.addEventListener('error',()=>{if(expanded)closeFilm();settle();mediaTools.hidden=true});
function setSport(n, focus=false, previewClip=true) {
  selectedSport=true;
  index=(n+sports.length)%sports.length;
  copyFor(index);showLabel(index);choosePhoto(index);
  if(focus)sportsButtons[index].focus({preventScroll:true});
  if(!customInvite){sportSelect.selectedIndex=index;fillExample()}
  const clip=clips.get(sportsButtons[index].dataset.scene);
  if(clip && previewClip && !reduceMotion.matches && !pauseForData && !reel.error && !stoppedByUser){
    activeClip=clip;
    pendingSeek=clip.start/reelFps+0.006;
    setMode('clip');syncReel();
  }else{settle()}
}
motionToggle.addEventListener('click',()=>{
  if(mode==='auto'||mode==='clip'){
    stoppedByUser=true;setMode('paused');reel.pause();return;
  }
  stoppedByUser=false;
  if(mode==='photo'){pendingSeek=0;storyLabel(0)}
  copyFor(0);
  setMode('auto');syncReel();
});
// Inline sound and fullscreen share one media element, including playback position and volume.
function syncSound(){
  const audible=!reel.muted && reel.volume>0;
  for(const button of [soundToggle,filmSound]){
    button.setAttribute('aria-pressed',String(audible));
    button.title=audible?'소리 끄기':'소리 켜기';
    button.setAttribute('aria-label',button.title);
  }
  volume.value=reel.muted?0:reel.volume;
}
reel.addEventListener('volumechange',syncSound);
function watchStory(){
  includeEnding=true;
  if(mode==='photo'||mode==='clip'){
    if(mode==='photo'){
      const clip=selectedSport && clips.get(sportsButtons[index].dataset.scene);
      pendingSeek=clip ? clip.start/reelFps+.006 : 0;
      storyLabel(pendingSeek);
    }
    stoppedByUser=false;
    copyFor(0);
    setMode('auto');
  }
  // A user gesture can resume playback blocked by the browser, but respect a manual pause.
  if(mode==='auto' && reel.paused)syncReel();
}
function toggleSound(){
  if(reel.muted||reel.volume===0){
    if(reel.volume===0)reel.volume=1;
    reel.muted=false;
    watchStory();
  }else reel.muted=true;
  syncSound();
}
soundToggle.addEventListener('click',toggleSound);

// The inline video owns the clock, audio, loop and caption track throughout.
// Only the picture changes. A slow or failed HD request never delays the main player.
const stage=one('.hero-art'), bar=one('.film-bar'), quality=one('.film-quality');
const filmPlay=one('.film-play'), filmSound=one('.film-sound'), volume=one('.film-volume');
const seek=one('.film-seek'), timeLabel=one('.film-time');
const cc=one('.film-cc'), caption=one('.film-caption');
let releaseHD=null, hideTimer=0;
function startHD(){
  const hd=document.createElement('video');
  hd.className='film-hd';
  hd.setAttribute('aria-hidden','true');
  hd.muted=true;
  hd.defaultMuted=true;
  hd.playsInline=true;
  hd.disablePictureInPicture=true;
  hd.preload='auto';
  stage.insertBefore(hd,caption);
  let showing=false, stopped=false, waiting=false, playing=false;
  // On an unstable connection, wait for sustained sync before switching back to HD.
  let syncedSince=null;
  function displayHD(ready){
    if(!ready)syncedSince=null;
    if(showing===ready)return;
    if(ready && !reel.paused){
      const now=performance.now();
      if(syncedSince===null)syncedSince=now;
      if(now-syncedSince<150)return;
    }
    showing=ready;
    hd.classList.toggle('synced',ready);
    quality.textContent=ready?'1080p':'720p';
  }
  function playHD(){
    if(!hd.paused || playing)return;
    playing=true;
    hd.play().catch(error=>{
      if(error.name!=='AbortError')stop();
    }).finally(()=>{playing=false});
  }
  function align(){
    if(stopped)return;
    const paused=reel.paused || waiting || reel.seeking || document.hidden;
    if(paused && !hd.paused)hd.pause();
    if(reel.seeking || reel.readyState<2 || hd.readyState<1 || hd.seeking){
      displayHD(false);
      return;
    }
    const drift=reel.currentTime-hd.currentTime;
    const gap=Math.abs(drift);
    if(gap>(paused ? .018 : .24)){
      displayHD(false);
      hd.currentTime=reel.currentTime;
      return;
    }
    if(!paused)playHD();
    // Ease out small clock differences instead of repeatedly seeking through a long GOP.
    const rate=reel.playbackRate*(paused || gap<.015 ? 1 : 1+Math.max(-.12,Math.min(.12,drift*1.6)));
    if(Math.abs(hd.playbackRate-rate)>.005)hd.playbackRate=rate;
    const ready=hd.videoHeight===1080 && hd.readyState>=(paused ? 2 : 3);
    // Do not expose a queued play() or unpainted frame after a seek.
    displayHD(ready && (paused || (!hd.paused && !playing)) && gap<=(showing?1.5:.75)/reelFps);
  }
  function sync(event){
    if(event.type==='waiting')waiting=true;
    if(event.type==='playing' || event.type==='seeked')waiting=false;
    align();
  }
  const events=['seeking','seeked','pause','play','waiting','playing'];
  events.forEach(name=>reel.addEventListener(name,sync));
  hd.addEventListener('loadedmetadata',align);
  hd.addEventListener('canplay',align);
  hd.addEventListener('waiting',()=>displayHD(false));
  hd.addEventListener('error',stop);
  const timer=setInterval(align,80);
  function stop(){
    if(stopped)return;
    stopped=true;
    clearInterval(timer);
    events.forEach(name=>reel.removeEventListener(name,sync));
    displayHD(false);
    hd.pause();
    hd.removeAttribute('src');
    hd.load();
    hd.remove();
  }
  hd.src=reel.dataset.fullSrc;
  // Start in the tap handler even on browsers that ignore preload on mobile.
  if(!reel.paused)playHD();
  return stop;
}

function filmClock(seconds){
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
}
function updateBar(){
  if(!expanded)return;
  if(Number.isFinite(reel.duration))seek.max=reel.duration;
  seek.value=reel.currentTime;
  const clock=filmClock(reel.currentTime)+' / '+filmClock(Number(seek.max));
  timeLabel.textContent=clock;
  seek.setAttribute('aria-valuetext',clock);
  filmPlay.classList.toggle('resume',reel.paused);
  filmPlay.setAttribute('aria-label',reel.paused?'재생':'일시정지');
}
function showControls(){
  if(!expanded)return;
  clearTimeout(hideTimer);
  stage.classList.remove('quiet');
  if(!reel.paused)hideTimer=setTimeout(()=>stage.classList.add('quiet'),2800);
}
function drawCaption(){
  const track=reel.textTracks[0];
  const on=expanded && cc.getAttribute('aria-pressed')==='true';
  caption.hidden=!on;
  if(track)track.mode=on?'hidden':'disabled';
  caption.textContent=on?Array.from(track?.activeCues||[],cue=>cue.text).join('\n'):'';
}
function toggleFilm(){
  if(!reel.paused){reel.pause();return}
  stoppedByUser=false;
  setMode('auto');
  syncReel();
}
filmPlay.addEventListener('click',toggleFilm);
filmSound.addEventListener('click',toggleSound);
volume.addEventListener('input',()=>{
  reel.volume=Number(volume.value);
  reel.muted=reel.volume===0;
});
cc.addEventListener('click',()=>{
  cc.setAttribute('aria-pressed',String(cc.getAttribute('aria-pressed')!=='true'));
  drawCaption();
});
seek.addEventListener('input',()=>{
  if(reel.readyState>=1)reel.currentTime=Number(seek.value);
  updateBar();
});
for(const event of ['timeupdate','loadedmetadata','seeked'])reel.addEventListener(event,updateBar);
for(const event of ['pointermove','pointerdown','focusin','keydown'])stage.addEventListener(event,showControls);
const mediaSiblings=many('body>header,main>section:not(.hero),body>footer,.hero-inner');
function endExpansion(){
  if(!expanded)return;
  expanded=false;
  releaseHD?.();
  releaseHD=null;
  clearTimeout(hideTimer);
  stage.classList.remove('quiet');
  stage.removeAttribute('tabindex');
  hero.classList.remove('is-expanded');
  reel.classList.remove('expanded');
  bar.hidden=exitReel.hidden=true;
  drawCaption();
  for(const node of mediaSiblings)node.inert=false;
  syncSound();
  expandToggle.focus({preventScroll:true});
  syncReel();
}
function closeFilm(){
  if(document.fullscreenElement===stage)document.exitFullscreen().catch(endExpansion);
  else if(document.webkitFullscreenElement===stage)document.webkitExitFullscreen();
  else endExpansion();
}
function expandReel(){
  if(expanded)return;
  expanded=true;
  watchStory();
  hero.classList.add('is-expanded');
  reel.classList.add('expanded');
  for(const node of mediaSiblings)node.inert=true;
  bar.hidden=exitReel.hidden=false;
  updateBar();syncSound();drawCaption();
  stage.tabIndex=-1;
  stage.focus({preventScroll:true});
  showControls();
  releaseHD=startHD();
  // The fixed stage also works on iPhones with video-only native fullscreen.
  try{
    if(stage.requestFullscreen && document.fullscreenEnabled!==false){
      stage.requestFullscreen().catch(()=>{});
    }else if(stage.webkitRequestFullscreen && document.webkitFullscreenEnabled){
      stage.webkitRequestFullscreen()?.catch(()=>{});
    }
  }catch{/* Keep the viewport-sized player. */}
}
expandToggle.addEventListener('click',expandReel);
reel.addEventListener('click',e=>{
  if(!expanded && hero.classList.contains('has-reel'))expandReel();
  else if(expanded && e.pointerType!=='touch')toggleFilm();
  else showControls();
});
exitReel.addEventListener('click',closeFilm);
document.addEventListener('keydown',e=>{
  if(!expanded || e.altKey || e.ctrlKey || e.metaKey)return;
  if(e.key==='Escape'){closeFilm();return}
  if(e.target.matches?.('input'))return;
  if(e.key==='k'||(e.key===' ' && !e.target.matches?.('button')))toggleFilm();
  else if(e.key==='m')filmSound.click();
  else if(e.key==='c')cc.click();
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    if(reel.readyState>=1)reel.currentTime=Math.min(reel.duration,Math.max(0,reel.currentTime+(e.key==='ArrowLeft'?-5:5)));
  }else return;
  e.preventDefault();
  showControls();
});
for(const event of ['fullscreenchange','webkitfullscreenchange']){
  document.addEventListener(event,()=>{
    if(!document.fullscreenElement&&!document.webkitFullscreenElement)endExpansion();
  });
}
reel.addEventListener('pause',()=>{
  if(expanded && allowed() && reel.paused){stoppedByUser=true;setMode('paused')}
  updateBar();showControls();
});
reel.addEventListener('play',()=>{
  if(expanded && mode==='paused'){stoppedByUser=false;setMode('auto')}
  updateBar();showControls();
});
function startReel() {
  const track=document.createElement('track');
  track.kind='captions';track.srclang='ko';track.label='한국어 장면 설명';
  track.src=localMedia('brand') || reel.dataset.captions;
  reel.append(track);
  track.track.addEventListener('cuechange',drawCaption);
  mediaTools.hidden=false;
  syncSound();
  const requestedSport=new URLSearchParams(location.search).get('sport');
  const initial=sportsButtons.findIndex(btn=>btn.dataset.scene===requestedSport);
  if(initial>=0){setSport(initial,false,false);return}
  if(reduceMotion.matches||pauseForData){settle();return}
  storyLabel(0);
  setMode('auto');syncReel();
}
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;syncReel();
},{threshold:0}).observe(hero);
document.addEventListener('visibilitychange',syncReel);
reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches)settle()});
const modalObserver=new MutationObserver(syncReel);
many('dialog').forEach(modal=>modalObserver.observe(modal,{attributes:true,attributeFilter:['open']}));
sportsButtons.forEach((btn,i)=>{
  btn.addEventListener('click',()=>setSport(i));
  btn.addEventListener('keydown',e=>{
    const direction={ArrowLeft:-1,ArrowRight:1}[e.key];
    if(direction){e.preventDefault();setSport(i+direction,true)}
  });
});
many('[data-change]').forEach(btn=>btn.addEventListener('click',()=>setSport(index+Number(btn.dataset.change))));
function onSwipe(surface, move) {
  let start;
  surface.addEventListener('touchstart',e=>{
    start=e.touches.length===1 && !e.target.closest('.story-controls') ? e.touches[0] : null;
  },{passive:true});
  surface.addEventListener('touchcancel',()=>{start=null},{passive:true});
  surface.addEventListener('touchend',e=>{
    if(!start || !e.changedTouches.length)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    const dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(dx)>Math.max(48,Math.abs(dy)*1.6))move(-Math.sign(dx));
  },{passive:true});
}
onSwipe(hero,step=>{if(!expanded)setSport(index+step)});

// App snapshots use example data only.
const steps = many('.step');
steps.forEach((button,i) => button.addEventListener('click',() => {
  steps.forEach((btn,j) => {
    btn.classList.toggle('is-on', j === i);
    btn.setAttribute('aria-pressed', j === i);
    document.getElementById(btn.getAttribute('aria-controls')).hidden = j !== i;
  });
  one('.device').setAttribute('aria-label',one('strong',button).textContent+' 앱 화면 예시');
}));

// A local-only invitation. Input never goes to the partner enquiry form or a server.
const when = one('#when'), where = one('#where'), custom = one('#custom');
const statusText = one('.copy-status');
const fields = many('.invite-place p span');
const preview = one('.invitation');
const localMedia = key => window.neoLocalMedia?.[key];
function inviteInfo() {
  const record = sports[sportSelect.selectedIndex];
  const name = record ? record[4] : '같이 ' + (custom.value.trim() || '운동') + ' 할래요?';
  return { name, date:when.value.trim() || '시간은 함께 정해요', place:where.value.trim() || '장소는 함께 정해요', photo:record ? sportSelect.value : 'crew' };
}
function renderInvite(){
  const info = inviteInfo();
  one('strong',preview).textContent = info.name;
  fields[0].textContent = info.date;
  fields[1].textContent = info.place;
  one(':scope > img:first-child',preview).src = 'assets/'+info.photo+'.webp';
  statusText.textContent = '';
  one('#manual').hidden = true;
}
function fillExample() {
  const defaults = sports[sportSelect.selectedIndex] || [];
  one('#custom-wrap').hidden = sportSelect.value !== 'etc';
  for (const [field,value] of [[when,defaults[5]], [where,defaults[6]]]) {
    if (!field.dataset.changed) field.value = value || '';
  }
  renderInvite();
}
sportSelect.addEventListener('change',()=>{ customInvite=true;fillExample(); });
for (const field of [when,where,custom]) field.addEventListener('input',()=>{
  customInvite=true;field.dataset.changed='yes';renderInvite();
});
fillExample();
startReel();
one('#copy').addEventListener('click',async () => {
  const {name,date,place}=inviteInfo();
  const text=[name,'시간  '+date,'장소  '+place,'','네오하이브 운동 초대장'].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    statusText.textContent='초대 문구를 복사했어요. 친구와의 대화에 붙여넣어 보세요.';
  } catch {
    const area=one('#manual');
    area.hidden=false;area.value=text;area.focus();area.select();
    statusText.textContent='아래 선택된 초대 문구를 복사해 주세요.';
  }
});

async function cardArt(key) {
  const img=new Image();
  const ext=['neohive-mark','wordmark'].includes(key) ? '.png' : '.webp';
  const url=key==='neohive-mark' ? one('.invite-top img').src : 'assets/'+key+ext;
  img.src=localMedia(key) || url;
  await img.decode();
  return img;
}
async function makeCard(info) {
  const [bg,bee,mark,word]=await Promise.all([cardArt(info.photo),cardArt('pose'),cardArt('neohive-mark'),cardArt('wordmark'),document.fonts.ready]);
  const canvas=document.createElement('canvas');
  canvas.width=1080; canvas.height=1200;
  const ctx=canvas.getContext('2d');
  const scale=Math.max(1080/bg.width,1200/bg.height);
  ctx.drawImage(bg,(1080-bg.width*scale)*.92,0,bg.width*scale,bg.height*scale);
  const shade=ctx.createLinearGradient(0,0,0,1200);
  for (const [pos,tint] of [[0,'#06111990'],[.25,'#05122000'],[.48,'#05122025'],[.78,'#041220e6'],[1,'#03101afc']]) shade.addColorStop(pos,tint);
  ctx.fillStyle=shade;ctx.fillRect(0,0,1080,1200);
  const draw=(text,x,y,size,weight,color,max)=>{
    ctx.fillStyle=color;
    do {ctx.font=weight+' '+size+'px Pretendard, sans-serif'; size-=1;} while(size>20 && ctx.measureText(text).width>max);
    ctx.fillText(text,x,y,max);
  };
  ctx.save();
  ctx.shadowColor='#03151c85';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(mark,59,45,80,80);
  const wordHeight=208*word.height/word.width;
  ctx.drawImage(word,149,85-wordHeight/2,208,wordHeight);
  ctx.restore();
  draw('운동 초대장',840,98,34,650,'#fff',190);
  draw(info.name,66,870,90,810,'#ffffff',955);
  draw('시간',70,995,33,700,'#37f5bd',88);
  draw('장소',70,1074,33,700,'#37f5bd',88);
  draw(info.date,170,995,42,570,'#eef5f6',654);
  draw(info.place,170,1074,42,570,'#eef5f6',654);
  ctx.drawImage(bee,852,934,180,180*bee.height/bee.width);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('encode')), 'image/jpeg',.94));
}
one('#save').addEventListener('click',async e=>{
  const button=e.currentTarget;
  button.disabled=true;
  const info=inviteInfo();
  try {
    const blob=await makeCard(info);
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;link.download='네오하이브-운동초대장-'+info.photo+'.jpg';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    statusText.textContent='초대장을 이미지로 만들었어요. 다운로드 목록을 확인하세요.';
  } catch {statusText.textContent='저장할 수 없습니다. 문구 복사로 초대 내용을 공유해 주세요.';}
  finally {button.disabled=false;}
});

// Native dialogs provide a focus trap, Escape handling and focus restoration.
many('[data-dialog]').forEach(btn=>btn.addEventListener('click',()=>{
  const modal=document.getElementById(btn.dataset.dialog);
  modal.showModal();
  modal.scrollTop=0;
}));
many('dialog').forEach(dialog=>{
  one('[data-close]',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
});
const film=one('#movie'),video=one('#movie video');
one('[data-film="smart"]').addEventListener('click',()=>{
  video.poster='assets/smart.jpg';
  video.src='assets/smart.mp4';
  const track=document.createElement('track');
  track.kind='captions';track.srclang='ko';track.label='한국어 장면 설명';
  track.src=localMedia('smart') || 'assets/smart.ko.vtt';
  video.replaceChildren(track);
  film.showModal();
  video.play().catch(()=>{ /* the native play control stays available */ });
});
film.addEventListener('close',()=>{
  video.pause();video.removeAttribute('src');video.replaceChildren();video.load();
});
// Photo stories in the partner area never change the hero or a draft invitation.
function initPartnerStories(root) {
  const frames=one('.story-frames',root);
  const slides=many('.story-slide',frames);
  const controls=one('.story-controls',root);
  const toggle=one('.story-toggle',controls);
  const position=one('.story-position',controls);
  let current=0, inView=false, timer;
  let auto=!reduceMotion.matches && !pauseForData;

  function schedule() {
    clearTimeout(timer);
    if(auto && inView && !document.hidden && !one('dialog[open]')){
      timer=setTimeout(()=>show(current+1),6500);
    }
  }
  function setAuto(value) {
    auto=value;
    toggle.classList.toggle('paused',!auto);
    toggle.setAttribute('aria-label',auto?'소개 슬라이드 일시정지':'소개 슬라이드 자동 넘김 시작');
    frames.setAttribute('aria-live',auto?'off':'polite');
    schedule();
  }
  function show(next) {
    slides[current].setAttribute('aria-hidden','true');
    current=(next+slides.length)%slides.length;
    slides[current].setAttribute('aria-hidden','false');
    one('b',position).textContent=String(current+1).padStart(2,'0');
    position.style.setProperty('--fraction',(current+1)/slides.length);
    schedule();
  }
  function move(step) {
    setAuto(false);
    show(current+step);
  }
  toggle.addEventListener('click',()=>setAuto(!auto));
  many('[data-story-step]',controls).forEach(button=>{
    button.addEventListener('click',()=>move(Number(button.dataset.storyStep)));
  });
  root.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      move(e.key==='ArrowLeft'?-1:1);
    }
  });
  root.addEventListener('focusin',e=>{
    if(e.target.matches(':focus-visible') && !root.contains(e.relatedTarget))setAuto(false);
  });
  onSwipe(root,move);
  new IntersectionObserver(([entry])=>{
    inView=entry.intersectionRatio>=.4;
    schedule();
  },{threshold:.4}).observe(root);
  document.addEventListener('visibilitychange',schedule);
  reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches)setAuto(false)});
  const dialogs=new MutationObserver(schedule);
  many('dialog').forEach(el=>dialogs.observe(el,{attributes:true,attributeFilter:['open']}));
  controls.hidden=false;
  setAuto(auto);
}
initPartnerStories(one('.hive-stories'));

const flip=one('.flip');
flip.addEventListener('click',()=>{
  const back=flip.getAttribute('aria-pressed')!=='true';
  flip.setAttribute('aria-pressed',back);
  flip.setAttribute('aria-label','네오 스마트 카드 '+(back?'앞면':'뒷면')+' 보기');
});

const form=one('#partner form'), review=one('.review');
const requiredFields=[form.elements.gym,form.elements.contact,form.elements.phone];
function validate(field) {
  const value=field.value.trim();
  let error=value ? '' : '내용을 입력해 주세요.';
  if(field.type==='tel' && (!/^\+?[\d\s()-]+$/.test(value) || !/^\d{8,15}$/.test(value.replace(/\D/g,'')))) error='연락 가능한 전화번호를 입력해 주세요.';
  field.setCustomValidity(error);
}
requiredFields.forEach(f=>f.addEventListener('input',()=>validate(f)));
function reviewMode(active) {
  form.hidden=active;review.hidden=!active;
  one('#partner').scrollTop=0;
  (active?one('.secondary',review):form.elements.gym).focus({preventScroll:true});
}
one('.secondary',review).addEventListener('click',()=>reviewMode(false));
if (previewMode) {
  one('.send-note').textContent='미리보기에서는 실제 문의가 전송되지 않아요. 메일 앱에서 내용을 확인하고 직접 보낼 수 있어요.';
  one('[data-send]').textContent='메일 앱에서 열기';
}
const labels={gym:'시설명',contact:'담당자명',phone:'연락처',product:'관심 서비스',memo:'문의 내용'};
form.addEventListener('submit',e=>{
  e.preventDefault();requiredFields.forEach(validate);
  if(!form.reportValidity()) return;
  const list=one('dl',review);list.replaceChildren();
  for(const [name,label] of Object.entries(labels)){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=form.elements[name].value.trim()||'없음';list.append(dt,dd);
  }
  reviewMode(true);
});
one('[data-send]').addEventListener('click',()=>{
  if(!form.checkValidity()){reviewMode(false);form.reportValidity();return;}
  if(previewMode) {
    const body=Object.entries(labels).map(([key,label])=>label+'  '+form.elements[key].value.trim()).join('\n');
    location.href=one('footer a[href^="mailto:"]').href+'?subject='+encodeURIComponent(form.elements._subject.value)+'&body='+encodeURIComponent(body);
    return;
  }
  HTMLFormElement.prototype.submit.call(form);
});
one('#partner').addEventListener('close',()=>{form.hidden=false;review.hidden=true;});

// Open the FAQ answer before following the link so the browser scrolls to the expanded text.
const pointUsage=one('#fitpoint-use');
one('a[href="#fitpoint-use"]').addEventListener('click',()=>{pointUsage.open=true});
function revealPointUsage(){
  if(location.hash==='#fitpoint-use')pointUsage.open=true;
}
window.addEventListener('hashchange',revealPointUsage);
revealPointUsage();

// Weekly preview only. Check-ins on the same day count once.
const checkins=one('#checkins'), honor=one('.honor'), badges=many('.honor-track button');
const badgeDisplay=one('.medal-image img');
const benefitTitle=one('#benefit-title'), benefitDetail=one('#benefit-detail');
let previewedTier;
function previewBadge() {
  const count=Number(checkins.value);
  const active=badges.findLastIndex(el=>Number(el.dataset.min)<=count);
  const button=badges[active], next=badges[active+1];
  const tier=one('strong',button).textContent;
  one('#honor-count').textContent=count+'회';
  honor.style.setProperty('--progress',count/Number(checkins.max)*100+'%');
  honor.style.setProperty('--tier',button.dataset.color);
  checkins.setAttribute('aria-valuetext','주 '+count+'회, '+tier);
  badges.forEach((el,i)=>el.setAttribute('aria-pressed',i===active));
  if(previewedTier!==button){
    previewedTier=button;
    benefitTitle.textContent=tier+' 재등록 혜택';
    benefitDetail.textContent=button.dataset.benefit;
  }
  if(badgeDisplay.src!==one('img',button).src) {
    badgeDisplay.src=one('img',button).src;
    one('.medal-text h3').textContent=tier;
    if(!reduceMotion.matches)badgeDisplay.animate([{transform:'scale(.84) translateY(8px)',opacity:.46},{transform:'scale(1.045)',opacity:1},{transform:'scale(1)'}],{duration:410,easing:'ease-out'});
  }
  one('.medal-text span').textContent=next?(Number(next.dataset.min)-count)+'회 더 체크인하면 '+one('strong',next).textContent:'최고 티어에 도달했어요!';
}
checkins.addEventListener('input',previewBadge);
badges.forEach(btn=>btn.addEventListener('click',()=>{ checkins.value=btn.dataset.min; previewBadge() }));
previewBadge();
