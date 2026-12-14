/**
 * The sheet of paper: what is shown on screen and what becomes the PDF. It runs
 * inside a web view, since a PDF is printed from HTML and writing needs rich
 * text. Everything around it is native. Ported from the builder on meloya.no.
 *
 * The app calls window.PDF.*; the page answers with postMessage.
 */

const CSS = String.raw`
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; }
  #viewport { position: fixed; inset: 0; overflow: hidden; touch-action: none; }
  #frame { position: absolute; left: 0; top: 0; }
  .pdf-page { position: relative; width: 794px; height: 1122px; overflow: hidden; text-align: left; transform-origin: top left;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 16px; }
  [hidden] { display: none !important; }
  .layer { position: absolute; inset: 0; pointer-events: none; }
  .layer img, .layer div { position: absolute; inset: 0; width: 100%; height: 100%; }
  .layer img { object-fit: cover; }
  .photo-frame img { display: block; width: 100%; height: 100%; object-fit: cover; -webkit-user-drag: none; -webkit-touch-callout: none; }
  #banner { position: absolute; left: 0; right: 0; top: 0; }
  #free { position: absolute; z-index: 10; }
  #centered { position: relative; margin-top: 20px; flex-shrink: 0; pointer-events: auto; }
  #centered img { object-fit: contain; }
  .photo-frame { touch-action: none; -webkit-user-select: none; user-select: none; }
  .handle { position: absolute; right: 8px; bottom: 8px; width: var(--handle); height: var(--handle); border-radius: 50%;
    border: calc(var(--handle) / 10) solid #fff; background: var(--pdf-accent); }
  #column { position: relative; display: flex; flex-direction: column; height: 100%; padding: 48px 56px 40px; pointer-events: none; }
  #spacer { flex-shrink: 0; }
  #content { display: flex; flex-direction: column; flex: 1; min-height: 0; pointer-events: auto; }
  #area { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden; }
  #body { flex-shrink: 0; -webkit-user-select: text; user-select: text; }
  #footerWrap { position: relative; z-index: 20; margin-top: 20px; flex-shrink: 0; pointer-events: auto; }
  .logo { display: flex; justify-content: center; flex-shrink: 0; position: relative; z-index: 20; }
  .logo img { height: 64px; width: auto; }
  #logoTop { margin-bottom: 16px; }
  #logoBottom { margin-top: 12px; }
  .pdf-wordmark { font-family: "Redaction", Georgia, serif; font-weight: 700; font-size: 44px; line-height: 1.1; color: var(--pdf-accent); }

  .pdf-doc { --block: var(--base, 16px); display: flow-root; line-height: 1.45; outline: none; overflow-wrap: normal; }
  .pdf-doc h1 { --block: calc(var(--base, 16px) * 2.3); }
  .pdf-doc h2 { --block: calc(var(--base, 16px) * 1.35); }
  .pdf-doc h3 { --block: calc(var(--base, 16px) * 1.15); }
  .pdf-doc font[size="1"] { font-size: calc(var(--block) * 0.6); }
  .pdf-doc font[size="2"] { font-size: calc(var(--block) * 0.8); }
  .pdf-doc font[size="3"] { font-size: var(--block); }
  .pdf-doc font[size="4"] { font-size: calc(var(--block) * 1.25); }
  .pdf-doc font[size="5"] { font-size: calc(var(--block) * 1.55); }
  .pdf-doc font[size="6"] { font-size: calc(var(--block) * 1.9); }
  .pdf-doc font[size="7"] { font-size: calc(var(--block) * 2.4); }
  .pdf-doc[data-wrap]:not([data-empty="true"])::before { content: ""; float: left; width: var(--wrap-width); height: var(--wrap-bottom); shape-outside: inset(var(--wrap-top) 0 0 0); }
  .pdf-doc[data-wrap="right"]:not([data-empty="true"])::before { float: right; }
  .pdf-doc[data-empty="true"] { position: relative; min-height: 1.45em; }
  .pdf-doc[data-empty="true"]::before { content: attr(data-placeholder); position: absolute; inset: 0; opacity: 0.4; pointer-events: none; }
  .pdf-doc p, .pdf-doc div { margin: 0 0 0.6em; }
  .pdf-doc h1 { font-family: "Redaction", Georgia, serif; font-size: 2.3em; font-weight: 700; line-height: 1.1; margin: 0 0 0.3em; }
  .pdf-doc h2 { font-family: "Redaction", Georgia, serif; font-size: 1.35em; font-weight: 700; line-height: 1.25; margin: 0.8em 0 0.3em; }
  .pdf-doc h3 { font-family: "Redaction", Georgia, serif; font-size: 1.15em; font-weight: 400; line-height: 1.35; margin: 0 0 0.8em; color: var(--pdf-muted); }
  .pdf-doc > :first-child { margin-top: 0; }
  .pdf-doc > :last-child { margin-bottom: 0; }
  .pdf-doc ul, .pdf-doc ol { margin: 0 0 0.7em; padding-left: 1.4em; }
  .pdf-doc li { margin: 0 0 0.2em; }
  .pdf-doc li[style*="center"], .pdf-doc [style*="center"] li { list-style-position: inside; }
  .pdf-doc li::marker { color: var(--pdf-accent); }
  .pdf-doc[data-wrap] ul, .pdf-doc[data-wrap] ol { padding-left: 0.4em; }
  .pdf-doc[data-wrap] li { list-style-position: inside; }
  .pdf-doc blockquote { margin: 0.6em 0; padding: 0.6em 0.9em; border-left: 4px solid var(--pdf-accent); background: var(--pdf-soft); }
  .pdf-doc span[style] { font-family: inherit !important; font-size: inherit !important; line-height: inherit !important; }
  .pdf-doc b, .pdf-doc strong { font-weight: 700; }
  .pdf-doc.pdf-footer { --base: 13px; --block: 13px; font-size: 13px; color: var(--pdf-muted); max-height: 76px; overflow: hidden; }
  .pdf-doc.pdf-footer p, .pdf-doc.pdf-footer div { margin: 0; }
`;

