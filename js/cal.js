/* Lógica común: enlaces de calendario, archivo .ics y parámetros de URL.
   Las horas se guardan en UTC para que cada persona vea el evento en su hora local. */

const CALENDARIOS = {
  google:    { nombre: 'Google Calendar',              corto: 'Google' },
  apple:     { nombre: 'Apple (iPhone, iPad, Mac)',     corto: 'Apple' },
  office365: { nombre: 'Outlook / Teams',                corto: 'Outlook / Teams' },
  // Outlook.com (cuentas personales) está desactivado: se puede volver a añadir aquí y en ORDEN_CALENDARIOS
  outlook:   { nombre: 'Outlook.com (cuenta personal)', corto: 'Outlook.com' },
  yahoo:     { nombre: 'Yahoo Calendar',                corto: 'Yahoo' },
};
const ORDEN_CALENDARIOS = ['google', 'apple', 'office365', 'yahoo'];

// Logo de cada calendario (PNG en img/, para que se vea también en el correo)
function urlLogo(clave) { return urlBase() + 'img/' + clave + '.png'; }

// URL pública por defecto (se usa si la web se abre como archivo local)
const URL_PUBLICA = 'https://javoxmg.github.io/boton-calendario/';

const pad = (n) => String(n).padStart(2, '0');

function fmtUTC(d) {            // 20261215T090000Z
  return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) +
    'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
}
function isoUTC(d) {            // 2026-12-15T09:00:00Z
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}
function ymdCompacto(ymd) { return ymd.replace(/-/g, ''); }        // 2026-12-15 -> 20261215
function ymdGuiones(c) { return c.slice(0, 4) + '-' + c.slice(4, 6) + '-' + c.slice(6, 8); }
function sumarDias(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  const f = new Date(Date.UTC(y, m - 1, d + n));
  return f.getUTCFullYear() + '-' + pad(f.getUTCMonth() + 1) + '-' + pad(f.getUTCDate());
}
function parseUTC(s) {          // 20261215T090000Z -> Date
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(s);
  if (!m) return null;
  return new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
}

/* Evento:
   { titulo, descripcion, lugar, todoElDia,
     inicio: Date, fin: Date                 (si no es todo el día)
     diaInicio: 'AAAA-MM-DD', diaFin: 'AAAA-MM-DD' (inclusivo, si es todo el día) } */

function urlGoogle(ev) {
  const fechas = ev.todoElDia
    ? ymdCompacto(ev.diaInicio) + '/' + ymdCompacto(sumarDias(ev.diaFin, 1))
    : fmtUTC(ev.inicio) + '/' + fmtUTC(ev.fin);
  const p = new URLSearchParams({ action: 'TEMPLATE', text: ev.titulo, dates: fechas });
  if (ev.descripcion) p.set('details', ev.descripcion);
  if (ev.lugar) p.set('location', ev.lugar);
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}

function urlOutlook(ev, dominio) {
  const p = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: ev.titulo,
  });
  if (ev.todoElDia) {
    p.set('startdt', ev.diaInicio);
    p.set('enddt', sumarDias(ev.diaFin, 1));
    p.set('allday', 'true');
  } else {
    p.set('startdt', isoUTC(ev.inicio));
    p.set('enddt', isoUTC(ev.fin));
    p.set('allday', 'false');
  }
  if (ev.descripcion) p.set('body', ev.descripcion);
  if (ev.lugar) p.set('location', ev.lugar);
  return 'https://' + dominio + '/calendar/0/action/compose?' + p.toString();
}

function urlYahoo(ev) {
  const p = new URLSearchParams({ v: '60', title: ev.titulo });
  if (ev.todoElDia) {
    p.set('st', ymdCompacto(ev.diaInicio));
    p.set('et', ymdCompacto(ev.diaFin));
    p.set('dur', 'allday');
  } else {
    p.set('st', fmtUTC(ev.inicio));
    p.set('et', fmtUTC(ev.fin));
  }
  if (ev.descripcion) p.set('desc', ev.descripcion);
  if (ev.lugar) p.set('in_loc', ev.lugar);
  return 'https://calendar.yahoo.com/?' + p.toString();
}

/* ---------- Archivo .ics (Apple, Outlook de escritorio, Thunderbird...) ---------- */

function escaparICS(t) {
  return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}
