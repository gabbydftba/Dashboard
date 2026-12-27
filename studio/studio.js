// Gabby's designs: sliding inside the old computer on the home page,
// and in roomy rows on the white "studio" page.
(function () {
  var stickers = ['disco-ball', 'cherries', 'daisy', 'tennis-ball', 'floppy', 'chrome-knot'];
  var gallery = document.body.dataset.page === 'gallery';
  var viewer = document.getElementById('viewer');
  var big = document.getElementById('big');

  var cap = document.getElementById('cap');
  function show(src, alt, name) {
    big.src = src; big.alt = alt || '';
    if (cap) cap.textContent = name || '';
    viewer.hidden = false;
    document.getElementById('close').focus();
  }
  function hide() { viewer.hidden = true; big.removeAttribute('src'); }
  viewer.addEventListener('click', hide);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });

  function items(designs) {
    var list = designs.map(function (d) {
      var size = /\bbig\b/i.test(d.from) ? 1.3 : /\bsmall\b/i.test(d.from) ? 0.7 : 1;
      var name = d.from.replace(/\.[a-z0-9]+$/i, '').replace(/\b(big|small|keep)\b/gi, '').replace(/\s+/g, ' ').trim()
        .replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      var kind = /patch|badge/i.test(name) ? 'Patch' : /wordmark|arc/i.test(name) ? 'Wordmark' : /mascot/i.test(name) ? 'Character' : 'Logo';
      return { src: 'thumbs/' + d.file, full: 'cutouts/' + d.file, alt: name + ', design by Gabby Poux', name: name, kind: kind, size: size, zoom: true };
    });
    // until there are enough designs, the 3D objects keep things full
    for (var i = 0; list.length < 9; i++) {
      list.push({ src: 'img/' + stickers[i % stickers.length] + '.webp', alt: '', size: 0.8, zoom: false });
    }
    for (var k = list.length - 1; k > 0; k--) { // shuffle each visit
      var j = Math.floor(Math.random() * (k + 1)); var t = list[k]; list[k] = list[j]; list[j] = t;
    }
    return list;
  }

  // one picture; the second copy only exists so the loop has no seam
  function piece(it, copy, idx, cfg) {
    var b = document.createElement(it.zoom ? 'button' : 'span');
    b.className = 'item';
    if (cfg) {
      b.style.height = (cfg.h * it.size * 100) + '%';
      b.style.marginRight = (cfg.gap * 100) + '%';
      b.style.transform = 'rotate(' + ((idx % 2 ? 1 : -1) * (3 + idx % 4)) + 'deg) translateY(' + ((idx % 3) - 1) * 12 + '%)';
    } else {
      b.style.height = (it.size * 100) + '%';
    }
    var img = document.createElement('img');
    img.src = it.src; img.alt = copy ? '' : it.alt; img.decoding = 'async';
    b.appendChild(img);
    if (it.zoom) {
      b.type = 'button';
      b.setAttribute('aria-label', 'Open design');
      if (copy) b.tabIndex = -1;
      b.addEventListener('click', function () { show(it.full || it.src, it.alt, it.name); });
    } else b.setAttribute('aria-hidden', 'true');
    return b;
  }

  function buildScreen(list) {
    var host = document.getElementById('layers');
    [
      { cls: 'l0', h: 0.34, gap: 0.06, secs: 70, top: -0.22 },
      { cls: 'l1', h: 0.48, gap: 0.08, secs: 46, top: 0.18 },
      { cls: 'l2', h: 0.62, gap: 0.12, secs: 30, top: 0.02 }
    ].forEach(function (cfg, n) {
      var mine = list.filter(function (_, idx) { return idx % 3 === n; });
      var layer = document.createElement('div');
      layer.className = 'layer ' + cfg.cls;
      layer.style.animationDuration = cfg.secs + 's';
      layer.style.top = (cfg.top * 100) + '%';
      layer.style.height = '100%';
      for (var copy = 0; copy < 2; copy++) mine.forEach(function (it, idx) { layer.appendChild(piece(it, copy, idx, cfg)); });
      host.appendChild(layer);
    });
  }

  function buildGallery(list) {
    var host = document.getElementById('rows');
    var real = list.filter(function (it) { return it.zoom; });
    if (real.length >= 3) list = real; // in the studio, only her work once there's enough
    // the shop grid lists every design, A to Z
    var grid = document.getElementById('grid');
    if (grid) {
      var all = list.filter(function (it) { return it.zoom; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
      document.getElementById('count').textContent = all.length + ' pieces';
      all.forEach(function (it) {
        var c = document.createElement('button');
        c.type = 'button'; c.className = 'card';
        c.innerHTML = '<span class="tile"><img loading="lazy" decoding="async" alt=""></span><span class="name"></span><span class="kind"></span>';
        c.querySelector('img').src = it.src; c.querySelector('img').alt = it.alt;
        c.querySelector('.name').textContent = it.name; c.querySelector('.kind').textContent = it.kind;
        c.addEventListener('click', function () { show(it.full || it.src, it.alt, it.name); });
        grid.appendChild(c);
      });
    }
    var n = 1;
    for (var r = 0; r < n; r++) {
      var mine = list.filter(function (_, idx) { return idx % n === r; });
      while (mine.length < 6) mine = mine.concat(mine);
      var row = document.createElement('div');
      row.className = 'row' + (r % 2 ? ' reverse' : '');
      var layer = document.createElement('div');
      layer.className = 'layer';
      layer.style.animationDuration = (mine.length * 5) + 's';
      for (var copy = 0; copy < 2; copy++) mine.forEach(function (it, idx) { layer.appendChild(piece(it, copy, idx, null)); });
      row.appendChild(layer); host.appendChild(row);
    }
  }

  function go(designs) { (gallery ? buildGallery : buildScreen)(items(designs)); }
  fetch('designs.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : { designs: [] }; })
    .then(function (j) { go(j.designs || []); })
    .catch(function () { go([]); });
})();
