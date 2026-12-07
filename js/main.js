(async () => {
  "use strict";
  let D;
  try {
    const r = await fetch("data/portfolio.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    D = await r.json();
  } catch (e) {
    document.body.insertAdjacentHTML("afterbegin", '<p style="position:fixed;z-index:999;top:90px;left:20px;right:20px;padding:14px 18px;background:#3a1d1d;color:#fff;border-radius:8px;font:14px sans-serif">Не удалось загрузить data/portfolio.json. Откройте сайт через веб-сервер (не двойным кликом по файлу).</p>');
    return;
  }
  D.extra = D.extra || [];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const thumb = f => `assets/img/thumb/${f}.webp`;
  const full = f => `assets/img/full/${f}.webp`;
  const vid = f => `assets/video/${f}.mp4`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const isVid = m => m.type === "video";

  /* ---------- i18n ---------- */
  const UI = {
    ru: {
      "nav.studios": "Студии", "nav.showreel": "Шоурил", "nav.freelance": "Фриланс", "nav.personal": "Личные проекты", "nav.about": "Обо мне", "nav.contact": "Контакты",
      "hero.works": "Смотреть работы", "hero.cv": "Скачать CV", "hero.eyebrow": "Портфолио", "hero.status": "Открыт к удалённому сотрудничеству", "header.cta": "На связи", "stats.ta": "года в Tech Art",
      "stats.years": "лет в 3D", "stats.studios": "студий", "stats.works": "работ",
      "studios.title": "Опыт работы в студиях", "studios.sub": "От последнего места работы к первому. Нажмите на любую работу, чтобы открыть её на весь экран.",
      "studios.placeholder": "Работы этого периода появятся здесь позже.",
      "reel.title": "Шоурил", "reel.sub": "Работы в движении — 1 минута 15 секунд.",
      "freelance.title": "Фриланс", "freelance.sub": "Коммерческие проекты на фрилансе.",
      "personal.title": "Личные проекты", "personal.sub": "Работы, сделанные для себя: персонажи, автомобили, интерьеры и окружение.",
      "count": n => `${n} ${plural(n, ["работа", "работы", "работ"])}`,
      "about.title": "Между артом<br>и технологиями", "about.label": "О себе", "about.skills": "Навыки", "marquee.tools": "Программы",
      "contact.eyebrow": "Открыт к предложениям · удалённо", "contact.title": "Давайте работать вместе", "contact.cv": "Скачать резюме (PDF)",
      "footer.top": "Наверх ↑", "freelance.tag": "Фриланс", "personal.tag": "Личный проект"
    },
    en: {
      "nav.studios": "Studios", "nav.showreel": "Showreel", "nav.freelance": "Freelance", "nav.personal": "Personal", "nav.about": "About", "nav.contact": "Contact",
      "hero.works": "View work", "hero.cv": "Download CV", "hero.eyebrow": "Portfolio", "hero.status": "Open to remote collaboration", "header.cta": "Get in touch", "stats.ta": "years in Tech Art",
      "stats.years": "years in 3D", "stats.studios": "studios", "stats.works": "works",
      "studios.title": "Studio experience", "studios.sub": "From the latest position back to the first. Click any piece to view it full screen.",
      "studios.placeholder": "Work from this period will appear here later.",
      "reel.title": "Showreel", "reel.sub": "Work in motion — 1 minute 15 seconds.",
      "freelance.title": "Freelance", "freelance.sub": "Commercial freelance projects.",
      "personal.title": "Personal projects", "personal.sub": "Work made for myself: characters, cars, interiors and environments.",
      "count": n => `${n} ${n === 1 ? "piece" : "pieces"}`,
      "about.title": "Between art<br>and technology", "about.label": "About", "about.skills": "Skills", "marquee.tools": "Tools",
      "contact.eyebrow": "Open to offers · remote", "contact.title": "Let's work together", "contact.cv": "Download CV (PDF)",
      "footer.top": "Back to top ↑", "freelance.tag": "Freelance", "personal.tag": "Personal project"
    }
  };
  for (const l of ["ru", "en"]) for (const [k, v] of Object.entries((D.ui || {})[l] || {})) if (typeof v === "string" && v.trim() && typeof UI[l][k] !== "function") UI[l][k] = v;
  function plural(n, f) { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? f[0] : a >= 2 && a <= 4 && (b < 12 || b > 14) ? f[1] : f[2]; }
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  let lang = store.get("lang") || ((navigator.language || "ru").toLowerCase().startsWith("ru") ? "ru" : "en");
  const t = k => UI[lang][k];
  const L = o => (o && typeof o === "object") ? (o[lang] ?? o.ru) : o;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- groups for the lightbox ---------- */
  const lists = {
    studios: D.studios.filter(s => s.media.length).map(s => ({ ...s, kind: "studio" })),
    freelance: D.freelance.filter(p => p.media.length).map(p => ({ ...p, kind: "freelance" })),
    personal: D.personal.filter(p => p.media.length).map(p => ({ ...p, kind: "personal" }))
  };
  D.extra.forEach(x => { lists["x-" + x.id] = (x.items || []).filter(p => p.media.length).map(p => ({ ...p, kind: "extra", tag: x.title })); });

  const playIcon = '<span class="play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>';

  function tile(m, gi, mi) {
    return `<a class="card tile reveal" href="#" data-list="studios" data-g="${gi}" data-m="${mi}">
      <img src="${thumb(m.file)}" alt="" loading="lazy" decoding="async" data-px>${isVid(m) ? playIcon : ""}</a>`;
  }

  function projectCard(p, list, gi, big = false) {
    const m = p.media[0];
    const imgs = p.media.filter(x => !isVid(x)).length, vids = p.media.length - imgs;
    const badge = [imgs > 1 ? `<span>▣ ${imgs}</span>` : "", vids ? `<span>▶ ${vids}</span>` : ""].join("");
    return `<a class="card reveal" href="#" data-list="${list}" data-g="${gi}" data-m="0" aria-label="${esc(L(p.title))}">
      <img src="${(big ? full : thumb)(m.file)}" alt="${esc(L(p.title))}" loading="lazy" decoding="async" data-px>
      ${badge ? `<div class="card__badge">${badge}</div>` : ""}
      <div class="card__over"><div class="card__title">${esc(L(p.title))}</div><div class="card__meta">${esc(L(p.desc))}</div></div></a>`;
  }

  function studioBlock(s) {
    const gi = lists.studios.findIndex(x => x.id === s.id);
    let body;
    if (!s.media.length) {
      body = `<div class="studio__placeholder reveal"><svg viewBox="0 0 24 24"><path d="M12 2l9 5v10l-9 5-9-5V7z" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M3 7l9 5 9-5M12 12v10" fill="none" stroke="currentColor" stroke-width="1.2"/></svg><p>${t("studios.placeholder")}</p></div>`;
    } else {
      const [main, ...rest] = s.media;
      const hero = isVid(main)
        ? `<a class="studio__hero card reveal" href="#" data-list="studios" data-g="${gi}" data-m="0">
             <video muted loop playsinline preload="none" poster="${full(main.file)}" data-autoplay src="${vid(main.file)}"></video>${playIcon}</a>`
        : `<a class="studio__hero card reveal" href="#" data-list="studios" data-g="${gi}" data-m="0"><img src="${full(main.file)}" alt="" loading="lazy" decoding="async" data-px></a>`;
      body = hero + (rest.length ? `<div class="grid">${rest.map((m, i) => tile(m, gi, i + 1)).join("")}</div>` : "");
    }
    return `<article class="studio" id="studio-${s.id}">
      <div class="studio__side reveal">
        <div class="studio__years">${esc(L(s.years))}</div>
        <h3 class="studio__company">${esc(L(s.company))}</h3>
        <div class="studio__role">${esc(L(s.role))}</div>
        <p class="studio__text">${esc(L(s.text))}</p>
        ${s.media.length ? `<div class="studio__count">${t("count")(s.media.length)}</div>` : ""}
      </div>
      <div class="studio__main">${body}</div>
    </article>`;
  }

  /* ---------- render ---------- */
  function render() {
    document.documentElement.lang = lang;
    $$(".lang button").forEach(b => b.classList.toggle("on", b.dataset.lang === lang));
    $$("[data-i18n]").forEach(el => { const v = t(el.dataset.i18n); if (typeof v === "string") el.textContent = v; });
    $$("[data-i18n-html]").forEach(el => { const v = t(el.dataset.i18nHtml); if (typeof v === "string") el.innerHTML = v; });
    $$("[data-p]").forEach(el => el.textContent = L(D.profile[el.dataset.p]));
    document.title = `${L(D.profile.name)} — ${L(D.profile.role)}`;
    const [first, ...rest] = L(D.profile.name).split(" ");
    $("#heroName").innerHTML = `<span class="title-line reveal in">${esc(first)}</span><span class="title-line title-outline reveal in" data-delay="1">${esc(rest.join(" "))}</span>`;

    $("#studioList").innerHTML = D.studios.map(studioBlock).join("");
    $("#freelanceGrid").innerHTML = lists.freelance.map((p, i) => projectCard(p, "freelance", i)).join("");
    $("#personalGrid").innerHTML = lists.personal.map((p, i) => projectCard(p, "personal", i, i === 0)).join("");
    $("#extraSections").innerHTML = D.extra.map((x, si) => `<section class="section${si % 2 ? " section--alt" : ""}" id="sec-${esc(x.id)}">
      <div class="wrap"><div class="section__head"><h2 class="h2">${esc(L(x.title))}</h2>${L(x.sub) ? `<p class="muted">${esc(L(x.sub))}</p>` : ""}</div>
      <div class="cards">${lists["x-" + x.id].map((p, i) => projectCard(p, "x-" + x.id, i)).join("")}</div></div></section>`).join("");
    $$(".nav-extra").forEach(a => a.remove());
    const aboutLink = $('#navLinks a[href="#about"]');
    D.extra.filter(x => x.nav !== false).forEach(x => aboutLink.insertAdjacentHTML("beforebegin", `<a class="nav-extra" href="#sec-${esc(x.id)}">${esc(L(x.navLabel) || L(x.title))}</a>`));

    {
      const ps = L(D.about);
      $("#aboutBody").innerHTML =
        ps.map((p, i) => `<p class="${i ? "" : "about-lead "}reveal in">${esc(p)}</p>`).join("") +
        `<div class="ab-skills">${D.skills.map((s, i) => `<div class="skill-card reveal in"><h3>${esc(L(s.title))}</h3><ul>${L(s.items).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div>` +
        `<p class="about-note reveal in">${esc(L(D.aboutNote))}</p>`;
      const am = D.aboutMedia;
      if (am && am.file) $("#aboutImg").src = full(am.file);
      $("#aboutCapT").textContent = L(am && am.title) || ""; $("#aboutCapM").textContent = L(am && am.meta) || "";
    }
    

    observeReveal(); watchParallax(); watchVideos(); parallax();
  }

  /* ---------- static bits ---------- */
  function initStatic() {
    const P = D.profile;
    if (P.hero) $("#heroImg").src = full(P.hero);
    const total = [...D.studios, ...D.freelance, ...D.personal, ...D.extra.flatMap(x => x.items || [])].reduce((n, g) => n + g.media.length, 0);
    $("#statStudios").textContent = D.studios.length;
    $("#statWorks").textContent = total + "+";
    const reel = $("#reelVideo");
    if (P.showreel && P.showreel.file) { reel.poster = full(P.showreel.file); reel.src = vid(P.showreel.file); } else $("#showreel").remove(), $('#navLinks a[href="#showreel"]')?.remove();
    ["#cvBtn", "#cvBtnHero"].forEach(s => $(s).href = P.cv);
    $("#mailBig").href = `mailto:${P.email}`; $("#mailBig").textContent = P.email;
    $("#year").textContent = new Date().getFullYear();
    const I = {
      tg: '<svg viewBox="0 0 24 24"><path d="M9.8 15.3l-.4 5.5c.6 0 .8-.3 1.1-.6l2.7-2.5 5.5 4c1 .6 1.7.3 2-.9l3.6-16.9c.3-1.5-.6-2.1-1.6-1.7L1.5 10.2c-1.4.6-1.4 1.4-.2 1.8l5.4 1.7L19.3 5.8c.6-.4 1.1-.2.7.2"/></svg>',
      wa: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7a11.4 11.4 0 01-4.5-4c-.3-.5-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.6.3.1.2.1.7-.1 1.3z"/></svg>',
      ph: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>',
      as: '<svg viewBox="0 0 24 24"><path d="M0 17.7l2 3.5c.4.8 1.2 1.3 2.1 1.3h13.4l-2.8-4.8H0zM24 17.8c0-.5-.1-.9-.4-1.3L15.7 2.8c-.4-.8-1.2-1.3-2.1-1.3H9.4L21.6 22.6l1.9-3.3c.4-.7.5-.9.5-1.5zM12.9 14.1L7.4 4.6 1.9 14.1h11z"/></svg>',
      in: '<svg viewBox="0 0 24 24"><path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9z"/></svg>',
      ml: '<svg viewBox="0 0 24 24"><path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4l-8 5-8-5V6l8 5 8-5z"/></svg>'
    };
    const items = [
      P.telegram && [`https://t.me/${P.telegram}`, I.tg, `@${P.telegram}`],
      P.whatsapp && [`https://wa.me/${P.whatsapp}`, I.wa, "WhatsApp"],
      P.phone && [`tel:${P.phone.replace(/\s/g, "")}`, I.ph, P.phone],
      P.artstation && [P.artstation, I.as, "ArtStation"],
      P.linkedin && [P.linkedin, I.in, "LinkedIn"],
      P.email2 && [`mailto:${P.email2}`, I.ml, P.email2]
    ].filter(Boolean);
    $("#contactList").innerHTML = items.map(([h, i, l]) => `<a class="contact__item" href="${h}" ${h.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${i}${esc(l)}</a>`).join("");
  }

  /* ---------- marquees ---------- */
  function initMarquees() {
    $$("[data-marquee]").forEach(box => {
      const words = (D.marquees || {})[box.dataset.marquee] || [];
      if (!words.length) { box.remove(); return; }
      const seq = words.map(w => `<span>${esc(w)}</span><i>✦</i>`).join("");
      const track = document.createElement("div");
      track.className = "marquee__track" + ("reverse" in box.dataset ? " marquee__track--rev" : "");
      track.innerHTML = `<div class="marquee__seq">${seq}</div><div class="marquee__seq" aria-hidden="true">${seq}</div>`;
      track.style.setProperty("--dur", Math.max(24, words.length * 3.4) + "s");
      box.appendChild(track);
    });
  }

  /* ---------- reveal ---------- */
  let io;
  function observeReveal() {
    if (!("IntersectionObserver" in window)) { $$(".reveal").forEach(e => e.classList.add("in")); return; }
    io && io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
    $$(".reveal:not(.in)").forEach(e => io.observe(e));
  }

  /* ---------- preview videos play only while visible ---------- */
  let vio;
  function watchVideos() {
    vio && vio.disconnect();
    if (!("IntersectionObserver" in window) || reduce) return;
    vio = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { const p = v.play(); p && p.catch(() => {}); } else v.pause();
    }), { threshold: 0.25 });
    $$("video[data-autoplay]").forEach(v => vio.observe(v));
  }

  /* ---------- parallax ---------- */
  const visible = new Set();
  const pio = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)), { rootMargin: "10% 0px" }) : null;
  function watchParallax() { visible.clear(); if (!pio || reduce) return; pio.disconnect(); $$("img[data-px]").forEach(i => pio.observe(i)); }
  let ticking = false;
  function parallax() {
    ticking = false;
    if (reduce) return;
    const hb = $("#heroBg"); if (scrollY < innerHeight * 1.2) hb.style.transform = `translate3d(0,${scrollY * 0.35}px,0)`;
    const vh = innerHeight;
    visible.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      const k = ((r.top + r.height / 2) - vh / 2) / vh;
      img.style.setProperty("--py", (k * -7).toFixed(2) + "%");
    });
  }
  if (!reduce) addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });

  /* ---------- lightbox ---------- */
  const lb = $("#lb"), stage = $("#lbStage"), strip = $("#lbStrip");
  let list = [], gi = 0, mi = 0, lastFocus = null;

  function openLB(name, g, m) {
    list = lists[name]; gi = g; mi = m;
    lastFocus = document.activeElement;
    lb.classList.add("open"); lb.setAttribute("aria-hidden", "false"); document.body.classList.add("lock");
    $("#reelVideo").pause(); $$("video[data-autoplay]").forEach(v => v.pause());
    show(); $("#lbClose").focus();
  }
  function closeLB() {
    lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true"); document.body.classList.remove("lock");
    stage.innerHTML = ""; lastFocus && lastFocus.focus(); watchVideos();
  }
  function show() {
    const g = list[gi], m = g.media[mi];
    if (g.kind === "studio") {
      $("#lbTitle").textContent = L(g.company);
      $("#lbDesc").textContent = [L(g.years), L(g.role)].join(" · ");
    } else {
      $("#lbTitle").textContent = L(g.title);
      $("#lbDesc").textContent = [g.year, g.tag ? L(g.tag) : t(g.kind + ".tag"), L(g.desc)].filter(Boolean).join(" · ");
    }
    $("#lbCounter").textContent = `${mi + 1} / ${g.media.length}`;
    stage.classList.remove("zoomed");
    if (isVid(m)) {
      stage.innerHTML = `<video src="${vid(m.file)}" poster="${full(m.file)}" controls autoplay playsinline></video>`;
    } else {
      stage.innerHTML = `<img class="loading" src="${thumb(m.file)}" alt="">`;
      const img = $("img", stage), hi = new Image();
      hi.onload = () => { if (img.isConnected) { img.src = hi.src; img.classList.remove("loading"); } };
      hi.src = full(m.file);
      img.addEventListener("click", zoom);
    }
    strip.innerHTML = g.media.length > 1 ? g.media.map((x, i) =>
      `<button class="${i === mi ? "on" : ""} ${isVid(x) ? "play" : ""}" data-i="${i}" aria-label="${i + 1}"><img src="${thumb(x.file)}" alt=""></button>`).join("") : "";
    const on = $("button.on", strip); on && on.scrollIntoView({ block: "nearest", inline: "center" });
    const nx = g.media[mi + 1] || (list[gi + 1] && list[gi + 1].media[0]);
    if (nx && !isVid(nx)) new Image().src = full(nx.file);
  }
  function step(d) {
    mi += d;
    if (mi >= list[gi].media.length) { gi = (gi + 1) % list.length; mi = 0; }
    else if (mi < 0) { gi = (gi - 1 + list.length) % list.length; mi = list[gi].media.length - 1; }
    show();
  }
  function zoom(e) {
    const img = e.currentTarget;
    if (stage.classList.toggle("zoomed")) {
      const pan = ev => { const r = img.getBoundingClientRect(); img.style.transformOrigin = `${((ev.clientX - r.left) / r.width) * 100}% ${((ev.clientY - r.top) / r.height) * 100}%`; };
      pan(e); img.style.transform = "scale(2.2)"; img.onmousemove = pan;
    } else { img.style.transform = ""; img.onmousemove = null; }
  }

  /* ---------- events ---------- */
  document.addEventListener("click", e => {
    const c = e.target.closest(".card[data-list]");
    if (c) { e.preventDefault(); openLB(c.dataset.list, +c.dataset.g, +c.dataset.m); return; }
    const lg = e.target.closest("[data-lang]");
    if (lg) { lang = lg.dataset.lang; store.set("lang", lang); render(); return; }
    if (e.target.closest("#navLinks a")) $("#nav").classList.remove("open");
  });
  $("#burger").addEventListener("click", () => $("#nav").classList.toggle("open"));
  $("#lbClose").addEventListener("click", closeLB);
  $("#lbPrev").addEventListener("click", () => step(-1));
  $("#lbNext").addEventListener("click", () => step(1));
  strip.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { mi = +b.dataset.i; show(); } });
  stage.addEventListener("click", e => { if (e.target === stage) closeLB(); });
  document.addEventListener("keydown", e => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLB();
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
  });
  let sx = null;
  stage.addEventListener("touchstart", e => { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", e => { if (sx === null || stage.classList.contains("zoomed")) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); sx = null; });

  const nav = $("#nav");
  const onScroll = () => {
    nav.classList.toggle("is-scrolled", scrollY > 40);
    const links = $$("#navLinks a"), secs = links.map(a => $(a.getAttribute("href")));
    let cur = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .35) cur = i; });
    links.forEach((a, i) => a.classList.toggle("active", i === cur));
  };
  addEventListener("scroll", onScroll, { passive: true });

  initStatic(); initMarquees(); render(); onScroll();
})();
