(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Loader */
  const done = () => document.body.classList.add("loaded");
  window.addEventListener("load", done);
  setTimeout(done, 2500);

  /* Smooth scroll (Lenis) */
  let lenis = null;
  if (window.Lenis && !reduceMotion) {
    lenis = new window.Lenis({ lerp: 0.16, wheelMultiplier: 1.15, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      const target = id === "#" ? null : document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(id === "#home" ? 0 : target, { offset: -72 });
    });
  }
  // Lock background scrolling without touching overflow (changing overflow resets the scroll position)
  let scrollLocked = false;
  const lockScroll = (on) => {
    scrollLocked = on;
    document.documentElement.classList.toggle("no-scroll", on);
    if (lenis) on ? lenis.stop() : lenis.start();
  };
  const blockScroll = (e) => {
    if (scrollLocked && !e.target.closest(".nav")) e.preventDefault();
  };
  window.addEventListener("wheel", blockScroll, { passive: false });
  window.addEventListener("touchmove", blockScroll, { passive: false });

  /* Split section headings into words */
  $$(".section__head h2, .about__text h2, .quote__intro h2, .contact__info h2, .area h2, .cta h2").forEach((h) => {
    let i = 0;
    const wrap = (node) => {
      const w = document.createElement("span");
      w.className = "w";
      const inner = document.createElement("span");
      inner.style.setProperty("--i", i++);
      inner.appendChild(node);
      w.appendChild(inner);
      return w;
    };
    [...h.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          frag.appendChild(/^\s+$/.test(part) ? document.createTextNode(part) : wrap(document.createTextNode(part)));
        });
        h.replaceChild(frag, n);
      } else {
        h.replaceChild(wrap(n.cloneNode(true)), n);
      }
    });
    h.classList.add("split");
    if (!h.closest(".reveal")) h.classList.add("reveal");
  });

  /* Year */
  const y = $("#year");
  if (y) y.textContent = new Date().getFullYear();

  /* Hero video: respect reduced motion, pause when off-screen */
  const video = $("#heroVideo");
  if (video) {
    if (reduceMotion) {
      video.removeAttribute("autoplay");
      video.pause();
    } else {
      const tryPlay = () => video.play().catch(() => {});
      tryPlay();
      new IntersectionObserver(([e]) => (e.isIntersecting ? tryPlay() : video.pause()), { threshold: 0.05 }).observe(video);
    }
  }

  /* Rotating words */
  const words = $$(".rotator__word");
  if (words.length > 1 && !reduceMotion) {
    let i = 0;
    setInterval(() => {
      const cur = words[i];
      cur.classList.remove("is-active");
      cur.classList.add("is-out");
      setTimeout(() => cur.classList.remove("is-out"), 500);
      i = (i + 1) % words.length;
      words[i].classList.add("is-active");
    }, 2800);
  }

  /* Header shrink, back-to-top, mobile bar */
  const header = $("#header");
  const totop = $("#totop");
  const mbar = $(".mbar");
  const areaBg = $(".area__bg");
  const onScroll = () => {
    const sy = window.scrollY;
    header.classList.toggle("is-scrolled", sy > 20);
    totop.classList.toggle("is-visible", sy > 700);
    mbar && mbar.classList.toggle("is-visible", sy > 400);
    if (areaBg && !reduceMotion) {
      const r = areaBg.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        areaBg.style.transform = `translateY(${(r.top - innerHeight / 2) * -0.12}px)`;
      }
    }
  };
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (!ticking) {
      requestAnimationFrame(() => { onScroll(); ticking = false; });
      ticking = true;
    }
  }, { passive: true });
  onScroll();

  /* Mobile nav */
  const burger = $("#burger");
  const nav = $("#nav");
  const backdrop = document.createElement("div");
  backdrop.className = "nav-backdrop";
  header.insertBefore(backdrop, header.firstChild);
  const setNav = (open) => {
    nav.classList.toggle("is-open", open);
    backdrop.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    lockScroll(open);
  };
  burger.addEventListener("click", () => setNav(!nav.classList.contains("is-open")));
  backdrop.addEventListener("click", () => setNav(false));
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setNav(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });

  /* Active nav link */
  const links = $$('.nav a[href^="#"]:not(.btn)');
  const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  const navObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => navObs.observe(s));

  /* Scroll reveal */
  const revealObs = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-in");
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach((el) => revealObs.observe(el));

  /* Count up */
  const countObs = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const to = +el.dataset.to;
      obs.unobserve(el);
      if (reduceMotion || to === 0) { el.textContent = to; return; }
      const dur = 1600;
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min((t - t0) / dur, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$(".count").forEach((el) => countObs.observe(el));

  /* Cinematic frame sequence, scrubbed by scroll */
  const cine = $("#showcase");
  const canvas = $("#cineCanvas");
  if (cine && canvas) {
    const ctx = canvas.getContext("2d");
    const frameEl = $("#cineFrame");
    const total = +canvas.dataset.frames;
    // phones and small tablets get lighter 854px frames, larger screens 1280px
    const small = Math.min(innerWidth, screen.width || innerWidth) <= 820;
    const path = canvas.dataset.path + (small ? "m/f" : "d/f");
    const src = (i) => `${path}${String(i + 1).padStart(3, "0")}.webp`;
    const frames = new Array(total);
    const caps = $$(".cine__cap", cine);
    const bar = $("#cineBar");
    const num = $("#cineNum");
    let started = false;
    let current = 0;
    let target = 0;
    let lastPos = -1;
    let needsDraw = true;

    const load = (i) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      const ready = () => {
        frames[i] = img;
        if (Math.abs(i - current) < 3 || lastPos < 0) needsDraw = true;
      };
      img.onload = () => (img.decode ? img.decode().then(ready, ready) : ready());
    };
    const startLoading = () => {
      if (started) return;
      started = true;
      // coarse pass first so the whole sequence can be scrubbed quickly, then fill in every frame
      const order = [];
      const seen = new Set();
      for (const step of [16, 8, 4, 2, 1]) {
        for (let i = 0; i < total; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
      }
      let k = 0;
      const next = () => {
        order.slice(k, k + 8).forEach(load);
        k += 8;
        if (k < order.length) setTimeout(next, 40);
      };
      next();
    };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) startLoading(); }, { rootMargin: "200% 0px" }).observe(cine);

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      ctx.imageSmoothingQuality = "high";
      needsDraw = true;
    };
    window.addEventListener("resize", size);
    size();

    const nearestLoaded = (i) => {
      for (let d = 0; d < total; d++) {
        if (frames[i - d]) return i - d;
        if (frames[i + d]) return i + d;
      }
      return -1;
    };
    const paint = (img, alpha) => {
      const cw = canvas.width, ch = canvas.height;
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * s, h = img.naturalHeight * s;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      ctx.globalAlpha = 1;
    };
    // draw a fractional position: blend frame i into frame i+1 so motion is continuous between frames
    const draw = (pos) => {
      const i = Math.min(total - 1, Math.floor(pos));
      const t = pos - i;
      const a = nearestLoaded(i);
      if (a < 0) return;
      paint(frames[a], 1);
      if (a === i && t > 0.02 && frames[i + 1]) paint(frames[i + 1], t);
      lastPos = pos;
    };
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const mobile = () => innerWidth <= 640;

    const update = () => {
      const r = cine.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight));
      target = p * (total - 1);

      // intro: framed card expands to full bleed
      const intro = clamp(p / 0.12);
      const ease = 1 - Math.pow(1 - intro, 3);
      frameEl.style.setProperty("--inset-x", `${(1 - ease) * (mobile() ? 4 : 7)}vw`);
      frameEl.style.setProperty("--inset-y", `${(1 - ease) * (mobile() ? 6 : 9)}vh`);
      frameEl.style.setProperty("--r", `${(1 - ease) * 28}px`);
      canvas.style.setProperty("--zoom", (1.08 - ease * 0.08).toFixed(4));
      cine.style.setProperty("--shade", ease.toFixed(3));

      // captions
      let active = 0;
      caps.forEach((c, idx) => {
        const s = +c.dataset.start, e = +c.dataset.end;
        const fade = 0.05;
        let o = 0;
        if (p >= s) active = idx;
        if (p >= s && p <= e) {
          o = Math.min(1, (p - s) / fade + (idx === 0 ? 1 : 0), (e - p) / fade);
        }
        if (idx === 0 && p < s) o = 1;
        o = clamp(o * (idx === 0 ? ease : 1));
        const y = (1 - o) * (p > e ? -30 : 30);
        c.style.opacity = o;
        c.style.transform = `translateY(${y}px)`;
        c.style.pointerEvents = o > 0.5 ? "auto" : "none";
      });
      num.textContent = String(active + 1).padStart(2, "0");
      bar.style.transform = `scaleX(${p})`;
    };

    let lastY = -1;
    const loop = () => {
      // read scroll position every frame so the sequence stays in sync with smooth scrolling
      if (window.scrollY !== lastY) { lastY = window.scrollY; update(); }
      const diff = target - current;
      current = Math.abs(diff) < 0.01 || reduceMotion ? target : current + diff * 0.35;
      if (needsDraw || Math.abs(current - lastPos) > 0.004) { needsDraw = false; draw(current); }
      requestAnimationFrame(loop);
    };
    window.addEventListener("resize", () => { lastY = -1; });
    update();
    requestAnimationFrame(loop);
  }

  /* Gallery filter */
  const items = $$(".gitem");
  $$(".filter").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".filter").forEach((b) => b.classList.toggle("is-active", b === btn));
      const f = btn.dataset.filter;
      items.forEach((it) => {
        const show = f === "all" || it.dataset.cat === f;
        it.classList.toggle("is-hidden", !show);
        if (show) {
          it.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.22,.61,.36,1)" });
        }
      });
    });
  });

  /* Lightbox */
  const lb = $("#lightbox");
  const lbImg = $("img", lb);
  const lbCap = $("figcaption", lb);
  let lbIndex = 0;
  const visible = () => items.filter((it) => !it.classList.contains("is-hidden"));
  const showLb = (idx) => {
    const list = visible();
    lbIndex = (idx + list.length) % list.length;
    const it = list[lbIndex];
    const img = $("img", it);
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = $("figcaption", it).textContent;
    lbImg.style.animation = "none";
    void lbImg.offsetWidth;
    lbImg.style.animation = "";
  };
  items.forEach((it) => it.addEventListener("click", () => {
    showLb(visible().indexOf(it));
    lb.hidden = false;
    lockScroll(true);
  }));
  const closeLb = () => { lb.hidden = true; lockScroll(false); };
  $(".lightbox__close", lb).addEventListener("click", closeLb);
  $(".lightbox__prev", lb).addEventListener("click", (e) => { e.stopPropagation(); showLb(lbIndex - 1); });
  $(".lightbox__next", lb).addEventListener("click", (e) => { e.stopPropagation(); showLb(lbIndex + 1); });
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") showLb(lbIndex - 1);
    if (e.key === "ArrowRight") showLb(lbIndex + 1);
  });
  let tx = 0;
  lb.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) showLb(lbIndex + (dx < 0 ? 1 : -1));
  });

  /* Testimonials slider */
  const slider = $("#slider");
  if (slider) {
    const track = $(".slider__track", slider);
    const slides = $$(".review", track);
    const dotsWrap = $(".slider__dots", slider);
    let index = 0;
    let timer;
    const perView = () => (innerWidth <= 640 ? 1 : innerWidth <= 920 ? 2 : 3);
    const maxIndex = () => Math.max(0, slides.length - perView());
    const buildDots = () => {
      dotsWrap.innerHTML = "";
      for (let i = 0; i <= maxIndex(); i++) {
        const d = document.createElement("button");
        d.setAttribute("aria-label", `Go to review ${i + 1}`);
        d.addEventListener("click", () => { go(i); restart(); });
        dotsWrap.appendChild(d);
      }
    };
    const go = (i) => {
      const m = maxIndex();
      index = i > m ? 0 : i < 0 ? m : i;
      const offset = slides[index].offsetLeft - slides[0].offsetLeft;
      track.style.transform = `translateX(${-offset}px)`;
      $$("button", dotsWrap).forEach((d, k) => d.classList.toggle("is-active", k === index));
    };
    const restart = () => {
      clearInterval(timer);
      if (!reduceMotion) timer = setInterval(() => go(index + 1), 5500);
    };
    $$(".slider__btn", slider).forEach((b) => b.addEventListener("click", () => { go(index + +b.dataset.dir); restart(); }));
    slider.addEventListener("mouseenter", () => clearInterval(timer));
    slider.addEventListener("mouseleave", restart);
    let sx = 0;
    track.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; clearInterval(timer); }, { passive: true });
    track.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      restart();
    });
    let lastPer = perView();
    window.addEventListener("resize", () => {
      if (perView() !== lastPer) { lastPer = perView(); buildDots(); }
      go(Math.min(index, maxIndex()));
    });
    buildDots();
    go(0);
    restart();
  }

  /* Quote form -> opens the visitor's email app */
  const form = $("#quoteForm");
  const success = $("#formSuccess");
  let lastBody = "";
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let firstBad = null;
      $$("[required]", form).forEach((el) => {
        const bad = !el.value.trim();
        el.closest(".field").classList.toggle("has-error", bad);
        if (bad && !firstBad) firstBad = el;
      });
      const email = form.email.value.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        form.email.closest(".field").classList.add("has-error");
        firstBad = firstBad || form.email;
      }
      if (firstBad) { firstBad.focus(); return; }

      const d = new FormData(form);
      const lines = [
        "New quote request from the website",
        "",
        `Name: ${d.get("name")}`,
        `Phone: ${d.get("phone")}`,
        `Email: ${d.get("email") || "-"}`,
        `Town / address: ${d.get("location") || "-"}`,
        `Service: ${d.get("service")}`,
        `Timeline: ${d.get("timeline") || "-"}`,
        `Budget: ${d.get("budget") || "-"}`,
        `Preferred contact: ${d.get("contact")}`,
        "",
        "Project details:",
        d.get("details"),
      ];
      lastBody = lines.join("\n");
      const subject = `Quote request: ${d.get("service")} - ${d.get("name")}`;
      window.location.href = `mailto:remodellingservices1002@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lastBody)}`;
      success.hidden = false;
      success.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    });
    $$("input, select, textarea", form).forEach((el) => el.addEventListener("input", () => el.closest(".field")?.classList.remove("has-error")));
    $("#copyBtn").addEventListener("click", async (e) => {
      try {
        await navigator.clipboard.writeText(lastBody);
        e.target.textContent = "copied!";
      } catch {
        e.target.textContent = "copy failed, please call us";
      }
    });
  }
})();
