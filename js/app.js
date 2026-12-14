/* Generador de botones (index.html) */

const $ = (id) => document.getElementById(id);
const AZUL = '#0d2551';
const AZUL_MEDIO = '#3a6a9b';
const MAX_URL = 2000;

const AYUDA_VIA = {
  email: 'Se copian los botones con formato. Pégalos directamente en el cuerpo del correo (Outlook, Gmail…).',
  teams: 'Se copia el texto con los enlaces en una línea. Pégalo en el chat o en la publicación de Teams.',
  texto: 'Se copia un texto corto con un único enlace a una página con todos los calendarios.',
};

let ultimo = null;   // { via, html, texto }
let formCambiado = false;

/* ---------- Selectores de fecha y hora en español (flatpickr) ---------- */
const opcFecha = {
  locale: 'es', dateFormat: 'Y-m-d', altInput: true, altFormat: 'd/m/Y',
  allowInput: true, disableMobile: true,
};
const opcHora = {
  locale: 'es', enableTime: true, noCalendar: true, dateFormat: 'H:i',
  time_24hr: true, minuteIncrement: 5, allowInput: true, disableMobile: true,
};
const fp = {
  fechaInicio: flatpickr($('fechaInicio'), { ...opcFecha, onChange: alCambiarFechaInicio }),
  fechaFin: flatpickr($('fechaFin'), { ...opcFecha, onChange: () => { finManual = true; marcarCambio(); } }),
  horaInicio: flatpickr($('horaInicio'), { ...opcHora, onChange: alCambiarHoraInicio }),
  horaFin: flatpickr($('horaFin'), { ...opcHora, onChange: marcarCambio }),
};

/* ---------- Estado inicial ---------- */
(function iniciar() {
  const manana = new Date(Date.now() + 86400000);
  const ymd = manana.getFullYear() + '-' + pad(manana.getMonth() + 1) + '-' + pad(manana.getDate());
  fp.fechaInicio.setDate(ymd, false);
  fp.fechaFin.setDate(ymd, false);
  fp.horaInicio.setDate('10:00', false);
  fp.horaFin.setDate('11:00', false);
  actualizarVia();
  actualizarTodoElDia();
})();

$('via').addEventListener('change', () => { actualizarVia(); if (ultimo) generar(); });
$('todoElDia').addEventListener('change', actualizarTodoElDia);

let finManual = false;   // true si el usuario ha elegido a mano el día de fin
function marcarCambio() { formCambiado = true; }

// Al elegir el día de inicio, el de fin pasa a ser el mismo si quedaba antes
function alCambiarFechaInicio() {
  marcarCambio();
  const fi = $('fechaInicio').value;
  finManual = false;
  fp.fechaFin.setDate(fi, false);
  alCambiarHoraInicio();
}

// Al elegir la hora de inicio, la de fin se pone una hora más tarde
function alCambiarHoraInicio() {
  marcarCambio();
  const fi = $('fechaInicio').value, hi = $('horaInicio').value;
  if (!fi || !hi) return;
  const fin = new Date(new Date(fi + 'T' + hi).getTime() + 3600000);
  const ymdFin = fin.getFullYear() + '-' + pad(fin.getMonth() + 1) + '-' + pad(fin.getDate());
  if (!finManual) fp.fechaFin.setDate(ymdFin, false);
  if ($('fechaFin').value === ymdFin) fp.horaFin.setDate(pad(fin.getHours()) + ':' + pad(fin.getMinutes()), false);
}

$('form').addEventListener('input', () => { formCambiado = true; });
$('form').addEventListener('change', () => { formCambiado = true; });

$('form').addEventListener('submit', (e) => { e.preventDefault(); generar(); });
$('copiar').addEventListener('click', copiar);

function actualizarVia() {
  const via = $('via').value;
  $('ayudaVia').textContent = AYUDA_VIA[via];
  $('filaResumen').hidden = via === 'texto';
}
function actualizarTodoElDia() {
  const todo = $('todoElDia').checked;
  document.querySelectorAll('.solo-hora').forEach((el) => { el.hidden = todo; });
}

/* ---------- Leer y validar el formulario ---------- */
function leerEvento() {
  const titulo = $('titulo').value.trim();
  if (!titulo) throw new Error('Escribe el nombre del evento.');
  const fi = $('fechaInicio').value;
  if (!fi) throw new Error('Elige el día del evento.');
  const ff = $('fechaFin').value || fi;
  if (ff < fi) throw new Error('El día de fin no puede ser anterior al de inicio.');

  const ev = {
    titulo,
    descripcion: $('descripcion').value.trim(),
    lugar: $('lugar').value.trim(),
    todoElDia: $('todoElDia').checked,
  };
  if (ev.todoElDia) {
    ev.diaInicio = fi;
    ev.diaFin = ff;
  } else {
    const hi = $('horaInicio').value, hf = $('horaFin').value;
    if (!hi || !hf) throw new Error('Indica la hora de inicio y la de fin.');
    ev.inicio = new Date(fi + 'T' + hi);   // hora local del navegador
    ev.fin = new Date(ff + 'T' + hf);
    if (ev.fin <= ev.inicio) throw new Error('La hora de fin debe ser posterior a la de inicio.');
  }
  return ev;
}
function leerCalendarios() {
  const sel = [...document.querySelectorAll('#calendarios input:checked')].map((i) => i.value);
  if (!sel.length) throw new Error('Marca al menos un calendario.');
  return ORDEN_CALENDARIOS.filter((c) => sel.includes(c));
}

