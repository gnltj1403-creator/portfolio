/* board.js — 메인 첫 화면
   1) 가운데 홍보 영상(판 위 작업 하나): 폰(세로 화면)은 4:5, 노트북(가로 화면)은 16:9 파일.
      소리 없이 자동 재생 · 반복, 누르면 멈춤 · 재생.
   2) 작업 판: 끌어서 이동 · 확대/축소 · 상하좌우 경계 없이 이어지는 판 (03 사이트기획서 메인 WORK)
      뒷배경 점 격자와 Depth of Field(가운데 선명 · 주변 흐림)의 초점 위치도 여기서 정한다 (--ox --oy --zoom --fy)
      - 이동: 마우스 드래그 · 폰은 손가락 드래그 · 키보드 화살표
      - 확대/축소: Ctrl(⌘)+휠 · 두 손가락 · 단추 · 키보드 + −  (그냥 휠은 페이지 스크롤에 씀)
      - 프레스 스케일: 판을 누르고 있는 동안 판 전체가 누른 곳을 기준으로 살짝 줄고, 놓으면 원래 크기로 돌아옴
        (줄어든 정도는 표시용 값 pk로만 곱한다. 이동 · 확대 계산(s, px, py)은 그대로)
      - 카드 타이틀: 마우스를 올린(또는 키보드로 고른) 카드의 바깥 위쪽 가운데에 종류 + 이름 글자를 띄움.
        흐림 막보다 위 층의 .board__title 하나를 카드 위치에 맞춰 옮겨 쓴다 (마우스 기기만. 터치는 카드 안 타이틀)
      - 첼로 폰: 누르면 홈 화면 폰 둘이 시작 화면 폰 양옆으로 펼쳐지고, 다시 누르면 접힘 (.board__world의 is-fan 클래스)
      - 판 한 칸(unit)을 위아래 · 좌우로 계속 복제해서 끝이 없는 것처럼 보이게 함 */
