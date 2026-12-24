(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  /* ---------- Fotos: se deslizan dentro del marco ---------- */
  // Va antes del regalo para que la copia del fondo ya tenga los puntos
  const carrusel = $('carrusel');
  const fotos = [...carrusel.querySelectorAll('img')];
  const puntos = fotos.map(() => $('puntos').appendChild(document.createElement('span')));
  let fotoActual = -1;

  function pintarFoto() {
    const n = Math.round(carrusel.scrollLeft / carrusel.clientWidth) || 0;
    if (n === fotoActual) return;
    fotoActual = n;
    puntos.forEach((p, i) => p.classList.toggle('actual', i === n));
  }
  carrusel.addEventListener('scroll', pintarFoto, { passive: true });
  pintarFoto();

  // En el celular el dedo ya desliza solo; esto permite arrastrar con el ratón
  let arrastre = null;
  let soltar = 0;
  carrusel.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    clearTimeout(soltar);
    arrastre = { x: e.clientX, inicio: carrusel.scrollLeft, foto: fotoActual };
    carrusel.setPointerCapture(e.pointerId);
    carrusel.classList.add('arrastrando');
  });
  carrusel.addEventListener('pointermove', (e) => {
    if (arrastre) carrusel.scrollLeft = arrastre.inicio - (e.clientX - arrastre.x);
  });
  function terminarArrastre(e) {
    if (!arrastre) return;
    const movido = arrastre.x - e.clientX;
    const paso = Math.abs(movido) > 40 ? Math.sign(movido) : 0;
    const destino = Math.max(0, Math.min(fotos.length - 1, arrastre.foto + paso));
    arrastre = null;
    carrusel.scrollTo({ left: destino * carrusel.clientWidth, behavior: 'smooth' });
    soltar = setTimeout(() => carrusel.classList.remove('arrastrando'), 600);
  }
  carrusel.addEventListener('pointerup', terminarArrastre);
  carrusel.addEventListener('pointercancel', terminarArrastre);

  /* ---------- Sobre con la tarjeta ---------- */
  const correo = $('correo');
  const hueco = $('hueco');
  const tarjeta = $('tarjeta');
  const botonSobre = $('abrir-sobre');
  const altoTarjeta = () => tarjeta.offsetHeight + 6;
  let saleTarjeta = 0;

  botonSobre.addEventListener('click', () => {
    const abrir = !correo.classList.contains('abierto');
    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clearTimeout(saleTarjeta);
    correo.classList.toggle('abierto', abrir);
    hueco.inert = !abrir;
    botonSobre.setAttribute('aria-expanded', String(abrir));
    botonSobre.setAttribute('aria-label', abrir ? 'Cerrar el sobre' : 'Abrir el sobre');
    if (!abrir) {
      hueco.style.height = '';
      correo.style.minHeight = '';
      return;
    }
    // Primero se levanta la solapa y luego sale la tarjeta
    saleTarjeta = setTimeout(() => {
      // Reserva el espacio final desde ya, para poder bajar la página mientras sale
      correo.style.minHeight = correo.offsetHeight - hueco.offsetHeight + altoTarjeta() + 'px';
      hueco.style.height = altoTarjeta() + 'px';
      correo.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: 'start' });
    }, sinMovimiento ? 0 : 500);
  });
  // Si cambia el ancho (por ejemplo, al girar el teléfono), se ajusta el alto
  window.addEventListener('resize', () => {
    if (!hueco.style.height) return;
    correo.style.minHeight = '';
    hueco.style.height = altoTarjeta() + 'px';
  });

  /* ---------- Regalo: abrir y entrar en la caja ---------- */
  const escena = $('escena');
  const camara = $('camara');
  const vista = camara.parentElement;
  const suelo = $('suelo');

  // El fondo de la caja muestra una copia de la sección 2. Al final del recorrido
  // mide exactamente lo mismo que la pantalla y se cambia por la sección real.
  const copia = $('interior').cloneNode(true);
  [copia, ...copia.querySelectorAll('[id]')].forEach((el) => el.removeAttribute('id'));
  copia.querySelectorAll('[tabindex]').forEach((el) => el.removeAttribute('tabindex'));
  copia.inert = true;
  suelo.appendChild(copia);

  function medir() {
    const ancho = window.innerWidth;
    const alto = window.innerHeight;
    const caja = suelo.parentElement.offsetWidth;
    if (!caja) return; // la caja ya se quitó
    escena.style.setProperty('--pantalla-x', ancho + 'px');
    escena.style.setProperty('--pantalla-y', alto + 'px');
    escena.style.setProperty('--k', caja / Math.max(ancho, alto));
  }
  medir();
  window.addEventListener('resize', medir);

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function mostrarInterior() {
    document.body.classList.add('dentro-del-regalo');
    escena.hidden = true;
    $('titulo-interior').focus({ preventScroll: true });
  }

  // Este toque también inicia la música (ver "Música de fondo")
  escena.addEventListener('click', () => {
    if (!document.body.classList.contains('cerrada')) return;
    const flotando = getComputedStyle(vista).transform;
    document.body.classList.replace('cerrada', 'abierta');
    // Quien pidió menos movimiento en su equipo pasa directo a la sección
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mostrarInterior();
      return;
    }
    // Deja de flotar con suavidad, para que la cámara llegue bien alineada
    vista.animate([{ transform: flotando }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
    camara.addEventListener('animationend', (e) => {
      if (e.animationName === 'entrar') mostrarInterior();
    });
  });

  /* ---------- Música de fondo ---------- */
  // Se intenta reproducir al entrar. Casi todos los navegadores lo bloquean
  // hasta que la persona toca la página; en ese caso arranca con el primer toque.
  const musica = $('musica');
  musica.volume = 0.6;

  function reproducir() {
    if (musica.paused && !document.hidden) musica.play().catch(() => { /* bloqueada: se reintenta en el próximo toque */ });
  }
  // Si el teléfono la pausa (por ejemplo, por una llamada), vuelve con el siguiente toque
  ['click', 'touchend', 'keydown'].forEach((tipo) => document.addEventListener(tipo, reproducir));
  reproducir();

  // Al cerrar la página, cambiar de app o bloquear el teléfono, la música se
  // detiene; al volver, continúa donde iba.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) musica.pause();
    else reproducir();
  });
  window.addEventListener('pagehide', () => musica.pause());
  window.addEventListener('pageshow', reproducir);

  /* ---------- Nieve ---------- */
  const canvas = $('nieve');
  const ctx = canvas.getContext('2d');
  let copos = [];

  function ajustar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cantidad = Math.round(Math.min(window.innerWidth, 900) / 6);
    copos = Array.from({ length: cantidad }, () => nuevoCopo(true));
  }

  function nuevoCopo(inicio) {
    return {
      x: Math.random() * window.innerWidth,
      y: inicio ? Math.random() * window.innerHeight : -10,
      r: Math.random() * 2.5 + 1,
      v: Math.random() * 0.8 + 0.4,
      d: Math.random() * Math.PI * 2
    };
  }

  function dibujar() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    for (const c of copos) {
      c.d += 0.01;
      c.y += c.v;
      c.x += Math.sin(c.d) * 0.4;
      if (c.y > window.innerHeight + 10) Object.assign(c, nuevoCopo(false));
      ctx.moveTo(c.x, c.y);
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    }
    ctx.fill();
    requestAnimationFrame(dibujar);
  }

  window.addEventListener('resize', ajustar);
  ajustar();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dibujar();
  }
})();
