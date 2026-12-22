'use strict';
// Puts the pieces from layout.js on the page. Everything opens, everything can be dragged.

// What the labelled pieces lead to.
const stickers = {
  mask: {name: 'ImageMasker', link: 'https://imagemasker.github.io/', shot: 'open-imagemasker'},
  hoopoe: {name: 'Tweetmoder', link: 'https://github.com/cpc2/tweetmoder', shot: 'open-tweetmoder'},
  detective: {name: 'Nutrimaxxer', link: 'https://nutrimaxxer.cpc2.org/', shot: 'open-nutrimaxxer'},
  pc: {name: 'desktop.html', link: 'https://github.com/cpc2/desktop.html', shot: 'open-desktop'},
  issue: {name: 'The Next Century', label: 1.23, link: 'https://cpc2.org/next-century/', shot: 'open-next-century'},
  birds: {name: 'Twitter', label: 1.17, link: 'https://x.com/sipsy22'},
  cup: {name: 'Ko-fi', link: 'https://ko-fi.com/sipsy'},
  snoo: {name: 'PictureGame', label: .98, link: 'https://www.reddit.com/r/PictureGame/', shot: 'open-picturegame'},
  phone: {name: 'Boombot Ring', ring: true},
  disks: {name: 'GitHub', link: 'https://github.com/cpc2'},
};
const letters = ['nebula', 'minerals', 'torus', 'goose'];
const looks = ['win', 'mac', 'motif'];
const backdrops = ['plasma', 'infinity', 'pinkgrid', 'nebula', 'thermal', 'chessroom', 'cells', 'town'];

const stage = document.getElementById('stage');
const board = document.getElementById('board');
const desk = document.getElementById('windows');
const ringWindow = document.getElementById('ring-window');
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

function make(tag, name, text) {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
}
function picture(name) {
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.src = 'art/' + name + '.avif';
  return img;
}

function masthead(rows) {
  const wide = rows[0].length * 300;
  let defs = '', text = '', n = 0;
  rows.forEach((row, r) => {
    const strip = [...row].map((_, i) =>
      `<image href="art/letter-${letters[n++]}.avif" x="${i * 300}" y="${r * 300}" width="301" height="300" preserveAspectRatio="xMidYMid slice"/>`).join('');
    defs += `<pattern id="ink${r}" patternUnits="userSpaceOnUse" width="${wide}" height="${rows.length * 300}">${strip}</pattern>`;
    const line = extra => `<text x="0" y="${284 + r * 300}" font-size="380" textLength="${wide}" lengthAdjust="spacingAndGlyphs" ${extra}>${row}</text>`;
    text += line('class="halo"') + line(`fill="url(#ink${r})"`);
  });
  const title = make('h1');
  title.setAttribute('aria-label', 'cpc2');
  title.innerHTML = `<svg viewBox="-14 -8 ${wide + 28} ${rows.length * 300 + 8}" aria-hidden="true"><defs>${defs}</defs>${text}</svg>`;
  return title;
}

let current, pieces = [], titleBox, scale = 1, left = 0, up = 0, front = 1000;

// One board for wide screens, one for tall ones. It is only ever scaled as a whole.
function fit() {
  const W = stage.clientWidth, H = stage.clientHeight, name = W / H < .95 ? 'tall' : 'wide';
  if (name !== current) paste(name);
  const {core: [w, h], spread: [x0, y0, x1, y1]} = boards[name];
  scale = Math.max(Math.min(W / w, H / h), W / (x1 - x0), H / (y1 - y0));
  left = (W - w * scale) / 2;
  up = (H - h * scale) / 2;
  board.style.transform = `translate(${left}px,${up}px) scale(${scale})`;
  // Pictures are only fetched once their piece is on screen.
  for (const p of pieces) {
    if (p.shown) continue;
    const a = Math.abs(p.tilt) * Math.PI / 180, x = left + p.x * scale, y = up + p.y * scale;
    const rx = (p.w * Math.cos(a) + p.h * Math.sin(a)) / 2 * scale, ry = (p.w * Math.sin(a) + p.h * Math.cos(a)) / 2 * scale;
    if (x + rx < 0 || y + ry < 0 || x - rx > W || y - ry > H) continue;
    p.shown = true;
    p.node.prepend(picture(p.file));
    p.shade?.append(picture('shade-' + p.name));
  }
}

