/* UK Car Source mailing list.
   - Quiet footer sign-up on every page with a footer.
   - "Get Offered Cars First" invitation under the shipped cars on arrivals.
   - One small pop-up only on trade pages (trade supply, Thailand, Indonesia, Sri Lanka, Singapore).
   Sign-ups go through our own protected service (human check, limits) and then to Brevo (double opt-in):
   trade pages -> Trade list, all other pages -> Private list. */
(function () {
  var KEY = 'ukcs_sub';            // 'joined' or a dismiss timestamp
  var DAYS = 30;
  var page = location.pathname.replace(/^.*\//, '').replace(/\.html$/, '') || 'index';
  var POPUP_PAGES = /^(trade-dealer-supply|export-(thailand|indonesia|sri-lanka|singapore)|guide-import-car-(thailand|indonesia|sri-lanka)|guide-singapore-car-import-cost)$/;
  var COUNTRY = (function () {
    var m = page.match(/(thailand|indonesia|sri-lanka|singapore|malaysia|hong-kong|cyprus|malta|kenya|uae|jamaica)/);
    return m ? m[1] : '';
  })();
  var TRADE = POPUP_PAGES.test(page);

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var css = '' +
    '.sb-f{flex-basis:100%;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px 40px;padding:6px 0 24px;margin-bottom:8px;border-bottom:1px solid #181818}' +
    '.sb-t{margin:0;font-family:"Barlow Condensed",sans-serif;font-weight:600;font-size:1.05rem;letter-spacing:.1em;text-transform:uppercase;color:#e9e4da}' +
    '.sb-t small{display:block;font-family:"Barlow",sans-serif;font-weight:400;font-size:.8rem;letter-spacing:0;text-transform:none;color:#8a8a8a;margin-top:4px}' +
    '.sb-form{display:flex;align-items:flex-end;gap:18px;flex:0 1 440px;min-width:0}' +
    '.sb-form input[type=email]{flex:1 1 auto;min-width:0;background:none;border:0;border-bottom:1px solid #3a3a3a;color:#e9e4da;font:inherit;font-size:.92rem;padding:10px 0;border-radius:0}' +
    '.sb-form input::placeholder{color:#777}' +
    '.sb-form input:focus{outline:none;border-bottom-color:#e07b20}' +
    '.sb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}' +
    '.sb-form button{background:none;border:0;border-bottom:1px solid #e07b20;color:#e9e4da;font-family:"Barlow Condensed",sans-serif;font-weight:600;font-size:.92rem;letter-spacing:.14em;text-transform:uppercase;padding:10px 2px;cursor:pointer;white-space:nowrap}' +
    '.sb-form button:hover{color:#e07b20}' +
    '.sb-form button[disabled]{opacity:.5;cursor:default}' +
    '.sb-legal{flex-basis:100%;margin:0;font-size:.7rem;color:#6a6a6a}' +
    '.sb-legal a{color:#8a8a8a}' +
    '.sb-done{margin:0;color:#e9e4da;font-size:.9rem;padding:10px 0}' +
    '.sb-in{background:#0a0a0a;border-top:1px solid #1a1a1a;padding:clamp(48px,6vw,80px) clamp(22px,6vw,80px);text-align:center}' +
    '.sb-in .sb-t{font-size:clamp(1.4rem,2.6vw,2rem);letter-spacing:.06em}' +
    '.sb-in .sb-t small{font-size:.9rem;margin:10px auto 0;max-width:52ch}' +
    '.sb-in .sb-form{margin:26px auto 0;max-width:460px}' +
    '.sb-in .sb-legal{margin-top:14px}' +
    '.sb-pop{position:fixed;left:24px;bottom:24px;z-index:998;width:min(360px,calc(100vw - 48px));background:#0b0b0b;border:1px solid #262626;border-radius:4px;padding:22px 22px 18px;box-shadow:0 16px 48px rgba(0,0,0,.6);font-family:"Barlow",sans-serif;transform:translateY(calc(100% + 40px));transition:transform .5s cubic-bezier(.2,.8,.2,1)}' +
    '.sb-pop.in{transform:none}' +
    '.sb-pop .sb-t{padding-right:26px}' +
    '.sb-pop .sb-form{margin-top:14px}' +
    '.sb-pop .sb-legal{margin-top:10px}' +
    '.sb-x{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;background:none;color:#777;font-size:22px;line-height:1;cursor:pointer}' +
    '.sb-x:hover{color:#fff}' +
    '@media(max-width:768px){.sb-form{flex-basis:100%}' +
      '.sb-pop{left:0;right:0;width:auto;border-radius:8px 8px 0 0;border-left:0;border-right:0;padding:16px max(16px,env(safe-area-inset-left,0px)) 14px}' +
      '.sb-pop .sb-t small{display:none}.sb-pop .sb-form{margin-top:6px}}' +
    '@media(prefers-reduced-motion:reduce){.sb-pop{transition:none}}';

  var legal = '<p class="sb-legal">Occasional emails, no more than twice a month. Unsubscribe any time. <a href="privacy.html">Privacy</a></p>';
  function form(where) {
    return '<form class="sb-form" data-where="' + where + '">' +
      '<input type="email" name="email" placeholder="Email address" required autocomplete="email" aria-label="Email address">' +
      '<input type="text" name="email_address_check" class="sb-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="submit">Join</button></form>';
  }

  /* The human check lives in enquiry.js; most pages only fetch it when someone taps the sign-up box. */
  var lib;
  function guard(f, at) {
    lib = lib || (window.ukcsGuard ? Promise.resolve() : new Promise(function (ok, bad) {
      var s = document.createElement('script'); s.src = '/js/enquiry.js'; s.onload = ok; s.onerror = function () { lib = null; bad(); }; document.head.appendChild(s);
    }));
    return lib.then(function () { return window.ukcsGuard.guard(f, 'subscribe', at); });
  }

  function wire(root, after) {
    var f = root.querySelector('form');
    var check = document.createElement('div'); check.style.cssText = 'flex-basis:100%'; f.appendChild(check); f.style.flexWrap = 'wrap';
    f.addEventListener('focusin', function () { guard(f, check).then(function (g) { g.warm(); }, function () {}); }, { once: true });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.email_address_check.value) return;
      var btn = f.querySelector('button'), g;
      btn.disabled = true;
      guard(f, check).then(function (x) { g = x; return g.get(); }).then(function (token) { return window.ukcsGuard.post('/subscribe', { email: f.email.value, list: TRADE ? 'trade' : 'private', token: token, website: f.email_address_check.value }); })
        .then(function (j) { if (!j || !j.ok) throw 0; })
        .then(function () {
          set(KEY, 'joined');
          f.outerHTML = '<p class="sb-done">Thank you. Please check your inbox and tap the link to confirm.</p>';
          if (window.gtag) try { gtag('event', 'newsletter_signup', { method: f.dataset.where, market: COUNTRY }); } catch (x) {}
          if (after) setTimeout(after, 3500);
        })
        .catch(function () {
          if (g) g.used();
          btn.disabled = false;
          btn.textContent = 'Try again';
        });
    });
  }

  // ---------- pop-up (trade pages only) ----------
  var pop;
  function closePop() {
    if (!pop) return;
    pop.classList.remove('in');
    var p = pop; pop = null;
    setTimeout(function () { p.remove(); }, 550);
  }
  function placeAboveWA() {
    if (!pop || innerWidth > 768) return;
    var wa = document.querySelector('.whatsapp-btn');
    if (!wa) { pop.style.bottom = '0px'; return; }
    var r = wa.getBoundingClientRect();
    pop.style.bottom = (r.width > innerWidth * 0.8 ? innerHeight - r.top : innerHeight - r.top + 8) + 'px';
  }
  function dismiss() { set(KEY, String(Date.now())); closePop(); }
  function showPop() {
    if (pop) return;
    pop = document.createElement('div');
    pop.className = 'sb-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Join our mailing list');
    pop.innerHTML = '<button class="sb-x" type="button" aria-label="Close">&times;</button>' +
      '<p class="sb-t">Get Offered Cars First<small>For dealers and importers: cars we can source and ship to your port, emailed before they are advertised.</small></p>' +
      form('popup') + legal;
    document.body.appendChild(pop);
    placeAboveWA();
    wire(pop, closePop);
    pop.querySelector('.sb-x').onclick = dismiss;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) dismiss(); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { pop && pop.classList.add('in'); }); });
  }
  function armPop() {
    if (!TRADE) return;
    var force = /[?&]subscribe=show/.test(location.search);
    if (!force) {
      if (!get('ukcs_cookie_consent')) return;   // cookie banner still open
      var s = get(KEY);
      if (s === 'joined') return;
      if (s && Date.now() - Number(s) < DAYS * 864e5) return;
    }
    var fired = false, t;
    function fire() { if (fired) return; fired = true; clearTimeout(t); removeEventListener('scroll', onScroll); showPop(); }
    function onScroll() {
      var h = document.documentElement.scrollHeight - innerHeight;
      if (h > 0 && scrollY / h > 0.6) fire();
    }
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', placeAboveWA);
    t = setTimeout(fire, force ? 600 : 40000);
  }

  function init() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var foot = document.querySelector('footer');
    if (foot) {
      var d = document.createElement('div');
      d.className = 'sb-f';
      d.innerHTML = '<p class="sb-t">The Private List<small>Cars offered to our mailing list first, before they are advertised.</small></p>' + form('footer') + legal;
      foot.insertBefore(d, foot.firstChild);
      wire(d);
    }

    var shipped = document.getElementById('shipped');
    if (shipped) {
      var b = document.createElement('section');
      b.className = 'sb-in';
      b.setAttribute('aria-label', 'Join our mailing list');
      b.innerHTML = '<p class="sb-t">Get Offered Cars First<small>Join our mailing list and we will email you cars we can source and ship to your port, before they are advertised.</small></p>' + form('arrivals') + legal;
      shipped.parentNode.insertBefore(b, shipped.nextSibling);
      wire(b);
    }
    armPop();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