/* ---------- Generar ---------- */
function generar() {
  $('error').textContent = '';
  $('estado').textContent = '';
  let ev, cals;
  try {
    ev = leerEvento();
    cals = leerCalendarios();
  } catch (err) {
    $('error').textContent = err.message;
    $('copiar').disabled = true;
    return false;
  }

  const via = $('via').value;
  const resumen = $('resumen').checked;
  const enlaces = cals.map((c) => ({ clave: c, url: enlaceCalendario(c, ev) }));
  const unico = urlPaginaEvento(ev, cals);

  if (via === 'email') ultimo = { via, html: htmlEmail(ev, enlaces, unico, resumen) };
  else if (via === 'teams') ultimo = { via, html: htmlTeams(ev, enlaces, resumen) };
  else ultimo = { via, texto: textoPlano(ev, unico) };

  // Vista previa
  const vista = $('vista');
  if (ultimo.html) {
    vista.className = 'vista';
    vista.innerHTML = ultimo.html;
    $('ayudaVista').textContent = 'Así se verá al pegarlo. Puedes pulsar los botones para probarlos.';
  } else {
    vista.className = 'vista vista-texto';
    vista.textContent = ultimo.texto;
    $('ayudaVista').textContent = 'Este es el texto que se copiará.';
  }
  vista.querySelectorAll('a').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
  $('enlaceUnico').href = unico;
  $('enlaceUnico').textContent = 'abrir página con todos los calendarios';
  $('filaEnlaceUnico').hidden = false;
  // En el móvil, llevar la vista hasta la vista previa
  if (window.matchMedia('(max-width: 859px)').matches) $('zonaVista').scrollIntoView({ behavior: 'smooth' });
  $('copiar').disabled = false;
  formCambiado = false;

  const largos = [unico, ...enlaces.map((e) => e.url)].some((u) => u.length > MAX_URL);
  if (largos) {
    $('estado').textContent = '⚠️ La descripción es muy larga y algunos enlaces podrían fallar. Prueba a acortarla.';
  }
  if (via === 'texto') acortarParaTexto(ultimo, ev, unico);
  return true;
}

/* ---------- Acortar el enlace único para WhatsApp/SMS ---------- */
const cacheCortos = new Map();
function acortarParaTexto(obj, ev, unico) {
  const pintar = () => {
    if (ultimo !== obj) return;
    $('vista').textContent = obj.texto;
  };
  if (cacheCortos.has(unico)) {
    obj.texto = textoPlano(ev, cacheCortos.get(unico));
    pintar();
    return;
  }
  $('estado').textContent = 'Acortando el enlace…';
  obj.promesa = acortarURL(unico).then((corto) => {
    if (ultimo !== obj) return;
    if (corto) {
      cacheCortos.set(unico, corto);
      obj.texto = textoPlano(ev, corto);
      pintar();
      $('estado').textContent = 'Enlace acortado.';
    } else {
      $('estado').textContent = '⚠️ No se pudo acortar el enlace; se usará el enlace largo (funciona igual).';
    }
  });
}

