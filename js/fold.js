/* Phones only: each question folds its answer away until tapped. Computers show everything open. */
(function () {
  if (!window.matchMedia || !matchMedia('(max-width:768px)').matches) return;
  [].forEach.call(document.querySelectorAll('main h3, main h4'), function (h) {
    if (!/\?\s*$/.test(h.textContent) || h.querySelector('a,button') || h.closest('a,form')) return;
    var els = [], n = h.nextElementSibling;
    while (n && /^(P|UL|OL|TABLE)$/.test(n.tagName)) { els.push(n); n = n.nextElementSibling; }
    if (!els.length) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = h.textContent.trim();
    b.setAttribute('aria-expanded', 'false');
    h.textContent = '';
    h.appendChild(b);
    h.classList.add('fold-q');
    els.forEach(function (e) { e.classList.add('folded', 'fold-a'); });
    var box = h.parentElement, grid = box.parentElement;
    if (box.children.length === 1 + els.length) {
      box.classList.add('fold-box');
      if (getComputedStyle(grid).display === 'grid') grid.classList.add('fold-grid');
    }
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open);
      els.forEach(function (e) { e.classList.toggle('folded', !open); });
    });
  });
})();
