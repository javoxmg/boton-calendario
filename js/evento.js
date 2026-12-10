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
  document.getElementById('evFecha').textContent = '🗓️ ' + fechaLegible(ev);
  if (ev.lugar) {
    const l = document.getElementById('evLugar');
    l.hidden = false;
    // Si el lugar es un enlace (p. ej. reunión de Teams), lo mostramos como enlace
    if (/^https?:\/\/\S+$/.test(ev.lugar)) {
      l.textContent = '📍 ';
      const a = document.createElement('a');
      a.href = ev.lugar; a.textContent = ev.lugar; a.rel = 'noopener';
      l.appendChild(a);
    } else {
      l.textContent = '📍 ' + ev.lugar;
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
      const ico = document.createElement('span');
      ico.className = 'ico'; ico.textContent = '📅';
      a.appendChild(ico);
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
