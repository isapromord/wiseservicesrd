/* Wise Services RD — capa de movimiento (video hero, GSAP, Lenis). Todo es mejora progresiva:
   sin JS o con "reducir movimiento" el contenido se ve completo y quieto. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var phone = matchMedia('(max-width: 640px)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  var root = document.documentElement;

  /* ---------- Video del hero: se carga después de la página, nunca bloquea ---------- */
  var v = document.querySelector('.hero-video');
  if (v && !reduce && !saveData) {
    var startVideo = function () {
      var base = phone ? '/assets/videos/hero-480' : '/assets/videos/hero-1280';
      [['webm', 'video/webm'], ['mp4', 'video/mp4']].forEach(function (t) {
        var s = document.createElement('source'); s.src = base + '.' + t[0]; s.type = t[1]; v.appendChild(s);
      });
      v.load();
      v.addEventListener('playing', function () { v.classList.add('on'); }, { once: true });
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } else v.pause(); });
        }).observe(v);
      }
    };
    if (document.readyState === 'complete') setTimeout(startVideo, 300);
    else addEventListener('load', function () { setTimeout(startVideo, 300); });
  }

  /* ---------- Encabezado: se esconde al bajar, vuelve al subir ---------- */
  var top = document.querySelector('.top'), lastY = 0;
  addEventListener('scroll', function () {
    var y = scrollY;
    if (top && y > 480 && y > lastY) top.classList.add('hide');
    else if (top && (y < lastY || y <= 480)) top.classList.remove('hide');
    lastY = y;
  }, { passive: true });

  if (reduce || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('gs');

  /* ---------- Scroll suave solo con mouse ---------- */
  if (fine && typeof Lenis !== 'undefined') {
    var lenis = new Lenis({ lerp: 0.09, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); if (id.length < 2) return;
        var el = document.querySelector(id); if (!el) return;
        e.preventDefault(); lenis.scrollTo(el, { offset: -8 }); history.replaceState(null, '', id);
      });
    });
  }

  /* ---------- Partir títulos en palabras (con espacios reales) ---------- */
  function split(el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var o = document.createElement('span'); o.className = 'w';
            var i = document.createElement('span'); i.textContent = part; o.appendChild(i);
            frag.appendChild(o); words.push(i);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    return words;
  }

  /* ---------- Hero: entrada orquestada + salida al bajar ---------- */
  var hero = document.querySelector('.hero');
  if (hero) {
    var h1 = hero.querySelector('h1');
    var hw = h1 ? split(h1) : [];
    var media = hero.querySelector('.hero-media');
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (media) tl.from(media.querySelectorAll('img,video'), { scale: 1.18, duration: 2.4, ease: 'power3.out' }, 0);
    tl.from(hero.querySelector('.kicker'), { y: 16, opacity: 0, duration: .9 }, .15)
      .from(hw, { yPercent: 115, duration: 1.1, stagger: .045 }, .25)
      .from(hero.querySelectorAll('.lead,.actions,.facts span'), { y: 22, opacity: 0, duration: 1, stagger: .09 }, .75);
    var cue = hero.querySelector('.cue');
    if (cue) tl.from(cue, { opacity: 0, duration: .8 }, 1.4);

    var exit = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    gsap.to(hero.querySelector('.wrap'), { yPercent: -18, opacity: .15, ease: 'none', scrollTrigger: exit });
    if (media && !phone) {
      gsap.fromTo(media, { clipPath: 'inset(0% 0% 0% 0% round 0px)' },
        { clipPath: 'inset(0% 3% 8% 3% round 28px)', ease: 'none', scrollTrigger: exit });
    }
  }

  /* ---------- Títulos de sección: palabras que suben ---------- */
  document.querySelectorAll('main h2:not(.no-split)').forEach(function (h) {
    var w = split(h);
    gsap.from(w, { yPercent: 115, duration: 1, ease: 'expo.out', stagger: .035,
      scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
  });

  /* ---------- Franja de sectores: se acelera y cambia de sentido con el scroll ---------- */
  var track = document.querySelector('.sectores .track');
  if (track) {
    var loop = gsap.to(track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    var dir = 1;
    ScrollTrigger.create({
      onUpdate: function (self) {
        var d = self.direction; if (d !== dir) dir = d;
        var boost = Math.min(Math.abs(self.getVelocity()) / 220, 6);
        gsap.to(loop, { timeScale: dir * (1 + boost), duration: .25, overwrite: true });
        gsap.to(loop, { timeScale: dir, duration: 1.2, delay: .25, overwrite: false });
      }
    });
  }

  /* ---------- Estado de cuenta: entra girando y el total cuenta hacia arriba ---------- */
  var stmt = document.querySelector('.stmt');
  if (stmt) {
    if (!phone) gsap.fromTo(stmt, { y: 90, rotate: 4 }, { y: -30, rotate: -1, ease: 'none',
      scrollTrigger: { trigger: stmt, start: 'top bottom', end: 'bottom top', scrub: .6 } });
    var num = stmt.querySelector('[data-count]');
    if (num) {
      var goal = +num.getAttribute('data-count'), o = { n: 0 };
      num.textContent = 'RD$ 0';
      ScrollTrigger.create({ trigger: stmt, start: 'top 75%', once: true, onEnter: function () {
        gsap.to(o, { n: goal, duration: 1.6, delay: 1.4, ease: 'power3.out', onUpdate: function () {
          num.textContent = 'RD$ ' + Math.round(o.n).toLocaleString('en-US');
        } });
      } });
    }
  }

  /* ---------- Pasos: la línea se dibuja y cada número se enciende ---------- */
  var steps = document.querySelector('.steps');
  if (steps) {
    var line = steps.querySelector('.steps-line i');
    var items = steps.querySelectorAll('.step');
    if (line && !phone) {
      gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: steps, start: 'top 75%', end: 'bottom 60%', scrub: .5,
          onUpdate: function (s) { items.forEach(function (it, i) { it.classList.toggle('on', s.progress >= i / (items.length - 1) - .02); }); } } });
    } else {
      items.forEach(function (it) { ScrollTrigger.create({ trigger: it, start: 'top 70%', onEnter: function () { it.classList.add('on'); }, onLeaveBack: function () { it.classList.remove('on'); } }); });
    }
  }

  /* ---------- Fotos: se destapan y se mueven más lento que la página ---------- */
  document.querySelectorAll('.clip').forEach(function (f) {
    var img = f.querySelector('img');
    gsap.fromTo(f, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut',
      scrollTrigger: { trigger: f, start: 'top 82%', once: true } });
    var soft = !!f.closest('.quien'), sc = soft ? 1.06 : 1.18, yp = soft ? 2.5 : 8;
    if (img) gsap.fromTo(img, { yPercent: -yp, scale: sc }, { yPercent: yp, scale: sc, ease: 'none',
      scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- Lista de servicios: entra en cascada ---------- */
  document.querySelectorAll('.list6').forEach(function (ul) {
    gsap.from(ul.children, { y: 30, opacity: 0, duration: .9, ease: 'expo.out', stagger: .08,
      scrollTrigger: { trigger: ul, start: 'top 82%', once: true } });
  });

  /* ---------- Frase grande: se ilumina palabra por palabra al bajar ---------- */
  document.querySelectorAll('.manif .big').forEach(function (p) {
    var w = split(p);
    gsap.fromTo(w, { opacity: .14 }, { opacity: 1, stagger: .1, ease: 'none',
      scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });

  /* ---------- Tarjetas: entran en cascada ---------- */
  document.querySelectorAll('.cards').forEach(function (c) {
    gsap.from(c.children, { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: .12,
      scrollTrigger: { trigger: c, start: 'top 85%', once: true } });
  });

  /* ---------- Solo con mouse: botones magnéticos e inclinación de tarjetas ---------- */
  if (fine) {
    document.querySelectorAll('.btn,.wa-float').forEach(function (b) {
      var xTo = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .25); yTo((e.clientY - r.top - r.height / 2) * .35);
      });
      b.addEventListener('mouseleave', function () { xTo(0); yTo(0); });
    });
    document.querySelectorAll('.card').forEach(function (c) {
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        gsap.to(c, { rotateY: px * 7, rotateX: -py * 7, transformPerspective: 900, duration: .5, ease: 'power3' });
        c.style.setProperty('--mx', (px + .5) * 100 + '%'); c.style.setProperty('--my', (py + .5) * 100 + '%');
      });
      c.addEventListener('mouseleave', function () { gsap.to(c, { rotateY: 0, rotateX: 0, duration: .8, ease: 'power3' }); });
    });
  }

  /* ---------- Barra de progreso ---------- */
  var bar = document.querySelector('.progress');
  if (bar) gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
