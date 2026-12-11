/* UK Car Source – Trading Application form.
   Answers go only to UK Car Source's own application service (never to a third-party form service).
   Progress is kept in this browser (localStorage) until the application is sent. */
(function () {
  'use strict';
  var LOCAL = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  var API = LOCAL ? 'http://localhost:8788' : 'https://ucs-apply.ucs-ops.workers.dev';
  var TURNSTILE_SITEKEY = LOCAL ? '1x00000000000000000000AA' : '0x4AAAAAAGrPKMy7O1VGWgPa';   // public key; the secret stays on the server
  var FORM_VERSION = 'TA-1.1 (Dec 2026)';     // must match the server
  var STORE = 'ucs-trading-application-v1';
  var MAX = 8 * 1024 * 1024;

  var DECL = [
    ['true', 'The information in this application and the documents provided are true, complete and not misleading.'],
    ['market', 'Vehicles bought from UK Car Source are for the company’s own use, or for resale to its customers in the destination countries stated in this application.'],
    ['sanctions_dest', 'No vehicle, part or related item bought from UK Car Source will be sold, supplied, re-exported or transferred, directly or indirectly, to Russia, Belarus or any other country, region, person or organisation subject to UK sanctions or trade restrictions.'],
    ['military', 'No vehicle will be used for military or paramilitary purposes, or supplied to anyone the company knows or suspects will use it for those purposes.'],
    ['not_listed', 'Neither the company nor any of its directors, owners or controllers is named on the UK Sanctions List or any other sanctions list, or is owned or controlled by anyone who is.'],
    ['own_behalf', 'The company is buying on its own behalf, and not for any undisclosed person or organisation.'],
    ['payments', 'All payments will come from the company’s own bank account named in this application. Any payment from another party, and any consignee other than the company, will be confirmed to UK Car Source in writing before payment or shipment.'],
    ['changes', 'The company will tell UK Car Source promptly of any change to its ownership, directors, bank details or destination countries.'],
    ['end_use', 'The company will provide a signed end-use statement, and any further documents reasonably requested, for any order.'],
    ['cancel', 'UK Car Source may refuse or cancel any order, without liability, if any information is false or incomplete, or if its own checks or its bank’s checks are not completed satisfactorily.'],
    ['no_obligation', 'Approval of this application does not oblige UK Car Source to accept any order. Each order is subject to its own checks and terms.']
  ];
  var DOCS = [
    ['registration', 'Company registration certificate or trade licence', 'req'],
    ['ownership', 'Document showing current directors and shareholders', 'req'],
    ['import_licence', 'Import licence or permit', 'lic'],
    ['id', 'Passport or ID of the main director or owner', 'opt'],
    ['bank', 'Bank letter or statement header (account name and bank only, hide the balance)', 'opt'],
    ['other', 'Anything else you would like to add', 'opt']
  ];
  var COUNTRIES = 'Afghanistan|Albania|Algeria|Andorra|Angola|Anguilla|Antigua and Barbuda|Argentina|Armenia|Australia|Austria|Azerbaijan|Bahamas|Bahrain|Bangladesh|Barbados|Belarus|Belgium|Belize|Benin|Bermuda|Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|British Virgin Islands|Brunei|Bulgaria|Burkina Faso|Burundi|Cambodia|Cameroon|Canada|Cape Verde|Cayman Islands|Central African Republic|Chad|Chile|China|Colombia|Comoros|Congo|Congo (Democratic Republic)|Cook Islands|Costa Rica|Côte d’Ivoire|Croatia|Cuba|Cyprus|Czech Republic|Denmark|Djibouti|Dominica|Dominican Republic|Ecuador|Egypt|El Salvador|Equatorial Guinea|Eritrea|Estonia|Eswatini|Ethiopia|Falkland Islands|Fiji|Finland|France|Gabon|Gambia|Georgia|Germany|Ghana|Gibraltar|Greece|Grenada|Guatemala|Guernsey|Guinea|Guinea-Bissau|Guyana|Haiti|Honduras|Hong Kong|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Isle of Man|Israel|Italy|Jamaica|Japan|Jersey|Jordan|Kazakhstan|Kenya|Kiribati|Kosovo|Kuwait|Kyrgyzstan|Laos|Latvia|Lebanon|Lesotho|Liberia|Libya|Liechtenstein|Lithuania|Luxembourg|Macao|Madagascar|Malawi|Malaysia|Maldives|Mali|Malta|Marshall Islands|Mauritania|Mauritius|Mexico|Micronesia|Moldova|Monaco|Mongolia|Montenegro|Montserrat|Morocco|Mozambique|Myanmar|Namibia|Nauru|Nepal|Netherlands|New Zealand|Nicaragua|Niger|Nigeria|North Korea|North Macedonia|Norway|Oman|Pakistan|Palau|Palestine|Panama|Papua New Guinea|Paraguay|Peru|Philippines|Poland|Portugal|Qatar|Romania|Russia|Rwanda|Saint Helena|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Samoa|San Marino|São Tomé and Príncipe|Saudi Arabia|Senegal|Serbia|Seychelles|Sierra Leone|Singapore|Slovakia|Slovenia|Solomon Islands|Somalia|South Africa|South Korea|South Sudan|Spain|Sri Lanka|Sudan|Suriname|Sweden|Switzerland|Syria|Taiwan|Tajikistan|Tanzania|Thailand|Timor-Leste|Togo|Tonga|Trinidad and Tobago|Tunisia|Turkey|Turkmenistan|Turks and Caicos Islands|Tuvalu|Uganda|Ukraine|United Arab Emirates|United Kingdom|United States|Uruguay|Uzbekistan|Vanuatu|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe'.split('|');
  var STEP_NAMES = ['', 'Company details', 'Directors, owners and main contact', 'Bank and payment', 'Shipping and end use', 'Documents', 'Check and sign'];

  var form = document.getElementById('ta-form');
  if (!form) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var state = load() || { started: Date.now(), step: 1, v: {}, rep: { directors: [{}], owners: [{}] }, uploads: {}, decl: {} };
  if (!state.rep.directors || !state.rep.directors.length) state.rep.directors = [{}];
  if (!state.rep.owners || !state.rep.owners.length) state.rep.owners = [{}];
  // Upload keys last a day on the server; older ones are dropped so the applicant re-uploads.
  Object.keys(state.uploads).forEach(function (t) { if (!state.uploads[t] || Date.now() - state.uploads[t].at > 20 * 3600e3) delete state.uploads[t]; });

  function load() { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; } }
  var saveTimer;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} }, 250); }

  // ---------- Build dynamic parts ----------
  var countryOpts = '<option value="">Choose</option>' + COUNTRIES.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
  $$('select[data-countries]').forEach(function (s) { s.innerHTML = countryOpts; });

  function renderRep(box) {
    var list = box.getAttribute('data-list');
    var cols = box.getAttribute('data-cols').split('|').map(function (c) { var p = c.split(':'); return { k: p[0], label: p[1], kind: p[2] || '' }; });
    var rows = state.rep[list];
    box.innerHTML = rows.map(function (r, i) {
      return '<div class="ta-card"><div class="ta-card-h"><span>' + (list === 'directors' ? 'Director ' : 'Owner ') + (i + 1) + '</span>' +
        (rows.length > 1 ? '<button type="button" class="ta-link" data-del="' + i + '">Remove</button>' : '') + '</div><div class="ta-3">' +
        cols.map(function (c) {
          var id = list + '-' + i + '-' + c.k;
          var input = c.kind === 'country'
            ? '<select id="' + id + '" data-rep="' + list + '" data-i="' + i + '" data-f="' + c.k + '">' + countryOpts + '</select>'
            : '<input id="' + id + '" data-rep="' + list + '" data-i="' + i + '" data-f="' + c.k + '" maxlength="' + (c.kind === 'pct' ? 6 : 200) + '"' +
              (c.kind === 'pct' ? ' inputmode="decimal" placeholder="25 to 100"' : '') + '>';
          return '<div class="ta-row"><label for="' + id + '">' + esc(c.label) + '</label>' + input + '</div>';
        }).join('') + '</div></div>';
    }).join('');
    $$('[data-rep]', box).forEach(function (el) { el.value = rows[+el.dataset.i][el.dataset.f] || ''; });
    $$('[data-del]', box).forEach(function (b) { b.onclick = function () { rows.splice(+b.dataset.del, 1); renderRep(box); save(); }; });
    var add = $('[data-add="' + box.id + '"]');
    if (add) add.hidden = rows.length >= +box.dataset.max;
  }
  $$('.ta-rep').forEach(renderRep);
  $$('[data-add]').forEach(function (b) {
    b.onclick = function () { var box = document.getElementById(b.dataset.add); state.rep[box.dataset.list].push({}); renderRep(box); save();
      var last = $$('[data-rep]', box); var f = last[last.length - box.getAttribute('data-cols').split('|').length]; if (f) f.focus(); };
  });

  $('#ta-decl').innerHTML = DECL.map(function (d, i) {
    return '<label class="ta-check ta-decl"><input type="checkbox" data-decl="' + d[0] + '" required> <span><b>' + (i + 1) + '.</b> ' + esc(d[1]) + '</span></label>';
  }).join('');

  function renderDocs() {
    var lic = state.v['company.licence_needed'] === 'yes';
    $('#ta-docs').innerHTML = DOCS.map(function (d) {
      var need = d[2] === 'req' || (d[2] === 'lic' && lic);
      if (d[2] === 'lic' && !lic) return '';
      var u = state.uploads[d[0]];
      return '<div class="ta-doc" data-doc="' + d[0] + '"><div class="ta-doc-t"><b>' + esc(d[1]) + '</b> ' + (need ? '<span class="ta-req">Required</span>' : '<span class="ta-opt">Optional</span>') + '</div>' +
        '<div class="ta-doc-s">' + (u ? '<span class="ta-ok">✓ ' + esc(u.name) + ' (' + kb(u.size) + ')</span> <button type="button" class="ta-link" data-rm="' + d[0] + '">Remove</button>'
          : '<label class="ta-file"><input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-up="' + d[0] + '" aria-label="' + esc(d[1]) + '"><span>Choose file</span></label> <span class="ta-prog" id="prog-' + d[0] + '" aria-live="polite">' + esc(upMsg[d[0]] || '') + '</span>') + '</div></div>';
    }).join('');
    $$('[data-up]').forEach(function (inp) { inp.onchange = function () { if (inp.files[0]) upload(inp.dataset.up, inp.files[0]); }; });
    $$('[data-rm]').forEach(function (b) { b.onclick = function () { delete state.uploads[b.dataset.rm]; save(); renderDocs(); }; });
  }
  var upMsg = {};
  function kb(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }

  // ---------- Field binding ----------
  function fieldVal(el) { return el.type === 'checkbox' ? el.checked : el.value; }
  $$('[data-k]', form).forEach(function (el) {
    var k = el.dataset.k;
    if (k in state.v) { if (el.type === 'checkbox') el.checked = !!state.v[k]; else el.value = state.v[k]; }
    else state.v[k] = fieldVal(el);
    el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input', function () { state.v[k] = fieldVal(el); el.classList.remove('ta-bad'); conditions(); save(); });
  });
  $$('[data-decl]').forEach(function (el) {
    el.checked = !!state.decl[el.dataset.decl];
    el.addEventListener('change', function () { state.decl[el.dataset.decl] = el.checked; save(); });
  });
  form.addEventListener('input', function (e) {
    var el = e.target;
    if (el.dataset && el.dataset.rep) { state.rep[el.dataset.rep][+el.dataset.i][el.dataset.f] = el.value; el.classList.remove('ta-bad'); save(); }
  });
  form.addEventListener('change', function (e) {
    var el = e.target;
    if (el.dataset && el.dataset.rep) { state.rep[el.dataset.rep][+el.dataset.i][el.dataset.f] = el.value; el.classList.remove('ta-bad'); save(); }
  });
  $('#ct-dir').addEventListener('change', function () {
    if (!this.checked) return;
    var d = state.rep.directors[0] || {};
    [['ct-name', d.name], ['ct-pos', d.position]].forEach(function (p) { var el = document.getElementById(p[0]); if (p[1]) { el.value = p[1]; state.v[el.dataset.k] = p[1]; } });
    save();
  });
  $('#b-swift').addEventListener('input', function () { var p = this.selectionStart; this.value = this.value.toUpperCase().replace(/\s+/g, ''); state.v['bank.swift'] = this.value; try { this.setSelectionRange(p, p); } catch (e) {} });

  function conditions() {
    $$('[data-if]').forEach(function (box) {
      var p = box.dataset.if.split(':'), el = document.getElementById(p[0]);
      var show = el.type === 'checkbox' ? (el.checked === (p[1] === 'on')) : el.value === p[1];
      box.hidden = !show;
      $$('input,select,textarea', box).forEach(function (f) { if (f.dataset.k || f.dataset.rep) f.disabled = !show; });
    });
  }
  conditions();

  // ---------- Steps ----------
  function stepEl(n) { return $('.ta-step[data-step="' + n + '"]'); }
  function show(n, focus) {
    state.step = n; save();
    $$('.ta-step').forEach(function (f) { f.hidden = +f.dataset.step !== n; });
    $$('#ta-steps li').forEach(function (li) { var s = +li.dataset.s; li.className = s < n ? 'done' : s === n ? 'cur' : ''; if (s === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    $('#ta-bar').style.width = (n / 6 * 100) + '%';
    $('#ta-stepname').textContent = 'Step ' + n + ' of 6 · ' + STEP_NAMES[n];
    $('#ta-back').style.visibility = n === 1 ? 'hidden' : 'visible';
    $('#ta-next').textContent = n === 6 ? 'Send application' : 'Continue';
    alertBox('');
    if (n === 5) renderDocs();
    if (n === 6) { renderReview(); turnstile(); }
    if (focus) { var top = $('.ta-main'); window.scrollTo({ top: top.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' }); }
  }

  function check(n) {
    var bad = [];
    $$('input,select,textarea', stepEl(n)).forEach(function (f) {
      if (f.disabled || f.type === 'file' || f.closest('[hidden]')) return;
      var mustFill = f.required || (f.dataset.rep && f.dataset.rep === 'directors') || (f.dataset.rep === 'owners' && !state.v.no_owner_25 && !state.v['company.has_parent']);
      var empty = f.type === 'checkbox' ? !f.checked : !String(f.value).trim();
      var wrong = !empty && !f.checkValidity();
      if (f.type === 'date' && !empty && (new Date(f.value) > new Date() || f.value < '1850-01-01')) wrong = true;
      if (f.dataset.f === 'pct' && !empty) { var p = parseFloat(String(f.value).replace('%', '')); if (!(p >= 25 && p <= 100)) wrong = true; }
      if ((mustFill && empty) || wrong) { f.classList.add('ta-bad'); bad.push(f); }
    });
    // Conditional fields that become required when shown.
    $$('[data-if]:not([hidden]) [data-k]', stepEl(n)).forEach(function (f) { if (f.type !== 'checkbox' && !String(f.value).trim() && !/years|website|trading_name|tax_number/.test(f.dataset.k)) { f.classList.add('ta-bad'); if (bad.indexOf(f) < 0) bad.push(f); } });
    if (n === 5) {
      var lic = state.v['company.licence_needed'] === 'yes';
      var miss = DOCS.filter(function (d) { return (d[2] === 'req' || (d[2] === 'lic' && lic)) && !state.uploads[d[0]]; });
      if (miss.length) { alertBox('Please upload: ' + miss.map(function (d) { return d[1]; }).join('; ') + '. If you cannot, email them to sales@ukcarsource.com quoting your company name.'); if (!confirmSkip) { confirmSkip = true; return false; } }
    }
    if (bad.length) { alertBox(n === 6 ? 'Please tick every statement and complete the signature.' : 'Please complete the highlighted answers.'); bad[0].focus(); return false; }
    return true;
  }
  var confirmSkip = false;

  function alertBox(msg) { var a = $('#ta-alert'); a.hidden = !msg; a.innerHTML = msg ? esc(msg).replace(/\n/g, '<br>') : ''; }

  $('#ta-next').onclick = function () {
    var n = state.step;
    if (!check(n)) return;
    if (n < 6) { if (n !== 5) confirmSkip = false; show(n + 1, true); } else send();
  };
  $('#ta-back').onclick = function () { if (state.step > 1) show(state.step - 1, true); };
  $$('#ta-steps li').forEach(function (li) { li.onclick = function () { var s = +li.dataset.s; if (s < state.step) show(s, true); }; });
  $('#ta-clear').onclick = function () {
    if (this.dataset.sure !== '1') { this.dataset.sure = '1'; this.textContent = 'press again to clear everything'; return; }
    try { localStorage.removeItem(STORE); } catch (e) {} location.reload();
  };

  // ---------- Review ----------
  function renderReview() {
    var v = state.v;
    function row(k, val) { return val ? '<dt>' + esc(k) + '</dt><dd>' + esc(val) + '</dd>' : ''; }
    function sec(title, step, body) { return '<div class="ta-rv"><div class="ta-rv-h"><b>' + title + '</b><button type="button" class="ta-link" data-go="' + step + '">Edit</button></div><dl>' + body + '</dl></div>'; }
    var people = function (list, f) { return state.rep[list].filter(function (r) { return r.name; }).map(f).join('; '); };
    $('#ta-review').innerHTML =
      sec('Company', 1, row('Name', v['company.legal_name']) + row('Country', v['company.country']) + row('Registration no.', v['company.reg_number']) + row('Set up on', v['company.incorporated']) + row('Tax / VAT no.', v['company.tax_number']) + row('Business', v['company.business_type'] === 'Other' ? v['company.business_other'] : v['company.business_type'])) +
      sec('People', 2, row('Directors', people('directors', function (r) { return r.name + ' (' + (r.position || '') + ')'; })) +
        row('Parent company', v['company.has_parent'] ? [v['company.parent_name'], v['company.parent_country']].filter(Boolean).join(', ') : '') +
        row('Owners 25%+', v.no_owner_25 ? 'None. ' + (v.no_owner_reason || '') : people('owners', function (r) { return r.name + ' ' + (r.pct || '') + '%'; })) +
        row('Main contact', [v['contact.name'], v['contact.email'], v['contact.phone']].filter(Boolean).join(', '))) +
      sec('Bank', 3, row('Bank', [v['bank.bank_name'], v['bank.bank_country']].filter(Boolean).join(', ')) + row('Account name', v['bank.account_name']) + row('SWIFT', v['bank.swift']) + row('Payment', v['bank.payment_method'])) +
      sec('Shipping', 4, row('Countries', v['shipping.countries']) + row('Vehicles are for', v['shipping.end_use']) + row('Volume', v['shipping.volume'])) +
      sec('Documents', 5, row('Uploaded', Object.keys(state.uploads).map(function (t) { return state.uploads[t].name; }).join(', ') || 'None'));
    $$('[data-go]').forEach(function (b) { b.onclick = function () { show(+b.dataset.go, true); }; });
    $('#ta-date').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // ---------- Uploads ----------
  function shrink(file) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png)$/.test(file.type) || file.size < 1.5 * 1048576 || !window.createImageBitmap) return resolve(file);
      createImageBitmap(file).then(function (img) {
        var s = Math.min(1, 2400 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { resolve(b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.85);
      }).catch(function () { resolve(file); });
    });
  }
  function upload(type, file) {
    var prog = { set textContent(m) { upMsg[type] = m; var el = document.getElementById('prog-' + type); if (el) el.textContent = m; } };
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name) && !/^(application\/pdf|image\/(jpeg|png))$/.test(file.type)) { prog.textContent = 'Please choose a PDF, JPG or PNG.'; return; }
    prog.textContent = 'Preparing…';
    shrink(file).then(function (f) {
      if (f.size > MAX) { prog.textContent = 'This file is over 8 MB. Please choose a smaller copy.'; return; }
      var x = new XMLHttpRequest();
      x.open('POST', API + '/upload?type=' + encodeURIComponent(type));
      x.setRequestHeader('content-type', 'application/octet-stream');
      x.setRequestHeader('x-file-name', encodeURIComponent(f.name.slice(0, 100)));
      x.upload.onprogress = function (e) { if (e.lengthComputable) prog.textContent = 'Uploading ' + Math.round(e.loaded / e.total * 100) + '%'; };
      x.onload = function () {
        var r = {}; try { r = JSON.parse(x.responseText); } catch (e) {}
        if (x.status === 200 && r.ok) { upMsg[type] = ''; state.uploads[type] = { id: r.id, key: r.key, name: r.name, size: r.size, at: Date.now() }; save(); renderDocs(); }
        else prog.textContent = r.error || 'Upload failed. Please try again.';
      };
      x.onerror = function () { prog.textContent = 'Upload failed. Check your connection and try again.'; };
      x.send(f);
    });
  }

  // ---------- Bot check (only once Turnstile is set up) ----------
  var tsToken = '', tsId;
  function turnstile() {
    if (!TURNSTILE_SITEKEY || /^TURNSTILE_/.test(TURNSTILE_SITEKEY) || window.__tsLoaded) return;
    window.__tsLoaded = true;
    window.onTs = function () { tsId = window.turnstile.render('#ta-turnstile', { sitekey: TURNSTILE_SITEKEY, action: 'apply', theme: 'dark', callback: function (t) { tsToken = t; }, 'expired-callback': function () { tsToken = ''; window.turnstile.reset(tsId); } }); };
    var s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTs&render=explicit'; s.async = true; document.head.appendChild(s);
  }

  // ---------- Send ----------
  function payload() {
    var data = { form_version: FORM_VERSION, company: {}, contact: {}, bank: {}, shipping: {}, signer: {} };
    Object.keys(state.v).forEach(function (k) {
      var el = $('[data-k="' + k + '"]'); if (el && el.disabled) return;
      var p = k.split('.'); if (p.length === 2) data[p[0]][p[1]] = state.v[k]; else data[k] = state.v[k];
    });
    data.directors = state.rep.directors; data.owners = data.no_owner_25 ? [] : state.rep.owners;
    data.declarations = DECL.filter(function (d) { return state.decl[d[0]]; }).map(function (d) { return d[0]; });
    return data;
  }
  function send() {
    var btn = $('#ta-next'); btn.disabled = true; btn.textContent = 'Sending…';
    var files = Object.keys(state.uploads).map(function (t) { return { id: state.uploads[t].id, key: state.uploads[t].key }; });
    fetch(API + '/submit', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: payload(), files: files, started: state.started, website_url: $('#ta-hp').value, turnstile: tsToken }) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (r) {
        if (r.ok) {
          try { localStorage.removeItem(STORE); } catch (e) {}
          form.hidden = true; $('#ta-steps').hidden = true; $('.ta-bar').hidden = true; $('#ta-stepname').hidden = true;
          $('#ta-ref').textContent = r.ref; var d = $('#ta-done'); d.hidden = false; d.focus();
          window.scrollTo({ top: d.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' });
          if (window.gtag) window.gtag('event', 'trading_application_sent');
          return;
        }
        tsToken = ''; if (window.turnstile && tsId !== undefined) window.turnstile.reset(tsId);     // each check works once
        btn.disabled = false; btn.textContent = 'Send application';
        alertBox((r.error || 'Something went wrong. Your answers are still here: please try again.') + (r.errors ? '\n• ' + r.errors.join('\n• ') : ''));
      })
      .catch(function () { btn.disabled = false; btn.textContent = 'Send application'; alertBox('Could not reach our server. Your answers are still here: check your connection and try again.'); });
  }

  show(state.step || 1, false);
})();
