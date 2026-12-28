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
      var name = d.from.split('/').pop().replace(/\.[a-z0-9]+$/i, '').replace(/\b(big|small|keep)\b/gi, '').replace(/\s+/g, ' ').trim()
        .replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      var kind = /patch|badge/i.test(name) ? 'Patch' : /wordmark|arc/i.test(name) ? 'Wordmark' : /mascot/i.test(name) ? 'Character' : 'Logo';
      return { drop: d.drop || '', src: 'thumbs/' + d.file, full: 'cutouts/' + d.file, alt: name + ', design by Gabby Poux', name: name, kind: kind, size: size, zoom: true };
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
      { cls: 'l0', h: 0.22, gap: 0.06, secs: 70, top: -0.22 },
      { cls: 'l1', h: 0.30, gap: 0.08, secs: 46, top: 0.18 },
      { cls: 'l2', h: 0.40, gap: 0.12, secs: 30, top: 0.02 }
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

  // studio: small designs floating around the top of the page
  function buildField(list) {
    var host = document.getElementById('field'); if (!host) return;
    var n = Math.min(list.length, 14), cols = window.innerWidth < 700 ? 3 : 5, rows = Math.ceil(n / cols);
    host.style.height = (rows * (window.innerWidth < 700 ? 120 : 160) + 40) + 'px';
    list.slice(0, n).forEach(function (it, i) {
      var b = piece(it, 0, i, null);
      b.classList.add('floaty');
      var c = i % cols, r = Math.floor(i / cols);
      b.style.left = ((c + 0.15 + Math.random() * 0.4) / cols * 100) + '%';
      b.style.top = ((r + 0.1 + Math.random() * 0.35) / rows * 100) + '%';
      b.style.height = '';
      b.style.animationDuration = (5 + Math.random() * 4).toFixed(1) + 's';
      b.style.animationDelay = (-Math.random() * 6).toFixed(1) + 's';
      host.appendChild(b);
    });
  }

  function buildGallery(list) {
    buildField(list.filter(function (it) { return it.zoom; }).length >= 3 ? list.filter(function (it) { return it.zoom; }) : list);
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
      row.appendChild(layer); if (host) host.appendChild(row);
    }
  }

  // a drop is one batch of uploads: a folder name, or the day they went up
  function dropName(id) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(id)) return id;
    return new Date(id + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }
  function buildDrops(designs) {
    var host = document.getElementById('drops'); if (!host) return;
    var groups = {};
    designs.forEach(function (d) { var k = d.drop || ''; if (!k) return; (groups[k] = groups[k] || []).push(d); });
    var keys = Object.keys(groups).sort().reverse();
    if (!keys.length) { host.parentNode.hidden = true; return; }
    keys.forEach(function (k) {
      var a = document.createElement('a');
      a.className = 'drop'; a.href = 'gallery.html?drop=' + encodeURIComponent(k);
      a.innerHTML = '<span class="covers"></span><span class="name"></span><span class="kind"></span>';
      groups[k].slice(0, 3).forEach(function (d) { var i = new Image(); i.src = 'thumbs/' + d.file; i.alt = ''; i.loading = 'lazy'; a.querySelector('.covers').appendChild(i); });
      a.querySelector('.name').textContent = 'Drop · ' + dropName(k);
      a.querySelector('.kind').textContent = groups[k].length + (groups[k].length === 1 ? ' piece' : ' pieces');
      host.appendChild(a);
    });
  }

  function go(designs) {
    var only = new URLSearchParams(location.search).get('drop');
    if (gallery && only) {
      designs = designs.filter(function (d) { return d.drop === only; });
      var h = document.querySelector('.g-intro h1'); if (h) h.textContent = dropName(only);
      var k = document.querySelector('.g-intro .kicker'); if (k) k.textContent = 'Drop · Gabby Poux';
      document.title = 'Drop: ' + dropName(only) + ' · Gabby Poux';
      var dr = document.getElementById('drops'); if (dr) dr.parentNode.hidden = true;
      var all = document.querySelector('.shop-head h2'); if (all) all.textContent = 'In this drop';
    } else if (gallery) buildDrops(designs);
    (gallery ? buildGallery : buildScreen)(items(designs));
  }
  fetch('designs.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : { designs: [] }; })
    .then(function (j) { go(j.designs || []); })
    .catch(function () { go([]); });
})();