const SCRIPT = String.raw`
(function () {
  var PAGE_W = 794, PAGE_H = 1122, GAP = 16, BELOW = 44, MIN_COLUMN = 220, MIN_FONT = 8, MAX_FONT = 36;
  var BANNER = { small: 220, medium: 320, large: 430 };
  var PICTURE = { small: 200, medium: 320, large: 450 };
  var $ = function (id) { return document.getElementById(id); };
  var page = $("page"), viewport = $("viewport"), frame = $("frame"), body = $("body"), footer = $("footer");
  var content = $("content"), area = $("area"), clearance = $("clearance");
  var state = null, scale = 1, size = 16, field = "body", editing = false, wholePage = false, lastRange = null, dragging = false;

  function post(message) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message)); }

  /* ---------- Keeping stored text to what the editor can make ---------- */
  var ALLOWED = /^(P|DIV|BR|H1|H2|H3|BLOCKQUOTE|UL|OL|LI|B|STRONG|I|EM|U|S|STRIKE|SPAN|FONT)$/;
  var DROPPED = /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|SVG|MATH)$/;
  var COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i;
  function sanitize(html) {
    var parsed = new DOMParser().parseFromString(html || "", "text/html");
    (function clean(parent) {
      Array.prototype.slice.call(parent.children).forEach(function (child) {
        var tag = child.tagName.toUpperCase();
        if (DROPPED.test(tag)) { child.remove(); return; }
        clean(child);
        if (!ALLOWED.test(tag)) { child.replaceWith.apply(child, Array.prototype.slice.call(child.childNodes)); return; }
        var align = child.style.textAlign, color = child.style.color;
        var fontColor = tag === "FONT" ? child.getAttribute("color") : null;
        var fontSize = tag === "FONT" ? child.getAttribute("size") : null;
        Array.prototype.slice.call(child.attributes).forEach(function (a) { child.removeAttribute(a.name); });
        if (/^(left|center|right)$/.test(align)) child.style.textAlign = align;
        if (color && COLOR.test(color)) child.style.color = color;
        if (fontColor && COLOR.test(fontColor)) child.setAttribute("color", fontColor);
        if (fontSize && /^[1-7]$/.test(fontSize)) child.setAttribute("size", fontSize);
      });
    })(parsed.body);
    return parsed.body.innerHTML;
  }

  /* ---------- Layout ---------- */
  function markEmpty(el) {
    el.dataset.empty = String(!el.textContent.trim() && !el.querySelector("li"));
  }
  function htmlOf(el) { return el.dataset.empty === "true" ? "" : el.innerHTML; }

  /* ---------- Where the paper is ---------- */
  var view = { x: 0, y: 0 };
  // Set when the paper has been moved or zoomed by hand: it then stays put.
  var free = false;
  var EDGE = 12, MAX_ZOOM = 4;

  function fitScale() { return Math.min(1, (viewport.clientWidth - EDGE * 2) / PAGE_W); }
  function wholeScale() { return Math.min(fitScale(), (viewport.clientHeight - EDGE * 2) / PAGE_H); }
  function place() {
    var w = viewport.clientWidth, h = viewport.clientHeight, pw = PAGE_W * scale, ph = PAGE_H * scale;
    if (free) {
      // Some of the paper always stays in sight.
      view.x = Math.min(w - 60, Math.max(60 - pw, view.x));
      view.y = Math.min(h - 60, Math.max(60 - ph, view.y));
    } else {
      view.x = pw <= w - EDGE * 2 ? (w - pw) / 2 : Math.min(EDGE, Math.max(w - pw - EDGE, view.x));
      view.y = ph <= h - EDGE * 2 ? (h - ph) / 2 : Math.min(EDGE, Math.max(h - ph - EDGE, view.y));
    }
    page.style.transform = "scale(" + scale + ")";
    frame.style.width = pw + "px";
    frame.style.height = ph + "px";
    frame.style.transform = "translate(" + view.x + "px, " + view.y + "px)";
    page.style.setProperty("--handle", 30 / scale + "px");
  }
  function zoom() {
    if (!free) {
      var fit = fitScale();
      // While writing, the text is enlarged to a readable size on a phone.
      var next = editing && !wholePage ? Math.max(fit, Math.min(1, 15 / (field === "footer" ? 13 : size))) : fit;
      if (next !== scale) { view.x = EDGE; view.y = EDGE; scale = next; }
    }
    place();
  }
  function center() {
    // While writing, "centred" means the whole page above the keyboard.
    free = editing;
    wholePage = false;
    if (editing) {
      scale = wholeScale();
      view.x = (viewport.clientWidth - PAGE_W * scale) / 2;
      view.y = (viewport.clientHeight - PAGE_H * scale) / 2;
    } else scale = 0;
    zoom();
  }

  function emptyLinesBefore(element) {
    var height = 0, line = element.previousElementSibling;
    while (line && line.matches("p, div") && !line.textContent) {
      var style = getComputedStyle(line);
      height += parseFloat(style.lineHeight) + parseFloat(style.marginBottom);
      line = line.previousElementSibling;
    }
    return height;
  }

  /* Only lines flow around a picture, so a box that reaches it is moved below. */
  function keepBoxesClear(hole) {
    clearance.textContent = "";
    if (!hole) return;
    var rules = "";
    Array.prototype.forEach.call(body.children, function (child, index) {
      if (!child.matches("blockquote")) return;
      var top = child.offsetTop - body.offsetTop;
      var wanted = hole.bottom + emptyLinesBefore(child);
      if (top >= wanted || top + child.offsetHeight <= hole.top) return;
      var previous = child.previousElementSibling;
      var margin = Math.max(parseFloat(getComputedStyle(child).marginTop), previous ? parseFloat(getComputedStyle(previous).marginBottom) : 0);
      rules += ".pdf-body > :nth-child(" + (index + 1) + ") { margin-top: " + (margin + wanted - top) + "px !important; }";
      clearance.textContent = rules;
    });
  }

  function wrapAroundPhoto() {
    var a = state.doc.appearance, photo = a.photo;
    content.style.marginTop = "0px";
    if (!photo || !state.images.photo || a.imagePlacement === "background") return null;
    var top = photo.y - GAP, bottom = photo.y + photo.height + BELOW;

    var logo = a.showLogo && a.imagePlacement !== "top" ? $("logoTop") : null;
    if (logo) {
      var middle = PAGE_W / 2;
      if (photo.x < middle + 100 && photo.x + photo.width > middle - 100 && photo.y < logo.offsetTop + logo.offsetHeight && photo.y + photo.height > logo.offsetTop) {
        content.style.marginTop = Math.max(0, bottom - content.offsetTop) + "px";
      }
    }

    var areaTop = area.offsetTop, width = area.clientWidth;
    var holeTop = Math.max(0, top - areaTop), holeBottom = Math.min(area.clientHeight, bottom - areaTop);
    var left = photo.x - GAP - area.offsetLeft, right = photo.x + photo.width + GAP - area.offsetLeft;
    if (holeBottom <= holeTop || right <= 0 || left >= width) return null;
    var before = Math.max(0, left), after = Math.max(0, width - right);
    var hole = { top: holeTop, bottom: holeBottom, side: "left", width: width };
    if (Math.max(before, after) >= MIN_COLUMN) {
      if (after > before) hole.width = right;
      else { hole.side = "right"; hole.width = width - left; }
    }
    return hole;
  }

  function setSize(value) {
    body.style.fontSize = value + "px";
    body.style.setProperty("--base", value + "px");
  }

  var reported = "";
  function fit() {
    if (!state) return;
    var hole = wrapAroundPhoto();
    if (hole) {
      body.dataset.wrap = hole.side;
      body.style.setProperty("--wrap-width", hole.width + "px");
      body.style.setProperty("--wrap-top", hole.top + "px");
      body.style.setProperty("--wrap-bottom", hole.bottom + "px");
    } else delete body.dataset.wrap;

    function fits(value) {
      setSize(value);
      keepBoxesClear(hole);
      return body.offsetHeight <= area.clientHeight && body.scrollWidth <= body.clientWidth + 1;
    }
    body.style.overflowWrap = "";
    var low = MIN_FONT, high = MAX_FONT;
    for (var i = 0; i < 9; i += 1) {
      var middle = (low + high) / 2;
      if (fits(middle)) low = middle; else high = middle;
    }
    if (!fits(low)) body.style.overflowWrap = "anywhere";
    var preferred = state.doc.baseSize * state.doc.textScale;
    var atLimit = preferred >= low;
    size = Math.max(MIN_FONT, Math.min(low, preferred));
    setSize(size);
    keepBoxesClear(hole);

    var overflowing = body.offsetHeight > area.clientHeight;
    var key = atLimit + ":" + overflowing;
    if (key !== reported) { reported = key; post({ type: "fit", atLimit: atLimit, overflowing: overflowing }); }
  }

  function show(el, visible) { el.hidden = !visible; }
  function picture(el, src) { if (el.getAttribute("src") !== src) el.setAttribute("src", src || ""); }

  function layout() {
    var a = state.doc.appearance, p = state.palette, images = state.images;
    var placement = a.imagePlacement, background = !!images.photo && placement === "background";
    var photo = images.photo && !background ? a.photo : null;
    var top = !!images.photo && placement === "top";

    page.style.backgroundColor = p.panelBackground;
    page.style.color = p.text;
    page.style.setProperty("--pdf-accent", p.accent);
    page.style.setProperty("--pdf-soft", p.accentSoft);
    page.style.setProperty("--pdf-muted", p.muted);

    show($("bg"), background);
    if (background) {
      picture($("bgimg"), images.photo);
      $("bgimg").style.objectPosition = a.focus.x + "% " + a.focus.y + "%";
      $("veil").style.backgroundColor = p.panelBackground + "d9";
    }

    var banner = top && !photo;
    show($("banner"), banner);
    show($("spacer"), banner);
    if (banner) {
      picture($("bannerimg"), images.photo);
      $("banner").style.height = BANNER[a.imageSize] + "px";
      $("spacer").style.height = BANNER[a.imageSize] + 8 + "px";
    }

    var centered = !!images.photo && !photo && placement === "centered";
    show($("centered"), centered);
    if (centered) {
      picture($("centeredimg"), images.photo);
      $("centered").style.height = PICTURE[a.imageSize] + "px";
    }

    show($("free"), !!photo);
    if (photo) {
      picture($("freeimg"), images.photo);
      var free = $("free").style;
      free.left = photo.x + "px"; free.top = photo.y + "px";
      free.width = photo.width + "px"; free.height = photo.height + "px";
    }

    var mark = images.logo ? '<img alt="" src="' + images.logo + '">' : '<span class="pdf-wordmark">Meløya</span>';
    [["logoTop", !top], ["logoBottom", top]].forEach(function (item) {
      var el = $(item[0]), visible = a.showLogo && item[1];
      show(el, visible);
      var next = visible ? mark : "";
      if (el.dataset.mark !== next) { el.innerHTML = next; el.dataset.mark = next; }
    });
    page.classList.toggle("background", background);
    page.style.touchAction = background && !editing ? "none" : "auto";
    fit();
    zoom();
  }

  /* ---------- Moving the picture ---------- */
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function snap(value, targets) {
    for (var i = 0; i < targets.length; i += 1) if (Math.abs(targets[i] - value) < 8) return targets[i];
    return value;
  }
  var cancelDrag = null;
  function track(event, onMove, onDone) {
    var startX = event.clientX, startY = event.clientY, moved = false;
    function move(next) {
      var dx = (next.clientX - startX) / scale, dy = (next.clientY - startY) / scale;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = dragging = true;
      next.preventDefault();
      onMove(dx, dy);
      layout();
    }
    function stop() {
      cancelDrag = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      dragging = false;
      if (moved) onDone();
    }
    cancelDrag = stop;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  }
  function currentRect(el) {
    var box = el.getBoundingClientRect(), base = page.getBoundingClientRect();
    var rect = { x: (box.left - base.left) / scale, y: (box.top - base.top) / scale, width: box.width / scale, height: box.height / scale };
    var img = el.querySelector("img[data-contain]");
    if (img && img.naturalWidth) {
      var ratio = img.naturalWidth / img.naturalHeight;
      var width = Math.min(rect.width, rect.height * ratio), height = width / ratio;
      rect.x += (rect.width - width) / 2; rect.y += (rect.height - height) / 2;
      rect.width = width; rect.height = height;
    }
    return rect;
  }
  function report() { post({ type: "appearance", change: { photo: state.doc.appearance.photo, focus: state.doc.appearance.focus } }); }

  ["banner", "centered", "free"].forEach(function (id) {
    $(id).addEventListener("pointerdown", function (event) {
      event.preventDefault();
      event.stopPropagation();
      var resize = event.target.classList.contains("handle");
      var start = currentRect($(id));
      track(event, function (dx, dy) {
        var rect = { x: start.x, y: start.y, width: start.width, height: start.height };
        if (resize) {
          rect.width = snap(clamp(start.width + dx, 80, PAGE_W * 1.5), [PAGE_W - start.x]);
          rect.height = clamp(start.height + dy, 80, PAGE_H * 1.5);
        } else {
          rect.x = snap(clamp(start.x + dx, 60 - start.width, PAGE_W - 60), [0, (PAGE_W - start.width) / 2, PAGE_W - start.width]);
          rect.y = snap(clamp(start.y + dy, 60 - start.height, PAGE_H - 60), [0, PAGE_H - start.height]);
        }
        state.doc.appearance.photo = rect;
      }, report);
    });
  });

  page.addEventListener("pointerdown", function (event) {
    if (!page.classList.contains("background") || editing || event.target.closest("[contenteditable]")) return;
    var img = $("bgimg"), a = state.doc.appearance;
    if (!img.naturalWidth) return;
    var cover = Math.max(img.offsetWidth / img.naturalWidth, img.offsetHeight / img.naturalHeight);
    var spareX = img.naturalWidth * cover - img.offsetWidth, spareY = img.naturalHeight * cover - img.offsetHeight;
    var focus = { x: a.focus.x, y: a.focus.y };
    track(event, function (dx, dy) {
      a.focus = {
        x: spareX > 1 ? clamp(focus.x - (dx / spareX) * 100, 0, 100) : focus.x,
        y: spareY > 1 ? clamp(focus.y - (dy / spareY) * 100, 0, 100) : focus.y
      };
    }, report);
  });

  /* ---------- Moving and zooming the paper ---------- */
  var gesture = null;
  function spread(touches) {
    var a = touches[0], b = touches[1];
    return {
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
    };
  }
  function begin(touches, target) {
    if (touches.length > 1) {
      if (cancelDrag) cancelDrag();
      var two = spread(touches);
      return { pinch: true, start: two, scale: scale, x: view.x, y: view.y };
    }
    var finger = touches[0];
    // A finger on a picture drags the picture, not the paper.
    var picture = target && target.closest && (target.closest(".photo-frame") || (page.classList.contains("background") && !editing && page.contains(target)));
    return picture ? null : { pinch: false, start: { x: finger.clientX, y: finger.clientY }, x: view.x, y: view.y, at: Date.now(), moving: false };
  }
  viewport.addEventListener("touchstart", function (event) {
    gesture = begin(event.touches, event.target);
    if (gesture && gesture.pinch) event.preventDefault();
  }, { passive: false });
  viewport.addEventListener("touchmove", function (event) {
    event.preventDefault();
    if (!gesture) return;
    if (gesture.pinch) {
      if (event.touches.length < 2) return;
      var now = spread(event.touches), from = gesture.start;
      var next = Math.min(MAX_ZOOM, Math.max(wholeScale() * 0.5, gesture.scale * now.distance / from.distance));
      // The point of the paper between the fingers stays between them.
      view.x = now.x - (from.x - gesture.x) * next / gesture.scale;
      view.y = now.y - (from.y - gesture.y) * next / gesture.scale;
      scale = next;
      free = true;
      place();
      return;
    }
    var dx = event.touches[0].clientX - gesture.start.x, dy = event.touches[0].clientY - gesture.start.y;
    if (!gesture.moving) {
      if (Math.hypot(dx, dy) < 8) return;
      // A held finger is marking text.
      if (editing && Date.now() - gesture.at > 400) { gesture = null; return; }
      gesture.moving = true;
      free = true;
    }
    view.x = gesture.x + dx;
    view.y = gesture.y + dy;
    place();
  }, { passive: false });
  function lift(event) {
    // Lifting one finger of two carries on as a drag with the other.
    gesture = event.touches.length ? begin(event.touches, null) : null;
  }
  viewport.addEventListener("touchend", lift);
  viewport.addEventListener("touchcancel", lift);
  // iOS scrolls the whole document to reveal a focused field; the paper moves instead.
  window.addEventListener("scroll", function () { window.scrollTo(0, 0); });

  /* ---------- Writing ---------- */
  function changed(el) {
    markEmpty(el);
    post({ type: "text", html: htmlOf(body), footerHtml: htmlOf(footer) });
    fit();
    zoom();
    followCaret();
    reportFormat();
  }

  function isEmptyLine(el) { return !!el && !el.textContent && !el.matches("ul, ol, blockquote"); }
  function placeCaret(el) {
    var selection = window.getSelection(), range = document.createRange();
    range.setStart(el, 0);
    selection.removeAllRanges();
    selection.addRange(range);
  }
  function removeEmptyLines(editor) {
    var selection = window.getSelection();
    if (!selection.rangeCount) return false;
    var range = selection.getRangeAt(0), lines = Array.prototype.slice.call(editor.children);
    if (!range.collapsed) {
      if (range.toString().trim()) return false;
      var marked = lines.filter(function (line) { return isEmptyLine(line) && range.intersectsNode(line); });
      var next = marked.length ? marked[marked.length - 1].nextElementSibling : null;
      if (!next) return false;
      marked.forEach(function (line) { line.remove(); });
      placeCaret(next);
      return true;
    }
    var current = lines.filter(function (c) { return c.contains(range.startContainer); })[0];
    if (!current) return false;
    if (isEmptyLine(current) && !current.previousElementSibling) {
      var following = current.nextElementSibling;
      if (!following) return false;
      current.remove();
      placeCaret(following);
      return true;
    }
    var before = range.cloneRange();
    before.setStart(current, 0);
    var previous = current.previousElementSibling;
    if (before.toString() || !isEmptyLine(previous)) return false;
    previous.remove();
    return true;
  }
  function addLineBeforeBox(editor) {
    var selection = window.getSelection();
    if (!selection.rangeCount || !selection.isCollapsed) return false;
    var range = selection.getRangeAt(0);
    var box = Array.prototype.filter.call(editor.children, function (c) { return c.matches("blockquote") && c.contains(range.startContainer); })[0];
    if (!box || !box.textContent) return false;
    var before = range.cloneRange();
    before.setStart(box, 0);
    if (before.toString()) return false;
    var line = document.createElement("p");
    line.append(document.createElement("br"));
    box.before(line);
    return true;
  }

  function followCaret() {
    if (!editing || dragging) return;
    requestAnimationFrame(function () {
      var selection = window.getSelection();
      if (!selection.rangeCount) return;
      var rect = selection.getRangeAt(0).getBoundingClientRect();
      if (!rect.height) {
        var node = selection.anchorNode;
        var el = node && node.nodeType === 1 ? node : node && node.parentElement;
        if (!el) return;
        // An empty line has no caret box. Its element can be as wide as the
        // page, so take only the spot where the caret is drawn.
        var box = el.getBoundingClientRect(), align = getComputedStyle(el).textAlign;
        var x = align === "center" ? box.left + box.width / 2 : align === "right" ? box.right - 2 : box.left;
        rect = { left: x, right: x + 2, top: box.top, bottom: Math.min(box.bottom, box.top + 30) };
      }
      var w = viewport.clientWidth, h = viewport.clientHeight;
      if (rect.left < 24) view.x -= rect.left - 24;
      else if (rect.right > w - 24) view.x -= rect.right - w + 24;
      if (rect.top < 24) view.y -= rect.top - 24;
      else if (rect.bottom > h - 24) view.y -= rect.bottom - h + 24;
      place();
    });
  }

  function currentBlock() {
    var node = window.getSelection().anchorNode;
    var el = node && node.nodeType === 1 ? node : node && node.parentElement;
    return el && el.closest(".pdf-doc") ? el : null;
  }
  function markedSize() {
    var selection = window.getSelection();
    if (!selection.rangeCount || selection.isCollapsed) return null;
    var range = selection.getRangeAt(0);
    var start = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    var doc = start && start.closest(".pdf-doc");
    if (!doc) return null;
    var marked = start.closest("font[size]") || Array.prototype.filter.call(doc.querySelectorAll("font[size]"), function (f) { return range.intersectsNode(f); })[0];
    return Number(marked ? marked.getAttribute("size") : 3);
  }
  var TOGGLES = ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList", "justifyLeft", "justifyCenter", "justifyRight"];
  var format = "";
  function reportFormat() {
    var el = currentBlock();
    if (!el) return;
    var block = el.closest("h1, h2, h3, blockquote, li, p, div");
    var tag = el.closest("blockquote") ? "blockquote" : block ? block.tagName.toLowerCase() : "p";
    var message = {
      type: "format",
      block: tag === "div" ? "p" : tag,
      active: TOGGLES.filter(function (c) { return document.queryCommandState(c); }),
      size: markedSize()
    };
    var key = JSON.stringify(message);
    if (key !== format) { format = key; post(message); }
  }

  [body, footer].forEach(function (el) {
    el.addEventListener("input", function () { changed(el); });
    el.addEventListener("focus", function () {
      document.execCommand("defaultParagraphSeparator", false, "p");
      field = el === footer ? "footer" : "body";
      editing = true;
      page.style.touchAction = "auto";
      zoom();
      followCaret();
      // Again once the keyboard has finished opening and the view has shrunk.
      setTimeout(followCaret, 450);
      post({ type: "focus", field: field, editing: true });
    });
    el.addEventListener("blur", function () {
      editing = false;
      wholePage = false;
      if (state) layout();
      post({ type: "focus", field: field, editing: false });
    });
    el.addEventListener("paste", function (event) {
      event.preventDefault();
      document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
    });
    el.addEventListener("drop", function (event) { event.preventDefault(); });
    el.addEventListener("keydown", function (event) {
      if (event.key === "Backspace" && removeEmptyLines(el)) { event.preventDefault(); changed(el); return; }
      if (event.key !== "Enter" || event.shiftKey) return;
      if (addLineBeforeBox(el)) { event.preventDefault(); changed(el); return; }
      var at = currentBlock();
      var block = at && at.closest("p, div, blockquote");
      if (!block || !block.closest("blockquote") || block.textContent.trim()) return;
      event.preventDefault();
      document.execCommand("formatBlock", false, "p");
    });
  });

  area.addEventListener("click", function (event) {
    if (event.target !== area) return;
    body.focus();
    var selection = window.getSelection();
    selection.selectAllChildren(body.lastElementChild || body);
    selection.collapseToEnd();
  });

  document.addEventListener("selectionchange", function () {
    var selection = window.getSelection();
    if (selection.rangeCount && currentBlock()) lastRange = selection.getRangeAt(0).cloneRange();
    reportFormat();
    followCaret();
  });
  window.addEventListener("resize", function () { if (state) { zoom(); followCaret(); setTimeout(followCaret, 300); } });
  if (document.fonts) document.fonts.ready.then(function () { if (state) fit(); });

  /* ---------- Called by the app ---------- */
  function restoreSelection() {
    if (document.activeElement === body || document.activeElement === footer) return;
    if (!lastRange) return;
    (field === "footer" ? footer : body).focus();
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(lastRange);
  }

  /* A copy of the page as it should come out, without what is only for editing. */
  function finished(transform) {
    var copy = page.cloneNode(true);
    copy.style.transform = transform;
    copy.classList.remove("background");
    Array.prototype.forEach.call(copy.querySelectorAll("[hidden], .handle"), function (el) { el.remove(); });
    Array.prototype.forEach.call(copy.querySelectorAll("[contenteditable]"), function (el) {
      el.removeAttribute("contenteditable");
      if (el.id === "footer" && el.dataset.empty === "true") el.innerHTML = "";
      if (el.dataset.empty === "true") delete el.dataset.placeholder;
    });
    var heading = body.querySelector("h1, h2, p");
    var styles = Array.prototype.map.call(document.querySelectorAll("style"), function (s) { return s.outerHTML; }).join("");
    return { copy: copy, styles: styles, title: heading ? heading.textContent.trim().slice(0, 60) : "" };
  }

  window.PDF = {
    /* text: true also replaces what is written on the page. */
    load: function (next, text) {
      // Pictures are large, so they are only sent when they change.
      if (!next.images) next.images = state.images;
      state = next;
      if (text) {
        body.innerHTML = sanitize(state.doc.html);
        footer.innerHTML = sanitize(state.doc.footerHtml);
        markEmpty(body);
        markEmpty(footer);
        lastRange = null;
      }
      layout();
    },
    command: function (name, value) {
      if (name === "done") { if (document.activeElement) document.activeElement.blur(); return; }
      if (name === "wholePage") { wholePage = value === "true"; free = false; scale = 0; zoom(); followCaret(); return; }
      if (name === "center") { center(); return; }
      restoreSelection();
      var run = function (c, v) { document.execCommand(c, false, v); };
      if (name === "block") {
        if (document.queryCommandState("insertUnorderedList")) run("insertUnorderedList");
        if (document.queryCommandState("insertOrderedList")) run("insertOrderedList");
        run("formatBlock", value);
      } else if (name === "fontSize") {
        run("styleWithCSS", "false");
        run("fontSize", value);
      } else run(name, value);
      changed(field === "footer" ? footer : body);
    },
    /* fit shrinks the finished page to the sheet, without laying it out anew. */
    exportPdf: function (fit) {
      if (!state) return;
      var out = finished("scale(" + fit + ")");
      post({
        type: "export",
        title: out.title,
        html: '<!DOCTYPE html><html><head><meta charset="utf-8">' + out.styles +
          "<style>@page{margin:0}html,body{width:" + Math.floor(PAGE_W * fit) + "px;height:" + Math.floor(PAGE_H * fit) + "px;overflow:hidden;background:#fff}</style></head><body>" + out.copy.outerHTML + "</body></html>"
      });
    },
    /* The finished page as a JPEG, twice the layout size. */
    exportImage: function () {
      if (!state) return;
      // WebKit ignores a viewBox around HTML, so the page itself is scaled up.
      var out = finished("scale(2)");
      var holder = document.createElement("div");
      holder.innerHTML = out.styles;
      holder.appendChild(out.copy);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + PAGE_W * 2 + '" height="' + PAGE_H * 2 + '">' +
        '<foreignObject width="' + PAGE_W * 2 + '" height="' + PAGE_H * 2 + '">' + new XMLSerializer().serializeToString(holder) + "</foreignObject></svg>";
      var failed = function () { post({ type: "imageFailed" }); };
      var picture = new Image();
      picture.onerror = failed;
      picture.onload = function () {
        var canvas = document.createElement("canvas");
        canvas.width = PAGE_W * 2;
        canvas.height = PAGE_H * 2;
        var context = canvas.getContext("2d");
        var draw = function () {
          context.fillStyle = "#fff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(picture, 0, 0, canvas.width, canvas.height);
        };
        try {
          draw();
          // WebKit can draw before the fonts and pictures inside are decoded, so draw again.
          setTimeout(function () {
            try {
              draw();
              post({ type: "image", title: out.title, data: canvas.toDataURL("image/jpeg", 0.9).split(",")[1] });
            } catch (error) { failed(); }
          }, 600);
        } catch (error) { failed(); }
      };
      picture.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    }
  };
  post({ type: "ready" });
})();
`;