function plegarLinea(linea) {   // líneas de máx. 75 octetos (RFC 5545)
  const enc = new TextEncoder();
  if (enc.encode(linea).length <= 75) return linea;
  const partes = [];
  let actual = '';
  for (const ch of linea) {
    const limite = partes.length === 0 ? 75 : 74;
    if (enc.encode(actual + ch).length > limite) { partes.push(actual); actual = ''; }
    actual += ch;
  }
  partes.push(actual);
  return partes.join('\r\n ');
}
function textoICS(ev) {
  const uid = Date.now().toString(36) + Math.random().toString(36).slice(2) + '@boton-calendario';
  const l = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//IES Virgen de la Calle//Boton calendario//ES',
    'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    'UID:' + uid, 'DTSTAMP:' + fmtUTC(new Date()),
  ];
  if (ev.todoElDia) {
    l.push('DTSTART;VALUE=DATE:' + ymdCompacto(ev.diaInicio));
    l.push('DTEND;VALUE=DATE:' + ymdCompacto(sumarDias(ev.diaFin, 1)));
  } else {
    l.push('DTSTART:' + fmtUTC(ev.inicio));
    l.push('DTEND:' + fmtUTC(ev.fin));
  }
  l.push('SUMMARY:' + escaparICS(ev.titulo));
  if (ev.descripcion) l.push('DESCRIPTION:' + escaparICS(ev.descripcion));
  if (ev.lugar) l.push('LOCATION:' + escaparICS(ev.lugar));
  l.push('END:VEVENT', 'END:VCALENDAR');
  return l.map(plegarLinea).join('\r\n') + '\r\n';
}
function descargarICS(ev) {
  const blob = new Blob([textoICS(ev)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (ev.titulo.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'evento') + '.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/* ---------- Página de enlace único (evento.html) ---------- */

function urlBase() {
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    return new URL('./', location.href).href;
  }
  return URL_PUBLICA;
}

function paramsDeEvento(ev, cals) {
  const p = new URLSearchParams({ t: ev.titulo });
  if (ev.todoElDia) {
    p.set('s', ymdCompacto(ev.diaInicio));
    p.set('e', ymdCompacto(ev.diaFin));
  } else {
    p.set('s', fmtUTC(ev.inicio));
    p.set('e', fmtUTC(ev.fin));
  }
  if (ev.lugar) p.set('l', ev.lugar);
  if (ev.descripcion) p.set('d', ev.descripcion);
  if (cals && cals.length) p.set('c', cals.join(','));
  return p;
}
function urlPaginaEvento(ev) {
  return urlBase() + 'evento.html?' + paramsDeEvento(ev, null).toString();
}

/* Acortar un enlace con is.gd (JSONP, sin servidor propio). Si falla, devuelve null. */
function acortarURL(url) {
  return new Promise((resolve) => {
    const cb = '__isgd' + Date.now() + Math.floor(Math.random() * 1000);
    const s = document.createElement('script');
    const fin = (valor) => {
      clearTimeout(t);
      delete window[cb];
      s.remove();
      resolve(valor);
    };
    const t = setTimeout(() => fin(null), 6000);
    window[cb] = (datos) => fin(datos && datos.shorturl ? datos.shorturl : null);
    s.onerror = () => fin(null);
    s.src = 'https://is.gd/create.php?format=json&callback=' + cb + '&url=' + encodeURIComponent(url);
    document.head.appendChild(s);
  });
}
function urlDescargaICS(ev) {
  const p = paramsDeEvento(ev, null);
  p.set('ics', '1');
  return urlBase() + 'evento.html?' + p.toString();
}

function eventoDeParams(p) {
  const titulo = p.get('t');
  const s = p.get('s') || '', e = p.get('e') || '';
  if (!titulo || !s) return null;
  const ev = { titulo, descripcion: p.get('d') || '', lugar: p.get('l') || '' };
  if (/^\d{8}$/.test(s)) {
    ev.todoElDia = true;
    ev.diaInicio = ymdGuiones(s);
    ev.diaFin = /^\d{8}$/.test(e) ? ymdGuiones(e) : ev.diaInicio;
  } else {
    ev.todoElDia = false;
    ev.inicio = parseUTC(s);
    ev.fin = parseUTC(e) || (ev.inicio && new Date(ev.inicio.getTime() + 3600000));
    if (!ev.inicio) return null;
  }
  return ev;
}

/* Enlace de cada calendario */
function enlaceCalendario(clave, ev) {
  switch (clave) {
    case 'google': return urlGoogle(ev);
    case 'outlook': return urlOutlook(ev, 'outlook.live.com');
    case 'office365': return urlOutlook(ev, 'outlook.office.com');
    case 'yahoo': return urlYahoo(ev);
    case 'apple': return urlDescargaICS(ev);
  }
  return '';
}

/* ---------- Texto de fecha legible en español ---------- */

function capitalizar(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function fechaLegible(ev) {
  const fDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fDiaUTC = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const fHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
  if (ev.todoElDia) {
    const d1 = new Date(ev.diaInicio + 'T00:00:00Z');
    const d2 = new Date(ev.diaFin + 'T00:00:00Z');
    if (ev.diaInicio === ev.diaFin) return capitalizar(fDiaUTC.format(d1)) + ' (todo el día)';
    return 'Del ' + fDiaUTC.format(d1) + ' al ' + fDiaUTC.format(d2) + ' (todo el día)';
  }
  const mismoDia = fDia.format(ev.inicio) === fDia.format(ev.fin);
  if (mismoDia) {
    return capitalizar(fDia.format(ev.inicio)) + ', de ' + fHora.format(ev.inicio) + ' a ' + fHora.format(ev.fin);
  }
  return 'Del ' + fDia.format(ev.inicio) + ', ' + fHora.format(ev.inicio) +
    ', al ' + fDia.format(ev.fin) + ', ' + fHora.format(ev.fin);
}

/* Fecha y hora por separado, para mostrarlas en dos líneas */
function partesFecha(ev) {
  const fDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fDiaUTC = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const fHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
  if (ev.todoElDia) {
    if (ev.diaInicio === ev.diaFin) {
      return { dia: capitalizar(fDiaUTC.format(new Date(ev.diaInicio + 'T00:00:00Z'))), hora: 'Todo el día' };
    }
    return { dia: fechaLegible(ev), hora: null };
  }
  if (fDia.format(ev.inicio) === fDia.format(ev.fin)) {
    return { dia: capitalizar(fDia.format(ev.inicio)), hora: fHora.format(ev.inicio) + ' – ' + fHora.format(ev.fin) };
  }
  return { dia: fechaLegible(ev), hora: null };
}