/* ---------- Plantillas ---------- */
function esc(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Las imágenes del correo se sirven desde esta misma web (img/), no van incrustadas
function urlIcono(nombre) { return urlBase() + 'img/iconos/' + nombre + '.png'; }
const urlChimenea = () => urlBase() + 'img/chimenea.png';

function htmlEmail(ev, enlaces, unico, resumen) {
  const fuente = 'font-family:Arial,Helvetica,sans-serif;';
  const GRIS = '#5b6577', LINEA = '#e3e8f0', PILDORA = '#eef2f8';
  const icono = (src, t) => `<img src="${src}" width="${t}" height="${t}" alt="" style="width:${t}px;height:${t}px;border:0;vertical-align:middle;">`;
  const linea = (src, texto) => (
    `<tr><td style="${fuente}font-size:14px;color:${GRIS};padding:0 0 3px 0;">` +
    `${icono(esc(src), 16)}<span style="vertical-align:middle;padding-left:7px;">${esc(texto)}</span></td></tr>`
  );

  let filasResumen = '';
  if (resumen) {
    const { dia, hora } = partesFecha(ev);
    filasResumen += `<tr><td style="${fuente}font-size:17px;font-weight:bold;color:${AZUL};padding:0 0 6px 0;">${esc(ev.titulo)}</td></tr>`;
    filasResumen += linea(urlIcono('calendario'), dia);
    if (hora) filasResumen += linea(urlIcono('reloj'), hora);
    if (ev.lugar) filasResumen += linea(urlIcono('chincheta'), ev.lugar);
  }
  const estiloFrase = resumen ? `padding:12px 0 10px 0;border-top:1px solid ${LINEA};` : 'padding:2px 0 10px 0;';
  const separacion = resumen ? `<tr><td style="font-size:0;line-height:0;height:11px;">&nbsp;</td></tr>` : '';

  // Píldoras: cada una es una tabla alineada a la izquierda para que se recoloquen en el móvil
  const botones = enlaces.map(({ clave, url }) => (
    `<table role="presentation" align="left" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;margin:0 8px 8px 0;">` +
    `<tr><td bgcolor="${PILDORA}" style="background-color:${PILDORA};border-radius:999px;padding:8px 16px;">` +
    `<a href="${esc(url)}" style="${fuente}font-size:14px;font-weight:bold;color:${AZUL};text-decoration:none;display:inline-block;">` +
    `${icono(esc(urlLogo(clave)), 18)}<span style="vertical-align:middle;padding-left:8px;">${esc(CALENDARIOS[clave].corto)}</span></a>` +
    `</td></tr></table>`
  )).join('');

  // Fondo blanco forzado en la tarjeta para que se vea bien en modo oscuro
  return (
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid ${LINEA};border-radius:10px;border-collapse:separate;">` +
    `<tr><td valign="top" bgcolor="#ffffff" style="background-color:#ffffff;padding:18px 0 18px 18px;border-radius:10px 0 0 10px;">` +
    `<img src="${esc(urlChimenea())}" width="32" alt="" style="width:32px;height:auto;border:0;"></td>` +
    `<td bgcolor="#ffffff" style="background-color:#ffffff;padding:16px 20px 10px 16px;border-radius:0 10px 10px 0;">` +
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">` +
    filasResumen + separacion +
    `<tr><td style="${fuente}font-size:14px;font-weight:bold;color:${AZUL};${estiloFrase}">` +
    `${icono(esc(urlIcono('calendario-mas')), 18)}<span style="vertical-align:middle;padding-left:7px;">Añade el evento a tu calendario</span></td></tr>` +
    `<tr><td>${botones}</td></tr>` +
    `<tr><td style="${fuente}font-size:12px;color:${GRIS};padding:0 0 6px 0;">¿Usas otro calendario? <a href="${esc(unico)}" style="color:${AZUL_MEDIO};">Más opciones</a></td></tr>` +
    `</table></td></tr></table>`
  );
}

function htmlTeams(ev, enlaces, resumen) {
  let h = '';
  if (resumen) {
    const { dia, hora } = partesFecha(ev);
    h += `<p><b>${esc(ev.titulo)}</b><br>🗓️ ${esc(dia)}`;
    if (hora) h += `<br>🕙 ${esc(hora)}`;
    if (ev.lugar) h += `<br>📍 ${esc(ev.lugar)}`;
    h += '</p>';
  }
  h += '<p><b>📅 Añade el evento a tu calendario:</b><br>';
  h += enlaces.map(({ clave, url }) => `<a href="${esc(url)}">${esc(CALENDARIOS[clave].corto)}</a>`).join(' &nbsp;|&nbsp; ');
  h += '</p>';
  return h;
}

function textoPlano(ev, unico) {
  let t = `📅 *${ev.titulo}*\n🗓️ ${fechaLegible(ev)}\n`;
  if (ev.lugar) t += `📍 ${ev.lugar}\n`;
  t += `\n👉 Añádelo a tu calendario:\n${unico}`;
  return t;
}

/* ---------- Copiar ---------- */
async function copiar() {
  if (!ultimo || formCambiado) {
    if (!generar()) return;
  }
  if (ultimo.promesa) await ultimo.promesa;
  try {
    if (ultimo.html) await copiarHTML(ultimo.html);
    else await navigator.clipboard.writeText(ultimo.texto);
    $('estado').textContent = '✅ Copiado. Ya puedes pegarlo.';
  } catch (err) {
    // Plan B: copiar lo que hay en la vista previa
    if (copiarSeleccion()) $('estado').textContent = '✅ Copiado. Ya puedes pegarlo.';
    else $('estado').textContent = '❌ No se pudo copiar. Selecciona la vista previa y cópiala a mano.';
  }
}

async function copiarHTML(html) {
  if (!window.ClipboardItem || !navigator.clipboard?.write) throw new Error('sin ClipboardItem');
  await navigator.clipboard.write([
    new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }) }),
  ]);
}

function copiarSeleccion() {
  const vista = $('vista');
  const rango = document.createRange();
  rango.selectNodeContents(vista);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(rango);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  sel.removeAllRanges();
  return ok;
}