function paste(name) {
  current = name;
  pieces = [];
  board.replaceChildren();
  const {photos, pieces: cutouts, stickers: links, edges, title: [tx, ty, tw], quiet: [from, to]} = boards[name];
  const tall = name === 'tall', head = masthead(tall ? ['CP', 'C2'] : ['CPC2']);
  titleBox = {x: tx, y: ty, w: tw, h: tw / (tall ? 628 / 608 : 1228 / 308), tall};
  head.style.cssText = `left:${tx}px;top:${ty}px;width:${tw}px;height:${titleBox.h}px`;
  let z = 0, floor = 0;
  const stick = kind => ([art, x, y, w, tilt]) => {
    const link = kind === 'sticker' && stickers[art];
    const node = make(link ? 'button' : 'div', 'piece ' + kind), h = w / pictures[art][0];
    const piece = {name: art, file: art, node, x, y, w, h, tilt, z: ++z};
    node.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;z-index:${z};transform:rotate(${tilt}deg)`;
    // The closer to the links, the less colour: photos turn into one-ink prints, cutouts go grey.
    const faded = link ? 0 : clamp((y - from) / (to - from), 0, 1);
    if (faded) {
      if (kind === 'photo') piece.file += faded > .6 ? '-ink' : '-tint';
      node.style.filter = `${kind === 'photo' ? '' : `grayscale(${faded.toFixed(2)}) `}brightness(${(1 - .22 * faded).toFixed(2)}) var(--shadow)`;
    }
    if (link) {
      piece.file = 'link-' + art;
      piece.shade = make('div', 'shade');
      piece.shade.style.cssText = node.style.cssText;
      piece.shade.style.zIndex = floor;
      board.append(piece.shade);
      // The name is made of scraps of headlines glued over the bottom edge.
      const label = picture('word-' + art), lw = w * (link.label || (link.shot ? .93 : .94)), lh = lw / pictures['word-' + art][0];
      label.className = 'word';
      label.style.cssText = `width:${lw}px;height:${lh}px;left:${(w - lw) / 2}px;top:${h - lh * .8}px;transform:rotate(${-tilt * 1.4}deg)`;
      piece.label = [(w - lw) / 2, h - lh * .8, lw, lh];
      node.append(label);
      node.setAttribute('aria-label', link.name);
      node.addEventListener('click', e => { if (!e.detail) openPiece(piece, true); });
    }
    board.append(node);
    pieces.push(piece);
  };
  photos.forEach(stick('photo'));
  head.style.zIndex = z = 100;
  board.append(head);
  edges.forEach(stick('cutout'));
  cutouts.forEach(stick('cutout'));
  // All the shadows lie under all the links, so no link darkens the one next to it.
  floor = ++z;
  links.forEach(stick('sticker'));
}

// What is at this spot on the board? Goes by the shape of the cutout, not its box.
function hit(clientX, clientY) {
  const px = (clientX - left) / scale, py = (clientY - up) / scale;
  let found = null;
  for (const p of pieces) {
    if (found && p.z < found.z) continue;
    const a = -p.tilt * Math.PI / 180, dx = px - p.x, dy = py - p.y;
    const x = dx * Math.cos(a) - dy * Math.sin(a) + p.w / 2, y = dx * Math.sin(a) + dy * Math.cos(a) + p.h / 2;
    const l = p.label;
    if (l && x > l[0] && x < l[0] + l[2] && y > l[1] && y < l[1] + l[3]) { found = p; continue; }
    const u = x / p.w, v = y / p.h, mask = pictures[p.name][1];
    if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
    if (mask && !(parseInt(mask.substr(Math.floor(v * 20) * 5, 5), 16) >> (19 - Math.floor(u * 20)) & 1)) continue;
    found = p;
  }
  const t = titleBox, u = (px - t.x) / t.w, v = (py - t.y) / t.h;
  if ((!found || found.z < 100) && u > 0 && v > 0 && u < 1 && v < 1)
    return {name: 'letter-' + letters[t.tall ? Math.floor(v * 2) * 2 + Math.floor(u * 2) : Math.floor(u * 4)], x: px, y: py};
  return found;
}

// ---- Windows
// Where a picture comes from, for the title bar. The title letters are cut from pictures on the page.
function source(name) {
  const [from, page, licence, terms] = sources[name.replace('letter-', '')] || [];
  if (!from) return null;
  const strip = make('span', 'source'), add = (text, href) => {
    const node = make(href ? 'a' : 'span', '', text);
    if (href) node.href = href;
    strip.append(strip.children.length ? ', ' : '', node);
  };
  if (stickers[name]) { strip.classList.add('aside'); strip.append('cutout: '); }
  add(from, page);
  if (licence) add(licence, terms);
  if (terms) add('altered');
  return strip;
}
function openPiece(piece, byKeyboard) {
  const link = stickers[piece.name];
  if (link?.ring) { ringWindow.hidden = !ringWindow.hidden; if (!ringWindow.hidden && byKeyboard) ringWindow.querySelector('a').focus(); return; }
  if (link && !link.shot) { location.href = link.link; return; }

  const old = [...desk.children].find(w => w.dataset.name === piece.name);
  if (old) { desk.append(old); return; }
  if (desk.children.length > 11) desk.firstChild.remove();
  const ar = link ? 1.6 : pictures[piece.name][0], W = innerWidth, H = innerHeight;
  const w = Math.min(link ? 700 : 430 * Math.sqrt(ar), W * .86, H * .68 * ar), h = w / ar;
  const box = make('section', 'window ' + looks[(piece.name.length + piece.name.charCodeAt(1)) % 3]);
  box.dataset.name = piece.name;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', link ? link.name : piece.name);
  const bar = make('div', 'bar'), close = make('button', 'close');
  close.setAttribute('aria-label', 'Close');
  close.onclick = () => { box.remove(); if (byKeyboard) piece.node.focus(); };
  const title = make('b', '', link ? link.name + ' ' : ''), from = source(piece.name);
  if (from) title.append(from);
  bar.append(title, close);
  box.append(bar);
  box.style.width = w + 'px';
  if (link) {
    const go = make('a', 'shot');
    go.href = link.link;
    go.setAttribute('aria-label', 'Go to ' + link.name);
    go.append(picture(link.shot), make('span', 'go', '↗'));
    box.append(go);
  } else box.append(cheese(piece.name, w, h));
  desk.append(box);
  const x = left + piece.x * scale - w / 2, y = up + piece.y * scale - box.offsetHeight / 2;
  box.style.left = clamp(x, 8, W - w - 8) + 'px';
  box.style.top = clamp(y, 8, Math.max(8, H - box.offsetHeight - 8)) + 'px';
  if (byKeyboard) close.focus();
}

// An opened picture turns into swiss cheese when you click it.
function cheese(name, w, h) {
  const canvas = make('canvas'), density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * density;
  canvas.height = h * density;
  canvas.style.aspectRatio = w / h;
  const c = canvas.getContext('2d'), {width: W, height: H} = canvas;
  const cover = (img, zoom) => {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom, iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    c.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
  };
  const cutout = pictures[name][1], img = picture(name);
  const back = cutout ? picture(backdrops[(name.length * 3 + name.charCodeAt(0)) % backdrops.length]) : null;
  Promise.all([img, back].filter(Boolean).map(i => i.decode())).then(() => {
    if (!cutout) return cover(img, 1.09);
    cover(back, 1.15);
    c.shadowColor = '#000b';
    c.shadowBlur = 10 * density;
    c.shadowOffsetY = 5 * density;
    c.drawImage(img, W * .06, H * .06, W * .88, H * .88);
    c.shadowColor = 'transparent';
  });
  canvas.onclick = e => {
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
    const size = (14 + Math.random() * 26) * density;
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = '#0006';
    c.beginPath(); c.arc(x, y, size + 3 * density, 0, 7); c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = '#000';
    c.beginPath(); c.arc(x, y, size, 0, 7); c.fill();
    c.globalCompositeOperation = 'source-over';
  };
  return canvas;
}
ringWindow.querySelector('.close').onclick = () => { ringWindow.hidden = true; };

// ---- Pointer: click opens, drag moves.
let held = null, hovered = null, touch = false;
stage.addEventListener('pointerdown', e => {
  touch = e.pointerType === 'touch';
  if (e.button) return;
  const piece = hit(e.clientX, e.clientY);
  if (!piece) return;
  held = {piece, x: e.clientX, y: e.clientY, px: piece.x, py: piece.y, moved: false};
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (held) {
    const dx = e.clientX - held.x, dy = e.clientY - held.y, {piece} = held;
    if (!held.moved && Math.hypot(dx, dy) < 7) return;
    if (!held.moved && piece.node) {
      if (piece.shade) piece.shade.style.zIndex = ++front;
      piece.node.style.zIndex = piece.z = ++front;
    }
    held.moved = true;
    if (!piece.node) return;
    piece.x = held.px + dx / scale;
    piece.y = held.py + dy / scale;
    for (const node of [piece.node, piece.shade]) {
      if (!node) continue;
      node.style.left = piece.x - piece.w / 2 + 'px';
      node.style.top = piece.y - piece.h / 2 + 'px';
    }
    return;
  }
  if (e.pointerType === 'touch') return;
  // Only the labelled pieces react to the mouse.
  const over = hit(e.clientX, e.clientY), now = over && stickers[over.name] ? over.node : null;
  if (now === hovered) return;
  hovered?.classList.remove('lit');
  now?.classList.add('lit');
  // These go straight to their page, so the source shows on hover.
  const straight = now && !stickers[over.name].shot && sources[over.name];
  if (straight) stage.title = straight[0]; else stage.removeAttribute('title');
  hovered = now;
});
stage.addEventListener('pointerleave', () => { hovered?.classList.remove('lit'); hovered = null; });
// Opens on the click, not before it: on phones the click would land on the window that just opened.
let pressed = null;
stage.addEventListener('pointerup', () => { pressed = held && !held.moved ? held.piece : null; held = null; });
stage.addEventListener('click', e => {
  // On a phone, a tap next to an open window closes it instead of piling another on top.
  if (e.detail && touch && (desk.lastChild || !ringWindow.hidden)) {
    desk.replaceChildren();
    ringWindow.hidden = true;
    pressed = null;
    return;
  }
  if (e.detail && pressed) openPiece(pressed);
  pressed = null;
});
stage.addEventListener('pointercancel', () => { held = null; });

desk.addEventListener('pointerdown', e => {
  const box = e.target.closest('.window');
  if (!box) return;
  if (box !== desk.lastChild && !e.target.closest('button, a, canvas')) desk.append(box);
  if (!e.target.closest('.bar') || e.target.closest('button, a')) return;
  const dx = e.clientX - box.offsetLeft, dy = e.clientY - box.offsetTop;
  const move = m => {
    box.style.left = clamp(m.clientX - dx, 60 - box.offsetWidth, innerWidth - 60) + 'px';
    box.style.top = clamp(m.clientY - dy, 0, innerHeight - 30) + 'px';
  };
  const stop = () => { for (const [type, f] of [['pointermove', move], ['pointerup', stop], ['pointercancel', stop]]) removeEventListener(type, f); };
  addEventListener('pointermove', move);
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
});
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (desk.lastChild) desk.lastChild.querySelector('.close').click(); else ringWindow.hidden = true;
});
addEventListener('resize', fit);
fit();