const PAGE = `
<div id="viewport"><div id="frame"><div class="pdf-page" id="page">
  <div class="layer" id="bg" hidden><img id="bgimg" alt=""><div id="veil"></div></div>
  <div class="photo-frame" id="banner" hidden><img id="bannerimg" alt=""><span class="handle"></span></div>
  <div id="column">
    <div id="spacer" hidden></div>
    <div id="content">
      <div class="logo" id="logoTop"></div>
      <div id="area"><div class="pdf-doc pdf-body" id="body" contenteditable="true" spellcheck="true" lang="nb" data-placeholder="Skriv her …"></div></div>
    </div>
    <div class="photo-frame" id="centered" hidden><img id="centeredimg" data-contain alt=""><span class="handle"></span></div>
    <div id="footerWrap"><div class="pdf-doc pdf-footer" id="footer" contenteditable="true" spellcheck="true" lang="nb" data-placeholder="Bunntekst"></div></div>
    <div class="logo" id="logoBottom" hidden></div>
  </div>
  <div class="photo-frame" id="free" hidden><img id="freeimg" alt=""><span class="handle"></span></div>
</div></div></div>
`;

export function pageHtml(fontCss: string, background: string): string {
    return (
        '<!DOCTYPE html><html lang="nb"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">' +
        `<style>${fontCss}${CSS}</style><style id="screen">@media screen{body{background:${background}}}</style><style id="clearance"></style></head>` +
        `<body>${PAGE}<script>${SCRIPT}</script></body></html>`
    );
}
