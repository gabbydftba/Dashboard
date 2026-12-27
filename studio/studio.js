// Fills the computer screen with Gabby's cut-outs, in three sliding layers.
(function () {
  var stickers = ['disco-ball', 'cherries', 'daisy', 'tennis-ball', 'floppy', 'chrome-knot'];
  var layersEl = document.getElementById('layers');
  var viewer = document.getElementById('viewer');
  var big = document.getElementById('big');

  function show(src, alt) {
    big.src = src; big.alt = alt || '';
    viewer.hidden = false;
    document.getElementById('close').focus();
  }
  function hide() { viewer.hidden = true; big.removeAttribute('src'); }
  viewer.addEventListener('click', hide);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });

  function build(designs) {
    var items = designs.map(function (d) {
      var size = /\bbig\b/i.test(d.from) ? 1.3 : /\bsmall\b/i.test(d.from) ? 0.7 : 1;
      return { src: 'cutouts/' + d.file, alt: 'Design by Gabby Poux', size: size, zoom: true };
    });
    // until there are enough designs, the 3D objects keep the screen full
    var i = 0;
    while (items.length < 9) {
      var s = stickers[i % stickers.length];
      items.push({ src: 'img/' + s + '.webp', alt: '', size: 0.8, zoom: false });
      i++;
    }
    // shuffle so each visit looks a little different
    for (var k = items.length - 1; k > 0; k--) {
      var j = Math.floor(Math.random() * (k + 1)); var t = items[k]; items[k] = items[j]; items[j] = t;
    }

    var setup = [
      { cls: 'l0', h: 0.34, gap: 0.08, secs: 70, top: -0.22 },
      { cls: 'l1', h: 0.48, gap: 0.12, secs: 46, top: 0.18 },
      { cls: 'l2', h: 0.62, gap: 0.18, secs: 30, top: 0.02 }
    ];
    setup.forEach(function (cfg, n) {
      var mine = items.filter(function (_, idx) { return idx % 3 === n; });
      if (!mine.length) mine = items.slice(0, 2);
      var layer = document.createElement('div');
      layer.className = 'layer ' + cfg.cls;
      layer.style.animationDuration = cfg.secs + 's';
      layer.style.top = (cfg.top * 100) + '%';
      // two copies so the loop never shows a seam
      for (var copy = 0; copy < 2; copy++) {
        mine.forEach(function (it, idx) {
          var b = document.createElement(it.zoom ? 'button' : 'span');
          b.className = 'item';
          b.style.height = (cfg.h * it.size * 100) + '%';
          b.style.marginRight = (cfg.gap * 100) + 'cqh';
          b.style.transform = 'rotate(' + ((idx % 2 ? 1 : -1) * (3 + idx % 4)) + 'deg) translateY(' + ((idx % 3) - 1) * 12 + '%)';
          var img = document.createElement('img');
          img.src = it.src; img.alt = copy ? '' : it.alt; img.loading = 'lazy'; img.decoding = 'async';
          b.appendChild(img);
          if (it.zoom) {
            b.type = 'button';
            b.setAttribute('aria-label', 'Open design');
            if (copy) b.tabIndex = -1;
            b.addEventListener('click', function () { show(it.src, it.alt); });
          } else b.setAttribute('aria-hidden', 'true');
          layer.appendChild(b);
        });
      }
      layersEl.appendChild(layer);
    });
  }

  fetch('designs.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : { designs: [] }; })
    .then(function (j) { build(j.designs || []); })
    .catch(function () { build([]); });
})();
