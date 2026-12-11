/* Página de enlace único (evento.html) */

(function () {
  const p = new URLSearchParams(location.search);
  const ev = eventoDeParams(p);
  if (!ev) {
    document.getElementById('errorEvento').hidden = false;
    return;
  }

  document.title = ev.titulo + ' · Añadir al calendario';
  document.getElementById('evTitulo').textContent = ev.titulo;
  const { dia, hora } = partesFecha(ev);
  document.getElementById('evDia').textContent = dia;
  if (hora) {
    document.getElementById('filaHora').hidden = false;
    document.getElementById('evHora').textContent = hora;
  }
  if (ev.lugar) {
    document.getElementById('evLugar').hidden = false;
    const l = document.getElementById('evLugarTxt');
    // Si el lugar es un enlace (p. ej. reunión de Teams), lo mostramos como enlace
    if (/^https?:\/\/\S+$/.test(ev.lugar)) {
      const a = document.createElement('a');
      a.href = ev.lugar; a.textContent = ev.lugar; a.rel = 'noopener';
      l.appendChild(a);
    } else {
      l.textContent = ev.lugar;
    }
  }
  if (ev.descripcion) {
    const d = document.getElementById('evDesc');
    d.hidden = false;
    d.textContent = ev.descripcion;
  }

  // La página del enlace único muestra siempre todos los calendarios
  const cals = ORDEN_CALENDARIOS.slice();

  const cont = document.getElementById('botones');
  const nuevoBoton = (texto, onClick, href, logo) => {
    const a = document.createElement('a');
    a.className = 'btn-cal';
    if (logo) {
      const img = document.createElement('img');
      img.src = logo; img.alt = '';
      a.appendChild(img);
    } else {
      const img = document.createElement('img');
      img.src = 'img/iconos/calendario-mas.svg'; img.alt = '';
      a.appendChild(img);
    }
    a.appendChild(document.createTextNode(texto));
    if (href) { a.href = href; a.rel = 'noopener'; }
    else { a.href = '#'; a.addEventListener('click', (e) => { e.preventDefault(); onClick(); }); }
    cont.appendChild(a);
  };

  cals.forEach((c) => {
    if (c === 'apple') nuevoBoton(CALENDARIOS.apple.nombre, () => descargarICS(ev), null, urlLogo(c));
    else nuevoBoton(CALENDARIOS[c].nombre, null, enlaceCalendario(c, ev), urlLogo(c));
  });
  nuevoBoton('Otro calendario (.ics)', () => descargarICS(ev));

  document.getElementById('ficha').hidden = false;

  // Enlace directo de Apple desde el email: descarga automática del .ics
  if (p.get('ics') === '1') {
    document.getElementById('avisoICS').hidden = false;
    setTimeout(() => descargarICS(ev), 300);
  }
})();
