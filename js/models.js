// Make-then-model picker for enquiry forms marked data-models="1".
// Without JavaScript the plain "Model" text box still works. The answer is still sent as one "model" field.
(function () {
  var M = {
    'Land Rover / Range Rover': ['Defender 90', 'Defender 110', 'Defender 130', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Sport', 'Range Rover Velar', 'Range Rover Evoque'],
    'Toyota': ['Land Cruiser', 'Hilux', 'Proace', 'Proace City', 'RAV4', 'C-HR', 'Corolla', 'Yaris', 'Yaris Cross', 'Prius', 'bZ4X', 'GR Supra', 'GR86'],
    'Lexus': ['LBX', 'UX', 'NX', 'RX', 'RZ', 'ES', 'LM', 'LC'],
    'Porsche': ['911', 'Cayenne', 'Cayenne Coupé', 'Macan', 'Panamera', 'Taycan', '718 Cayman', '718 Boxster'],
    'Mercedes-Benz': ['A-Class', 'C-Class', 'E-Class', 'S-Class', 'CLA', 'CLE', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'G-Class', 'AMG GT', 'EQA', 'EQB', 'EQE', 'EQS', 'V-Class', 'Vito', 'Sprinter'],
    'BMW': ['1 Series', '2 Series', '3 Series', '4 Series', '5 Series', '7 Series', '8 Series', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'XM', 'iX', 'i4', 'i5', 'i7', 'M2', 'M3', 'M4', 'M5', 'Z4'],
    'Bentley': ['Bentayga', 'Continental GT', 'Continental GTC', 'Flying Spur'],
    'Rolls-Royce': ['Cullinan', 'Ghost', 'Phantom', 'Spectre'],
    'Audi': ['A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q2', 'Q3', 'Q4 e-tron', 'Q5', 'Q6 e-tron', 'Q7', 'Q8', 'Q8 e-tron', 'e-tron GT', 'RS 3', 'RS 6', 'R8'],
    'Volkswagen': ['Polo', 'Golf', 'T-Cross', 'T-Roc', 'Tiguan', 'Touareg', 'Passat', 'ID.3', 'ID.4', 'ID. Buzz', 'Amarok', 'Caddy', 'Transporter', 'Crafter'],
    'Kia': ['Picanto', 'Ceed', 'XCeed', 'Stonic', 'Niro', 'Sportage', 'Sorento', 'EV6', 'EV9'],
    'Hyundai': ['i10', 'i20', 'i30', 'Bayon', 'Kona', 'Tucson', 'Santa Fe', 'Ioniq 5', 'Ioniq 6'],
    'Mazda': ['Mazda2', 'Mazda3', 'CX-30', 'CX-5', 'CX-60', 'CX-80', 'MX-5'],
    'Nissan': ['Micra', 'Juke', 'Qashqai', 'X-Trail', 'Leaf', 'Ariya', 'Navara'],
    'Mitsubishi': ['ASX', 'Eclipse Cross', 'Outlander', 'L200', 'Shogun'],
    'Honda': ['Jazz', 'Civic', 'HR-V', 'ZR-V', 'CR-V'],
    'Ford': ['Fiesta', 'Focus', 'Puma', 'Kuga', 'Explorer', 'Mustang', 'Mustang Mach-E', 'Ranger', 'Transit Custom', 'Transit'],
    'Jaguar': ['F-Pace', 'E-Pace', 'I-Pace', 'XE', 'XF', 'F-Type'],
    'Volvo': ['EX30', 'XC40', 'XC60', 'XC90', 'EX90', 'S60', 'S90', 'V60', 'V90'],
    'Mini': ['Hatch', 'Countryman', 'Aceman', 'Clubman', 'Convertible'],
    'Aston Martin': ['DBX', 'DB12', 'Vantage', 'Vanquish', 'DBS'],
    'McLaren': ['Artura', '750S', 'GTS', '720S'],
    'Ferrari': ['Purosangue', 'Roma', '296 GTB', '296 GTS', 'SF90', '12Cilindri', '812', 'F8'],
    'Lamborghini': ['Urus', 'Huracán', 'Revuelto'],
    'DAF': ['XF', 'XG', 'CF', 'LF'],
    'Scania': ['R series', 'S series', 'G series', 'P series'],
    'MAN': ['TGX', 'TGS', 'TGM', 'TGL'],
    'Isuzu': ['D-Max', 'N-Series', 'F-Series']
  };
  var OTHER = 'Other model', UNSURE = 'Not sure, I will describe it';

  function enhance(f) {
    var make = f.querySelector('select[name="make"]'), model = f.querySelector('input[name="model"]');
    if (!make || !model) return;
    var box = model.parentNode, label = box.querySelector('label');
    var pick = document.createElement('select');
    pick.id = model.id; model.id = model.id + '-value';
    pick.required = true; model.required = false; model.type = 'hidden';
    pick.setAttribute('style', make.getAttribute('style') || ''); pick.className = make.className;
    if (label) label.textContent = 'Model';
    box.insertBefore(pick, model);

    var more = box.cloneNode(false), moreLabel = label ? label.cloneNode(false) : document.createElement('label');
    var detail = document.createElement('input');
    detail.type = 'text'; detail.id = pick.id + '-detail'; detail.maxLength = 100; detail.autocomplete = 'off';
    detail.setAttribute('style', (f.querySelector('input[type="text"],input[type="email"]') || make).getAttribute('style') || '');
    detail.className = (f.querySelector('input[type="text"]') || make).className;
    moreLabel.htmlFor = detail.id;
    more.appendChild(moreLabel); more.appendChild(detail);
    box.parentNode.insertBefore(more, box.nextSibling);

    function opt(v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t || v; return o; }
    function fill() {
      var list = M[make.value] || [], keep = pick.value;
      pick.textContent = '';
      pick.appendChild(opt('', make.value ? 'Select model' : 'Choose a make first'));
      list.forEach(function (m) { pick.appendChild(opt(m)); });
      pick.appendChild(opt(OTHER)); pick.appendChild(opt(UNSURE));
      pick.disabled = !make.value;
      if (keep && [].some.call(pick.options, function (o) { return o.value === keep; })) pick.value = keep;
      sync();
    }
    function sync() {
      var v = pick.value, d = detail.value.trim();
      var other = v === OTHER, unsure = v === UNSURE;
      moreLabel.textContent = other ? 'Which model?' : unsure ? 'Describe what you need' : 'Version or details (optional)';
      detail.placeholder = other ? 'Type the model' : unsure ? 'e.g. 7 seats, diesel, 2018 or newer, under £15,000' : 'e.g. Carrera S, black, 2023 or newer';
      detail.required = other || unsure;
      model.value = (unsure ? (d ? 'Not sure: ' + d : '') : other ? d : (v + (d ? ' ' + d : ''))).slice(0, 120);
    }
    make.addEventListener('change', fill);
    pick.addEventListener('change', sync);
    detail.addEventListener('input', sync);
    f.addEventListener('submit', sync, true);
    fill();
  }
  function start() { document.querySelectorAll('form[data-models="1"]').forEach(enhance); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
