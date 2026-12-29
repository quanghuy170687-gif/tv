(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const all = window.CHANNELS;
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("tivi." + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("tivi." + k, JSON.stringify(v)); } catch { /* chế độ riêng tư */ } },
  };
  const favs = new Set(store.get("favs", []));
  const ytFix = store.get("yt", {});
  const TABS = [["all", "Tất cả"], ["fav", "Yêu thích"], ["vn", "Việt Nam"], ["qt", "Quốc tế"], ["ru", "Nga"]];
  let tab = "all", current = null, hls = null, hlsTimer = 0, token = 0;

  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const link = (l, cls = "btn") => el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer", className: cls, textContent: "Mở " + l.label });
  const ytId = (c) => ytFix[c.n] || c.id;
  const ytPage = (c) => "https://www.youtube.com/@" + c.handle + "/live";
  const parseYt = (s) => {
    const m = s.trim().match(/(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})(?![\w-])/);
    return m ? m[1] : /^[\w-]{11}$/.test(s.trim()) ? s.trim() : null;
  };

  function visible() {
    const q = plain($("q").value.trim());
    return all.filter((c) =>
      (tab === "all" || (tab === "fav" ? favs.has(c.n) : c.group === tab)) &&
      (!q || plain(c.name + " " + (c.alt || "")).includes(q) || String(c.n).startsWith(q)));
  }

  function renderList() {
    const shown = visible();
    $("list").replaceChildren(...shown.map((c) => {
      const li = el("li", { className: c === current ? "on" : "" });
      const b = el("button", { className: "ch", type: "button" },
        el("span", { className: "cn", textContent: c.n }),
        el("span", { className: "cx", textContent: c.name }),
        el("span", { className: "ct", textContent: c.type === "link" ? "Mở trang ngoài" : "" }));
      if (c === current) b.setAttribute("aria-current", "true");
      b.onclick = () => {
        play(c);
        if (matchMedia("(max-width:860px),(max-height:480px) and (orientation:landscape)").matches) scrollTo({ top: 0, behavior: "smooth" });
      };
      const f = el("button", { className: "fav", type: "button", textContent: favs.has(c.n) ? "★" : "☆" });
      f.setAttribute("aria-pressed", favs.has(c.n));
      f.setAttribute("aria-label", "Yêu thích " + c.name);
      f.onclick = () => {
        favs.has(c.n) ? favs.delete(c.n) : favs.add(c.n);
        store.set("favs", [...favs]);
        const on = favs.has(c.n);
        f.textContent = on ? "★" : "☆";
        f.setAttribute("aria-pressed", on);
        if (tab === "fav") renderList();
      };
      li.append(b, f);
      return li;
    }));
    $("empty").hidden = shown.length > 0;
    $("empty").textContent = tab === "fav" && !$("q").value ? "Chưa có kênh yêu thích. Bấm ☆ cạnh tên kênh để thêm." : "Không tìm thấy kênh nào.";
  }

  function renderTabs() {
    $("tabs").replaceChildren(...TABS.map(([id, label]) => {
      const b = el("button", { type: "button", textContent: label });
      b.setAttribute("aria-pressed", id === tab);
      b.onclick = () => { tab = id; renderTabs(); renderList(); };
      return b;
    }));
  }

  function message(text, buttons) {
    $("stage").replaceChildren(el("div", { className: "msg" }, el("p", { textContent: text }), el("div", { className: "row" }, ...buttons)));
  }

  function frame(src, title) {
    const f = el("iframe", { src, title, referrerPolicy: "strict-origin-when-cross-origin" });
    f.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
    f.allowFullscreen = true;
    // allow phải có trước khi gắn vào trang
    $("stage").replaceChildren(f);
  }

  function playHls(c, my) {
    const v = el("video", { controls: true, autoplay: true, playsInline: true });
    const wait = el("div", { className: "msg wait" }, el("p", { textContent: "Đang mở kênh…" }));
    $("stage").replaceChildren(v, wait);
    const live = () => my === token;
    const fail = () => {
      if (!live()) return;
      stop();
      const retry = el("button", { className: "btn main", type: "button", textContent: "Thử lại" });
      retry.onclick = () => play(c);
      message("Kênh không phát được lúc này. Đài có thể đang tạm ngừng hoặc đã đổi địa chỉ phát.", [retry, link({ label: c.via, url: c.site })]);
    };
    const ready = () => { clearTimeout(hlsTimer); hlsTimer = 0; wait.remove(); };
    hlsTimer = setTimeout(() => { if (live() && v.readyState < 1) fail(); }, 25000);
    v.addEventListener("loadedmetadata", ready, { once: true });
    v.addEventListener("loadeddata", ready, { once: true });
    const start = () => v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
    // Safari trên iPhone và Mac tự phát được HLS, nhờ vậy có AirPlay và hình trong hình
    const nativeHls = v.canPlayType("application/vnd.apple.mpegurl") && !/chrome|android/i.test(navigator.userAgent);
    if (nativeHls || !window.Hls || !Hls.isSupported()) {
      v.onerror = fail;
      v.src = c.src;
      start();
      return;
    }
    let mediaRec = 0, netRec = 0;
    hls = new Hls();
    hls.on(Hls.Events.MANIFEST_PARSED, start);
    hls.on(Hls.Events.ERROR, (_, d) => {
      if (!d.fatal || !live()) return;
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRec++ < 2) hls.recoverMediaError();
      else if (d.type === Hls.ErrorTypes.NETWORK_ERROR && v.readyState >= 1 && netRec++ < 2) hls.startLoad();
      else fail();
    });
    hls.loadSource(c.src);
    hls.attachMedia(v);
  }

  function stop() {
    clearTimeout(hlsTimer);
    hlsTimer = 0;
    if (hls) { hls.destroy(); hls = null; }
    const v = $("stage").querySelector("video");
    if (v) { v.onerror = null; v.pause(); v.removeAttribute("src"); v.load(); }
  }

  function play(c) {
    stop();
    const my = ++token;
    current = c;
    store.set("last", c.n);
    document.title = c.name + " · Tivi Nhà";
    $("stage").className = "stage" + (c.type === "web" ? " web" : "");
    $("nowNum").textContent = c.n;
    $("nowName").textContent = c.name;
    $("nowVia").textContent = c.type === "yt" ? "YouTube @" + c.handle : c.type === "link" ? "Xem trên trang chính thức" : "Nguồn: " + c.via;
    const note = c.note && c.type !== "link" ? c.note :
      c.via === "VTVgo" ? "Lần đầu, VTVgo sẽ hỏi bạn đồng ý điều khoản trước khi phát." :
      c.via === "THVLi" ? "Lần đầu, THVLi sẽ hỏi bạn xác nhận độ tuổi trước khi phát." : "";
    $("note").textContent = note;
    $("note").hidden = !note;
    $("fix").hidden = true;
    $("fixUrl").value = "";
    $("fixMsg").textContent = "";
    const acts = [];
    if (c.type === "yt") {
      acts.push(link({ label: "trên YouTube", url: ytPage(c) }, ""));
      const b = el("button", { type: "button", textContent: "Kênh không chạy? Cập nhật link" });
      b.onclick = () => { $("fix").hidden = !$("fix").hidden; if (!$("fix").hidden) $("fixUrl").focus(); };
      acts.push(b);
      frame("https://www.youtube.com/embed/" + ytId(c) + "?autoplay=1&playsinline=1&rel=0", c.name);
    } else if (c.type === "web") {
      acts.push(link({ label: "trang " + c.via, url: c.src }, ""));
      frame(c.src, c.name);
    } else if (c.type === "link") {
      message(c.note, c.links.map((l, i) => link(l, i ? "btn" : "btn main")));
    } else {
      acts.push(link({ label: "trang " + c.via, url: c.site }, ""));
      playHls(c, my);
    }
    $("actions").replaceChildren(...acts);
    renderList();
  }

  function step(d) {
    let pool = visible();
    if (!pool.length) pool = all;
    if (!pool.length) return;
    const i = pool.indexOf(current);
    play(pool[i < 0 ? 0 : (i + d + pool.length) % pool.length]);
  }

  // Bấm số trên bàn phím để chuyển kênh như điều khiển tivi
  let digits = "", dt;
  addEventListener("keydown", (e) => {
    if (e.target.closest("input") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "PageUp") { e.preventDefault(); return step(1); }
    if (e.key === "PageDown") { e.preventDefault(); return step(-1); }
    if (!/^\d$/.test(e.key)) return;
    digits = (digits + e.key).slice(-3);
    const osd = $("osd");
    osd.textContent = digits;
    osd.classList.add("show");
    clearTimeout(dt);
    dt = setTimeout(() => {
      const c = all.find((x) => x.n === +digits);
      digits = "";
      osd.classList.remove("show");
      if (c) play(c);
    }, 1200);
  });

  $("prev").onclick = () => step(-1);
  $("next").onclick = () => step(1);
  $("q").oninput = renderList;
  $("fix").onsubmit = (e) => {
    e.preventDefault();
    const id = parseYt($("fixUrl").value);
    if (!id) { $("fixMsg").textContent = "Link này không phải link video YouTube. Hãy chép lại link từ trang trực tiếp."; return; }
    ytFix[current.n] = id;
    store.set("yt", ytFix);
    play(current);
  };

  renderTabs();
  const first = all.find((c) => c.n === store.get("last", 0)) || all.find((c) => c.type === "hls") || all[0];
  if (first) play(first);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