(function () {
  'use strict';

  var board = document.querySelector('.board');
  if (!board) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var stage = board.querySelector('.board__stage');
  var world = board.querySelector('.board__world');
  var unit = world && world.querySelector('[data-unit]');
  var hud = board.querySelector('.board__hud');
  var gnb = document.querySelector('.gnb');
  var tip = board.querySelector('.board__title');
  if (!stage || !world || !unit) return;

  /* ───── 1) 가운데 영상 ─────
     끝없는 판은 한 칸(unit)을 복제해서 이어 붙이므로, 복제 칸에는 영상 대신 같은 영상의 정지 사진을 둔다.
     (영상을 여러 개 동시에 돌리면 폰이 느려진다. 영상 파일은 원본 칸 하나만 받는다) */
  var portrait = window.matchMedia('(max-aspect-ratio: 1/1)');
  var VIDEO = { wide: 'assets/promo_16x9.mp4', tall: 'assets/promo_4x5.mp4' };
  var STILL = { wide: 'assets/promo_16x9.jpg', tall: 'assets/promo_4x5.jpg' };
  function kind() { return portrait.matches ? 'tall' : 'wide'; }

  // 복제 칸의 영상 자리: 원본 영상의 화면을 그대로 비춰 주는 캔버스. 영상은 원본 칸 하나만 돌고, 복제 칸은 그 화면을 복사해 같이 움직인다
  function mirrorCanvas(from, idx) {
    var c = document.createElement('canvas');
    c.className = 'tile__mirror';
    c.setAttribute('data-from', from);
    c.setAttribute('data-mi', idx);
    c.setAttribute('aria-hidden', 'true');
    return c;
  }

  // 복제용 틀: 영상 파일 주소를 넣기 전에 만들어 둔다 (떼어 낸 영상이 파일을 받지 않게)
  var tpl = unit.cloneNode(true);
  var orig = tpl.querySelector('.tile--video');
  if (orig) {
    var still = document.createElement('div');
    still.className = orig.className;
    var tab = orig.querySelector('.tile__tab');
    if (tab) still.appendChild(tab);
    var im = document.createElement('img');
    im.className = 'tile__still'; im.alt = ''; im.draggable = false;
    still.appendChild(im);
    still.appendChild(mirrorCanvas('promo', 0));
    orig.parentNode.replaceChild(still, orig);
  }

  // 영상으로 걸린 작업(예: 모션 포스터): 복제 칸에는 그 영상의 poster 사진을 둔다
  var motionTpl = tpl.querySelectorAll('video[data-src]'), mi;
  for (mi = 0; mi < motionTpl.length; mi++) {
    var ph = document.createElement('img');
    ph.className = 'tile__poster'; ph.alt = ''; ph.draggable = false;
    ph.src = motionTpl[mi].getAttribute('poster') || '';
    motionTpl[mi].parentNode.replaceChild(ph, motionTpl[mi]);
    ph.parentNode.insertBefore(mirrorCanvas('motion', mi), ph.nextSibling);
  }

  var vbtn = unit.querySelector('.tile--video');
  var video = vbtn && vbtn.querySelector('video');
  function play() { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
  function pickVideo() {
    var k = kind(), stills = world.querySelectorAll('.tile__still'), n;
    for (n = 0; n < stills.length; n++) stills[n].src = STILL[k];
    if (!video) return;
    video.setAttribute('poster', STILL[k]);
    if (video.getAttribute('src') === VIDEO[k]) return;
    video.setAttribute('src', VIDEO[k]);
    video.load();
    if (!reduce) play();
  }
  var userPaused = false;   // 방문자가 직접 멈춘 영상은 스스로 다시 재생하지 않는다
  function togglePromo() {
    if (!video) return;
    if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); }
  }
  if (video) {
    if (reduce) { video.removeAttribute('autoplay'); video.setAttribute('preload', 'metadata'); }
    vbtn.addEventListener('click', togglePromo);
  }
  if (portrait.addEventListener) portrait.addEventListener('change', pickVideo);

  // 원본 칸의 모션 작업 영상: 파일 주소는 여기서 넣어 시작한다 (복제 칸은 사진만)
  var motions = unit.querySelectorAll('video[data-src]'), mj;
  for (mj = 0; mj < motions.length; mj++) {
    var mv = motions[mj];
    if (reduce) { mv.removeAttribute('autoplay'); mv.setAttribute('preload', 'metadata'); }
    mv.setAttribute('src', mv.getAttribute('data-src'));
    if (!reduce) { var mp = mv.play(); if (mp && mp.catch) mp.catch(function () {}); }
  }

  /* 복제 칸 영상: 원본 영상(홍보 영상 · 모션 포스터)의 지금 화면을 캔버스에 계속 복사한다.
     영상 파일은 원본 하나만 받고 돌리므로 복제 칸이 늘어도 폰이 느려지지 않고, 어느 칸에서나 같은 장면이 같이 움직인다.
     방문자가 홍보 영상을 멈추면 복제 칸도 그 장면에서 같이 멈춘다 */
  var mirrors = world.getElementsByClassName('tile__mirror');   // 지금 판에 있는 복제 캔버스 (자동으로 갱신되는 목록)
  var kickAt = 0;
  function mirrorSource(c) {
    return c.getAttribute('data-from') === 'promo' ? video : motions[+c.getAttribute('data-mi') || 0];
  }
  function mirrorTick(now) {
    var n = mirrors.length, i, c, src, w, h;
    for (i = 0; i < n; i++) {
      c = mirrors[i];
      src = mirrorSource(c);
      if (!src || src.readyState < 2 || !src.videoWidth) continue;
      w = Math.min(src.videoWidth, src.videoHeight > src.videoWidth ? 640 : 960);   // 화면에 크게 나와도 충분하고 폰에서 너무 무겁지 않게 (세로 영상은 더 작게)
      h = Math.round(src.videoHeight * w / src.videoWidth);
      if (c._t === src.currentTime && c.width === w && c.height === h) continue;   // 같은 장면이면 다시 그리지 않음
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; c._x = null; }
      if (!c._x) c._x = c.getContext('2d');
      c._x.drawImage(src, 0, 0, w, h);
      c._t = src.currentTime;
      if (!c._live) { c._live = true; c.classList.add('is-live'); }
    }
    // 브라우저가 화면 밖 영상을 멈춰 버렸다면 1초에 한 번 다시 재생시킨다 (방문자가 직접 멈춘 홍보 영상은 제외)
    if (now - kickAt > 1000) {
      kickAt = now;
      if (video && video.paused && !userPaused && video.getAttribute('src')) play();
      for (i = 0; i < motions.length; i++) {
        if (motions[i].paused && motions[i].getAttribute('src')) { var kp = motions[i].play(); if (kp && kp.catch) kp.catch(function () {}); }
      }
    }
    requestAnimationFrame(mirrorTick);
  }
  if (!reduce) requestAnimationFrame(mirrorTick);

  /* ───── 2) 판 ───── */
  var UW = 2000, UH = 1700;       // 판 한 칸의 크기 (CSS .unit과 같아야 함)
  var MIN = 0.3, MAX = 1.6;       // 확대/축소 한계
  var vw = 0, vh = 0;             // 화면 크기
  var gnbH = 0;                   // 위에 고정된 메뉴 높이 (카드 타이틀이 메뉴 밑으로 들어가지 않게)
  var tipTile = null;             // 지금 타이틀을 띄운 카드
  var s = 1, px = 0, py = 0;      // 확대 배율 · 판의 위치
  var PRESS = 0.9;                // 누르고 있을 때 판이 줄어드는 배율 (1 = 줄지 않음)
  var pk = 1, pkGoal = 1, pkRaf = 0;   // 지금 프레스 배율 · 가려는 배율 · 움직이는 중인 애니메이션
  var po = { x: 0, y: 0 };             // 줄어드는 기준점(누른 곳). 누른 작업이 손 밑에 그대로 있어 링크 클릭이 어긋나지 않는다
  var queued = false, motion = 0;
  var cells = { '0,0': unit };    // 칸 번호 → 요소. 0,0이 원본(키보드로 가는 칸)

  function measure() { vw = stage.clientWidth; vh = stage.clientHeight; gnbH = gnb ? gnb.offsetHeight : 0; focus(); }
  function clamp(v) { return Math.min(MAX, Math.max(MIN, v)); }

  // 처음 위치: 가운데 영상(칸의 1000, 850)이 화면 가운데에 오게.
  // 좁은 화면은 이름 글자 상자와 겹치지 않게, 그 아래 남는 자리의 가운데에 놓는다.
  function area() {
    var k, top = 72, bottom = vh - 8;
    if (vw < 1280 && hud) {
      k = vw < 700 ? 0.5 : Math.max(0.6, vw / 1280);
      top = hud.getBoundingClientRect().bottom - board.getBoundingClientRect().top + 16;
      bottom = vh - 120;                                   // 아래 여백. 안내 · 단추는 2026-12-08에 뺐지만 처음 위치가 달라지지 않게 값은 그대로
      k = Math.min(k, Math.max(0.5, (bottom - top) / 340));
    } else {
      k = Math.min(1.25, vw / 1280);
    }
    return { k: k, top: top, bottom: bottom };
  }
  function homeState() {
    var a = area();
    return { s: a.k, x: vw / 2 - 1000 * a.k, y: (a.top + a.bottom) / 2 - 850 * a.k };
  }
  // Depth of Field의 초점 높이: 처음 위치에서 영상이 놓이는 높이 (화면 기준, 판을 끌어도 그대로)
  function focus() {
    var a = area();
    board.style.setProperty('--fy', ((a.top + a.bottom) / 2) + 'px');
  }

  function addCell(i, j) {
    var el = tpl.cloneNode(true);
    el.removeAttribute('data-unit');
    el.setAttribute('aria-hidden', 'true');
    var links = el.querySelectorAll('a, button'), n;
    for (n = 0; n < links.length; n++) links[n].setAttribute('tabindex', '-1');
    var stills = el.querySelectorAll('.tile__still');
    for (n = 0; n < stills.length; n++) stills[n].src = STILL[kind()];
    el.style.left = (i * UW) + 'px';
    el.style.top = (j * UH) + 'px';
    world.appendChild(el);
    cells[i + ',' + j] = el;
  }

  function render() {
    queued = false;
    // 화면에 실제로 보이는 배율 · 위치: 프레스 배율(pk)을 누른 곳(po) 기준으로 곱한 값
    var es = s * pk, ex = po.x - (po.x - px) * pk, ey = po.y - (po.y - py) * pk;
    var P = UW * es, Q = UH * es;
    var i0 = Math.floor(-ex / P), i1 = Math.floor((-ex + vw) / P);
    var j0 = Math.floor(-ey / Q), j1 = Math.floor((-ey + vh) / Q);
    var keep = {}, i, j, k;
    for (i = i0; i <= i1; i++) {
      for (j = j0; j <= j1; j++) {
        k = i + ',' + j;
        keep[k] = true;
        if (!cells[k]) addCell(i, j);
      }
    }
    for (k in cells) {
      if (k !== '0,0' && !keep[k]) { world.removeChild(cells[k]); delete cells[k]; }
    }
    world.style.transform = 'translate3d(' + ex + 'px,' + ey + 'px,0) scale(' + es + ')';
    stage.style.setProperty('--zoom', es);      // 작업 라벨 · 테두리 · 점 격자가 같이 쓴다
    stage.style.setProperty('--ox', ex + 'px');
    stage.style.setProperty('--oy', ey + 'px');
    if (tipTile) placeTip();                     // 판이 움직이는 동안 타이틀도 카드를 따라간다
  }

  /* 카드 타이틀: 올린 카드의 바깥 위쪽 가운데. 위로 메뉴 밑이나 좌우 화면 밖으로 나가지 않게 맞춘다 */
  function placeTip() {
    if (!tip || !tipTile) return;
    if (!board.contains(tipTile)) { setTip(null); return; }   // 화면 밖으로 멀어져 지워진 복제 칸의 카드
    var b = tipTile.getBoundingClientRect(), r = board.getBoundingClientRect();
    var w = tip.offsetWidth, h = tip.offsetHeight, m = 8;
    var x = b.left + b.width / 2 - r.left;
    var y = b.top - r.top;                                    // 글자 상자의 아래쪽이 카드 위쪽 끝에 닿는 높이
    x = Math.min(Math.max(x, w / 2 + m), vw - w / 2 - m);
    y = Math.max(y, gnbH - r.top + m + h);
    tip.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
  }
  function setTip(tile) {
    if (!tip || tile === tipTile) return;
    var tab = tile && tile.querySelector('.tile__tab');
    if (!tab || tab.children.length < 2) tile = null;
    tipTile = tile;
    if (!tile) { tip.classList.remove('is-on'); return; }
    tip.children[0].textContent = tab.children[0].textContent;
    tip.children[1].textContent = tab.children[1].textContent;
    placeTip();
    tip.classList.add('is-on');
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(render); } }

  // 줄어드는 기준점을 (x, y)로 옮긴다. 화면에 보이는 모습은 그대로 두고 판 위치(px, py)만 맞춰 준다
  function reanchor(x, y) {
    var ex = po.x - (po.x - px) * pk, ey = po.y - (po.y - py) * pk;
    po.x = x; po.y = y;
    px = x - (x - ex) / pk; py = y - (y - ey) / pk;
  }

  // 프레스 스케일: 누르면 빠르게 줄고(약 0.1초), 놓으면 조금 더 부드럽게 돌아온다. 동작 줄이기 설정이면 쓰지 않는다
  function pressTo(goal) {
    if (reduce) return;
    pkGoal = goal;
    if (pkRaf) return;
    var last = performance.now();
    function step(now) {
      var dt = Math.min(40, now - last); last = now;
      pk += (pkGoal - pk) * (1 - Math.exp(-dt / (pkGoal < 1 ? 70 : 120)));
      if (Math.abs(pkGoal - pk) < 0.0005) { pk = pkGoal; pkRaf = 0; } else { pkRaf = requestAnimationFrame(step); }
      render();
    }
    pkRaf = requestAnimationFrame(step);
  }
  function cancelMotion() { if (motion) { cancelAnimationFrame(motion); motion = 0; } }

  // 화면의 한 점(cx, cy)을 고정한 채 배율을 바꿀 때의 새 위치
  function zoomAbout(cx, cy, ns) {
    var k = ns / s;
    return { x: cx - (cx - px) * k, y: cy - (cy - py) * k, s: ns };
  }

  function animateTo(tx, ty, ts) {
    cancelMotion();
    if (reduce) { px = tx; py = ty; s = ts; render(); return; }
    var x0 = px, y0 = py, s0 = s, t0 = performance.now(), D = 320;
    function step(now) {
      var t = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - t, 3);
      px = x0 + (tx - x0) * e; py = y0 + (ty - y0) * e; s = s0 + (ts - s0) * e;
      render();
      motion = t < 1 ? requestAnimationFrame(step) : 0;
    }
    motion = requestAnimationFrame(step);
  }

  function glide(vx, vy) {
    var sp = Math.sqrt(vx * vx + vy * vy);
    if (reduce || sp < 0.05) return;
    if (sp > 2.5) { vx *= 2.5 / sp; vy *= 2.5 / sp; }   // 너무 멀리 날아가지 않게 속도 한계
    var last = performance.now();
    function step(now) {
      var dt = Math.min(40, now - last); last = now;
      px += vx * dt; py += vy * dt;
      var f = Math.exp(-dt / 200); vx *= f; vy *= f;
      render();
      motion = (Math.sqrt(vx * vx + vy * vy) > 0.02) ? requestAnimationFrame(step) : 0;
    }
    motion = requestAnimationFrame(step);
  }

  /* 포인터: 한 손가락 · 마우스 = 이동, 두 손가락 = 확대/축소 */
  var ptrs = {}, nptr = 0, drag = null, pinch = null, moved = false;
  function pts() { var a = [], id; for (id in ptrs) a.push(ptrs[id]); return a; }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy) || 1; }

  stage.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelMotion();
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; nptr++;
    moved = false;
    if (nptr === 1) { var sr = stage.getBoundingClientRect(); po.x = e.clientX - sr.left; po.y = e.clientY - sr.top; }
    pressTo(nptr === 1 ? PRESS : 1);       // 한 손가락 · 마우스로 누르면 줄어든다. 두 손가락(확대/축소)일 때는 줄이지 않는다
    if (nptr === 1) {
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, vx: 0, vy: 0, active: false };
    } else if (nptr === 2) {
      var a = pts(); pinch = { d: dist(a[0], a[1]), s0: s }; drag = null;
    }
  });

  stage.addEventListener('pointermove', function (e) {
    var p = ptrs[e.pointerId];
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pinch && nptr >= 2) {
      var a = pts(), r = stage.getBoundingClientRect();
      var cx = (a[0].x + a[1].x) / 2 - r.left, cy = (a[0].y + a[1].y) / 2 - r.top;
      var z = zoomAbout(cx, cy, clamp(pinch.s0 * dist(a[0], a[1]) / pinch.d));
      px = z.x; py = z.y; s = z.s; moved = true; schedule();
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.active) {
      if (Math.sqrt(Math.pow(e.clientX - drag.sx, 2) + Math.pow(e.clientY - drag.sy, 2)) < 6) return;  // 클릭과 구분
      drag.active = true; moved = true;
      var ar = stage.getBoundingClientRect();
      reanchor(e.clientX - ar.left, e.clientY - ar.top);
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      stage.classList.add('is-drag');
      drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = e.timeStamp;
      return;
    }
    var dt = Math.max(1, e.timeStamp - drag.lt);
    var dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
    px += dx; py += dy;
    po.x += dx; po.y += dy;                // 줄어드는 기준점도 포인터와 같이 움직여서, 잡은 곳이 손 밑에 그대로 있다
    drag.vx = 0.8 * (dx / dt) + 0.2 * drag.vx;
    drag.vy = 0.8 * (dy / dt) + 0.2 * drag.vy;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = e.timeStamp;
    schedule();
  });

  function release(e) {
    if (!ptrs[e.pointerId]) return;
    delete ptrs[e.pointerId]; nptr--;
    if (nptr < 2) pinch = null;
    pressTo(1);                            // 놓으면 원래 크기로
    if (drag && drag.id === e.pointerId) {
      var d = drag; drag = null;
      stage.classList.remove('is-drag');
      if (d.active && e.type === 'pointerup' && e.timeStamp - d.lt < 80) glide(d.vx, d.vy);
    }
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  // 판 밖에서 마우스를 놓거나 창을 벗어나도 줄어든 채로 남지 않게
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', function () {
    ptrs = {}; nptr = 0; drag = null; pinch = null;
    stage.classList.remove('is-drag');
    pressTo(1);
  });

  // 끌고 난 뒤에는 작업 링크가 열리지 않게
  stage.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  // 첼로 폰을 누르면 홈 화면 폰이 양옆에 펼쳐지고 다시 누르면 접힌다 (2026-12-08).
  // 상태는 판(.board__world)의 is-fan 클래스 하나로 두어서, 복제 칸의 첼로 폰도 같이 펼쳐지고 새로 생기는 칸도 같은 상태로 나온다
  var fanTile = unit.querySelector('.tile--fan');
  stage.addEventListener('click', function (e) {
    var f = e.target.closest ? e.target.closest('.tile--fan') : null;
    if (!f) return;
    var open = !world.classList.contains('is-fan');
    world.classList.toggle('is-fan', open);
    if (fanTile) fanTile.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // 복제 칸의 홍보 영상을 눌러도 원본 영상이 멈춤 · 재생된다 (원본 칸은 자기 단추가 처리)
  stage.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.tile--video') : null;
    if (t && t !== vbtn) togglePromo();
  });

  // Ctrl(⌘)+휠 = 확대/축소. 그냥 휠은 페이지를 내리는 데 쓴다
  stage.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    cancelMotion();
    var r = stage.getBoundingClientRect();
    var z = zoomAbout(e.clientX - r.left, e.clientY - r.top, clamp(s * Math.exp(-e.deltaY * 0.002)));
    px = z.x; py = z.y; s = z.s; schedule();
  }, { passive: false });

  // 키보드: 화살표 = 이동, + − = 확대/축소, 0 = 처음 위치
  stage.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var step = e.shiftKey ? 240 : 80, handled = true;
    cancelMotion();
    switch (e.key) {
      case 'ArrowLeft': px += step; break;
      case 'ArrowRight': px -= step; break;
      case 'ArrowUp': py += step; break;
      case 'ArrowDown': py -= step; break;
      case '+': case '=': zoomStep(1.3); handled = 'z'; break;
      case '-': case '_': zoomStep(1 / 1.3); handled = 'z'; break;
      case '0': goHome(); handled = 'z'; break;
      default: handled = false;
    }
    if (handled) { e.preventDefault(); if (handled === true) schedule(); }
  });

  // Tab으로 작업에 올 때 그 작업이 화면 가운데로 오게
  stage.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || !t.classList || !t.classList.contains('tile')) return;
    if (t.closest('[aria-hidden="true"]')) return;
    if (t.matches && !t.matches(':focus-visible')) return;
    var cx = t.offsetLeft + t.offsetWidth / 2, cy = t.offsetTop + t.offsetHeight / 2;
    animateTo(vw / 2 - cx * s, vh / 2 - cy * s, s);
    setTip(t);                                       // 키보드로 고른 카드에도 타이틀을 띄운다
  });
  stage.addEventListener('focusout', function () { setTip(null); });

  // 카드 타이틀: 마우스를 올린 카드에만. 끌기 시작하면(포인터가 판에 붙잡히면) 사라지고, 놓은 뒤 다시 카드 위면 나타난다
  stage.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') return;
    setTip(e.target.closest ? e.target.closest('.tile') : null);
  });
  stage.addEventListener('pointerleave', function (e) {
    if (e.pointerType !== 'touch') setTip(null);
  });

  var goal = null;  // 단추를 빠르게 여러 번 눌러도 누른 만큼 쌓이게, 가고 있는 목표를 기억
  function zoomStep(f) {
    var base = (motion && goal) ? goal : { x: px, y: py, s: s };
    var ns = clamp(base.s * f), k = ns / base.s;
    var cx = vw / 2, cy = vh / 2;
    goal = { x: cx - (cx - base.x) * k, y: cy - (cy - base.y) * k, s: ns };
    animateTo(goal.x, goal.y, goal.s);
  }
  function goHome() { var h = homeState(); animateTo(h.x, h.y, h.s); }

  var ctrl = board.querySelector('.board__ctrl');
  if (ctrl) {
    ctrl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      var a = b.getAttribute('data-act');
      if (a === 'in') zoomStep(1.3);
      else if (a === 'out') zoomStep(1 / 1.3);
      else if (a === 'home') goHome();
    });
  }

  window.addEventListener('resize', function () { measure(); schedule(); });

  var touched = false;   // 사용자가 판을 건드리기 전에만 처음 위치를 다시 맞춘다
  ['pointerdown', 'wheel', 'keydown'].forEach(function (t) {
    stage.addEventListener(t, function () { touched = true; }, { passive: true });
  });

  measure();
  var h0 = homeState();
  s = h0.s; px = h0.x; py = h0.y;
  render();
  pickVideo();

  // 글꼴이 늦게 도착해 이름 글자 상자 높이가 바뀌면, 처음 위치를 한 번 더 맞춘다
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (touched || motion) return;
      measure();
      var h = homeState();
      s = h.s; px = h.x; py = h.y;
      schedule();
    });
  }
})();
