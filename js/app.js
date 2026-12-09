(function () {
  'use strict';

  /* ---------- Cuenta regresiva a Nochebuena ---------- */
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');

  function objetivo() {
    const ahora = new Date();
    let meta = new Date(ahora.getFullYear(), 11, 24, 0, 0, 0);
    // Si ya pasó la Navidad de este año, contar hacia la del siguiente
    if (ahora > new Date(ahora.getFullYear(), 11, 26)) {
      meta = new Date(ahora.getFullYear() + 1, 11, 24);
    }
    return meta;
  }

  function actualizarCuenta() {
    const diff = objetivo() - new Date();
    if (diff <= 0) {
      document.querySelector('.hero__subtitle').textContent = '¡Ya es Navidad! 🎄';
      ['cd-dias', 'cd-horas', 'cd-min', 'cd-seg'].forEach((id) => ($(id).textContent = '00'));
      return;
    }
    const s = Math.floor(diff / 1000);
    $('cd-dias').textContent = pad(Math.floor(s / 86400));
    $('cd-horas').textContent = pad(Math.floor((s % 86400) / 3600));
    $('cd-min').textContent = pad(Math.floor((s % 3600) / 60));
    $('cd-seg').textContent = pad(s % 60);
  }
  actualizarCuenta();
  setInterval(actualizarCuenta, 1000);

  /* ---------- Lista de regalos (localStorage) ---------- */
  const CLAVE = 'nvd-regalos';
  const form = $('regalo-form');
  const input = $('regalo-input');
  const lista = $('regalos');
  const vacio = $('regalos-vacio');

  let regalos = [];
  try { regalos = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (e) { regalos = []; }

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(regalos)); } catch (e) { /* modo privado */ }
  }

  function pintar() {
    lista.innerHTML = '';
    regalos.forEach((r, i) => {
      const li = document.createElement('li');
      if (r.hecho) li.classList.add('hecho');

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.id = 'regalo-' + i;
      check.checked = r.hecho;
      check.addEventListener('change', () => {
        r.hecho = check.checked;
        guardar();
        pintar();
      });

      const label = document.createElement('label');
      label.htmlFor = check.id;
      label.textContent = r.texto;

      const borrar = document.createElement('button');
      borrar.className = 'borrar';
      borrar.type = 'button';
      borrar.setAttribute('aria-label', 'Eliminar ' + r.texto);
      borrar.textContent = '✕';
      borrar.addEventListener('click', () => {
        regalos.splice(i, 1);
        guardar();
        pintar();
      });

      li.append(check, label, borrar);
      lista.appendChild(li);
    });
    vacio.hidden = regalos.length > 0;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const texto = input.value.trim();
    if (!texto) return;
    regalos.push({ texto, hecho: false });
    guardar();
    pintar();
    input.value = '';
  });

  pintar();

  /* ---------- Deseos ---------- */
  const deseos = [
    'Que la mesa esté llena y el corazón también.',
    'Que este año te regalen tiempo con quien más quieres.',
    'Que cada luz del árbol sea un buen recuerdo.',
    'Que el próximo año llegue con salud y muchas risas.',
    'Que nunca falte un abrazo ni una galleta de jengibre.',
    'Que encuentres la paz en las cosas sencillas.',
    'Que los buenos deseos de hoy se cumplan todo el año.'
  ];
  let ultimo = -1;
  const deseoEl = $('deseo');
  $('btn-deseo').addEventListener('click', () => {
    let n;
    do { n = Math.floor(Math.random() * deseos.length); } while (n === ultimo);
    ultimo = n;
    deseoEl.style.opacity = 0;
    setTimeout(() => {
      deseoEl.textContent = deseos[n];
      deseoEl.style.opacity = 1;
    }, 200);
  });

  /* ---------- Nieve ---------- */
  const canvas = $('nieve');
  const ctx = canvas.getContext('2d');
  let copos = [];
  let activa = true;
  let rafId = null;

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
    rafId = requestAnimationFrame(dibujar);
  }

  const btnNieve = $('btn-nieve');
  btnNieve.addEventListener('click', () => {
    activa = !activa;
    btnNieve.setAttribute('aria-pressed', String(activa));
    btnNieve.textContent = activa ? '❄️ Nieve: activada' : '❄️ Nieve: desactivada';
    if (activa) {
      dibujar();
    } else {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  });

  window.addEventListener('resize', ajustar);
  ajustar();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dibujar();
  }
})();
