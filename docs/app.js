'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const nav = $('nav');
let english = false;
const local = (zh, en) => english ? en : zh;

function openMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => openMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) openMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') openMenu(false); });

const developer = $('#developer');
function followLink() {
  if (location.hash === '#developer') developer.open = true;
  if (location.hash === '#theater' || location.hash === '#all-videos') $('#watch').click();
  if (location.hash === '#reducer') {
    $('[data-scene="assembly"]').click();
    $('.lab').scrollIntoView();
  }
}
$('a[href="#developer"]').onclick = () => { developer.open = true; };
$('.inspect').onclick = () => { if (location.hash==='#reducer') followLink(); };
window.addEventListener('hashchange', followLink);
const links = [...nav.querySelectorAll('a')];
function updateNav() {
  const current = links.filter(a => $(a.hash).getBoundingClientRect().top < innerHeight * .35).pop();
  for (const a of links) {
    if (a === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateNav, {passive:true});
updateNav();

const film = $('#film');
const video = $('#film video');
const promptDialog = $('#prompt');
const dialogs = [film,promptDialog];
function showDialog(dialog) {
  dialog.showModal();
  document.dispatchEvent(new Event('dialogopen'));
}
$('#watch').onclick = () => {
  showDialog(film);
  video.currentTime = 0;
  video.play().catch(error => {
    // Direct links to #theater may need a tap on the native sound player.
    if (error.name==='NotAllowedError') video.preload = 'auto';
    else if (error.name!=='AbortError') throw error;
  });
};
$('#read-prompt').onclick = () => showDialog(promptDialog);
film.onclose = () => video.pause();
for (const dialog of dialogs) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
}

function choices(attribute, action) {
  const group = all('['+attribute+']');
  for (const button of group) {
    button.onclick = () => {
      for (const item of group) item.setAttribute('aria-pressed', item === button);
      action(button.getAttribute(attribute), button);
    };
  }
}
choices('data-terminal', (name,button) => {
  $('#terminal').src = 'assets/icons/terminal/preview/'+name+'.png';
  $('#terminal').alt = button.textContent;
});
for (const button of all('.hashes button, #copy-prompt')) {
  button.onclick = async () => {
    const code = button.previousElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = local('已复制','Copied');
    } catch {
      // In non-secure contexts the Clipboard API is blocked. Leave the value selected.
      window.getSelection().selectAllChildren(code);
      button.textContent = local('已选中，请手动复制','Selected. Copy manually.');
    }
    setTimeout(() => {
      button.textContent = button.id==='copy-prompt' ? local('复制提示词','Copy prompt') : local('复制','Copy');
    },2200);
  };
}

// Each viewport pauses off screen. A dirty frame also allows orbit and editing while paused.
function animate(container, paint) {
  const button = container.querySelector('.toggle');
  let running = !reduced.matches;
  let visible = false, last = 0, dirty = true, frame = 0;
  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || dialogs.some(dialog => dialog.open)) return;
    if (dirty || (running && now-last >= 30)) {
      const dt = Math.min(.08, (now-last)/1000);
      last = now;
      dirty = paint(running ? dt : 0,dt);
    }
    if (running || dirty) frame = requestAnimationFrame(tick);
  }
  function redraw() {
    dirty = true;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function caption() {
    const name = running ? local('暂停','Pause') : local('播放','Play');
    button.setAttribute('aria-label',name);
    button.title = name;
    button.querySelector('use').setAttribute('href', running ? '#pause' : '#play');
    const reset = container.querySelector('.reset');
    reset.title = local('复位视角','Reset view');
    reset.setAttribute('aria-label',reset.title);
  }
  button.onclick = () => { running = !running; caption(); redraw(); };
  caption();
  document.addEventListener('language', caption);
  document.addEventListener('visibilitychange', redraw);
  for (const dialog of dialogs) dialog.addEventListener('close', redraw);
  new ResizeObserver(redraw).observe(container);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) redraw();
  }).observe(container);
  return redraw;
}

function orbit(canvas, move) {
  let pointer;
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    pointer = e;
  };
  canvas.onpointermove = e => {
    if (!pointer || e.pointerId !== pointer.pointerId) return;
    move((pointer.clientX-e.clientX)*.008,(pointer.clientY-e.clientY)*.006);
    pointer = e;
  };
  canvas.onlostpointercapture = () => { pointer = null; };
  canvas.onkeydown = e => {
    const dirs = {ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.09],ArrowDown:[0,-.09]};
    if (!dirs[e.key]) return;
    e.preventDefault();
    move(...dirs[e.key]);
  };
}

