# Botones «Añadir al calendario» · IES Virgen de la Calle

Web sencilla para generar botones de «Añade el evento a tu calendario» y pegarlos en un email, en Teams o en WhatsApp.

**Web:** https://javoxmg.github.io/boton-calendario/

## Cómo se usa

1. Rellena el nombre, el día, las horas y, si quieres, el lugar y una descripción.
2. Elige por dónde lo vas a mandar:
   - **Email:** se copian los botones con formato. Se pegan en el cuerpo del correo.
   - **Teams:** se copia una lista de enlaces con nombre.
   - **WhatsApp / Telegram / SMS:** se copia un texto corto con un único enlace a una página con todos los calendarios.
3. Marca los calendarios que quieres ofrecer.
4. Pulsa **Generar botones**, revisa la vista previa y pulsa **Copiar**.

## Calendarios

| Calendario | Cómo funciona |
|---|---|
| Google Calendar | Enlace que abre Google Calendar con el evento listo para guardar |
| Outlook / Teams | Enlace a Outlook 365 (cuentas institucionales). Teams usa este mismo calendario |
| Yahoo | Enlace a Yahoo Calendar |
| Apple | Enlace a `evento.html?...&ics=1`, que genera y descarga un archivo `.ics` |

La página del enlace único (`evento.html`) muestra siempre todos los calendarios, aunque en el generador se hayan desmarcado algunos.

## Cómo está hecho

- HTML, CSS y JavaScript sin dependencias. Se publica con GitHub Pages.
- No hay servidor ni base de datos: los datos del evento viajan dentro de los enlaces.
- Las horas se guardan en UTC, así que cada persona ve el evento en su hora local.
- El enlace único para WhatsApp/SMS se acorta con [is.gd](https://is.gd). Si is.gd no responde, se usa el enlace largo.
- Selector de fecha y hora: [flatpickr](https://flatpickr.js.org) (licencia MIT), incluido en `vendor/flatpickr/`.

## Archivos

- `index.html` + `js/app.js`: generador.
- `evento.html` + `js/evento.js`: página del enlace único y descarga del `.ics`.
- `js/cal.js`: enlaces de cada calendario y archivo `.ics`.
- `css/style.css`: estilos con los colores del logo.
- `vendor/flatpickr/`: selector de fecha y hora en español.
- `img/`: logos de los calendarios en PNG (de [gilbarbara/logos](https://github.com/gilbarbara/logos), CC0, y [vscode-icons](https://github.com/vscode-icons/vscode-icons), MIT).

Outlook.com (cuentas personales) está programado pero desactivado; se reactiva añadiendo `outlook` a `ORDEN_CALENDARIOS` en `js/cal.js` y la casilla en `index.html`.
