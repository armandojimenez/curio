/* ═══════════════════════════════════════════
   CURIO LANDING — JAVASCRIPT
   ═══════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── Language ──────────────────────────────
  var LANGS = ['en', 'es'];
  var DEFAULT = 'en';

  function getLang() {
    var params = new URLSearchParams(window.location.search);
    var url = params.get('lang');
    if (url && LANGS.indexOf(url) !== -1) return url;
    var saved = localStorage.getItem('curio-lang');
    if (saved && LANGS.indexOf(saved) !== -1) return saved;
    var browser = navigator.language.slice(0, 2);
    if (LANGS.indexOf(browser) !== -1) return browser;
    return DEFAULT;
  }

  function setLang(lang) {
    if (LANGS.indexOf(lang) === -1) return;
    document.documentElement.lang = lang;
    localStorage.setItem('curio-lang', lang);
    var url = new URL(window.location);
    url.searchParams.set('lang', lang);
    window.history.replaceState({}, '', url);
    document.querySelectorAll('.lang-toggle__btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });
    document.querySelectorAll('.footer__lang-link').forEach(function (link) {
      link.classList.toggle('active', link.dataset.lang === lang);
    });
    updateTones();
  }

  function currentLang() {
    return document.documentElement.lang || DEFAULT;
  }

  // ─── Navigation ────────────────────────────
  function initNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(function () {
          nav.classList.toggle('scrolled', window.scrollY > 50);
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  // ─── Scroll Reveal ─────────────────────────
  function initReveal() {
    var els = document.querySelectorAll('.reveal, .reveal-stagger');
    if (!els.length) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });
    els.forEach(function (el) { observer.observe(el); });
  }

  // ─── Demo Data ─────────────────────────────
  var demoData = {
    en: [
      {
        topic: 'Octopuses',
        tone: 'Witty',
        facts: [
          'Octopuses have three hearts \u2014 and when they swim, one stops beating. They prefer crawling because swimming is literally heartbreaking for them.',
          'Each octopus arm has its own \u201cmini brain\u201d that can taste, touch, and make decisions without checking with headquarters. Imagine your left hand ordering pizza without asking you.',
          'Octopus blood is blue. Not from royalty \u2014 from copper. Their hemocyanin-based blood is actually better at carrying oxygen in cold water than our boring red stuff.'
        ]
      },
      {
        topic: 'Coffee',
        tone: 'Curious',
        facts: [
          'Coffee was discovered by a goat herder named Kaldi, who noticed his goats literally dancing after eating certain berries. He tried them himself \u2014 and the rest is caffeinated history.',
          'Finland consumes more coffee per person than any other country \u2014 roughly 12 kg per year. That\u2019s about four cups every single day for every adult in the entire country.',
          'The world\u2019s most expensive coffee, Black Ivory, costs over $500 per pound. It\u2019s made from beans that have been eaten and naturally processed by Thai elephants.'
        ]
      },
      {
        topic: 'The Moon',
        tone: 'Poetic',
        facts: [
          'The Moon is slowly drifting away from Earth \u2014 about 3.8 centimeters each year \u2014 like a quiet companion who lingers at the door, never quite ready to say goodbye.',
          'Footprints left on the Moon by Apollo astronauts will remain undisturbed for millions of years. Without wind or water, they are the most patient monuments humanity has ever made.',
          'The Moon has moonquakes. They can last up to half an hour, a gentle trembling in the silence \u2014 as if the Moon were dreaming and shifting in its ancient, cratered sleep.'
        ]
      }
    ],
    es: [
      {
        topic: 'Pulpos',
        tone: 'Ingenioso',
        facts: [
          'Los pulpos tienen tres corazones \u2014 y cuando nadan, uno deja de latir. Prefieren arrastrarse porque nadar es literalmente desgarrador para ellos.',
          'Cada brazo de pulpo tiene su propio \u201cmini cerebro\u201d que puede saborear, tocar y tomar decisiones sin consultar con la central. Imagina que tu mano izquierda pidiera pizza sin preguntarte.',
          'La sangre de los pulpos es azul. No por realeza \u2014 por cobre. Su sangre a base de hemocianina es mejor transportando ox\u00edgeno en agua fr\u00eda que nuestra aburrida sangre roja.'
        ]
      },
      {
        topic: 'Caf\u00e9',
        tone: 'Curioso',
        facts: [
          'El caf\u00e9 fue descubierto por un pastor de cabras llamado Kaldi, quien not\u00f3 que sus cabras literalmente bailaban despu\u00e9s de comer ciertas bayas. Las prob\u00f3 \u00e9l mismo \u2014 y el resto es historia con cafe\u00edna.',
          'Finlandia consume m\u00e1s caf\u00e9 per c\u00e1pita que cualquier otro pa\u00eds \u2014 aproximadamente 12 kg por a\u00f1o. Eso son unas cuatro tazas diarias para cada adulto del pa\u00eds entero.',
          'El caf\u00e9 m\u00e1s caro del mundo, Black Ivory, cuesta m\u00e1s de $500 por libra. Se hace con granos que han sido comidos y procesados naturalmente por elefantes tailandeses.'
        ]
      },
      {
        topic: 'La Luna',
        tone: 'Po\u00e9tico',
        facts: [
          'La Luna se aleja lentamente de la Tierra \u2014 unos 3.8 cent\u00edmetros cada a\u00f1o \u2014 como un compa\u00f1ero silencioso que se detiene en la puerta, sin terminar de despedirse.',
          'Las huellas dejadas en la Luna por los astronautas del Apollo permanecer\u00e1n intactas por millones de a\u00f1os. Sin viento ni agua, son los monumentos m\u00e1s pacientes que la humanidad ha creado.',
          'La Luna tiene lunamotos. Pueden durar hasta media hora, un temblor suave en el silencio \u2014 como si la Luna estuviera so\u00f1ando y girando en su antiguo sue\u00f1o lleno de cr\u00e1teres.'
        ]
      }
    ]
  };

  // ─── Tones Data ────────────────────────────
  var tonesData = {
    en: {
      curious: {
        text: 'Did you know honey literally never expires? Archaeologists have opened 3,000-year-old Egyptian tombs and found pots of honey still perfectly edible. The secret? Its low moisture and natural acidity create an environment where bacteria simply cannot survive.',
        meta: 'Curious \u2014 Wonder-driven, sparks excitement'
      },
      playful: {
        text: 'Honey is basically immortal! Scientists cracked open ancient Egyptian tombs expecting mummies and treasure \u2014 and found perfectly good honey. Three thousand years old, still tasty. Honey bees are the original preppers.',
        meta: 'Playful \u2014 Fun, lighthearted, full of surprises'
      },
      scholarly: {
        text: 'Honey\u2019s indefinite shelf life is attributed to its hygroscopic nature and low water activity (approximately 0.6 aw), combined with a pH between 3.2 and 4.5. These conditions, along with enzymatic production of hydrogen peroxide by glucose oxidase, create an inhospitable environment for microbial proliferation.',
        meta: 'Scholarly \u2014 Precise, detailed, authoritative'
      },
      witty: {
        text: 'Honey doesn\u2019t expire, which means bees have a better track record of food preservation than your refrigerator. Archaeologists found 3,000-year-old honey in Egypt that was still good. Meanwhile, the yogurt you bought last Tuesday is already suspicious.',
        meta: 'Witty \u2014 Dry humor and clever observations'
      },
      poetic: {
        text: 'There is something timeless about honey \u2014 golden light captured in amber, a sweet whisper from flowers that bloomed three millennia ago. In the silent chambers of Egyptian tombs, it waited patiently, its sweetness undiminished by the slow turning of centuries.',
        meta: 'Poetic \u2014 Lyrical language and vivid imagery'
      }
    },
    es: {
      curious: {
        text: '\u00bfSab\u00edas que la miel literalmente nunca caduca? Arque\u00f3logos han abierto tumbas egipcias de 3,000 a\u00f1os y encontrado tarros de miel perfectamente comestibles. \u00bfEl secreto? Su baja humedad y acidez natural crean un ambiente donde las bacterias simplemente no pueden sobrevivir.',
        meta: 'Curioso \u2014 Despierta asombro y emoci\u00f3n'
      },
      playful: {
        text: '\u00a1La miel es b\u00e1sicamente inmortal! Cient\u00edficos abrieron antiguas tumbas egipcias esperando momias y tesoros \u2014 y encontraron miel perfectamente buena. Tres mil a\u00f1os, todav\u00eda sabrosa. Las abejas son las preparadoras originales.',
        meta: 'Juguet\u00f3n \u2014 Divertido, ligero, lleno de sorpresas'
      },
      scholarly: {
        text: 'La vida \u00fatil indefinida de la miel se atribuye a su naturaleza higrosc\u00f3pica y baja actividad de agua (aproximadamente 0.6 aw), combinada con un pH entre 3.2 y 4.5. Estas condiciones, junto con la producci\u00f3n enzim\u00e1tica de per\u00f3xido de hidr\u00f3geno por glucosa oxidasa, crean un ambiente inh\u00f3spito para la proliferaci\u00f3n microbiana.',
        meta: 'Erudito \u2014 Preciso, detallado, autoritativo'
      },
      witty: {
        text: 'La miel no caduca, lo que significa que las abejas tienen mejor historial de conservaci\u00f3n de alimentos que tu refrigerador. Arque\u00f3logos encontraron miel de 3,000 a\u00f1os en Egipto que segu\u00eda buena. Mientras tanto, el yogurt que compraste el martes pasado ya es sospechoso.',
        meta: 'Ingenioso \u2014 Humor seco y observaciones astutas'
      },
      poetic: {
        text: 'Hay algo atemporal en la miel \u2014 luz dorada capturada en \u00e1mbar, un dulce susurro de flores que florecieron hace tres milenios. En las c\u00e1maras silenciosas de las tumbas egipcias, esper\u00f3 pacientemente, su dulzura intacta ante el lento girar de los siglos.',
        meta: 'Po\u00e9tico \u2014 Lenguaje l\u00edrico e im\u00e1genes v\u00edvidas'
      }
    }
  };

  // ─── Interactive Demo ──────────────────────
  var demoIndex = 0;
  var demoAnimating = false;

  function initDemo() {
    var btn = document.getElementById('demo-btn');
    var again = document.getElementById('demo-again');
    if (!btn) return;

    loadDemoTopic();

    btn.addEventListener('click', runDemo);
    if (again) {
      again.addEventListener('click', function () {
        demoIndex = (demoIndex + 1) % 3;
        resetDemo();
        loadDemoTopic();
      });
    }
  }

  function loadDemoTopic() {
    var lang = currentLang();
    var data = (demoData[lang] || demoData.en)[demoIndex];
    var topicEl = document.getElementById('demo-topic-text');
    var chipEl = document.getElementById('demo-tone-chip');
    if (topicEl) {
      topicEl.textContent = '';
      typeText(topicEl, data.topic, 40);
    }
    if (chipEl) chipEl.textContent = data.tone;
  }

  function typeText(el, text, speed) {
    var i = 0;
    el.textContent = '';
    var cursor = document.createElement('span');
    cursor.className = 'cursor';
    el.appendChild(cursor);

    function tick() {
      if (i < text.length) {
        el.insertBefore(document.createTextNode(text[i]), cursor);
        i++;
        setTimeout(tick, speed);
      } else {
        setTimeout(function () {
          if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
        }, 600);
      }
    }
    tick();
  }

  function runDemo() {
    if (demoAnimating) return;
    demoAnimating = true;

    var btn = document.getElementById('demo-btn');
    var again = document.getElementById('demo-again');
    var factsEl = document.getElementById('demo-facts');
    var lang = currentLang();
    var data = (demoData[lang] || demoData.en)[demoIndex];

    btn.disabled = true;

    factsEl.innerHTML = '';
    data.facts.forEach(function (fact, i) {
      var card = document.createElement('div');
      card.className = 'demo__fact';

      var numEl = document.createElement('div');
      numEl.className = 'demo__fact-number';
      numEl.textContent = (i + 1) + ' of 3';

      var textEl = document.createElement('p');
      textEl.className = 'demo__fact-text';
      textEl.textContent = fact;

      card.appendChild(numEl);
      card.appendChild(textEl);
      factsEl.appendChild(card);
    });

    var cards = factsEl.querySelectorAll('.demo__fact');
    cards.forEach(function (card, i) {
      setTimeout(function () {
        card.classList.add('visible');
      }, 200 + (i * 150));
    });

    // Fade out button smoothly after last card
    setTimeout(function () {
      btn.classList.add('hidden');
      setTimeout(function () {
        if (again) again.classList.add('shown');
        demoAnimating = false;
      }, 300);
    }, 200 + (cards.length * 150) + 200);
  }

  function resetDemo() {
    var btn = document.getElementById('demo-btn');
    var again = document.getElementById('demo-again');
    var factsEl = document.getElementById('demo-facts');

    // Fade out facts and again button
    if (again) again.classList.remove('shown');
    var oldCards = factsEl.querySelectorAll('.demo__fact');
    oldCards.forEach(function (c) { c.classList.remove('visible'); });

    setTimeout(function () {
      factsEl.innerHTML = '';
      btn.classList.remove('hidden');
      btn.disabled = false;
      demoAnimating = false;
    }, 300);
  }

  // ─── Tones Showcase ────────────────────────
  var currentTone = 'curious';

  function initTones() {
    var tabs = document.querySelectorAll('.tones__tab');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        switchTone(tab.dataset.tone);
      });
    });
    updateTones();
  }

  function switchTone(tone) {
    var textEl = document.getElementById('tones-text');
    var metaEl = document.getElementById('tones-meta');
    if (!textEl || !metaEl) return;

    textEl.classList.add('fading');
    metaEl.classList.add('fading');

    setTimeout(function () {
      currentTone = tone;
      updateTones();
      textEl.classList.remove('fading');
      metaEl.classList.remove('fading');
    }, 200);
  }

  function updateTones() {
    var lang = currentLang();
    var data = (tonesData[lang] || tonesData.en)[currentTone];
    var textEl = document.getElementById('tones-text');
    var metaEl = document.getElementById('tones-meta');
    if (!data || !textEl || !metaEl) return;
    textEl.textContent = '\u201c' + data.text + '\u201d';
    metaEl.textContent = '\u2014 ' + data.meta;
  }

  // ─── Smooth Scroll ─────────────────────────
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var target = document.querySelector(this.getAttribute('href'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  // ─── Init ──────────────────────────────────
  function init() {
    setLang(getLang());

    document.querySelectorAll('.lang-toggle__btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setLang(this.dataset.lang);
        resetDemo();
        loadDemoTopic();
      });
    });

    document.querySelectorAll('.footer__lang-link').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        setLang(this.dataset.lang);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    var navCta = document.getElementById('nav-cta');
    if (navCta) {
      navCta.addEventListener('click', function () {
        var dl = document.getElementById('download');
        if (dl) dl.scrollIntoView({ behavior: 'smooth' });
      });
    }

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
})();
