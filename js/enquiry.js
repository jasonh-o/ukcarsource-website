/* Enquiry forms: sent to our own protected service (not a form provider).
   The human check (Cloudflare Turnstile) loads only when someone starts a form, so pages stay fast.
   All real checks are repeated on the server. If sending fails, the visitor is told and keeps their answers. */
(function () {
  var LOCAL = location.hostname === 'localhost';
  var API = LOCAL ? 'http://localhost:8789' : 'https://ucs-enquiry.ucs-ops.workers.dev';
  var SITEKEY = LOCAL ? '1x00000000000000000000AA' : '0x4AAAAAAGrPKMy7O1VGWgPa';
  var loading;

  var READY = !/^TURNSTILE_/.test(SITEKEY);      // until the site key is in, say so at once rather than wait
  function load() {
    if (!READY) return Promise.reject();
    return loading || (loading = new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
      function no() { clearTimeout(t); loading = null; s.remove(); bad(); }
      var t = setTimeout(no, 15000);
      s.onload = function () { if (!window.turnstile) return no(); clearTimeout(t); ok(); };
      s.onerror = no;
      document.head.appendChild(s);
    }));
  }
  /* Adds the check to a form. Returns get(): a promise for a fresh one-time pass. */
  function guard(form, action, before) {
    if (form._guard) return form._guard;
    var box = document.createElement('div'), id, token = '', waiting = [];
    box.style.cssText = 'margin:8px 0'; before.parentNode.insertBefore(box, before);
    function done(err) { waiting.splice(0).forEach(function (w) { clearTimeout(w.t); if (err) w.bad(); else w.ok(token); }); }
    function ready() {
      return load().then(function () {
        if (id !== undefined) return;
        id = window.turnstile.render(box, { sitekey: SITEKEY, action: action, theme: 'dark', size: 'flexible', appearance: 'interaction-only', 'response-field': false,
          callback: function (t) { token = t; done(); }, 'expired-callback': function () { token = ''; window.turnstile.reset(id); },
          'error-callback': function () { token = ''; done(true); return true; } });
      });
    }
    return (form._guard = {
      warm: function () { ready().catch(function () {}); },
      get: function (onWait) {
        return ready().then(function () {
          if (!token && onWait) onWait();
          return token || new Promise(function (ok, bad) { var w = { ok: ok, bad: bad }; w.t = setTimeout(function () { waiting = waiting.filter(function (x) { return x !== w; }); bad(); }, 180000); waiting.push(w); });
        });
      },
      used: function () { token = ''; if (id !== undefined) window.turnstile.reset(id); }
    });
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  window.ukcsGuard = { guard: guard, post: post };

  function say(f, text) {
    var m = f.querySelector('.eq-msg');
    if (!m) { m = document.createElement('div'); m.className = 'eq-msg'; m.setAttribute('role', 'alert'); m.tabIndex = -1;
      m.style.cssText = 'margin:12px 0;padding:14px 16px;border:1px solid #e07b20;border-radius:4px;background:#161009;color:#f3ede4;font-size:.9rem;line-height:1.55;text-align:left';
      var b = f.querySelector('[type="submit"],button'); b.parentNode.insertBefore(m, b.nextSibling); }
    m.textContent = text.replace(/ Please message us on WhatsApp.*$/, ' You can also reach us here:') + ' ';
    [['https://wa.me/447831921254', 'WhatsApp us'], ['mailto:sales@ukcarsource.com', 'Email us']].forEach(function (l, i) {
      var a = document.createElement('a'); a.href = l[0]; a.textContent = l[1]; a.style.cssText = 'color:#f08c2a;text-decoration:underline;white-space:nowrap'; if (!i) { a.target = '_blank'; a.rel = 'noopener'; m.appendChild(document.createElement('br')); } else m.appendChild(document.createTextNode(' · '));
      m.appendChild(a); });
    m.hidden = false; m.focus();
  }

  function wire(f) {
    var btn = f.querySelector('[type="submit"],button:not([type="button"])');
    if (!btn) return;
    var g = guard(f, 'enquiry', btn), busy = false;
    f.addEventListener('focusin', g.warm, { once: true });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      busy = true;
      var label = btn.innerHTML, data = {}, hp = '';
      new FormData(f).forEach(function (v, k) { if (k === '_gotcha') hp = v; else if (!/^(_|cf-)/.test(k) && typeof v === 'string') data[k] = v; });
      btn.disabled = true; btn.textContent = 'Sending…';
      var m = f.querySelector('.eq-msg'); if (m) m.hidden = true;
      function stop(text) { busy = false; btn.disabled = false; btn.innerHTML = label; say(f, text); }
      g.get(function () { btn.textContent = 'Tick the box above'; }).then(function (token) {
        btn.textContent = 'Sending…';
        return post('/enquiry', { data: data, token: token, website: hp, page: location.pathname }).then(function (r) {
          if (r && r.ok) { try { sessionStorage.setItem('ukcs_ref', r.ref); } catch (x) {} location.href = '/thank-you.html'; return; }
          g.used(); stop((r && r.error) || 'Your enquiry was not sent. Please try again.');
        }, function () { g.used(); stop('Your enquiry was not sent: we could not reach our server. Please try again.'); });
      }, function () { stop(READY ? 'Your enquiry was not sent: the security check could not load. Please try again.' : 'Our online form is being upgraded, so your enquiry was not sent. Please message us on WhatsApp or email us instead.'); });
    });
  }
  function start() {
    document.querySelectorAll('form[action$="/enquiry"]').forEach(wire);
    var ref = document.getElementById('ty-ref');
    if (ref) try { var r = sessionStorage.getItem('ukcs_ref'); if (/^WEB-[A-Z0-9]{7}$/.test(r || '')) { ref.textContent = 'Your reference: ' + r; ref.hidden = false; } } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
