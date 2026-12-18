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

const dialog = $('dialog');
const video = $('video');
function closeFilm() {
  video.pause();
  dialog.close();
}
$('#watch').onclick = () => {
  dialog.showModal();
  video.currentTime = 0;
  video.play();
};
$('dialog button').onclick = closeFilm;
dialog.oncancel = closeFilm;
dialog.onclick = e => { if (e.target === dialog) closeFilm(); };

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
for (const button of all('.hashes button')) {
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
    setTimeout(() => { button.textContent = local('复制','Copy'); },2200);
  };
}

// Each viewport pauses off screen. A dirty frame also allows orbit and editing while paused.
function animate(container, paint) {
  const button = container.querySelector('.toggle');
  let running = !reduced.matches;
  let visible = false, last = 0, dirty = true, frame = 0;
  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || dialog.open) return;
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
  dialog.addEventListener('close', redraw);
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
  const canvas = $('#drive');
  const gl = canvas.getContext('webgl2',{antialias:false});
  if (!gl) {
    canvas.hidden = true;
    $('.labels').hidden = true;
    for (const button of all('[data-scene]:not([data-scene="assembly"])')) button.hidden = true;
    $('[data-scene="assembly"]').setAttribute('aria-pressed',true);
    $('#lab3d').hidden = true;
    $('#reducer').hidden = false;
    $('#unavailable').hidden = false;
    return;
  }
  const drive = new Drive(gl);
  const gear = { teeth:32, holes:6 };
  $('.model-tools').hidden = false;
  let mode = 'explode', yaw, roll, changed, spin = .2, spread = 1;
  function reset() {
    yaw = .91;
    roll = .47;
    changed = false;
    redraw();
  }
  const redraw = animate($('.showcase'), (dt,elapsed) => {
    size(canvas);
    spin += dt*.31;
    const target = mode==='solid' ? 0 : 1;
    spread += (target-spread) * (reduced.matches ? 1 : 1-Math.exp(-8*elapsed));
    if (Math.abs(target-spread)<.001) spread = target;
    const span = Math.max(122+62*spread, (103+27*spread)*canvas.width/canvas.height);
    // Keep the focal point continuous when the visitor starts dragging.
    const side = Math.sin(yaw);
    const extra = Math.max(0,Math.abs(side)-.79) * 92;
    drive.draw({yaw,roll,spin,spread,wire:mode==='wire',...gear,
      span: span + spread*extra,
      pan:[0,spread*8*side*Math.sin(roll)/.358]});
    $('.labels').hidden = changed || spread<=.98;
    $('.draft').style.opacity = changed ? 0 : 1;
    $('#poster').hidden = true;
    return target !== spread;
  });
  choices('data-view', view => { mode=view; redraw(); });
  orbit(canvas,(x,y)=>{
    yaw+=x;
    roll=Math.min(.66,Math.max(-.66,roll+y));
    changed=true;
    redraw();
  });
  $('.showcase .reset').onclick = reset;
  $('#fit').onclick = () => {
    gear.holes = Number($('#holes').value);
    gear.teeth = Number($('#teeth').value);
    $('[data-view="solid"]').click();
    reset();
  };
  reset();
  initLab();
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
    slider.setAttribute('aria-label',local('拖动对比轴心剖面和开盖图','Compare the section with the open gearbox'));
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
      renderer ??= new Drive(detail.getContext('webgl2',{antialias:false}));
      const gear = scene==='gear';
      const center = gear ? 0 : -18.5*Math.sin(yaw);
      renderer.draw({yaw,roll:tilt,spin:angle,spread:0,
        only:gear ? ['gear'] : ['balls','rim','race'],
        holes:Number(holes.value),teeth:Number(teeth.value),
        span:(gear ? 112 : 77)*Math.max(1,aspect),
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
  for (const link of all('[data-focus]')) {
    link.onclick = () => $('[data-scene="'+link.dataset.focus+'"]').click();
  }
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
  document.title = local('Mekainism — AI 参数化机械 CAD','Mekainism — AI-assisted mechanical CAD');
  for (const el of all('[data-en]')) {
    el.dataset.zh ??= el.innerHTML;
    el.innerHTML = local(el.dataset.zh, el.dataset.en);
  }
  for (const canvas of all('canvas')) canvas.setAttribute('aria-label', local('拖动或使用方向键旋转模型','Drag or use the arrow keys to orbit'));
  menu.setAttribute('aria-label',local('菜单','Menu'));
  nav.setAttribute('aria-label',local('导航','Navigation'));
  $('dialog button').setAttribute('aria-label',local('关闭','Close'));
  document.dispatchEvent(new Event('language'));
};
initReducer();
initHero();
followLink();
