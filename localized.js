/* Shared behavior for the generated locale routes. It deliberately does not
   infer a language or redirect automatically. */
(function () {
  'use strict';

  var page = window.CURIO_PAGE;
  if (!page) return;

  function motionBehavior() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }

  function initLocalePicker() {
    var select = document.getElementById('locale-select');
    if (!select) return;
    select.addEventListener('change', function () {
      var option = select.options[select.selectedIndex];
      if (option && option.dataset.url) window.location.assign(option.dataset.url);
    });
  }

  function initNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      requestAnimationFrame(function () {
        nav.classList.toggle('scrolled', window.scrollY > 50);
        ticking = false;
      });
      ticking = true;
    }, { passive: true });
  }

  function initReveal() {
    var els = document.querySelectorAll('.reveal, .reveal-stagger');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });
    els.forEach(function (el) { observer.observe(el); });
  }

  var demoIndex = 0;
  var demoAnimating = false;

  function typeText(el, value) {
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      el.textContent = value;
      return;
    }
    var index = 0;
    el.textContent = '';
    var cursor = document.createElement('span');
    cursor.className = 'cursor';
    el.appendChild(cursor);
    function tick() {
      if (index < value.length) {
        el.insertBefore(document.createTextNode(value[index]), cursor);
        index += 1;
        window.setTimeout(tick, 40);
      } else {
        window.setTimeout(function () {
          if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
        }, 600);
      }
    }
    tick();
  }

  function loadDemoTopic() {
    var data = page.demos[demoIndex];
    var topic = document.getElementById('demo-topic-text');
    var chip = document.getElementById('demo-tone-chip');
    if (topic) typeText(topic, data.topic);
    if (chip) chip.textContent = data.tone;
  }

  function resetDemo() {
    var button = document.getElementById('demo-btn');
    var again = document.getElementById('demo-again');
    var facts = document.getElementById('demo-facts');
    if (again) again.classList.remove('shown');
    if (facts) facts.querySelectorAll('.demo__fact').forEach(function (card) { card.classList.remove('visible'); });
    window.setTimeout(function () {
      if (facts) facts.innerHTML = '';
      if (button) {
        button.classList.remove('hidden');
        button.disabled = false;
        button.focus();
      }
      demoAnimating = false;
    }, 300);
  }

  function runDemo() {
    if (demoAnimating) return;
    demoAnimating = true;
    var button = document.getElementById('demo-btn');
    var again = document.getElementById('demo-again');
    var facts = document.getElementById('demo-facts');
    var data = page.demos[demoIndex];
    if (!button || !facts) return;
    button.disabled = true;
    facts.setAttribute('aria-busy', 'true');
    facts.innerHTML = '';
    data.facts.forEach(function (fact, index) {
      var card = document.createElement('div');
      card.className = 'demo__fact';
      var number = document.createElement('div');
      number.className = 'demo__fact-number';
      number.textContent = (index + 1) + ' / 3';
      var text = document.createElement('p');
      text.className = 'demo__fact-text';
      text.textContent = fact;
      card.appendChild(number);
      card.appendChild(text);
      facts.appendChild(card);
      window.setTimeout(function () { card.classList.add('visible'); }, 200 + (index * 150));
    });
    window.setTimeout(function () {
      button.classList.add('hidden');
      window.setTimeout(function () {
        facts.setAttribute('aria-busy', 'false');
        if (again) {
          again.classList.add('shown');
          again.focus();
        }
        demoAnimating = false;
      }, 300);
    }, 850);
  }

  function initDemo() {
    var button = document.getElementById('demo-btn');
    var again = document.getElementById('demo-again');
    if (!button) return;
    loadDemoTopic();
    button.addEventListener('click', runDemo);
    if (again) again.addEventListener('click', function () {
      demoIndex = (demoIndex + 1) % page.demos.length;
      resetDemo();
      loadDemoTopic();
    });
  }

  var currentTone = 'curious';
  function updateTones() {
    var data = page.tones[currentTone];
    var text = document.getElementById('tones-text');
    var meta = document.getElementById('tones-meta');
    if (!data || !text || !meta) return;
    text.textContent = '“' + data[0] + '”';
    meta.textContent = '— ' + data[1];
  }

  function initTones() {
    var tabs = document.querySelectorAll('.tones__tab');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (other) {
          other.classList.remove('active');
          other.setAttribute('aria-pressed', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-pressed', 'true');
        currentTone = tab.dataset.tone;
        updateTones();
      });
    });
    tabs.forEach(function (tab) {
      tab.setAttribute('aria-pressed', tab.classList.contains('active') ? 'true' : 'false');
    });
    updateTones();
  }

  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        var selector = link.getAttribute('href');
        if (!selector || selector === '#') return;
        var target = document.querySelector(selector);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: motionBehavior(), block: 'start' });
      });
    });
    var navCta = document.getElementById('nav-cta');
    if (navCta) navCta.addEventListener('click', function () {
      var download = document.getElementById('download');
      if (download) download.scrollIntoView({ behavior: motionBehavior() });
    });
  }

  function init() {
    initLocalePicker();
    initNav();
    initReveal();
    initDemo();
    initTones();
    initSmoothScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
