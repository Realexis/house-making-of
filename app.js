(() => {
  const D = window.MOF, story = document.getElementById('story');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LB = []; // lightbox list
  const okStamps = ['FIXED', 'PICKED'];
  const only = new URLSearchParams(location.search).get('only');

  function fig(it, opts = {}) {
    const f = el('div', 'fig' + (opts.cls ? ' ' + opts.cls : ''));
    const img = el('img'); img.loading = only ? 'eager' : 'lazy'; img.decoding = only ? 'sync' : 'async';
    img.src = opts.thumb ? it.t : it.src; img.alt = it.cap || '';
    if (opts.ar) img.style.aspectRatio = it.ar;
    f.appendChild(img);
    if (it.stamp) f.appendChild(el('div', 'stamp' + (okStamps.includes(it.stamp) ? ' ok' : '') + (opts.bigStamp ? ' big' : ''), esc(it.stamp)));
    const i = LB.push({ src: it.src, cap: it.cap }) - 1;
    f.addEventListener('click', () => openLB(i));
    return f;
  }
  function figure(it, opts) { const w = el('figure'); w.appendChild(fig(it, opts)); if (it.cap && !opts?.nocap) w.appendChild(el('figcaption', '', esc(it.cap))); return w; }
  function label(b, wrap) { if (b.label) wrap.appendChild(el('p', 'blabel', esc(b.label))); }

  // ---------- blocks
  const R = {
    duo(b, w) { label(b, w); const g = el('div', 'duo'); b.items.forEach(it => g.appendChild(figure(it, { cls: /cy_test|stone|autodesk/.test(it.src) ? 'photo' : '' }))); w.appendChild(g); },
    wide(b, w) { b.items.forEach(it => w.appendChild(figure(it, {}))); },
    grid(b, w) {
      label(b, w);
      const g = el('div', 'grid' + (b.dense ? ' dense' : '') + (b.cols ? ' c' + b.cols : '') + (/drawings|Release check|cut/i.test(b.label || '') ? ' draw' : ''));
      b.items.forEach(it => g.appendChild(figure(it, { thumb: true }))); w.appendChild(g);
    },
    facts(b, w) { const g = el('div', 'facts'); b.items.forEach(([n, t]) => g.appendChild(el('div', '', `<b>${esc(n)}</b><span>${esc(t)}</span>`))); w.appendChild(g); },
    cards(b, w) { const g = el('div', 'cards'); b.items.forEach(([n, t, k]) => g.appendChild(el('div', 'card ' + k, `<b>${esc(n)}</b><span>${esc(t)}</span>`))); w.appendChild(g); },
    callout(b, w) { const c = el('div', 'callout', `<div class="ic">${esc(b.icon || '!')}</div><div>${b.text}</div>`); w.appendChild(c); },
    flip(b, w) {
      label(b, w); const box = el('div', 'flip');
      const st = el('div', 'stage'); st.style.aspectRatio = b.items[0].ar; st.style.maxWidth = `calc(78vh * ${b.items[0].ar})`; st.style.margin = '0 auto'; const imgs = b.items.map((it, i) => { const im = el('img'); im.src = it.src; im.alt = it.cap; im.loading = only ? 'eager' : 'lazy'; st.appendChild(im); return im; });
      const base = LB.length; b.items.forEach(it => LB.push({ src: it.src, cap: it.cap }));
      let cur = 0; st.addEventListener('click', () => openLB(base + cur));
      const ctl = el('div', 'ctl'); const play = el('button', 'play', '▶'); play.setAttribute('aria-label', 'Play');
      const r = el('input'); r.type = 'range'; r.min = 0; r.max = b.items.length - 1; r.value = 0; r.setAttribute('aria-label', b.label || 'step');
      const lab = el('div', 'lab');
      const show = i => { cur = i; imgs.forEach((im, k) => im.classList.toggle('hidden', k !== i)); lab.innerHTML = `${esc(b.items[i].cap)}<small>${i + 1} / ${b.items.length}</small>`; r.value = i; };
      r.addEventListener('input', () => show(+r.value));
      let t = null; play.addEventListener('click', () => { if (t) { clearInterval(t); t = null; play.textContent = '▶'; return; } play.textContent = '❚❚'; show(0); t = setInterval(() => { if (cur === imgs.length - 1) { clearInterval(t); t = null; play.textContent = '▶'; return; } show(cur + 1); }, 800); });
      ctl.append(play, r, lab); box.append(st, ctl); show(b.items.length - 1); w.appendChild(box);
      if (b.note) w.appendChild(el('p', 'note', b.note));
    },
    slider(b, w) { label(b, w); w.appendChild(compare(b.a, b.b)); },
    pairs(b, w) {
      label(b, w); const pills = el('div', 'pills'); const holder = el('div');
      const show = (p, btn) => { pills.querySelectorAll('.pill').forEach(x => x.classList.remove('on')); btn.classList.add('on'); holder.innerHTML = '';
        holder.appendChild(compare({ src: `img/s10/${p.hero}_v3.jpg`, cap: 'Cycles' }, { src: `img/s10/${p.hero}_gpt.jpg`, cap: 'AI finish' }));
        holder.appendChild(el('p', 'note', `${p.hero} · ${esc(p.name)}`)); };
      b.items.forEach((p, i) => { const btn = el('button', 'pill', p.hero); btn.title = p.name; btn.onclick = () => show(p, btn); pills.appendChild(btn); if (i === 7) setTimeout(() => show(p, btn)); });
      w.append(pills, holder);
    },
    layouts(b, w) {
      const rooms = b.rooms; let tried = 0, failed = 0, left = 0;
      rooms.forEach(r => r.versions.forEach(v => { tried++; if (v.fails.length) failed++; left += v.left.length; }));
      w.appendChild(el('div', 'lay-sum', `<span><b>${tried}</b>layouts solved</span><span><b>${failed}</b>failed a hard check</span><span><b>${left}</b>pieces the solver refused to place</span><span><b>${rooms.length}</b>picked</span>`));
      const pills = el('div', 'pills'); const grid = el('div', 'lay');
      const show = (r, btn) => {
        pills.querySelectorAll('.pill').forEach(x => x.classList.remove('on')); btn.classList.add('on'); grid.innerHTML = '';
        r.versions.forEach(v => {
          const card = el('div', 'lv' + (v.pick ? ' pick' : ''));
          const it = { src: v.src, t: v.t, cap: `${r.name} ${v.v}` + (v.fails.length ? ' · ' + v.fails.join(', ') : ''), stamp: v.fails.length ? v.fails[0] + ' ❌' : (v.pick ? 'PICKED' : null) };
          card.appendChild(fig(it, { thumb: false }));
          const m = el('div', 'meta');
          m.innerHTML = `<div class="vid"><span>${v.v.toUpperCase()}</span><span style="color:${v.fails.length ? '#ff8a74' : v.pick ? '#8fd19b' : '#a59c8f'}">${v.fails.length ? 'FAILS' : v.pick ? '✓ PICKED' : '✓ passes'}</span></div>` +
            v.fails.map(f => `<span class="chip f">❌ ${esc(f)}</span>`).join('') +
            v.moved.map(f => `<span class="chip m">↔ moved ${esc(f)} out of the way</span>`).join('') +
            v.left.map(f => `<span class="chip">✕ ${esc(f)}</span>`).join('') +
            v.warn.map(f => `<span class="chip w">⚠ ${esc(f)}</span>`).join('');
          card.appendChild(m); grid.appendChild(card);
        });
      };
      rooms.forEach((r, i) => { const nf = r.versions.filter(v => v.fails.length).length; const btn = el('button', 'pill', esc(r.name) + (nf ? `<span class="x">${nf}✕</span>` : '')); btn.onclick = () => show(r, btn); pills.appendChild(btn); if (r.room === 'EnSuite') setTimeout(() => show(r, btn)); });
      w.append(pills, grid);
      w.appendChild(el('p', 'note', 'Grey chips are pieces the solver tried and gave up on: it logs why ("hits the bed", "blocks the door", "through the stairs"). ⚠ = the size checker disagreeing with the catalogue.'));
    },
    time(b, w) {
      label(b, w); const box = el('div', 'time'); const pills = el('div', 'pills');
      const st = el('div', 'stage'); const im = el('img'); st.appendChild(im);
      const ctl = el('div', 'flip'); const row = el('div', 'ctl'); const sun = el('div', 'sun'); const r = el('input'); r.type = 'range';
      const strip = el('div', 'strip'); row.append(r, sun); ctl.appendChild(row);
      let cam = null, i = 0;
      const set = k => { i = k; const f = cam.frames[k]; im.src = f.src; im.alt = cam.cam + ' ' + f.cap; sun.textContent = f.cap; r.value = k; strip.querySelectorAll('img').forEach((x, j) => x.classList.toggle('on', j === k)); };
      st.addEventListener('click', () => { const n = LB.push({ src: cam.frames[i].src, cap: cam.cam + ' · ' + cam.frames[i].cap }) - 1; openLB(n); });
      const pick = (c, btn) => { pills.querySelectorAll('.pill').forEach(x => x.classList.remove('on')); btn.classList.add('on'); cam = c; r.min = 0; r.max = c.frames.length - 1;
        strip.innerHTML = ''; c.frames.forEach((f, k) => { const t = el('img'); t.src = f.t; t.alt = f.cap; t.loading = 'lazy'; t.onclick = () => set(k); strip.appendChild(t); }); set(Math.min(i, c.frames.length - 1)); };
      r.addEventListener('input', () => set(+r.value));
      b.cams.forEach((c, k) => { const btn = el('button', 'pill', esc(c.cam)); btn.onclick = () => pick(c, btn); pills.appendChild(btn); if (k === (b.cams.length > 20 ? 14 : 3)) setTimeout(() => pick(c, btn)); });
      box.append(pills, st, ctl, strip); w.appendChild(box);
    },
    evo(b, w) {
      label(b, w); const box = el('div', 'evo');
      box.appendChild(el('div', 'row hdr', '<span></span><span>Cycles v1</span><span>Cycles v2</span><span>Cycles v3</span><span>AI finish</span><span>AI, fixed</span>'));
      b.rows.forEach(r => { const row = el('div', 'row'); row.appendChild(el('div', 'nm', `<b>${esc(r.hero)}</b>${esc(r.name)}`));
        const by = {}; r.frames.forEach(f => by[f.cap] = f);
        ['Cycles v1', 'Cycles v2', 'Cycles v3', 'AI finish', 'AI, fixed'].forEach(k => row.appendChild(by[k] ? fig(by[k], { thumb: true }) : el('div', '')));
        box.appendChild(row); });
      w.appendChild(box);
    },
    bloop(b, w) { const g = el('div', 'bloop'); b.items.forEach((it, i) => { const f = figure(it, { thumb: false, bigStamp: true }); f.style.setProperty('--rot', ((i * 37) % 5 - 2) * 0.6 + 'deg'); g.appendChild(f); }); w.appendChild(g); },
    stats(b, w) { const g = el('div', 'stats'); b.items.forEach(([big, what, sub], i) => { const s = el('div', 'stat', `<div class="big">${esc(big)}</div><div class="what">${esc(what)}</div><div class="sub">${esc(sub)}</div>`); s.dataset.i = String(i + 1).padStart(2, '0'); g.appendChild(s); }); w.appendChild(g); },
    finale(b, w) { const g = el('div', 'finale'); b.items.forEach(it => g.appendChild(fig(it))); w.appendChild(g);
      w.appendChild(el('p', 'end-line', 'Hundreds of rejected images, one frozen base, three branches, <em>one house you can walk into.</em>')); },
    tree(b, w) { const t = el('div', 'tree'); t.innerHTML = TREE; w.appendChild(t); },
  };

  function compare(a, b) {
    const c = el('div', 'cmp'); const ia = el('img'); ia.src = b.src; ia.alt = b.cap; ia.loading = 'lazy';
    const top = el('div', 'top'); const ib = el('img'); ib.src = a.src; ib.alt = a.cap; top.appendChild(ib);
    const bar = el('div', 'bar'); c.append(ia, top, bar, el('span', 'tag l', esc(a.cap)), el('span', 'tag r', esc(b.cap)));
    const set = x => { const r = c.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (x - r.left) / r.width)); top.style.clipPath = `inset(0 ${100 - p * 100}% 0 0)`; bar.style.left = p * 100 + '%'; };
    let drag = false;
    c.addEventListener('pointerdown', e => { drag = true; set(e.clientX); c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (drag || e.pointerType === 'mouse') set(e.clientX); });
    c.addEventListener('pointerup', () => drag = false);
    return c;
  }

  const TREE = `<svg viewBox="0 0 1100 420" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI,system-ui,sans-serif">
  <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a8073"/></marker></defs>
  <g stroke="#8a8073" stroke-width="1.6" fill="none" marker-end="url(#ar)">
    <path d="M150 175 H203"/><path d="M370 175 H423"/>
    <path d="M610 175 C645 175 645 85 683 85"/><path d="M610 175 C645 175 645 255 683 255"/>
    <path d="M770 292 V335"/><path d="M857 375 H895"/>
  </g>
  <text x="628" y="132" font-size="12" fill="#a59c8f" transform="rotate(-70 628 132)">in parallel</text>
  ${node(20, 138, 130, 'IFC file', 'from Revit · 199 MB', '#3a342d', '#a59c8f')}
  ${node(206, 138, 164, 'v1 base', 'clean rebuild · checked', '#4a3b22', '#d6a85c', 'FROZEN')}
  ${node(426, 138, 184, 'v2 centred', 'at 0,0,0 · door placeholder', '#4a3b22', '#d6a85c', 'FROZEN')}
  ${node(686, 48, 172, 'A · Viewer', 'browser walk-through', '#22343a', '#7fb7c9')}
  ${node(686, 218, 172, 'B · Detail', 'doors, roof, water, trees', '#2a3a26', '#8fd19b')}
  ${node(686, 338, 172, 'C · Furniture', '96 layouts · light · renders', '#3d2a22', '#e0916a')}
  ${node(898, 338, 182, 'Hero images', '20 Cycles + 20 AI finishes', '#3d2a22', '#e0916a')}
  <text x="780" y="320" font-size="11.5" fill="#8a8073">starts only after B passed its checks</text>
  </svg>`;
  function node(x, y, w, t, s, fill, col, badge) {
    return `<g><rect x="${x}" y="${y}" width="${w}" height="74" rx="10" fill="${fill}" stroke="${col}" stroke-opacity=".6"/>
      <text x="${x + 14}" y="${y + 31}" font-size="18" font-weight="600" fill="${col}">${t}</text>
      <text x="${x + 14}" y="${y + 53}" font-size="12" fill="#cfc6b8">${s}</text>
      ${badge ? `<g transform="translate(${x + w - 64} ${y - 12}) rotate(-6)"><rect width="66" height="22" rx="3" fill="#12110f" stroke="#e0412f" stroke-width="2"/><text x="33" y="15.5" font-size="11" font-weight="800" fill="#e0412f" text-anchor="middle" letter-spacing="1">${badge}</text></g>` : ''}</g>`;
  }

  // ---------- build page   (?only=<id> renders one chapter, for screenshots)
  if (only) { document.documentElement.classList.add('shot'); if (only !== 'top') document.getElementById('top').remove(); }
  const rail = document.getElementById('rail');
  D.sections.forEach(s => {
    if (only && s.id !== only) return;
    const sec = el('section', 'ch'); sec.id = 's-' + s.id;
    const head = el('div', 'ch-head reveal', `<div class="ch-num">${s.n}</div><div><p class="ch-kicker">${esc(s.kicker)}</p><h2>${esc(s.title)}</h2></div>` + (s.text ? `<p class="ch-text">${s.text}</p>` : ''));
    sec.appendChild(head);
    s.blocks.forEach(b => { const w = el('div', 'block reveal'); (R[b.type] || (() => {}))(b, w); sec.appendChild(w); });
    story.appendChild(sec);
    const a = el('a', '', `<i></i>${s.n}<span>${esc(s.title)}</span>`); a.href = '#s-' + s.id; rail.appendChild(a);
  });

  // hero mosaic + stats
  const mos = document.getElementById('mosaic');
  const pool = []; D.sections.forEach(s => s.blocks.forEach(b => (b.items || []).forEach(it => it && it.t && pool.push(it.t))));
  if (mos) for (let i = 0; i < 84; i++) { const im = el('img'); im.src = pool[(i * 7919) % pool.length]; im.alt = ''; mos.appendChild(im); }
  const num = D.sections.find(s => s.id === 'numbers').blocks[0].items;
  if (only) { document.querySelectorAll('img').forEach(i => i.loading = 'eager'); document.querySelectorAll('.reveal').forEach(x => x.classList.add('in')); }
  if (document.getElementById('heroStats')) document.getElementById('heroStats').innerHTML = [num[0], num[1], num[2], num[3]].map(([b, w]) => `<div>${esc(b)}<small>${esc(w)}</small></div>`).join('');
  document.getElementById('built').textContent = 'page built ' + D.built;

  // reveal + rail + progress
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(x => io.observe(x));
  const secs = [...document.querySelectorAll('section.ch')], links = [...rail.querySelectorAll('a')], bar = document.getElementById('progress');
  addEventListener('scroll', () => {
    const y = scrollY + innerHeight * .35; let k = -1; secs.forEach((s, i) => { if (s.offsetTop <= y) k = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === k));
    bar.style.width = (scrollY / (document.documentElement.scrollHeight - innerHeight) * 100) + '%';
  }, { passive: true });

  // lightbox
  const lb = document.getElementById('lb'), lbi = lb.querySelector('img'), lbc = lb.querySelector('figcaption'); let li = 0;
  function openLB(i) { li = i; lbi.src = LB[i].src; lbc.textContent = LB[i].cap || ''; lb.hidden = false; }
  const step = d => openLB((li + d + LB.length) % LB.length);
  lb.querySelector('.lb-x').onclick = () => lb.hidden = true;
  lb.querySelector('.lb-prev').onclick = () => step(-1); lb.querySelector('.lb-next').onclick = () => step(1);
  lb.addEventListener('click', e => { if (e.target === lb) lb.hidden = true; });
  addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') lb.hidden = true; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
})();
