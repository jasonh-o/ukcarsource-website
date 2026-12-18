/* UK Car Source — Google Analytics with cookie consent and lead tracking.
   GA only loads after the visitor clicks Accept (UK PECR / UK GDPR).
   Leads tracked: WhatsApp, LINE and email clicks, and enquiry form submissions. */
(function () {
  var GA_ID = 'G-ZT130QC90G';
  var KEY = 'ukcs_cookie_consent';

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var loaded = false;

  function loadGA() {
    if (loaded) return;
    loaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', GA_ID, { anonymize_ip: true });
  }

  function track(name, params) { if (loaded) gtag('event', name, params || {}); }

  // Market for each lead: the form's destination, otherwise the page being viewed
  var PAGE_MARKET = {
    'thailand-pi-dealers-th': 'thailand',
    'guide-impor-mobil-inggris-id': 'indonesia',
    'malaysia-recond-ms': 'malaysia',
    'hong-kong-dealers-zh': 'hong-kong'
  };
  function pageMarket() {
    var p = location.pathname.replace(/^.*\//, '').replace(/\.html$/, '');
    if (PAGE_MARKET[p]) return PAGE_MARKET[p];
    var m = p.match(/^(?:export|guide-import-car)-(.+)$/);
    return m ? m[1].replace(/-salvage$/, '') : 'general';
  }
  function slug(v) { return String(v || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  // WhatsApp reference code: tells you which page an enquiry came from, e.g. "(Ref: GUIDE-THAILAND)"
  function waRef() {
    var p = location.pathname.replace(/^.*\//, '').replace(/\.html$/, '');
    var fixed = { '': 'HOME', 'index': 'HOME', 'uk-cars-for-export': 'DEALS', 'trade-dealer-supply': 'TRADE', 'arrivals': 'ARRIVALS' };
    if (fixed[p] !== undefined) return fixed[p];
    if (/^guide-/.test(p)) return 'GUIDE-' + pageMarket().toUpperCase().replace(/^GENERAL$/, p.replace(/^guide-/, '').toUpperCase());
    if (/^export-/.test(p)) return 'EXP-' + p.replace(/^export-/, '').toUpperCase();
    return p.replace(/-export$/, '').toUpperCase();
  }
  function addWaRef(a) {
    var href = a.getAttribute('href'), i = href.indexOf('text='), code = '(Ref: ' + waRef() + ') ';
    var text = i > -1 ? decodeURIComponent(href.slice(i + 5).split('&')[0]) : '';
    if (text.indexOf('(Ref: ') > -1) return;
    a.setAttribute('href', href.split('?')[0] + '?text=' + encodeURIComponent(code + text));
  }

  // Lead tracking
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    var base = { page_path: location.pathname, market: pageMarket(), link_text: (a.textContent || '').trim().slice(0, 60) };
    if (href.indexOf('wa.me/') > -1) { addWaRef(a); track('whatsapp_click', base); }
    else if (href.indexOf('line.me/') > -1) track('line_click', base);
    else if (href.indexOf('mailto:') === 0) track('email_click', base);
  }, true);
  document.addEventListener('submit', function (e) {
    var f = e.target;
    var dest = f.querySelector && f.querySelector('[name="destination"]');
    var mkt = (dest && slug(dest.value)) || pageMarket();
    try { sessionStorage.setItem('ukcs_lead_market', mkt); } catch (err) {}
    track('enquiry_form_submit', { page_path: location.pathname, market: mkt, destination: dest ? dest.value : '' });
  }, true);

  // Consent banner
  function banner() {
    var css = document.createElement('style');
    css.textContent =
      '#ukcs-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:2000;max-width:560px;margin:0 auto;background:#f4f1ea;color:#111;border:1px solid #fff;border-top:4px solid #e07b20;border-radius:6px;padding:16px 18px;font-family:Barlow,Arial,sans-serif;font-size:.86rem;line-height:1.5;box-shadow:0 0 0 1px rgba(0,0,0,.4),0 12px 40px rgba(0,0,0,.75)}' +
      '#ukcs-consent p{margin:0 0 12px;text-wrap:balance}#ukcs-consent p span{text-wrap:balance}#ukcs-consent .b{display:flex;gap:10px;flex-wrap:wrap}' +
      '#ukcs-consent button{font-family:inherit;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:.8rem;padding:10px 18px;border-radius:3px;cursor:pointer;border:1px solid #e07b20}' +
      // Accept and Decline are the same size, both clearly buttons: refusing must be as easy as accepting (ICO guidance)
      '#ukcs-consent button.y,#ukcs-consent button.n{background:#0a0a0a!important;color:#fff!important;border-color:#0a0a0a!important;min-width:130px;min-height:44px}' +
      '#ukcs-consent button.n{background:#fff!important;color:#0a0a0a!important}#ukcs-consent button.n:hover{background:#e9e4da!important}' +
      '#ukcs-consent button.y:hover{background:#333!important}#ukcs-consent button:focus-visible{outline:2px solid #e07b20;outline-offset:2px}' +
      '#ukcs-consent .s{display:none}' +
      '@media(max-width:768px){#ukcs-consent{left:10px;right:10px;bottom:calc(80px + env(safe-area-inset-bottom,0px));padding:14px 16px 16px;font-size:1rem;line-height:1.45}' +
        '#ukcs-consent .l{display:none}#ukcs-consent .s{display:inline}' +
        '#ukcs-consent .b{flex-wrap:nowrap}#ukcs-consent button.y,#ukcs-consent button.n{flex:1 1 0;min-width:0;min-height:48px;font-size:.9rem}}' +
      // Desktop: one slim bar, text on the left and buttons on the right, clear of the WhatsApp button
      '@media(min-width:769px){html #ukcs-consent{left:96px;right:96px;bottom:24px;max-width:860px!important;display:flex;align-items:center;gap:28px;padding:16px 18px 16px 26px!important;border-radius:12px;border:1px solid rgba(224,123,32,.55)!important;box-shadow:0 14px 40px rgba(0,0,0,.6)!important;font-size:.95rem!important;line-height:1.45}' +
        'html #ukcs-consent p{margin:0;flex:1 1 auto;font-size:inherit;line-height:inherit}#ukcs-consent .t{display:block}#ukcs-consent .l b{display:block;font-size:1.08rem;font-weight:700;color:#111}' +
        'html #ukcs-consent .b{flex:0 0 auto;flex-wrap:nowrap}html #ukcs-consent .b button.y,html #ukcs-consent .b button.n{min-width:124px;min-height:48px;padding:10px 20px;border-radius:6px;font-size:.9rem}}';
    document.head.appendChild(css);
    var d = document.createElement('div');
    d.id = 'ukcs-consent';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Cookie consent');
    d.innerHTML = '<p><span class="l"><b>Are analytics cookies OK?</b><span class="t">Google Analytics shows us how visitors use our website. No advertising cookies.</span></span><span class="s">We use analytics cookies only, no advertising. Is that OK?</span></p>' +
      '<div class="b"><button class="y" type="button">Accept</button><button class="n" type="button">Decline</button></div>';
    document.body.appendChild(d);
    d.querySelector('.y').onclick = function () { store('granted'); d.remove(); loadGA(); };
    d.querySelector('.n').onclick = function () { store('denied'); d.remove(); };
  }

  // Footer link "Cookie settings" reopens the banner
  window.ukcsCookieSettings = function () { try { localStorage.removeItem(KEY); } catch (e) {} if (!document.getElementById('ukcs-consent')) banner(); };

  function start() {
    var c = stored();
    if (c === 'granted') loadGA();
    else if (c !== 'denied') banner();
    // Thank-you page = a completed enquiry
    if (/thank-you\.html$/.test(location.pathname)) {
      var leadMarket = 'general';
      try { leadMarket = sessionStorage.getItem('ukcs_lead_market') || 'general'; } catch (err) {}
      var fire = function () { track('generate_lead', { page_path: location.pathname, market: leadMarket, form: 'enquiry_thank_you' }); };
      if (loaded) setTimeout(fire, 800);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
