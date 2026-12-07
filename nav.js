/* nav.js — 위 메뉴(작업 · 소개 · 연락)에서 지금 보고 있는 구역을 표시한다.
   학생 지시 `이제 해당영역으로 이동할떄마다 해당이미지처럼 표기를 해주세요`(2026-12-08)
   - 표시 방법: 보고 있는 구역의 메뉴에 aria-current="location"을 붙인다. 굵게 · 노란 줄은 style.css가 그린다.
   - 구역: 작업 = 맨 위의 판(#work)에서 `맡길 수 있는 일`까지, 소개 = #about, 연락 = #contact
   - 화면 위쪽 40% 선을 지난 구역 가운데 맨 아래 것이 지금 구역. 페이지 맨 아래에 닿으면 마지막(연락).
   - 메뉴를 누르면 이동하는 동안에도 누른 메뉴가 바로 표시되고, 마우스 휠 · 터치 · 키보드로 직접 움직이면 보이는 위치를 따른다.
     (화면이 아주 커서 소개 구역이 맨 위까지 못 올라올 때도 누른 메뉴가 그대로 표시되게 하려는 것) */
(function () {
  'use strict';

  var links = document.querySelectorAll('.gnb nav a[href*="#"]');
  var items = [];
  Array.prototype.forEach.call(links, function (a) {
    var id = a.getAttribute('href').split('#')[1] || '';
    var el = id ? document.getElementById(id) : null;
    if (el) items.push({ link: a, el: el });
  });
  if (!items.length) return;

  var chosen = null;   // 메뉴를 눌러 정한 것. 직접 움직이면 비움
  var ticking = false;

  function pick() {
    if (chosen) return chosen;
    var line = window.innerHeight * 0.4;
    var active = items[0];
    for (var i = 0; i < items.length; i++) {
      if (items[i].el.getBoundingClientRect().top <= line) active = items[i];
    }
    var de = document.documentElement;
    if (window.scrollY + window.innerHeight >= de.scrollHeight - 2) active = items[items.length - 1];
    return active;
  }

  function apply() {
    ticking = false;
    var active = pick();
    items.forEach(function (it) {
      if (it === active) it.link.setAttribute('aria-current', 'location');
      else it.link.removeAttribute('aria-current');
    });
  }

  function schedule() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(apply);
  }

  items.forEach(function (it) {
    it.link.addEventListener('click', function () { chosen = it; schedule(); });
  });

  // 직접 움직이면(휠 · 터치 · 키보드 · 스크롤바 잡기) 눌러 정한 것을 비우고 다음 스크롤부터 보이는 위치를 따른다
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(function (type) {
    window.addEventListener(type, function () { chosen = null; }, { passive: true });
  });

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  apply();
})();
