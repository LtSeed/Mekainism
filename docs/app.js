/**
 * Mekainism v3.2.0 Official Homepage — Interactive Video Theater, Live WebGL2 3D Sandbox & Animations
 */
(function () {
  'use strict';

  // ─── 1. Hero Background Blueprint Vector & Particle Animation ─────────────
  function initHeroParticles() {
    const canvas = document.getElementById('heroParticles');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0;
    const nodes = [];

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      w = canvas.width = Math.max(320, Math.round(rect.width));
      h = canvas.height = Math.max(320, Math.round(rect.height));
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 42; i++) {
      nodes.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.72,
        vx: (Math.random() - 0.5) * 0.36,
        vy: (Math.random() - 0.5) * 0.28,
        r: 1.4 + Math.random() * 1.8
      });
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h * 0.8) a.vy *= -1;

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(84, 223, 194, 0.45)';
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 135) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(84, 223, 194, ${(1 - d / 135) * 0.14})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ─── 2. Scroll Reveal & Animated Telemetry Counters ───────────────────────
  function initScrollRevealAndCounters() {
    const revObs = new IntersectionObserver((entries) => {
      entries.forEach((ent) => {
        if (ent.isIntersecting) {
          ent.target.classList.add('visible');
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.reveal').forEach((el) => revObs.observe(el));

    const counted = new WeakSet();
    const countObs = new IntersectionObserver((entries) => {
      entries.forEach((ent) => {
        if (!ent.isIntersecting || counted.has(ent.target)) return;
        counted.add(ent.target);
        const targetVal = parseInt(ent.target.dataset.count || '0', 10);
        const suffix = ent.target.dataset.suffix || '';
        const comma = ent.target.dataset.comma === 'true';
        const t0 = performance.now();
        const dur = 1150;
        function step(now) {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const cur = Math.round(targetVal * eased);
          ent.target.textContent = (comma ? cur.toLocaleString('en-US') : String(cur)) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.35 });

    document.querySelectorAll('[data-count]').forEach((el) => countObs.observe(el));
  }

  // ─── 3. Hero Cinema Video Scrubber & Controls ─────────────────────────────
  function initHeroCinema() {
    const video = document.getElementById('heroMainVideo');
    const fill = document.getElementById('heroProgressFill');
    const track = document.getElementById('heroProgressTrack');
    const timeLabel = document.getElementById('heroTimeLabel');
    const toggleBtn = document.getElementById('heroPlayToggle');
    const fsBtn = document.getElementById('heroFullscreenBtn');
    if (!video) return;

    video.addEventListener('timeupdate', () => {
      if (!video.duration) return;
      const pct = (video.currentTime / video.duration) * 100;
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      if (timeLabel) {
        timeLabel.textContent = `${video.currentTime.toFixed(1)}s / ${video.duration.toFixed(1)}s · 60 FPS`;
      }
    });

    if (track) {
      track.addEventListener('click', (e) => {
        if (!video.duration) return;
        const rect = track.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        video.currentTime = ratio * video.duration;
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (video.paused) {
          video.play();
          toggleBtn.textContent = '暂停';
        } else {
          video.pause();
          toggleBtn.textContent = '播放';
        }
      });
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', () => {
        openLightbox(
          'assets/videos/01-hero-overview.mp4',
          'Mekainism v3.2.0 全景实机功能演示短片 (1440×840 · 60 FPS)'
        );
      });
    }
  }

  // ─── 4. Interactive 6-Chapter Short-Video Theater ─────────────────────────
  const CHAPTERS = [
    {
      src: 'assets/videos/02-hybrid-3d-sketch.mp4',
      poster: 'assets/videos/02-hybrid-3d-sketch-poster.jpg',
      title: '双内核协同建模 · 3D 空间草图与全零件主次剖面',
      tags: ['OCCT 8.0.2 + Manifold 4.1.0', 'Java ↔ DSL 双向同步', '选中零件实线剖面 / 其余虚线剖面', '26+ 装配配合与 xxRef']
    },
    {
      src: 'assets/videos/03-ai-magic-brush.mp4',
      poster: 'assets/videos/03-ai-magic-brush-poster.jpg',
      title: '内置 OpenCode 智能引擎 · 3D 魔法画笔与原生视频多模态',
      tags: ['3D 魔法画笔涂画', 'Ctrl 多选面·边·点', 'MP4/WebM 视频 Token 直传', '标准件插入冲突 AI 自动编译修复']
    },
    {
      src: 'assets/videos/04-std-parts-cnc.mp4',
      poster: 'assets/videos/04-std-parts-cnc-poster.jpg',
      title: '3,007 项双深度标准件 JAR · 16 大类 CNC 刀具与 8 轴 DFM',
      tags: ['2,388 外观件 + 619 内部构造件', '大类→中类→小类 + 1,017 厂商', 'dropins/ JAR 热插拔', '1,483 把刀具与 8 轴 DFM']
    },
    {
      src: 'assets/videos/05-softbody-cable-pbr.mp4',
      poster: 'assets/videos/05-softbody-cable-pbr-poster.jpg',
      title: '柔性体建模 · B 样条/方程 7 股铜丝线缆端子与 PBR 微纹理',
      tags: ['线缆/塑料/硅胶/泡沫柔体', 'B 样条双切向把手 & 参数方程', '7 股紫铜丝分层 + 10+ 端子库', '表面粗糙度 Ra 微纹理开关']
    },
    {
      src: 'assets/videos/06-bearing-gravity-dynamics.mp4',
      poster: 'assets/videos/06-bearing-gravity-dynamics-poster.jpg',
      title: '重力场柔体摆动 · 轴承滚子纯滚动与非对称轴向承载动力学',
      tags: ['滚子无滑移纯滚动 (FTF/BSF)', '保持架面面随动 & 内外圈自由', '正反向非对称轴向力 ±Fa', '0g/1g/2g 重力多轨时间轴']
    },
    {
      src: 'assets/videos/07-drawing-plugins-compute.mp4',
      poster: 'assets/videos/07-drawing-plugins-compute-poster.jpg',
      title: '国标规范工程图 · IDEA 风格右侧插件系统、全语言包与远程算力',
      tags: ['国标简化螺纹与剖视公差', 'IDEA 右侧停靠 JAR 插件 SDK', '100% 键值对齐双语语言包', 'SSH 远程算力一键重部署 & 安全更新']
    }
  ];

  function initChapterTheater() {
    const btns = Array.from(document.querySelectorAll('.chapter-btn'));
    const video = document.getElementById('theaterVideo');
    const titleEl = document.getElementById('theaterCurrentTitle');
    const tagsEl = document.getElementById('theaterTagRow');
    const zoomBtn = document.getElementById('theaterExpandBtn');
    if (!video || btns.length === 0) return;

    let activeIdx = 0;

    function selectChapter(idx) {
      activeIdx = (idx + CHAPTERS.length) % CHAPTERS.length;
      const ch = CHAPTERS[activeIdx];
      btns.forEach((b, i) => {
        b.classList.toggle('active', i === activeIdx);
        const bar = b.querySelector('.chapter-progress');
        if (bar && i !== activeIdx) bar.style.width = '0%';
      });
      video.poster = ch.poster;
      video.src = ch.src;
      video.currentTime = 0;
      video.play().catch(() => {});
      if (titleEl) titleEl.textContent = ch.title;
      if (tagsEl) {
        tagsEl.innerHTML = ch.tags.map((t) => `<span class="feat-tag">${t}</span>`).join('');
      }
    }

    btns.forEach((btn, idx) => {
      btn.addEventListener('click', () => selectChapter(idx));
    });

    video.addEventListener('timeupdate', () => {
      if (!video.duration) return;
      const bar = btns[activeIdx]?.querySelector('.chapter-progress');
      if (bar) bar.style.width = `${((video.currentTime / video.duration) * 100).toFixed(1)}%`;
    });

    // Auto-advance through all 6 chapters seamlessly!
    video.addEventListener('ended', () => {
      selectChapter(activeIdx + 1);
    });

    if (zoomBtn) {
      zoomBtn.addEventListener('click', () => {
        const ch = CHAPTERS[activeIdx];
        openLightbox(ch.src, ch.title);
      });
    }

    selectChapter(0);
  }

  // ─── 5. Bento Video Cards Viewport Autoplay & Lightbox ────────────────────
  function openLightbox(src, title) {
    const modal = document.getElementById('videoLightbox');
    const v = document.getElementById('lightboxVideo');
    const t = document.getElementById('lightboxTitle');
    if (!modal || !v) return;
    if (t) t.textContent = title || 'Mekainism 功能短片预览';
    v.src = src;
    modal.classList.add('open');
    v.currentTime = 0;
    v.play().catch(() => {});
  }
  window.openMekainismLightbox = openLightbox;

  function initBentoVideosAndLightbox() {
    const modal = document.getElementById('videoLightbox');
    const closeBtn = document.getElementById('lightboxClose');
    const lbVideo = document.getElementById('lightboxVideo');

    if (closeBtn && modal && lbVideo) {
      const closeFn = () => {
        lbVideo.pause();
        modal.classList.remove('open');
      };
      closeBtn.addEventListener('click', closeFn);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeFn();
      });
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeFn();
      });
    }

    // Play bento videos smoothly when visible in viewport
    const vidObs = new IntersectionObserver((entries) => {
      entries.forEach((ent) => {
        const v = ent.target;
        if (ent.isIntersecting) {
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.25 });

    document.querySelectorAll('.bento-media video').forEach((v) => vidObs.observe(v));
  }

  // ─── 6. Live Interactive WebGL2 3D Mechanical Sandbox ─────────────────────
  function initLive3DSandbox() {
    const canvas = document.getElementById('liveSandboxCanvas');
    const statusBadge = document.getElementById('sandboxStatusBadge');
    if (!canvas || !window.MekainismCadViewport) return;

    let vp = null;
    const state = {
      yaw: 0.56,
      pitch: 0.30,
      dist: 162,
      sectionEnabled: true,
      selectedPartId: 'gearMain',
      bearingDynamicsOn: true,
      axialForceDir: 1,
      microTextureOn: true,
      gravityG: 9.81,
      explode: 0.0,
      focusMode: 'assembly'
    };

    function syncSize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(320, Math.round(rect.width * dpr));
      const h = Math.max(320, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (!vp) {
        try {
          vp = new window.MekainismCadViewport(canvas);
        } catch (err) {
          if (statusBadge) statusBadge.textContent = '当前浏览器未开启 WebGL2';
          return;
        }
      }
    }
    syncSize();
    window.addEventListener('resize', syncSize);

    // Mouse / Touch Orbit & Wheel Zoom
    let dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      state.yaw -= dx * 0.0085;
      state.pitch = Math.max(-0.85, Math.min(1.15, state.pitch + dy * 0.0075));
    });
    canvas.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      state.dist = Math.max(85, Math.min(280, state.dist + e.deltaY * 0.11));
    }, { passive: false });

    // Wire UI control buttons
    function updateBadge() {
      if (!statusBadge) return;
      const secText = state.sectionEnabled
        ? (state.selectedPartId ? `剖面开启 (${state.selectedPartId} 实线 / 其余虚线)` : '剖面开启 (全部实线)')
        : '完整实体视图';
      const brgText = state.bearingDynamicsOn
        ? `轴承纯滚动 (${state.axialForceDir > 0 ? '+Fa 正向承力' : '-Fa 反向弱承力'})`
        : '轴承静止可见';
      statusBadge.textContent = `${secText} · ${brgText} · 重力 ${state.gravityG.toFixed(2)} m/s²`;
    }

    document.querySelectorAll('[data-sb-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-sb-part]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const v = btn.dataset.sbPart;
        if (v === 'off') {
          state.sectionEnabled = false;
        } else {
          state.sectionEnabled = true;
          state.selectedPartId = v === 'all' ? null : v;
        }
        updateBadge();
      });
    });

    document.querySelectorAll('[data-sb-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-sb-focus]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.focusMode = btn.dataset.sbFocus;
      });
    });

    document.querySelectorAll('[data-sb-bearing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-sb-bearing]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.sbBearing;
        if (mode === 'off') {
          state.bearingDynamicsOn = false;
          state.axialForceDir = 0;
        } else if (mode === 'pos') {
          state.bearingDynamicsOn = true;
          state.axialForceDir = 1;
        } else {
          state.bearingDynamicsOn = true;
          state.axialForceDir = -1;
        }
        updateBadge();
      });
    });

    document.querySelectorAll('[data-sb-grav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-sb-grav]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.gravityG = parseFloat(btn.dataset.sbGrav);
        updateBadge();
      });
    });

    const microBtn = document.getElementById('sbMicroToggle');
    if (microBtn) {
      microBtn.addEventListener('click', () => {
        state.microTextureOn = !state.microTextureOn;
        microBtn.classList.toggle('active', state.microTextureOn);
        microBtn.textContent = state.microTextureOn ? '表面微纹理 Ra 0.8：已开启' : '表面微纹理 Ra 0.8：已关闭';
      });
    }

    const expSlider = document.getElementById('sbExplodeSlider');
    const expVal = document.getElementById('sbExplodeVal');
    if (expSlider) {
      expSlider.addEventListener('input', () => {
        state.explode = parseFloat(expSlider.value) / 100;
        if (expVal) expVal.textContent = `${expSlider.value}%`;
      });
    }

    updateBadge();

    let isVisible = true;
    const sbObs = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    }, { threshold: 0.05 });
    sbObs.observe(canvas);

    function loop(now) {
      if (vp && isVisible) {
        syncSize();
        const t = now * 0.001;
        const gRatio = state.gravityG / 9.81;
        vp.render({
          focusMode: state.focusMode,
          yaw: state.yaw,
          pitch: state.pitch,
          dist: state.dist,
          spinAngle: t * 1.15,
          explode: state.explode,
          sectionEnabled: state.sectionEnabled,
          sectionZ: 1.8,
          selectedPartId: state.selectedPartId,
          bearingDynamicsOn: state.bearingDynamicsOn,
          axialForceDir: state.axialForceDir,
          axialWeakDetach: state.axialForceDir < 0,
          microTextureOn: state.microTextureOn,
          showCable: true,
          cableGravitySag: 2.0 + gRatio * (9.5 + Math.sin(t * 2.4) * 3.2),
          cableSway: gRatio > 0.05 ? Math.cos(t * 2.1) * 3.8 : 0.4,
          showSketchOverlay: state.sectionEnabled
        });
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  // ─── 7. Terminal Hover Preview Gallery & Code Tabs & Copy SHA256 ──────────
  function initTerminalsAndTabs() {
    const items = document.querySelectorAll('.term-item');
    const prevImg = document.getElementById('termPreviewImg');
    const prevName = document.getElementById('termPreviewName');
    const prevSpec = document.getElementById('termPreviewSpec');

    items.forEach((it) => {
      const activate = () => {
        items.forEach((x) => x.classList.remove('active'));
        it.classList.add('active');
        if (prevImg) prevImg.src = it.dataset.preview;
        if (prevName) prevName.textContent = it.dataset.name;
        if (prevSpec) prevSpec.textContent = it.dataset.spec;
      };
      it.addEventListener('mouseenter', activate);
      it.addEventListener('click', activate);
    });

    const tabs = document.querySelectorAll('.code-tab');
    const panes = document.querySelectorAll('.code-pane');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.tab;
        tabs.forEach((t) => t.classList.toggle('active', t === tab));
        panes.forEach((p) => p.classList.toggle('active', p.dataset.pane === key));
      });
    });

    document.querySelectorAll('[data-copy-sha]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sha = btn.dataset.copySha;
        navigator.clipboard?.writeText(sha);
        const orig = btn.textContent;
        btn.textContent = '已复制 ✓';
        setTimeout(() => { btn.textContent = orig; }, 1600);
      });
    });
  }

  // ─── 8. Bilingual Switcher (简体中文 / English) ───────────────────────────
  function initLangSwitch() {
    const btn = document.getElementById('langSwitchBtn');
    if (!btn) return;
    let en = false;
    btn.addEventListener('click', () => {
      en = !en;
      btn.textContent = en ? '中文 / EN ✓' : '简体中文 / EN';
      document.querySelectorAll('[data-en]').forEach((el) => {
        if (!el.dataset.zh) el.dataset.zh = el.innerHTML;
        el.innerHTML = en ? el.dataset.en : el.dataset.zh;
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeroParticles();
    initScrollRevealAndCounters();
    initHeroCinema();
    initChapterTheater();
    initBentoVideosAndLightbox();
    initLive3DSandbox();
    initTerminalsAndTabs();
    initLangSwitch();
  });
})();
