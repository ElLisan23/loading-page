/* PRECV landing: HU-001, 002, 003, 008, 013 a 017, 024, 025, 029 y 049 a 066.
   Página estática (GitHub Pages): no hay servidor. Los datos viven en el navegador (localStorage)
   y la sesión en sessionStorage. Es una DEMO: en la app real esto lo hace un backend. */
(function () {
    'use strict';

    const $ = (s, r) => (r || document).querySelector(s);
    const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
    const K = 'precv-usuarios', S = 'precv-sesion';

    const store = {
        get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
        set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
    };
    const sesion = () => { try { return sessionStorage.getItem(S); } catch (e) { return null; } };
    function el(tag, props, ...hijos) {
        const n = document.createElement(tag);
        Object.assign(n, props || {});
        hijos.forEach(h => n.append(h));
        return n;
    }
    const hora = () => new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

    /* ---------- Menú hamburguesa ---------- */
    const toggle = $('.nav-toggle'), menu = $('#menu-principal');
    function cerrarMenu() {
        menu.classList.remove('abierto');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Abrir menú');
    }
    toggle.addEventListener('click', function () {
        const abierto = menu.classList.toggle('abierto');
        toggle.setAttribute('aria-expanded', String(abierto));
        toggle.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    });
    menu.addEventListener('click', e => { if (e.target.closest('a')) cerrarMenu(); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('abierto')) { cerrarMenu(); toggle.focus(); }
    });

    /* ---------- Pestañas Registrarse / Iniciar sesión ---------- */
    const tabs = {
        registro: { boton: $('#btn-registro'), panel: $('#form-registro') },
        login: { boton: $('#btn-login'), panel: $('#form-login') }
    };
    function mostrarTab(nombre, darFoco) {
        Object.keys(tabs).forEach(function (c) {
            const activa = c === nombre;
            tabs[c].boton.setAttribute('aria-selected', String(activa));
            tabs[c].boton.tabIndex = activa ? 0 : -1;
            tabs[c].panel.hidden = !activa;
        });
        document.getElementById('form-recuperar').hidden = true;
        if (darFoco) tabs[nombre].boton.focus();
    }
    Object.keys(tabs).forEach(function (c) {
        tabs[c].boton.addEventListener('click', () => mostrarTab(c));
        tabs[c].boton.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') mostrarTab(c === 'registro' ? 'login' : 'registro', true);
        });
    });
    $$('[data-abrir]').forEach(a => a.addEventListener('click', () => mostrarTab(a.dataset.abrir)));
    mostrarTab(location.hash === '#login' ? 'login' : 'registro');

    /* ---------- Mostrar / ocultar contraseña ---------- */
    $$('[data-toggle-pass]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const input = document.getElementById(btn.dataset.togglePass);
            const oculto = input.type === 'password';
            input.type = oculto ? 'text' : 'password';
            btn.textContent = oculto ? 'Ocultar' : 'Mostrar';
            btn.setAttribute('aria-label', oculto ? 'Ocultar contraseña' : 'Mostrar contraseña');
        });
    });

    /* ---------- Validación (HU-013 CA01-CA03, HU-001 escenario 2) ---------- */
    const reglas = {
        nombre: v => v.trim().length >= 3 ? '' : 'Ingresa tu nombre completo.',
        correo: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Ingresa un correo válido, por ejemplo nombre@correo.com.',
        password: v => (v.length >= 8 && /[A-ZÁÉÍÓÚÑ]/.test(v) && /\d/.test(v)) ? '' : 'Mínimo 8 caracteres, con una mayúscula y un número.',
        requerido: v => v ? '' : 'Ingresa tu contraseña.',
        etapa: v => v ? '' : 'Selecciona tu etapa.',
        texto: (v, i) => v.trim() ? '' : 'Completa la sección de ' + i.dataset.nombre + '.',
        mensaje: v => v.trim().length >= 10 ? '' : 'El mensaje debe tener al menos 10 caracteres.',
        acepto: v => v ? '' : 'Debes aceptar la política de privacidad y los términos para registrarte.'
    };
    function validarCampo(input) {
        const mensaje = reglas[input.dataset.validar](input.type === 'checkbox' ? (input.checked ? '1' : '') : input.value, input);
        const error = document.getElementById(input.id + '-error');
        error.textContent = mensaje;
        error.hidden = !mensaje;
        input.setAttribute('aria-invalid', mensaje ? 'true' : 'false');
        return !mensaje;
    }
    $$('[data-validar]').forEach(function (input) {
        input.addEventListener('blur', () => { if (input.value !== '' || input.getAttribute('aria-invalid')) validarCampo(input); });
        input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true') validarCampo(input); });
        input.addEventListener('change', () => { if (input.tagName === 'SELECT' || input.type === 'checkbox') validarCampo(input); });
    });
    function mostrarEstado(form, texto, esError) {
        const estado = $('.precv-status', form);
        estado.textContent = texto;
        estado.classList.toggle('es-error', !!esError);
        estado.hidden = false;
    }

    /* ---------- Cuentas (HU-013, HU-014, HU-029 CA03) ---------- */
    // Las contraseñas NO se guardan: solo un hash SHA-256 con sal. En producción se hace en el servidor (bcrypt/argon2).
    async function hash(pass, sal) {
        const txt = sal + pass;
        if (window.crypto && crypto.subtle) {
            const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
            return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
        }
        return 'b64:' + btoa(unescape(encodeURIComponent(txt)));
    }
    const salAleatoria = () => Array.from(crypto.getRandomValues(new Uint8Array(8))).map(x => x.toString(16).padStart(2, '0')).join('');
    const usuarios = () => store.get(K, {});
    const getU = () => usuarios()[sesion()];
    const nuevoPerfil = n => ({ nombre: n, cv: { experiencia: '', educacion: '', habilidades: '' }, links: [], versiones: [], plan: null });
    function editar(fn) {
        const a = usuarios(), u = a[sesion()];
        if (!u) return;
        fn(u, u.perfiles[u.activo]);
        a[sesion()] = u;
        store.set(K, a);
    }

    function abrirSesion(correo, mensaje) {
        try { sessionStorage.setItem(S, correo); } catch (e) { /* sin sesión persistente */ }
        pintarSesion();
        $('#cv-estado').textContent = mensaje;
        const t = $('#cv-titulo');
        t.scrollIntoView();
        t.focus({ preventScroll: true });
    }
    function cerrarSesion() {
        try { sessionStorage.removeItem(S); } catch (e) { /* nada */ }
        pintarSesion();
        mostrarTab('login');
        $('#acceso').scrollIntoView();   // HU-014 CA03: vuelve a la pantalla de login
    }
    $('#btn-logout').addEventListener('click', cerrarSesion);

    function pintarSesion() {
        const u = sesion() && getU();
        $('#auth-formularios').hidden = !!u;
        $('#panel-cuenta').hidden = !u;
        $('#btn-logout').hidden = !u;
        $('#nav-usuario').hidden = !u;
        $$('.nav-auth').forEach(a => { a.hidden = !!u; });
        $$('.nav-sesion').forEach(a => { a.hidden = !u; });
        $('#cv-bloqueado').hidden = !!u;
        $('#cv-espacio').hidden = !u;
        if (!u) return;
        $('#nav-usuario').textContent = 'Hola, ' + u.nombre.split(' ')[0];
        $('#cuenta-nombre').value = u.nombre;
        $('#cuenta-etapa').value = u.etapa;
        $('#cuenta-area').value = u.area || '';
        pintarPerfiles();
        pintarPerfil();
    }

    $$('.precv-auth-form').forEach(function (form) {
        const campos = $$('[data-validar]', form);
        form.addEventListener('submit', async function (e) {
            e.preventDefault();
            $('.precv-status', form).hidden = true;
            let primerError = null;
            campos.forEach(i => { if (!validarCampo(i) && !primerError) primerError = i; });
            if (primerError) { primerError.focus(); return; }

            const f = form.dataset.form;
            if (f === 'registro') {
                const correo = $('[data-validar="correo"]', form).value.trim().toLowerCase();
                const a = usuarios();
                if (a[correo]) { mostrarEstado(form, 'Este correo ya está registrado. Prueba iniciando sesión.', true); return; }
                const sal = salAleatoria();
                a[correo] = {
                    nombre: $('#reg-nombre').value.trim(), etapa: $('#reg-etapa').value, area: '',
                    sal: sal, hash: await hash($('#reg-password').value, sal),
                    perfiles: [nuevoPerfil('Perfil principal')], activo: 0
                };
                store.set(K, a);
                form.reset();
                campos.forEach(i => i.removeAttribute('aria-invalid'));
                abrirSesion(correo, '¡Cuenta creada! (Demo del onboarding) Empieza completando tu CV.');
            } else if (f === 'login') {
                const correo = $('#login-correo').value.trim().toLowerCase();
                const u = usuarios()[correo];
                const ok = u && (await hash($('#login-password').value, u.sal)) === u.hash;
                if (!ok) { mostrarEstado(form, 'Correo o contraseña incorrectos.', true); return; }  // no revela si el correo existe
                form.reset();
                abrirSesion(correo, 'Sesión iniciada. Bienvenido de nuevo.');
            } else if (f === 'cuenta') {
                editar(u => { u.nombre = $('#cuenta-nombre').value.trim(); u.etapa = $('#cuenta-etapa').value; u.area = $('#cuenta-area').value.trim(); });
                $('#nav-usuario').textContent = 'Hola, ' + getU().nombre.split(' ')[0];
                mostrarEstado(form, 'Datos actualizados.');
            } else if (f === 'recuperar') {   // HU-061: no revela si la cuenta existe
                form.reset();
                mostrarEstado(form, 'Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña. (Demo: no se envía ningún correo.)');
            } else if (f === 'contacto') {   // HU-058
                const q = store.get('precv-consultas', []);
                q.push({ nombre: $('#con-nombre').value.trim(), correo: $('#con-correo').value.trim(), mensaje: $('#con-mensaje').value.trim(), fecha: new Date().toISOString() });
                store.set('precv-consultas', q);
                form.reset();
                campos.forEach(i => i.removeAttribute('aria-invalid'));
                mostrarEstado(form, 'Gracias, recibimos tu consulta. (Demo: se guarda solo en este navegador.)');
            } else if (f === 'suscripcion') {   // HU-060
                const c = $('#sus-correo').value.trim().toLowerCase(), l = store.get('precv-suscritos', []);
                if (l.indexOf(c) !== -1) { mostrarEstado(form, 'Este correo ya está suscrito.', true); return; }
                l.push(c);
                store.set('precv-suscritos', l);
                form.reset();
                mostrarEstado(form, '¡Listo! Te suscribiste a las novedades de PRECV.');
            } else if (f === 'avisos') {
                const lista = store.get('precv-avisos', []);
                lista.push($('#avisos-correo').value.trim().toLowerCase());
                store.set('precv-avisos', lista);
                form.reset();
                mostrarEstado(form, 'Listo, te avisaremos cuando PRECV esté en la App Store.');
            }
        });
    });

    /* ---------- Perfiles (HU-015) ---------- */
    let pila = [], ultimo = '', temporizador;

    function pintarPerfiles() {
        const u = getU(), s = $('#perfil-sel');
        s.replaceChildren(...u.perfiles.map((p, i) => el('option', { value: i, textContent: p.nombre })));
        s.value = u.activo;
    }
    $('#perfil-sel').addEventListener('change', function (e) {
        clearTimeout(temporizador);
        editar(u => { u.activo = +e.target.value; });
        pintarPerfil();
        $('#cv-estado').textContent = 'Cambiaste a «' + getU().perfiles[getU().activo].nombre + '». Ves los datos de ese perfil.';
    });
    $('#perfil-crear').addEventListener('click', function () {
        const i = $('#perfil-nombre'), er = $('#perfil-nombre-error'), n = i.value.trim();
        const repetido = getU().perfiles.some(p => p.nombre.toLowerCase() === n.toLowerCase());
        const msg = n.length < 2 ? 'Escribe un nombre para el perfil.' : repetido ? 'Ya tienes un perfil con ese nombre.' : '';
        er.textContent = msg; er.hidden = !msg;
        i.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (msg) { i.focus(); return; }
        clearTimeout(temporizador);
        editar(u => { u.perfiles.push(nuevoPerfil(n)); u.activo = u.perfiles.length - 1; });
        i.value = '';
        pintarPerfiles();
        pintarPerfil();
        $('#cv-estado').textContent = 'Perfil «' + n + '» creado con un CV vacío.';
    });

    function pintarPerfil() {
        const p = getU().perfiles[getU().activo];
        ponerCv(p.cv);
        ultimo = JSON.stringify(p.cv);
        pila = [];
        pintarLinks();
        pintarVersiones();
        pintarPlan();
        $('#revision-lista').replaceChildren();
    }

    /* ---------- Editor de CV con borrador automático y deshacer (HU-001) ---------- */
    const SECCIONES = ['experiencia', 'educacion', 'habilidades'];
    const ETQ = { experiencia: 'Experiencia', educacion: 'Educación', habilidades: 'Habilidades' };
    const leerCv = () => ({ experiencia: $('#cv-experiencia').value, educacion: $('#cv-educacion').value, habilidades: $('#cv-habilidades').value });
    function ponerCv(cv) {
        SECCIONES.forEach(k => {
            const i = $('#cv-' + k);
            i.value = cv[k];
            i.removeAttribute('aria-invalid');
            $('#cv-' + k + '-error').hidden = true;
        });
    }
    function guardarBorrador() {
        const cv = leerCv(), s = JSON.stringify(cv);
        if (s === ultimo) return;
        pila.push(ultimo);
        if (pila.length > 30) pila.shift();
        ultimo = s;
        editar((u, p) => { p.cv = cv; });
        $('#cv-estado').textContent = 'Borrador guardado automáticamente a las ' + hora() + '.';
    }
    $$('[data-seccion]').forEach(i => i.addEventListener('input', () => { clearTimeout(temporizador); temporizador = setTimeout(guardarBorrador, 500); }));

    $('#cv-deshacer').addEventListener('click', function () {
        clearTimeout(temporizador);
        guardarBorrador();
        const s = pila.pop();
        if (!s) { $('#cv-estado').textContent = 'No hay cambios recientes para deshacer.'; return; }
        const cv = JSON.parse(s);
        ponerCv(cv);
        ultimo = s;
        editar((u, p) => { p.cv = cv; });
        $('#cv-estado').textContent = 'Deshiciste el último cambio.';
    });

    /* ---------- Versiones (HU-003) ---------- */
    $('#cv-guardar').addEventListener('click', function () {
        clearTimeout(temporizador);
        guardarBorrador();
        let primerError = null;
        $$('[data-seccion]').forEach(i => { if (!validarCampo(i) && !primerError) primerError = i; });
        if (primerError) { primerError.focus(); $('#cv-estado').textContent = 'No se guardó la versión: faltan secciones obligatorias.'; return; }
        editar((u, p) => { p.versiones.unshift({ fecha: new Date().toLocaleString('es-PE'), cv: leerCv() }); p.versiones = p.versiones.slice(0, 20); });
        pintarVersiones();
        $('#cv-estado').textContent = 'Versión guardada el ' + new Date().toLocaleString('es-PE') + '.';
    });
    function pintarVersiones() {
        const vs = getU().perfiles[getU().activo].versiones;
        $('#versiones-lista').replaceChildren(...(vs.length ? vs.map(function (v, i) {
            const b = el('button', { type: 'button', className: 'btn-secundario', textContent: 'Restaurar' });
            b.setAttribute('aria-label', 'Restaurar la versión del ' + v.fecha);
            b.addEventListener('click', function () {
                clearTimeout(temporizador);
                ponerCv(v.cv);
                guardarBorrador();
                $('#cv-estado').textContent = 'Versión del ' + v.fecha + ' restaurada.';
            });
            return el('li', {}, el('span', { textContent: 'Versión ' + (vs.length - i) + ' · ' + v.fecha }), b);
        }) : [el('li', { textContent: 'Aún no guardaste versiones. Usa «Guardar versión».' })]));
    }

    /* ---------- Links de referencia (HU-002) ---------- */
    const HOSTS = { LinkedIn: 'linkedin.com', GitHub: 'github.com' };
    function urlValida(v, tipo) {
        try {
            const u = new URL(v.trim());
            if (!/^https?:$/.test(u.protocol) || u.hostname.indexOf('.') === -1) return false;
            const h = HOSTS[tipo];
            return !h || u.hostname === h || u.hostname.endsWith('.' + h);
        } catch (e) { return false; }
    }
    $('#links-form').addEventListener('submit', function (e) {
        e.preventDefault();
        const i = $('#link-url'), er = $('#link-url-error'), tipo = $('#link-tipo').value;
        if (!urlValida(i.value, tipo)) {
            er.textContent = 'Formato incorrecto. Usa una URL completa, por ejemplo https://' + (HOSTS[tipo] || 'miportafolio.com') + '/tu-perfil';
            er.hidden = false;
            i.setAttribute('aria-invalid', 'true');
            i.focus();
            return;
        }
        er.hidden = true;
        i.setAttribute('aria-invalid', 'false');
        editar((u, p) => { p.links.push({ tipo: tipo, url: i.value.trim() }); });
        i.value = '';
        pintarLinks();
    });
    function pintarLinks() {
        const ls = getU().perfiles[getU().activo].links;
        $('#links-lista').replaceChildren(...(ls.length ? ls.map(function (l, i) {
            const b = el('button', { type: 'button', className: 'btn-secundario', textContent: 'Eliminar' });
            b.setAttribute('aria-label', 'Eliminar link de ' + l.tipo);
            b.addEventListener('click', () => { editar((u, p) => { p.links.splice(i, 1); }); pintarLinks(); });
            return el('li', {}, el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', textContent: l.tipo + ': ' + l.url }), b);
        }) : [el('li', { textContent: 'Todavía no agregaste links.' })]));
    }

    /* ---------- Revisión automática (HU-008) — DEMO con reglas, sin IA real ---------- */
    const TILDES = { tecnologia: 'tecnología', educacion: 'educación', gestion: 'gestión', analisis: 'análisis', comunicacion: 'comunicación', programacion: 'programación', organizacion: 'organización' };
    function sugerencias(k, t) {
        const r = [];
        if (!t.trim()) return r;
        if (/ {2,}/.test(t)) r.push({ m: 'Hay espacios dobles.', f: x => x.replace(/ {2,}/g, ' ') });
        if (/^\s*[a-zñáéíóú]/.test(t)) r.push({ m: 'El texto debe empezar con mayúscula.', f: x => x.replace(/^(\s*)(\S)/, (a, s, c) => s + c.toUpperCase()) });
        Object.keys(TILDES).forEach(function (w) {
            if (new RegExp('\\b' + w + '\\b', 'i').test(t)) {
                r.push({ m: 'Ortografía: «' + w + '» lleva tilde (' + TILDES[w] + ').', f: x => x.replace(new RegExp('\\b' + w + '\\b', 'gi'), m => m[0] === m[0].toUpperCase() ? TILDES[w][0].toUpperCase() + TILDES[w].slice(1) : TILDES[w]) });
            }
        });
        if (k !== 'habilidades' && !/[.!?]$/.test(t.trim())) r.push({ m: 'Falta el punto final.', f: x => x.trimEnd() + '.' });
        return r;
    }
    $('#cv-revisar').addEventListener('click', function () {
        clearTimeout(temporizador);
        guardarBorrador();
        const items = [];
        SECCIONES.forEach(k => sugerencias(k, $('#cv-' + k).value).forEach(s => {
            const a = el('button', { type: 'button', className: 'btn-primario', textContent: 'Aceptar' });
            const r = el('button', { type: 'button', className: 'btn-secundario', textContent: 'Rechazar' });
            const li = el('li', {}, el('span', {}, el('strong', { textContent: ETQ[k] + ': ' }), s.m), el('span', { className: 'acciones' }, a, r));
            a.addEventListener('click', () => { const i = $('#cv-' + k); i.value = s.f(i.value); guardarBorrador(); li.remove(); });
            r.addEventListener('click', () => li.remove());
            items.push(li);
        }));
        $('#revision-lista').replaceChildren(...(items.length ? items : [el('li', { textContent: 'No encontramos errores. ¡Buen trabajo!' })]));
    });

    /* ---------- Plan intensivo y recordatorios (HU-024) ---------- */
    const TEMAS = ['CV y pitch', 'Preguntas situacionales', 'Preguntas técnicas', 'Simulación completa'];
    function armarPlan(fecha) {
        const d = Math.max(1, Math.min(14, Math.ceil((fecha - Date.now()) / 864e5)));
        return Array.from({ length: d }, (_, i) => d === 1 ? 'CV, pitch y repaso final' : (i === d - 1 && d > 4) ? 'Repaso final y logística del día' : TEMAS[i % TEMAS.length]);
    }
    $('#plan-form').addEventListener('submit', function (e) {
        e.preventDefault();
        const i = $('#plan-fecha'), er = $('#plan-fecha-error'), f = new Date(i.value);
        const msg = (!i.value || isNaN(f) || f <= new Date()) ? 'Elige una fecha y hora futuras para tu entrevista.' : '';
        er.textContent = msg; er.hidden = !msg;
        i.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (msg) { i.focus(); return; }
        editar((u, p) => { p.plan = { fecha: f.toISOString(), dias: armarPlan(f) }; });
        pintarPlan();
        $('#plan-estado').textContent = 'Plan generado: ' + getU().perfiles[getU().activo].plan.dias.length + ' día(s) de práctica.';
    });
    function pintarPlan() {
        const p = getU().perfiles[getU().activo];
        $('#plan-lista').replaceChildren(...(p.plan ? [el('li', { textContent: 'Entrevista: ' + new Date(p.plan.fecha).toLocaleString('es-PE') })].concat(p.plan.dias.map((t, i) => el('li', { textContent: 'Día ' + (i + 1) + ': ' + t }))) : []));
    }
    $('#plan-recordar').addEventListener('change', async function (e) {
        const msg = $('#plan-estado');
        if (!e.target.checked) { msg.textContent = 'Recordatorios desactivados.'; return; }
        let permiso = 'denied';
        try { if ('Notification' in window) permiso = await Notification.requestPermission(); } catch (er) { /* navegador sin soporte */ }
        if (permiso !== 'granted') { e.target.checked = false; msg.textContent = 'Tu navegador no permitió notificaciones. Las notificaciones push y por correo requieren servidor en la app real.'; return; }
        msg.textContent = 'Recordatorio diario activo a las ' + $('#plan-hora').value + ' mientras esta pestaña esté abierta.';
    });
    let ultimoAviso = '';
    setInterval(function () {
        if (!$('#plan-recordar').checked) return;
        const dia = new Date().toDateString();
        if (new Date().toTimeString().slice(0, 5) === $('#plan-hora').value && ultimoAviso !== dia) {
            ultimoAviso = dia;
            try { new Notification('PRECV: toca tu práctica de hoy', { body: 'Mantén tu racha y llega listo a tu entrevista.' }); } catch (er) { /* sin soporte */ }
        }
    }, 30000);

    /* ---------- Biblioteca de recursos (HU-025) ---------- */
    const SECTORES = { general: 'General', finanzas: 'Finanzas y Banca', tecnologia: 'Tecnología', marketing: 'Marketing' };
    const NIVELES = { practicante: 'Practicante', junior: 'Junior', senior: 'Senior' };
    const RECURSOS = [
        { t: 'Responde «Háblame de ti» con el método STAR', s: 'general', n: 'practicante', tema: 'estructura', star: ['Hice prácticas en el área de ventas de mi universidad.', 'Debía reducir el tiempo de respuesta a consultas.', 'Armé un guion de respuestas y repartí turnos.', 'Atendimos más consultas por semana.'] },
        { t: 'Explica un análisis de datos en banca en 60 segundos', s: 'finanzas', n: 'practicante', tema: 'comunicacion', star: ['En un curso analicé la morosidad de una cartera ficticia.', 'Tenía que presentar hallazgos a un jurado no técnico.', 'Resumí en tres ideas y un gráfico.', 'Obtuve la nota máxima del grupo.'] },
        { t: 'Cómo contar un conflicto con un cliente interno', s: 'finanzas', n: 'junior', tema: 'estructura', star: ['Dos áreas pedían reportes con prioridades distintas.', 'Debía entregar ambos sin retrasos.', 'Acordé una reunión y un calendario común.', 'Cumplimos ambas fechas.'] },
        { t: 'Cuenta tu proyecto de software en equipo', s: 'tecnologia', n: 'practicante', tema: 'estructura', star: ['Trabajé en un proyecto académico con cinco compañeros.', 'Me tocó el módulo de registro e inicio de sesión.', 'Implementé validaciones y pruebas con casos reales.', 'El módulo se integró sin errores en la entrega.'] },
        { t: 'Explica un problema técnico a alguien no técnico', s: 'tecnologia', n: 'junior', tema: 'comunicacion', star: ['La web fallaba en horas de mayor uso.', 'Debía explicar la causa a gerencia.', 'Usé una analogía con una fila en una tienda.', 'Aprobaron el presupuesto para mejorar el servidor.'] },
        { t: 'Lidera una campaña con poco presupuesto', s: 'marketing', n: 'senior', tema: 'estructura', star: ['Lanzamos un producto con presupuesto reducido.', 'Debía alcanzar la meta de registros.', 'Prioricé redes orgánicas y alianzas con micro influencers.', 'Alcanzamos la meta del trimestre.'] }
    ];
    function tarjetaRecurso(r, destacado) {
        const d = el('details', {}, el('summary', { textContent: 'Ver ejemplo STAR' }));
        const dl = el('dl');
        ['Situación', 'Tarea', 'Acción', 'Resultado'].forEach((n, i) => dl.append(el('dt', { textContent: n }), el('dd', { textContent: r.star[i] })));
        d.append(dl);
        return el('li', { className: 'tarjeta' }, ...(destacado ? [el('span', { className: 'insignia', textContent: 'Recomendado' })] : []), el('h3', { textContent: r.t }), el('p', { className: 'precv-ayuda', textContent: SECTORES[r.s] + ' · ' + NIVELES[r.n] }), d);
    }
    function pintarRecursos() {
        const s = $('#f-sector').value, n = $('#f-nivel').value, d = $('#f-debil').value;
        const rec = r => !!d && r.tema === d;
        const l = RECURSOS.filter(r => (!s || r.s === s) && (!n || r.n === n)).sort((a, b) => rec(b) - rec(a));
        $('#recursos-lista').replaceChildren(...(l.length ? l.map(r => tarjetaRecurso(r, rec(r))) : [el('li', { textContent: 'No hay guías con esos filtros. Prueba con otros.' })]));
        $('#recursos-conteo').textContent = l.length + ' recurso(s) encontrados.';
    }
    ['#f-sector', '#f-nivel', '#f-debil'].forEach(id => $(id).addEventListener('change', pintarRecursos));
    pintarRecursos();

    /* ---------- HU-061: ir y volver de la recuperación ---------- */
    $('#ir-recuperar').addEventListener('click', function () {
        tabs.login.panel.hidden = true;
        $('#form-recuperar').hidden = false;
        $('#rec-correo').focus();
    });
    $('#volver-login').addEventListener('click', () => mostrarTab('login', true));

    /* ---------- HU-053: etapa elegida, contenido y preselección en el registro ---------- */
    const ETAPAS = {
        Estudiante: ['Si estás estudiando', 'Empieza antes de graduarte y llega con ventaja a tus primeras prácticas.', ['Arma tu primer CV con una plantilla guiada', 'Practica entrevistas para prácticas preprofesionales', 'Sigue tu progreso con rachas y recompensas']],
        Egresado: ['Si ya egresaste', 'Convierte tu formación en una postulación sólida y practica antes de cada entrevista.', ['Adapta tu CV a cada oferta con versiones guardadas', 'Simula entrevistas de selección reales', 'Prepara un plan intensivo antes de una entrevista confirmada']],
        Profesional: ['Si ya trabajas', 'Da el siguiente paso con un CV y un discurso al día.', ['Mantén perfiles separados para cada tipo de puesto', 'Practica entrevistas de nivel Junior y Senior', 'Aprende con ejemplos STAR por sector']]
    };
    $$('input[name="etapa-sel"]').forEach(r => r.addEventListener('change', function () {
        const e = ETAPAS[r.value];
        $('#etapa-contenido').replaceChildren(el('h3', { textContent: e[0] }), el('p', { textContent: e[1] }), el('ul', { className: 'lista-check' }, ...e[2].map(b => el('li', { textContent: b }))));
        const s = $('#reg-etapa');
        s.value = r.value;
        if (s.getAttribute('aria-invalid')) validarCampo(s);
    }));

    /* ---------- HU-055 y HU-056: carruseles con botones y flechas del teclado ---------- */
    $$('[data-carrusel]').forEach(function (raiz) {
        const slides = $$('.slide', raiz), pos = $('.carrusel-pos', raiz);
        let i = 0;
        function ir(n) {
            i = (n + slides.length) % slides.length;
            slides.forEach((s, k) => { s.hidden = k !== i; });
            pos.textContent = (i + 1) + ' de ' + slides.length;
        }
        $('[data-prev]', raiz).addEventListener('click', () => ir(i - 1));
        $('[data-next]', raiz).addEventListener('click', () => ir(i + 1));
        raiz.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1); }
        });
        ir(0);
    });

    /* ---------- HU-063: cookies ---------- */
    const aviso = $('#cookies');
    function decidirCookies(v) { store.set('precv-cookies', v); aviso.hidden = true; }
    if (!store.get('precv-cookies', null)) aviso.hidden = false;
    $('#cookies-aceptar').addEventListener('click', () => decidirCookies('aceptadas'));
    $('#cookies-rechazar').addEventListener('click', () => decidirCookies('rechazadas'));
    $('#cookies-config').addEventListener('click', function () { aviso.hidden = false; $('#cookies-aceptar').focus(); });

    /* ---------- HU-065: tamaño de letra (90-150 %) y alto contraste ---------- */
    const pref = Object.assign({ escala: 100, contraste: false }, store.get('precv-a11y', {}));
    function aplicarA11y() {
        const h = document.documentElement;
        h.style.setProperty('--zoom', pref.escala / 100);
        h.dataset.escala = pref.escala;
        if (pref.contraste) h.dataset.contraste = 'alto'; else delete h.dataset.contraste;
        $('#a11y-contraste').setAttribute('aria-pressed', String(pref.contraste));
        $('#a11y-escala').textContent = pref.escala + ' %';
        store.set('precv-a11y', pref);
    }
    $('#a11y-mas').addEventListener('click', () => { pref.escala = Math.min(150, pref.escala + 10); aplicarA11y(); });
    $('#a11y-menos').addEventListener('click', () => { pref.escala = Math.max(90, pref.escala - 10); aplicarA11y(); });
    $('#a11y-reset').addEventListener('click', () => { pref.escala = 100; aplicarA11y(); });
    $('#a11y-contraste').addEventListener('click', () => { pref.contraste = !pref.contraste; aplicarA11y(); });
    aplicarA11y();

    pintarSesion();
})();
