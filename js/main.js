/* ==========================================================
   Radio Pastor 97.3 FM — JavaScript vanilla
   1) Reproductor  2) Animación al hacer scroll  3) Lightbox
   ========================================================== */
(function () {
  'use strict';

  // Activa los estilos de animación solo si hay JavaScript
  document.documentElement.classList.add('js');

  /* ---------- 1. REPRODUCTOR COMPATIBLE CON SAFARI / iOS ---------- */
  var audio = document.getElementById('audio');
  var btnPlay = document.getElementById('btnPlay');
  var btnMute = document.getElementById('btnMute');
  var vol = document.getElementById('vol');
  var volWrap = document.getElementById('volWrap');
  var iosNote = document.getElementById('iosNote');
  var eq = document.getElementById('eq');
  var badge = document.getElementById('liveBadge');
  var status = document.getElementById('status');
  var icono = btnPlay ? btnPlay.querySelector('i') : null;

  if (audio && btnPlay && status) {
    var ua = navigator.userAgent || '';
    var platform = navigator.platform || '';
    var isIOS = /iPhone|iPad|iPod/i.test(ua) ||
      (platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isMac = /Macintosh|Mac OS X/i.test(ua) || /^Mac/i.test(platform);
    var isSafari = /Safari/i.test(ua) &&
      !/Chrome|CriOS|FxiOS|EdgiOS|OPR|DuckDuckGo/i.test(ua);
    var isApple = isIOS || isMac || isSafari;
    var isAndroid = /Android/i.test(ua);
    var userPaused = false;
    var retryTimer = null;
    var retryCount = 0;
    var maxRetries = 2;

    function setEstado(message, playing) {
      status.textContent = message;
      if (eq) eq.classList.toggle('on', !!playing);
      if (badge) badge.classList.toggle('on', !!playing);
      btnPlay.classList.toggle('is-playing', !!playing);
      document.body.classList.toggle('is-live', !!playing);
      btnPlay.setAttribute('aria-pressed', playing ? 'true' : 'false');
      btnPlay.setAttribute('aria-label', playing ? 'Pausar radio' : 'Reproducir radio en vivo');
      if (icono) icono.className = 'bi ' + (playing ? 'bi-pause-fill' : 'bi-play-fill');
    }

    function setSource() {
      if (!audio.getAttribute('src')) {
        audio.src = audio.dataset.stream || 'stream.php?station=main';
      }
    }

    function playFromUserGesture() {
      userPaused = false;
      window.clearTimeout(retryTimer);
      setSource();
      setEstado('Conectando con la emisora…', false);

      // Se invoca directamente desde el clic/toque para conservar la activación del usuario en iOS.
      var promise = audio.play();
      if (promise && typeof promise.then === 'function') {
        promise.then(function () {
          retryCount = 0;
        }).catch(function (error) {
          setEstado(
            error && error.name === 'NotAllowedError'
              ? 'Safari requiere que pulses reproducir para escuchar la radio.'
              : 'No se pudo iniciar la señal. Comprueba tu conexión e inténtalo otra vez.',
            false
          );
        });
      }
    }

    function stopPlayback() {
      userPaused = true;
      window.clearTimeout(retryTimer);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      setEstado('Radio pausada. Pulsa reproducir para volver al directo.', false);
    }

    function retryNonApple() {
      if (isApple || userPaused || retryCount >= maxRetries) return;
      window.clearTimeout(retryTimer);
      retryTimer = window.setTimeout(function () {
        if (userPaused || isApple) return;
        retryCount += 1;
        audio.removeAttribute('src');
        audio.load();
        setSource();
        var p = audio.play();
        if (p && p.catch) {
          p.catch(function () {
            setEstado('La señal no está disponible. Pulsa reproducir para reintentar.', false);
          });
        }
      }, 2500);
    }

    // En iPhone/iPad/Mac Safari no se intenta autoplay. Android sí lo intenta.
    if (isAndroid) {
      setSource();
      setEstado('Conectando con la radio…', false);
      var autoPlayPromise = audio.play();
      if (autoPlayPromise && autoPlayPromise.catch) {
        autoPlayPromise.catch(function () {
          setEstado('Pulsa reproducir para escuchar la radio.', false);
        });
      }
    } else if (isApple) {
      setEstado('Listo para reproducir. Pulsa el botón para escuchar en vivo.', false);
    } else {
      setEstado('Pulsa reproducir para escuchar en vivo.', false);
    }

    btnPlay.addEventListener('click', function () {
      if (audio.paused) playFromUserGesture();
      else stopPlayback();
    });

    audio.addEventListener('playing', function () {
      retryCount = 0;
      setEstado('Transmitiendo en vivo', true);
    });

    audio.addEventListener('play', function () {
      if (status.textContent.indexOf('Conectando') === -1) {
        setEstado('Conectando con la emisora…', false);
      }
    });

    audio.addEventListener('pause', function () {
      if (userPaused) setEstado('Radio pausada.', false);
    });

    audio.addEventListener('stalled', function () {
      setEstado(
        isApple
          ? 'La señal se está demorando. Si no vuelve, pulsa reproducir.'
          : 'Señal interrumpida. Intentando recuperar la conexión…',
        false
      );
      retryNonApple();
    });

    audio.addEventListener('error', function () {
      window.clearTimeout(retryTimer);
      setEstado('No se pudo cargar la señal. Comprueba la conexión y vuelve a intentarlo.', false);
      retryNonApple();
    });

    audio.addEventListener('waiting', function () {
      if (!userPaused) status.textContent = 'Cargando señal…';
    });

    // iOS administra el volumen del elemento multimedia desde el sistema.
    if (volWrap && vol && iosNote) {
      var volumeSupported = !isIOS;
      if (!volumeSupported) {
        volWrap.hidden = true;
        iosNote.hidden = false;
      } else {
        audio.volume = Number(vol.value) / 100;
      }
      vol.addEventListener('input', function () {
        audio.volume = Number(vol.value) / 100;
        audio.muted = audio.volume === 0;
      });
    }

    if (btnMute) {
      btnMute.addEventListener('click', function () {
        audio.muted = !audio.muted;
        var muteIcon = btnMute.querySelector('i');
        if (muteIcon) {
          muteIcon.className = 'bi ' +
            (audio.muted ? 'bi-volume-mute-fill' : 'bi-volume-up-fill');
        }
        btnMute.setAttribute('aria-label', audio.muted ? 'Activar sonido' : 'Silenciar');
      });
    }

    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'En vivo',
        artist: 'Radio Pastor 102.1 FM',
        artwork: [{
          src: 'img/apple-touch-icon.png',
          sizes: '180x180',
          type: 'image/png'
        }]
      });
      try {
        navigator.mediaSession.setActionHandler('play', playFromUserGesture);
        navigator.mediaSession.setActionHandler('pause', stopPlayback);
      } catch (e) {
        // Algunos navegadores no implementan todos los controles de Media Session.
      }
    }
  }

  /* ---------- 2. ANIMACIÓN AL HACER SCROLL (al bajar y al subir) ---------- */
  // Cada bloque aparece al entrar en pantalla y se reinicia al salir por completo,
  // así vuelve a animarse cada vez que el usuario lo recorre, bajando o subiendo.
  var items = document.querySelectorAll('.reveal');
  var reducir =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reducir) {
    var obs = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (e) {
          var el = e.target;
          if (e.isIntersecting && e.intersectionRatio >= 0.12) {
            // Retraso escalonado entre hermanos, solo al entrar
            var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
            el.style.transitionDelay = Math.min(idx, 5) * 80 + 'ms';
            el.classList.remove('out-top', 'out-bottom');
            el.classList.add('visible');
          } else if (!e.isIntersecting) {
            // Al salir se reinicia desde el lado por el que salió (arriba o abajo)
            el.style.transitionDelay = '0ms';
            el.classList.remove('visible');
            el.classList.add(
              e.boundingClientRect.top < 0 ? 'out-top' : 'out-bottom',
            );
          }
        });
      },
      { threshold: [0, 0.12], rootMargin: '0px 0px -5% 0px' },
    );
    items.forEach(function (el) {
      el.classList.add('out-bottom');
      obs.observe(el);
    });
  } else {
    items.forEach(function (el) {
      el.classList.add('visible');
    }); // sin IntersectionObserver o con movimiento reducido
  }

  /* ---------- 3. ÁLBUMES DE LA GALERÍA (visor tipo slider) ---------- */
  // Cada álbum guarda sus fotos en una lista (<ul class="album-list">). Al tocar la portada
  // se abre un visor con flechas, miniaturas, deslizar con el dedo, teclado y presentación.
  var visor = document.getElementById('visor');
  var albumes = document.querySelectorAll('.album');
  var visorOk = visor && typeof visor.showModal === 'function';

  albumes.forEach(function (album) {
    // Cantidad de fotos siempre al día, según la lista del álbum
    var total = album.querySelectorAll('.album-list li').length;
    var num = album.querySelector('.album-num');
    if (num) { num.textContent = total; }
  });

  if (visorOk && albumes.length) {
    var vTitulo = document.getElementById('visorTitulo');
    var vSub = document.getElementById('visorSub');
    var vCount = document.getElementById('visorCount');
    var vImg = document.getElementById('visorImg');
    var vCap = document.getElementById('visorCap');
    var vThumbs = document.getElementById('visorThumbs');
    var vStage = document.getElementById('visorStage');
    var vPlay = document.getElementById('visorPlay');
    var fotos = [];
    var actual = 0;
    var pedido = 0;
    var timer = null;
    var ultimoBoton = null;

    document.documentElement.classList.add('has-visor'); // oculta las listas y deja solo las portadas

    function leerAlbum(album) {
      return Array.prototype.map.call(album.querySelectorAll('.album-list a'), function (a) {
        var im = a.querySelector('img');
        return {
          full: a.getAttribute('href'),
          thumb: im.getAttribute('src'),
          alt: im.getAttribute('alt') || '',
          cap: a.getAttribute('data-caption') || ''
        };
      });
    }

    // Muestra la foto i. "dir" (1 o -1) decide desde qué lado entra y hacia cuál sale.
    function ir(i, dir, primera) {
      var n = fotos.length;
      i = ((i % n) + n) % n;
      dir = dir || 1;
      actual = i;
      var id = ++pedido;
      var f = fotos[i];
      var salida = null;
      if (!reducir && !primera && vImg.getAttribute('src')) {
        salida = vImg.animate(
          [{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(' + -dir * 40 + 'px)' }],
          { duration: 170, easing: 'ease-in', fill: 'forwards' }
        );
      }
      var nueva = new Image();
      nueva.src = f.full;
      var lista = nueva.decode
        ? nueva.decode().catch(function () {})
        : new Promise(function (ok) { nueva.onload = nueva.onerror = ok; });
      var espera = salida ? salida.finished.catch(function () {}) : Promise.resolve();

      Promise.all([espera, lista]).then(function () {
        if (id !== pedido) { return; } // se pidió otra foto mientras tanto
        if (vImg.getAnimations) {
          vImg.getAnimations().forEach(function (a) { a.cancel(); });
        }
        vImg.src = f.full;
        vImg.alt = f.alt;
        vCap.textContent = f.cap;
        if (!reducir) {
          vImg.animate(
            [{ opacity: 0, transform: 'translateX(' + dir * 40 + 'px) scale(.98)' }, { opacity: 1, transform: 'none' }],
            { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' }
          );
          vCap.animate(
            [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
            { duration: 400, delay: 120, easing: 'ease-out', fill: 'backwards' }
          );
        }
        vCount.textContent = (i + 1) + ' / ' + n;
        Array.prototype.forEach.call(vThumbs.children, function (b, k) {
          var on = k === i;
          b.classList.toggle('activa', on);
          if (on) { b.setAttribute('aria-current', 'true'); } else { b.removeAttribute('aria-current'); }
        });
        var t = vThumbs.children[i];
        if (t) {
          vThumbs.scrollTo({ left: t.offsetLeft - (vThumbs.clientWidth - t.offsetWidth) / 2, behavior: reducir ? 'auto' : 'smooth' });
        }
        // Precarga la anterior y la siguiente para que el cambio sea inmediato
        [1, -1].forEach(function (d) { new Image().src = fotos[(i + d + n) % n].full; });
      });
    }

    // Presentación automática (pausa sola al cerrar o al elegir otra foto a mano)
    function presentacion(on) {
      window.clearInterval(timer);
      timer = null;
      if (on) { timer = window.setInterval(function () { ir(actual + 1, 1); }, 3800); }
      vPlay.querySelector('i').className = 'bi ' + (on ? 'bi-pause-fill' : 'bi-play-fill');
      vPlay.setAttribute('aria-label', on ? 'Pausar presentación' : 'Iniciar presentación');
      vPlay.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    function manual(i, dir) {
      ir(i, dir);
      if (timer) { presentacion(true); } // reinicia la cuenta
    }

    function abrir(album, boton) {
      fotos = leerAlbum(album);
      if (!fotos.length) { return; }
      ultimoBoton = boton;
      vTitulo.textContent = album.getAttribute('data-titulo') || '';
      vSub.textContent = album.getAttribute('data-sub') || '';
      vThumbs.textContent = '';
      fotos.forEach(function (f, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'visor-thumb';
        b.style.setProperty('--i', i);
        b.setAttribute('aria-label', 'Ver foto ' + (i + 1) + ' de ' + fotos.length);
        var im = document.createElement('img');
        im.src = f.thumb;
        im.alt = '';
        im.decoding = 'async';
        b.appendChild(im);
        b.addEventListener('click', function () { manual(i, i > actual ? 1 : -1); });
        vThumbs.appendChild(b);
      });
      vImg.removeAttribute('src');
      vThumbs.scrollLeft = 0;
      if (!visor.open) { visor.showModal(); }
      document.body.classList.add('visor-open');
      ir(0, 1, true);
    }

    albumes.forEach(function (album) {
      var boton = album.querySelector('.album-open');
      if (boton) { boton.addEventListener('click', function () { abrir(album, boton); }); }
    });

    document.getElementById('visorPrev').addEventListener('click', function () { manual(actual - 1, -1); });
    document.getElementById('visorNext').addEventListener('click', function () { manual(actual + 1, 1); });
    document.getElementById('visorClose').addEventListener('click', function () { visor.close(); });
    vPlay.addEventListener('click', function () { presentacion(!timer); });

    // Teclado: flechas, inicio y fin (Esc cierra por defecto en <dialog>)
    visor.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); manual(actual + 1, 1); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); manual(actual - 1, -1); }
      else if (ev.key === 'Home') { ev.preventDefault(); manual(0, -1); }
      else if (ev.key === 'End') { ev.preventDefault(); manual(fotos.length - 1, 1); }
    });

    // Deslizar con el dedo o arrastrar con el ratón
    var x0 = null;
    vStage.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest('.visor-nav')) { return; }
      x0 = ev.clientX;
    });
    vStage.addEventListener('pointerup', function (ev) {
      if (x0 === null) { return; }
      var dx = ev.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50) { manual(actual + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
    });
    vStage.addEventListener('pointercancel', function () { x0 = null; });

    // Al cerrar: detiene la presentación y devuelve el foco a la portada
    visor.addEventListener('close', function () {
      presentacion(false);
      pedido++;
      document.body.classList.remove('visor-open');
      vImg.removeAttribute('src');
      if (ultimoBoton) { ultimoBoton.focus(); }
    });
  }


  /* ---------- 3b. Cierra el menú móvil al elegir una opción ---------- */
  var menu = document.getElementById('menu');
  document.querySelectorAll('#menu a').forEach(function (a) {
    a.addEventListener('click', function () {
      if (menu.classList.contains('show')) {
        bootstrap.Collapse.getOrCreateInstance(menu).hide();
      }
    });
  });

  /* ---------- 3c. Menú activo según la sección visible ---------- */
  // La sección activa es la última cuya parte superior ya pasó una línea imaginaria
  // ubicada al 35 % de la altura de la pantalla (funciona con secciones cortas y largas).
  var enlaces = Array.prototype.slice.call(
    document.querySelectorAll('#menu .nav-link[href^="#"]'),
  );
  var secciones = enlaces.map(function (a) {
    return document.querySelector(a.getAttribute('href'));
  });
  var pendiente = false;

  function actualizarMenu() {
    pendiente = false;
    var linea = window.innerHeight * 0.35;
    var actual = -1;
    secciones.forEach(function (s, i) {
      if (s && s.getBoundingClientRect().top <= linea) {
        actual = i;
      }
    });
    // Al llegar al final de la página, queda marcada la última sección
    if (
      window.innerHeight + window.pageYOffset >=
      document.documentElement.scrollHeight - 4
    ) {
      actual = secciones.length - 1;
    }
    enlaces.forEach(function (a, i) {
      var activo = i === actual;
      a.classList.toggle('active', activo);
      if (activo) {
        a.setAttribute('aria-current', 'location');
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }
  function pedirActualizacion() {
    if (!pendiente) {
      pendiente = true;
      window.requestAnimationFrame(actualizarMenu);
    }
  }
  window.addEventListener('scroll', pedirActualizacion, { passive: true });
  window.addEventListener('resize', pedirActualizacion);
  window.addEventListener('load', actualizarMenu);
  actualizarMenu();

  /* ---------- 4. Año del pie de página ---------- */
  document.getElementById('anio').textContent = new Date().getFullYear();
})();
