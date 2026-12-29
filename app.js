(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const all = window.CHANNELS || [];
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("tivi." + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("tivi." + k, JSON.stringify(v)); } catch { /* chế độ riêng tư */ } },
  };
  const favs = new Set(store.get("favs", []));
  const ytFix = store.get("yt", {});
  const TABS = [["all", "Tất cả"], ["fav", "Yêu thích"], ["vn", "Việt Nam"], ["qt", "Quốc tế"], ["ru", "Nga"]];
  const TYPE_TAG = { hls: ["Trực tiếp", "ct live"], yt: ["YouTube", "ct yt"], web: ["Web", "ct"], link: ["Trang ngoài", "ct"] };
  const MOBILE_MQ = "(max-width:900px),(max-height:520px) and (orientation:landscape)";
  let tab = "all", current = null, hls = null, hlsTimer = 0, token = 0;

  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const svgIcon = (paths) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = paths;
    return s;
  };
  const IC_STAR = '<path d="M12 3.6l2.58 5.23 5.77.84-4.18 4.07.99 5.75L12 16.77l-5.16 2.72.99-5.75-4.18-4.07 5.77-.84L12 3.6z"/>';
  const IC_EXT = '<path d="M14 5h5v5"/><path d="M10 14L19 5"/><path d="M19 14v5H5V5h5"/>';
  const IC_FIX = '<path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.5 5.4"/><path d="M14 11a5 5 0 0 0-7.07 0l-2.12 2.12a5 5 0 0 0 7.07 7.07L13.5 18.6"/>';
  const IC_PIP = '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="5" rx="1"/>';
  const IC_RETRY = '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>';

  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const link = (l, cls = "btn") => el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer", className: cls }, svgIcon(IC_EXT), "Mở " + l.label);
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

  function syncNowFav() {
    if (!current) return;
    const on = favs.has(current.n);
    $("nowFav").setAttribute("aria-pressed", on);
    $("nowFav").setAttribute("aria-label", (on ? "Bỏ yêu thích " : "Yêu thích ") + current.name);
  }

  function toggleFav(c) {
    favs.has(c.n) ? favs.delete(c.n) : favs.add(c.n);
    store.set("favs", [...favs]);
    syncNowFav();
    renderList();
  }

  function renderList(scrollActive = false) {
    const shown = visible();
    $("count").textContent = shown.length + " kênh";
    let activeLi = null;
    $("list").replaceChildren(...shown.map((c) => {
      const li = el("li", { className: c === current ? "on" : "" });
      if (c === current) activeLi = li;
      const [tagText, tagCls] = TYPE_TAG[c.type] || ["", "ct"];
      const b = el("button", { className: "ch", type: "button" },
        el("span", { className: "cn", textContent: c.n }),
        el("span", { className: "cx", textContent: c.name }),
        el("span", { className: tagCls, textContent: tagText }));
      if (c === current) b.setAttribute("aria-current", "true");
      b.onclick = () => {
        play(c);
        if (matchMedia(MOBILE_MQ).matches) scrollTo({ top: 0, behavior: "smooth" });
      };
      const on = favs.has(c.n);
      const f = el("button", { className: "fav", type: "button" }, svgIcon(IC_STAR));
      f.setAttribute("aria-pressed", on);
      f.setAttribute("aria-label", (on ? "Bỏ yêu thích " : "Yêu thích ") + c.name);
      f.onclick = () => toggleFav(c);
      li.append(b, f);
      return li;
    }));
    $("empty").hidden = shown.length > 0;
    $("empty").textContent = tab === "fav" && !$("q").value ? "Chưa có kênh yêu thích. Bấm ngôi sao cạnh tên kênh để thêm." : "Không tìm thấy kênh nào.";
    if (scrollActive && activeLi && !matchMedia(MOBILE_MQ).matches) {
      activeLi.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function renderTabs() {
    $("tabs").replaceChildren(...TABS.map(([id, label]) => {
      const b = el("button", { type: "button", textContent: label });
      b.setAttribute("aria-pressed", id === tab);
      b.onclick = () => { tab = id; renderTabs(); renderList(); };
      return b;
    }));
  }

  function syncFsState() {
    const active = !!(document.fullscreenElement || document.webkitFullscreenElement || document.body.classList.contains("fs"));
    document.body.classList.toggle("is-fs", active);
    $("fsBtn").setAttribute("aria-label", active ? "Thu nhỏ màn hình" : "Phóng to toàn màn hình");
    $("fsBtn").title = active ? "Thu nhỏ" : "Phóng to";
    $("fsExit").hidden = !document.body.classList.contains("fs");
  }

  function exitFs() {
    document.body.classList.remove("fs");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    syncFsState();
  }

  function toggleFs() {
    const stage = $("stage");
    const v = stage.querySelector("video");
    if (document.body.classList.contains("fs") || document.fullscreenElement || document.webkitFullscreenElement) {
      return exitFs();
    }
    if (stage.requestFullscreen) {
      stage.requestFullscreen().catch(() => {
        if (v && v.webkitEnterFullscreen) v.webkitEnterFullscreen();
        else { document.body.classList.add("fs"); syncFsState(); }
      });
    } else if (stage.webkitRequestFullscreen) {
      stage.webkitRequestFullscreen();
    } else if (v && v.webkitEnterFullscreen) {
      v.webkitEnterFullscreen();
    } else {
      document.body.classList.add("fs");
      syncFsState();
    }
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

  function playHls(c, my, acts) {
    const v = el("video", { controls: true, autoplay: true, playsInline: true, preload: "auto" });
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    const wait = el("div", { className: "msg wait" }, el("div", { className: "spinner" }), el("p", { textContent: "Đang mở kênh…" }));
    $("stage").replaceChildren(v, wait);
    const live = () => my === token;
    const fail = () => {
      if (!live()) return;
      stop();
      const retry = el("button", { className: "btn main", type: "button" }, svgIcon(IC_RETRY), "Thử lại");
      retry.onclick = () => play(c);
      message("Kênh không phát được lúc này. Đài có thể đang tạm ngừng hoặc mạng hiện tại không truy cập được luồng phát.", [retry, link({ label: c.via, url: c.site })]);
    };
    const ready = () => { clearTimeout(hlsTimer); hlsTimer = 0; wait.remove(); };
    const start = () => v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
    v.addEventListener("loadedmetadata", () => { ready(); if (v.paused) start(); }, { once: true });
    v.addEventListener("loadeddata", ready, { once: true });

    // Thêm nút Hình trong hình (PiP) nếu trình duyệt hỗ trợ
    const canStdPip = "pictureInPictureEnabled" in document && document.pictureInPictureEnabled && "requestPictureInPicture" in v;
    const canWebkitPip = typeof v.webkitSupportsPresentationMode === "function" && v.webkitSupportsPresentationMode("picture-in-picture");
    if (canStdPip || canWebkitPip) {
      const pip = el("button", { type: "button" }, svgIcon(IC_PIP), "Hình trong hình");
      pip.onclick = () => {
        if (canStdPip) {
          (document.pictureInPictureElement ? document.exitPictureInPicture() : v.requestPictureInPicture()).catch(() => {});
        } else {
          v.webkitSetPresentationMode(v.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture");
        }
      };
      acts.push(pip);
    }

    const canHlsJs = !!(window.Hls && Hls.isSupported());
    const canNative = !!v.canPlayType("application/vnd.apple.mpegurl");
    let triedNative = false;

    const useNative = () => {
      if (!live() || triedNative) return fail();
      triedNative = true;
      if (hls) { hls.destroy(); hls = null; }
      clearTimeout(hlsTimer);
      v.disableRemotePlayback = false;
      v.removeAttribute("disableRemotePlayback");
      v.onerror = fail;
      hlsTimer = setTimeout(() => { if (live() && v.readyState < 1) fail(); }, 25000);
      v.src = c.src;
      v.load();
      start();
    };

    // Ưu tiên hls.js khi hỗ trợ (gồm cả iPhone iOS 17.1+ qua ManagedMediaSource)
    // để phát tốt các luồng HLS không chuẩn; nếu lỗi (như CORS), tự động chuyển sang HLS gốc của Safari.
    if (!canHlsJs) return useNative();

    let mediaRec = 0, netRec = 0;
    hlsTimer = setTimeout(() => {
      if (!live() || v.readyState >= 1) return;
      if (canNative && !triedNative) useNative();
      else fail();
    }, 15000);
    hls = new Hls();
    hls.on(Hls.Events.MANIFEST_PARSED, start);
    hls.on(Hls.Events.ERROR, (_, d) => {
      if (!d.fatal || !live()) return;
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRec++ < 2) hls.recoverMediaError();
      else if (d.type === Hls.ErrorTypes.NETWORK_ERROR && v.readyState >= 1 && netRec++ < 2) hls.startLoad();
      else if (canNative && !triedNative) useNative();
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

  function play(c, scrollActive = false) {
    stop();
    if (c.type === "link" && document.body.classList.contains("fs")) exitFs();
    const my = ++token;
    current = c;
    store.set("last", c.n);
    document.title = c.name + " · Tivi Nhà";
    $("stage").className = "stage" + (c.type === "web" ? " web" : "");
    $("nowNum").textContent = c.n;
    $("nowName").textContent = c.name;
    $("nowVia").textContent = c.type === "yt" ? "YouTube @" + c.handle : c.type === "link" ? "Xem trên trang chính thức" : "Nguồn: " + c.via;
    $("nowVia").className = c.type === "link" ? "ext" : "";
    $("fsBtn").hidden = c.type === "link";
    syncNowFav();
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
      const b = el("button", { type: "button" }, svgIcon(IC_FIX), "Cập nhật link YouTube");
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
      playHls(c, my, acts);
    }
    $("actions").replaceChildren(...acts);
    renderList(scrollActive);
  }

  function step(d) {
    let pool = visible();
    if (!pool.length) pool = all;
    if (!pool.length) return;
    const i = pool.indexOf(current);
    play(pool[i < 0 ? 0 : (i + d + pool.length) % pool.length], true);
  }

  // Bấm số trên bàn phím để chuyển kênh như điều khiển tivi
  let digits = "", dt;
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("fs")) return exitFs();
    if (e.target.closest("input") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "PageUp") { e.preventDefault(); return step(1); }
    if (e.key === "PageDown") { e.preventDefault(); return step(-1); }
    if (e.key === "f" || e.key === "F") { if (current && current.type !== "link") toggleFs(); return; }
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
      if (c) play(c, true);
    }, 1200);
  });

  document.addEventListener("fullscreenchange", syncFsState);
  document.addEventListener("webkitfullscreenchange", syncFsState);
  $("fsBtn").onclick = toggleFs;
  $("fsExit").onclick = exitFs;
  $("nowFav").onclick = () => { if (current) toggleFav(current); };
  $("prev").onclick = () => step(-1);
  $("next").onclick = () => step(1);
  $("q").oninput = () => renderList();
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
