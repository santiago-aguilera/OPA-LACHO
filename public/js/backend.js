/* Opa Lacho — capa de datos. Habla con Supabase (si public/config.js está lleno) o con server.py (local). */
(function () {
  "use strict";
  var C = window.OL_CONFIG || {};
  var SB = !!(C.supabaseUrl && C.supabaseKey);
  var URL_ = String(C.supabaseUrl || "").replace(/\/+$/, "");
  var OBJ = ["Energía diaria", "Memoria y enfoque", "Defensas", "Salud cardiovascular", "Prevención familiar", "Comer mejor sin dietas"];
  var INTERESES = ["cosecha1", "cosecha2", "oficina", "comunidad", "comprador", "prueba", "semanal", "quincenal", "no_se"];
  var PLANES = ["comunidad", "comprador", "quincenal", "semanal"];
  var EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  function txt(v, n) { return typeof v === "string" ? v.trim().slice(0, n) : ""; }
  function objetivos(v) { return Array.isArray(v) ? OBJ.filter(function (o) { return v.indexOf(o) >= 0; }).join(" · ") : ""; }
  function wa(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (d.length === 10 && d.charAt(0) === "3") d = "57" + d;
    return d.length >= 8 && d.length <= 15 ? d : null;
  }
  function slug(s) {
    return txt(s, 60).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "web";
  }
  function fail(m) { return Promise.reject(new Error(m)); }

  function sbInsert(table, row) {
    return fetch(URL_ + "/rest/v1/" + table, {
      method: "POST",
      headers: { apikey: C.supabaseKey, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row)
    }).then(function (r) { if (!r.ok) throw new Error("No pudimos registrarle. Intente de nuevo."); });
  }
  function local(path, body) {
    return fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (r) {
      if (r.ok) return;
      return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.error || "No pudimos registrarle. Intente de nuevo."); });
    });
  }

  /* ---- formulario de la página principal ---- */
  function suscripcion(d) {
    if (!SB) return local("/api/suscripciones", d);
    var plan = d.plan, nombre = txt(d.nombre, 100), email = txt(d.email, 255), dir = txt(d.direccion, 200);
    if (PLANES.indexOf(plan) < 0) return fail("Elija un tipo de suscripción");
    if (!nombre) return fail("Ingrese su nombre");
    if (!EMAIL.test(email)) return fail("Correo inválido");
    if (plan !== "comunidad" && !dir) return fail("Ingrese su dirección de entrega");
    if (d.consent !== true) return fail("Necesitamos su autorización");
    return sbInsert("leads", { nombre: nombre, email: email, direccion: dir, interes: plan, objetivos: objetivos(d.objetivos), feria: "web" });
  }

  /* ---- formulario de feria ---- */
  function lead(d) {
    if (!SB) return local("/api/leads", d);
    var nombre = txt(d.nombre, 100), w = wa(d.whatsapp), email = txt(d.email, 255);
    if (!nombre) return fail("Ingrese su nombre");
    if (!w) return fail("Revise su número de WhatsApp");
    if (d.consent !== true) return fail("Necesitamos su autorización para contactarle");
    if (email && !EMAIL.test(email)) return fail("Revise su correo");
    var p = parseInt(d.personas, 10);
    return sbInsert("leads", {
      nombre: nombre, whatsapp: w, email: email, empresa: txt(d.empresa, 120),
      personas: p >= 1 && p <= 100000 ? p : null, direccion: txt(d.direccion, 200),
      interes: INTERESES.indexOf(d.interes) >= 0 ? d.interes : "no_se",
      entrega: d.entrega === "feria" || d.entrega === "domicilio" ? d.entrega : "",
      objetivos: objetivos(d.objetivos), feria: slug(d.feria)
    });
  }

  /* ---- analítica ligera ---- */
  function event(sid, name, props) {
    try {
      var p = SB
        ? fetch(URL_ + "/rest/v1/events", { method: "POST", keepalive: true,
            headers: { apikey: C.supabaseKey, "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({ session_id: String(sid).slice(0, 64), event_name: String(name).slice(0, 64), properties: props || {} }) })
        : fetch("/api/events", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session_id: sid, event_name: name, properties: props || {} }) });
      p.catch(function () {});
    } catch (e) { /* ignorar */ }
  }

  /* ---- panel de administración ---- */
  var TK = "ol_sb_session";
  function getS() { try { return JSON.parse(sessionStorage.getItem(TK) || "null"); } catch (e) { return null; } }
  function setS(s) { try { if (s) sessionStorage.setItem(TK, JSON.stringify(s)); else sessionStorage.removeItem(TK); } catch (e) { /* ignorar */ } }
  function authErr() { var e = new Error("auth"); e.auth = true; return e; }

  function token(grant, body) {
    return fetch(URL_ + "/auth/v1/token?grant_type=" + grant, { method: "POST", headers: { apikey: C.supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw authErr(); return r.json(); })
      .then(function (j) { setS({ access: j.access_token, refresh: j.refresh_token }); });
  }
  function sbAdmin(path, opt, retry) {
    var s = getS();
    if (!s) return Promise.reject(authErr());
    opt = opt || {}; opt.headers = Object.assign({ apikey: C.supabaseKey, Authorization: "Bearer " + s.access }, opt.headers || {});
    return fetch(URL_ + path, opt).then(function (r) {
      if (r.status === 401 && !retry) return token("refresh_token", { refresh_token: s.refresh }).then(function () { return sbAdmin(path, opt, true); });
      if (r.status === 401 || r.status === 403) throw authErr();
      if (!r.ok) throw new Error("db");
      return r;
    });
  }

  window.OL = {
    supabase: SB,
    suscripcion: suscripcion, lead: lead, event: event,
    admin: {
      hasSession: function () { return SB ? !!getS() : false; },
      login: function (email, pass) { return token("password", { email: email, password: pass }); },
      logout: function () { setS(null); },
      list: function () {
        return sbAdmin("/rest/v1/leads?select=*&order=created_at.desc&limit=5000").then(function (r) { return r.json(); })
          .then(function (rows) { return { leads: rows, estados: ["nuevo", "contactado", "confirmado", "pagado", "descartado"] }; });
      },
      update: function (id, fields) {
        var f = Object.assign({}, fields, { updated_at: new Date().toISOString() });
        return sbAdmin("/rest/v1/leads?id=eq." + encodeURIComponent(id), { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(f) });
      }
    }
  };
})();