function size(canvas) {
  const scale = Math.min(2,1600/canvas.clientWidth);
  const w = Math.round(canvas.clientWidth*scale), h = Math.round(canvas.clientHeight*scale);
  if (canvas.width!==w || canvas.height!==h) {
    canvas.width=w;
    canvas.height=h;
  }
}

function initHero() {
  const clip = $('#drive');
  const controls = $('.showcase .modes');
  const toggle = controls.querySelector('.toggle');
  const replay = controls.querySelector('.reset');
  let visible = false, running = !reduced.matches, lifting = false;
  function update() {
    const t = clip.currentTime;
    const poster = !clip.readyState && clip.paused;
    const stage = poster || (t>=2.6 && t<10.6) ? 'run' :
      (t<.65 || t>11.55) ? 'closed' : 'lift';
    for (const item of all('[data-view]')) {
      item.setAttribute('aria-pressed',item.dataset.view===stage);
    }
    toggle.title = running ? local('暂停','Pause') : local('播放','Play');
    toggle.setAttribute('aria-label',toggle.title);
    toggle.querySelector('use').setAttribute('href',running ? '#pause' : '#play');
    replay.title = local('从整机重播','Replay from the start');
    replay.setAttribute('aria-label',replay.title);
  }
  function sync() {
    if (running && visible && !document.hidden && !dialogs.some(dialog => dialog.open)) {
      clip.play().catch(error => {
        // A manual pause or seek can interrupt a pending play on slow connections.
        if (error.name==='AbortError') return;
        if (error.name!=='NotAllowedError') throw error;
        // Browsers in power saving mode can require a tap even for muted video.
        running = false;
        update();
      });
    } else clip.pause();
    update();
  }
  function start(time,play,openOnly=false) {
    lifting = openOnly;
    running = play;
    // With reduced motion, the first action can be a seek before any playback.
    if (!clip.readyState) clip.preload = 'auto';
    clip.currentTime = time;
    sync();
  }
  choices('data-view',view => {
    if (view==='closed') start(.24,false);
    if (view==='lift') start(reduced.matches ? 2.55 : .65,!reduced.matches,!reduced.matches);
    if (view==='run') start(2.6,true);
  });
  clip.ontimeupdate = () => {
    // A visitor who chose "Lift lid" can inspect the stationary gears.
    if (lifting && clip.currentTime>=2.55) start(2.55,false);
    else update();
  };
  toggle.onclick = () => { lifting=false; running=!running; sync(); };
  replay.onclick = () => start(0,true);
  document.addEventListener('language', () => {
    clip.setAttribute('aria-label',local('40:1 二级斜齿减速机：拆下端盖、抬起箱盖，展示两级斜齿轮啮合运转',
      '40:1 two-stage helical gearbox opening to show both gear pairs in mesh'));
    update();
  });
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('dialogopen',sync);
  for (const dialog of dialogs) dialog.addEventListener('close',sync);
  reduced.addEventListener('change', () => { running=!reduced.matches; sync(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(clip);
  controls.hidden = false;
  update();
}

function initReducer() {
  const box = $('.reducer-images');
  const slider = $('#compare');
  const photos = box.querySelectorAll('[data-shot]');
  const captions = all('#reducer [data-caption]');
  function reveal() {
    box.style.setProperty('--split',slider.value+'%');
    slider.setAttribute('aria-valuetext',local('剖面占比 ','Section ')+slider.value+'%');
  }
  function translate() {
    slider.setAttribute('aria-label',local('拖动分割线对比轴心剖面与开盖视图','Drag to compare the section view with the open gearbox'));
    for (const img of photos) {
      img.dataset.zhAlt ??= img.alt;
      img.alt = local(img.dataset.zhAlt,img.dataset.alt);
    }
    reveal();
  }
  slider.oninput = reveal;
  document.addEventListener('language', translate);
  translate();
  function select(name) {
    const comparing = name === 'compare';
    box.classList.toggle('comparing',comparing);
    const visible = comparing ? ['open','cut'] : [name];
    for (const img of photos) {
      img.hidden = !visible.includes(img.dataset.shot);
    }
    for (const caption of captions) caption.hidden = caption.dataset.caption !== name;
  }
  choices('data-part',select);
  select('compare');
}

function initLab() {
  const detail = $('#detail'), study = $('#study');
  const holes = $('#holes'), teeth = $('#teeth'), rpm = $('#rpm');
  const gl = detail.getContext('webgl2',{antialias:false});
  if (!gl) {
    for (const button of all('[data-scene]:not([data-scene="assembly"])')) button.hidden = true;
    $('[data-scene="assembly"]').setAttribute('aria-pressed',true);
    $('#lab3d').hidden = true;
    $('#reducer').hidden = false;
    $('#unavailable').hidden = false;
    return;
  }
  let fit = 'gear';
  let renderer, viewport, scene = 'gear', angle = 0, time = 0, gravity = 1;
  let yaw = .63, tilt = .35;
  function reset() {
    yaw = scene==='cable' ? .16 : .63;
    tilt = scene==='cable' ? .12 : .35;
    redraw();
  }

  const redraw = animate($('#lab3d'), dt => {
    if (scene==='assembly') return false;
    const useDrive = !detail.hidden;
    const canvas = useDrive ? detail : study;
    size(canvas);
    const aspect = canvas.width/canvas.height;
    time += dt;
    angle += dt * (scene==='bearing' ? rpm.value*Math.PI/30 : .35);
    if (useDrive) {
      renderer ??= new Drive(gl);
      const gear = scene==='gear';
      const center = gear ? 0 : -18.5*Math.sin(yaw);
      const spread = gear && (fit==='explode' || fit==='wire') ? 1 : 0;
      const span = spread ? Math.max(210,155*aspect) : fit==='solid' ? Math.max(136,112*aspect) : 112*Math.max(1,aspect);
      renderer.draw({yaw,roll:tilt,spin:angle,spread,wire:gear && fit==='wire',
        only:gear ? (fit==='gear' ? ['gear'] : undefined) : ['balls','rim','race'],
        holes:Number(holes.value),teeth:Number(teeth.value),
        span:gear ? span : 77*Math.max(1,aspect),
        pan:[center*Math.cos(tilt),center*Math.sin(tilt)]});
    } else {
      viewport ??= new MekainismCadViewport(study);
      viewport.render({
        focusMode:'cable',yaw,pitch:tilt,dist:Math.max(1,1.55/aspect)*192,
        target:[0,-3,0],showCable:true,cableGravitySag:gravity*(16+Math.sin(time*2.4)*4),
        cableSway:gravity*Math.cos(time*2)*4
      });
    }
    return false;
  });

  choices('data-scene', name => {
    scene=name;
    $('#lab3d').hidden = scene==='assembly';
    $('#reducer').hidden = scene!=='assembly';
    if (scene==='assembly') {
      if (matchMedia('(max-width:760px)').matches) $('.lab').scrollIntoView();
      return;
    }
    detail.hidden = scene==='cable';
    study.hidden = !detail.hidden;
    reset();
  });
  choices('data-fit', value => { fit=value; redraw(); });
  choices('data-gravity', value => { gravity=Number(value); redraw(); });
  for (const slider of [holes,teeth,rpm]) {
    slider.oninput = () => {
      slider.previousElementSibling.value = slider.value + (slider===rpm ? ' rpm' : '');
      $('#cage').value = (rpm.value*.5*(1-4.5/19.5)).toFixed(1)+' rpm';
      redraw();
    };
  }
  rpm.oninput();
  for (const canvas of [detail,study]) orbit(canvas, (x,y) => {
    yaw += x;
    tilt = Math.max(-1,Math.min(1,tilt+y));
    redraw();
  });
  $('.preview .reset').onclick = reset;
}

$('#language').onclick = () => {
  english = !english;
  document.documentElement.lang = local('zh-CN','en');
  document.title = local('Mekainism · 新时代机械工程师的三维模型 Harness','Mekainism · The 3D Model Harness for Next-Gen Mechanical Engineers');
  for (const el of all('[data-en]')) {
    el.dataset.zh ??= el.innerHTML;
    el.innerHTML = local(el.dataset.zh, el.dataset.en);
  }
  for (const canvas of all('canvas')) canvas.setAttribute('aria-label', local('拖动或使用方向键旋转模型','Drag or use the arrow keys to orbit'));
  menu.setAttribute('aria-label',local('菜单','Menu'));
  nav.setAttribute('aria-label',local('导航','Navigation'));
  for (const button of all('dialog .close')) button.setAttribute('aria-label',local('关闭','Close'));
  document.dispatchEvent(new Event('language'));
};
initReducer();
initHero();
initLab();
followLink();
