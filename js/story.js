/* The True Impact of Deion Sanders: chart loading, sizing and the sidecar */
(function () {
  "use strict";

  const DESKTOP = window.matchMedia("(min-width: 900px)");
  const EMBED_OPTIONS = { mode: "vega-lite", actions: false, renderer: "svg" };
  const specCache = {};
  const MIN_SCALE = 0.55; // smallest a chart's plot area may shrink to

  // Legend the social media chart adds next to its platform buttons
  const SOCIAL_KEY =
    '<span class="line-key">' +
    '<svg width="26" height="10" style="vertical-align:middle;margin-right:5px"><line x1="1" y1="5" x2="25" y2="5" stroke="#9C7E3E" stroke-width="3"/></svg>Instagram' +
    '<span style="display:inline-block;width:16px"></span>' +
    '<svg width="26" height="10" style="vertical-align:middle;margin-right:5px"><line x1="1" y1="5" x2="25" y2="5" stroke="#000000" stroke-width="3" stroke-dasharray="6 3"/></svg>X</span>';

  // Each chart lives in charts/<name>.js. Loading it as a script (not fetch) means the
  // page also works when index.html is opened straight from a computer.
  function loadSpec(name) {
    if (!specCache[name]) {
      specCache[name] = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "charts/" + name + ".js";
        s.onload = () => (window.CHART_SPECS && window.CHART_SPECS[name] ? resolve(window.CHART_SPECS[name]) : reject(new Error("Missing chart " + name)));
        s.onerror = () => reject(new Error("Could not load charts/" + name + ".js"));
        document.head.appendChild(s);
      });
    }
    return specCache[name];
  }

  // Shrink the plot widths (and, when needed, heights) of a spec and its sub-charts
  function scaleSpec(node, fw, fh) {
    if (!node || typeof node !== "object") return;
    if (typeof node.width === "number") node.width = Math.max(140, Math.round(node.width * fw));
    if (typeof node.height === "number") node.height = Math.max(60, Math.round(node.height * fh));
    ["vconcat", "hconcat", "concat"].forEach((k) => {
      if (Array.isArray(node[k])) node[k].forEach((child) => scaleSpec(child, fw, fh));
    });
  }

  function chartSize(host) {
    const el = host.querySelector(".chart-wrapper svg, .chart-wrapper canvas") || host.querySelector("svg, canvas");
    if (!el) return { w: 0, h: 0 };
    const r = el.getBoundingClientRect();
    // Count the menus and buttons under the chart too
    const binds = host.querySelector(".vega-bindings");
    const extra = binds ? binds.getBoundingClientRect().height + 16 : 0;
    return { w: r.width, h: r.height + extra };
  }

  function availableSize(fig, host) {
    const cs = getComputedStyle(host);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const inSidecar = fig.parentElement && fig.parentElement.classList.contains("sc-media");
    const w = (inSidecar ? fig.clientWidth : host.clientWidth) - padX;
    const h = inSidecar ? fig.clientHeight - padY : Infinity;
    return { w: Math.max(w, 200), h };
  }

  async function draw(fig) {
    const host = fig.querySelector(".vis");
    const base = await loadSpec(fig.dataset.spec);
    const avail = availableSize(fig, host);
    let fw = 1, fh = 1, result = null;

    for (let i = 0; i < 4; i++) {
      const spec = JSON.parse(JSON.stringify(base));
      if (fw !== 1 || fh !== 1) scaleSpec(spec, fw, fh);
      if (result) result.finalize();
      result = await vegaEmbed(host, spec, EMBED_OPTIONS);
      host.classList.add("drawn");
      const size = chartSize(host);
      const overW = size.w > avail.w + 2;
      const overH = size.h > avail.h + 2;
      if (!overW && !overH) break;
      // Don't shrink past the point where a chart gets hard to read; phones can scroll sideways instead
      const nextFw = overW ? Math.max(fw * (avail.w / size.w) * 0.98, MIN_SCALE) : fw;
      const nextFh = overH ? Math.max(fh * (avail.h / size.h) * 0.97, 0.45) : fh;
      if (nextFw === fw && nextFh === fh) break;
      fw = nextFw; fh = nextFh;
    }

    const scrolls = host.scrollWidth > host.clientWidth + 4;
    fig.classList.toggle("scrolls", scrolls);
    let hint = fig.querySelector(".scroll-hint");
    if (scrolls && !hint) {
      hint = document.createElement("p");
      hint.className = "scroll-hint";
      hint.textContent = "Swipe sideways to see the whole chart →";
      host.insertAdjacentElement("beforebegin", hint);
    }

    if (fig.dataset.hook === "social") {
      const binds = host.querySelector(".vega-bindings");
      if (binds && !host.querySelector(".line-key")) binds.insertAdjacentHTML("afterend", SOCIAL_KEY);
    }
    if (fig._result) fig._result.finalize();
    fig._result = result;
    fig._drawnAt = { w: fig.clientWidth, h: fig.clientHeight };
  }

  function queueDraw(fig) {
    if (fig._drawing) return fig._drawing;
    fig._drawing = draw(fig)
      .catch((err) => {
        console.error(err);
        fig.querySelector(".vis").innerHTML = '<p class="note" style="text-align:center">This chart could not load. Please refresh the page.</p>';
      })
      .finally(() => { fig._drawing = null; });
    return fig._drawing;
  }

  /* ---------- Sidecar ---------- */
  const sidecar = document.querySelector(".sidecar");
  const media = sidecar.querySelector(".sc-media");
  const steps = Array.from(sidecar.querySelectorAll(".sc-step"));
  const dotsNav = sidecar.querySelector(".sc-dots");
  let activeStep = -1;

  steps.forEach((step, i) => {
    const slot = step.querySelector(".chart-slot");
    slot.dataset.step = i;
    step._slot = slot;
    step.querySelectorAll(".sc-panel").forEach((p) => (p.dataset.step = i));
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", step.dataset.label || "Step " + (i + 1));
    dot.title = step.dataset.label || "";
    dot.addEventListener("click", () => step.querySelector(".sc-panel").scrollIntoView({ behavior: "smooth", block: "center" }));
    dotsNav.appendChild(dot);
  });

  function setStep(i) {
    if (i === activeStep) return;
    activeStep = i;
    steps.forEach((step, j) => step._slot.classList.toggle("active", j === i));
    Array.from(dotsNav.children).forEach((d, j) => d.classList.toggle("active", j === i));
  }

  // Desktop: charts sit in the sticky column. Phones: each chart follows its text.
  function layoutSidecar() {
    steps.forEach((step) => {
      const slot = step._slot;
      if (DESKTOP.matches) {
        if (slot.parentElement !== media) media.appendChild(slot);
      } else if (slot.parentElement !== step) {
        step.appendChild(slot);
      }
    });
    setStep(activeStep < 0 ? 0 : activeStep);
  }

  const panelObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setStep(Number(e.target.dataset.step)); });
    },
    { rootMargin: "-50% 0px -50% 0px" }
  );
  sidecar.querySelectorAll(".sc-panel").forEach((p) => panelObserver.observe(p));

  new IntersectionObserver(
    (entries) => entries.forEach((e) => dotsNav.classList.toggle("visible", e.isIntersecting)),
    { rootMargin: "-40% 0px -40% 0px" }
  ).observe(sidecar);

  /* ---------- Load charts as they come near the screen ---------- */
  const allSlots = Array.from(document.querySelectorAll(".chart-slot"));
  const lazy = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        lazy.unobserve(e.target);
        if (e.target === sidecar) steps.forEach((s) => queueDraw(s._slot));
        else queueDraw(e.target);
      });
    },
    { rootMargin: "800px 0px" }
  );
  allSlots.filter((s) => !sidecar.contains(s)).forEach((s) => lazy.observe(s));
  lazy.observe(sidecar);

  /* ---------- Redraw when the window size changes a lot ---------- */
  let resizeTimer = null;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      layoutSidecar();
      allSlots.forEach((fig) => {
        if (!fig._drawnAt) return;
        const dw = Math.abs(fig.clientWidth - fig._drawnAt.w);
        const dh = Math.abs(fig.clientHeight - fig._drawnAt.h);
        if (dw > 40 || dh > 80) queueDraw(fig);
      });
    }, 250);
  }
  window.addEventListener("resize", onResize);
  DESKTOP.addEventListener("change", onResize);

  /* ---------- Header and reading progress ---------- */
  const header = document.getElementById("header");
  const bar = document.getElementById("progress");
  new IntersectionObserver(
    (entries) => entries.forEach((e) => header.classList.toggle("solid", !e.isIntersecting)),
    { rootMargin: "-56px 0px 0px 0px" }
  ).observe(document.getElementById("cover"));

  function onScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  layoutSidecar();
  onScroll();
})();
