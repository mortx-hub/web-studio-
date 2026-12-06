(() => {
  const root = document.documentElement;
  const stage = document.getElementById("stage");
  const plates = [...document.querySelectorAll(".plate")];
  const total = plates.length;

  const capNo = document.getElementById("capNo");
  const capTitle = document.getElementById("capTitle");
  const capDesc = document.getElementById("capDesc");
  const capMeta = document.getElementById("capMeta");

  const scrub = document.getElementById("scrub");
  const scrubFill = document.getElementById("scrubFill");
  const ticksEl = document.getElementById("ticks");
  const thumb = document.getElementById("thumb");
  const scrubLabel = document.getElementById("scrubLabel");

  const burger = document.getElementById("burger");
  const drawer = document.getElementById("drawer");

  const tpBtn = document.getElementById("tpBtn");
  const tpMinus = document.getElementById("tpMinus");
  const tpPlus = document.getElementById("tpPlus");
  const tpVal = document.getElementById("tpVal");
  const tpFill = document.getElementById("tpFill");

  const fab = document.getElementById("fab");
  const panel = document.getElementById("panel");
  const closePanel = document.getElementById("close");
  const sRx = document.getElementById("sRx");
  const sRy = document.getElementById("sRy");
  const sFall = document.getElementById("sFall");
  const vRx = document.getElementById("vRx");
  const vRy = document.getElementById("vRy");
  const vFall = document.getElementById("vFall");
  const stateOut = document.getElementById("state");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let activeIndex = 0;
  let targetPos = 0;
  let currentPos = 0;
  let draggingStage = false;
  let dragStartX = 0;
  let dragStartPos = 0;
  let dragMoved = false;

  let playing = !reducedMotion;
  const durations = [1.5, 2, 3, 4, 6];
  let durIdx = 1;
  let elapsed = 0;
  let lastFrame = performance.now();

  function pad2(n) {
    return String(n + 1).padStart(2, "0");
  }

  function wrapIndex(i) {
    if (!total) return 0;
    return ((i % total) + total) % total;
  }

  function hydratePlateMedia() {
    plates.forEach((plate, idx) => {
      const img = plate.getAttribute("data-img") || "";
      const media = plate.querySelector(".plate-media");
      if (media && img) {
        const escaped = img.replace(/"/g, "%22");
        media.style.backgroundImage = `url("${escaped}")`;
      }
      const noEl = plate.querySelector(".plate-no");
      if (noEl) {
        noEl.textContent = `${pad2(idx)} / ${String(total).padStart(2, "0")}`;
      }
    });
  }

  function buildTicks() {
    if (!ticksEl || !total) return;
    ticksEl.innerHTML = "";
    for (let i = 0; i < total; i++) {
      const tick = document.createElement("span");
      tick.className = "tick";
      const pct = total === 1 ? 0 : (i / (total - 1)) * 100;
      tick.style.left = `${pct}%`;
      ticksEl.appendChild(tick);
    }
  }

  function readPlateData(idx) {
    const safeIdx = wrapIndex(idx);
    const plate = plates[safeIdx];
    if (!plate) {
      return { num: "01", title: "Mortx Web Studio", desc: "", meta: [] };
    }
    const h2 = plate.querySelector(".plate-info h2");
    const p = plate.querySelector(".plate-info p");
    const alt = plate.getAttribute("data-alt");
    const month = plate.getAttribute("data-month");
    const stock = plate.getAttribute("data-stock");
    return {
      num: pad2(safeIdx),
      title: (h2 && h2.textContent.trim()) || `Plate ${pad2(safeIdx)}`,
      desc: (p && p.textContent.trim()) || "",
      meta: [alt, month, stock].filter(Boolean)
    };
  }

  function updateCaption(idx) {
    const data = readPlateData(idx);
    if (capNo) capNo.textContent = data.num;
    if (capTitle) capTitle.textContent = data.title;
    if (capDesc) capDesc.textContent = data.desc;
    if (capMeta) {
      capMeta.innerHTML = data.meta.map((item) => `<span>${item}</span>`).join("");
    }
  }

  function updateScrubUI(pos) {
    if (!total) return;
    const wrapped = ((pos % total) + total) % total;
    const ratio = total === 1 ? 0 : wrapped / (total - 1);
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    const pct = `${(clampedRatio * 100).toFixed(2)}%`;

    if (scrubFill) scrubFill.style.width = pct;
    if (thumb) thumb.style.left = pct;

    const nearest = wrapIndex(Math.round(pos));
    if (scrubLabel) {
      scrubLabel.textContent = `${pad2(nearest)} / ${String(total).padStart(2, "0")}`;
    }
    if (scrub) {
      scrub.setAttribute("aria-valuenow", String(nearest + 1));
    }

    if (ticksEl) {
      const tickNodes = [...ticksEl.children];
      tickNodes.forEach((t, i) => {
        t.classList.toggle("on", i === nearest);
      });
    }
  }

  function layoutPlates(pos) {
    if (!total) return;
    const rx = parseFloat(getComputedStyle(root).getPropertyValue("--rx")) || 600;
    const ry = parseFloat(getComputedStyle(root).getPropertyValue("--ry")) || 54;
    const coil = parseFloat(getComputedStyle(root).getPropertyValue("--coil")) || 0.9;
    const fall = parseFloat(getComputedStyle(root).getPropertyValue("--fall")) || 0.52;

    const centreIdx = wrapIndex(Math.round(pos));

    plates.forEach((plate, i) => {
      let delta = i - pos;
      const half = total / 2;
      while (delta > half) delta -= total;
      while (delta < -half) delta += total;

      const absD = Math.abs(delta);
      const angle = delta * coil;
      const x = Math.sin(angle) * rx;
      const z = (Math.cos(angle) - 1) * (rx * 0.65);
      const y = delta * ry;
      const scale = Math.max(0.45, 1 - absD * (1 - fall) * 0.35);
      const opacity = absD > half + 0.35 ? 0 : Math.max(0.18, 1 - absD * 0.24);
      const rotY = Math.max(-42, Math.min(42, -delta * 14));
      const zIndex = Math.round(100 - absD * 12);

      plate.style.transform =
        `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), ${z.toFixed(1)}px) ` +
        `scale(${scale.toFixed(3)}) rotateY(${rotY.toFixed(1)}deg)`;
      plate.style.opacity = opacity.toFixed(2);
      plate.style.zIndex = String(zIndex);
      plate.classList.toggle("is-centre", i === centreIdx);
    });

    if (centreIdx !== activeIndex) {
      activeIndex = centreIdx;
      updateCaption(activeIndex);
    }
    updateScrubUI(pos);
  }

  function goToIndex(idx, resetTimer = true) {
    if (!total) return;
    const currentWrapped = ((targetPos % total) + total) % total;
    let diff = wrapIndex(idx) - currentWrapped;
    const half = total / 2;
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    targetPos += diff;
    if (resetTimer) elapsed = 0;
  }

  function bindStageEvents() {
    if (!stage || !total) return;

    stage.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      draggingStage = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartPos = targetPos;
      stage.classList.add("grabbing");
      stage.setPointerCapture?.(e.pointerId);
    });

    stage.addEventListener("pointermove", (e) => {
      if (!draggingStage) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 5) dragMoved = true;
      const stepPx = Math.max(120, stage.clientWidth * 0.26);
      targetPos = dragStartPos - dx / stepPx;
    });

    const endDrag = (e) => {
      if (!draggingStage) return;
      draggingStage = false;
      stage.classList.remove("grabbing");
      stage.releasePointerCapture?.(e.pointerId);
      targetPos = Math.round(targetPos);
    };

    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    plates.forEach((plate, idx) => {
      plate.addEventListener("click", () => {
        if (!dragMoved) goToIndex(idx, true);
      });
      plate.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          goToIndex(idx, true);
        }
      });
    });
  }

  function bindScrubber() {
    if (!scrub || !total) return;
    let scrubbing = false;

    const setFromClientX = (clientX) => {
      const rect = scrub.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      targetPos = ratio * Math.max(1, total - 1);
      elapsed = 0;
    };

    scrub.addEventListener("pointerdown", (e) => {
      scrubbing = true;
      scrub.setPointerCapture?.(e.pointerId);
      setFromClientX(e.clientX);
    });

    scrub.addEventListener("pointermove", (e) => {
      if (!scrubbing) return;
      setFromClientX(e.clientX);
    });

    const stopScrub = (e) => {
      if (!scrubbing) return;
      scrubbing = false;
      scrub.releasePointerCapture?.(e.pointerId);
    };

    scrub.addEventListener("pointerup", stopScrub);
    scrub.addEventListener("pointercancel", stopScrub);

    scrub.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        goToIndex(wrapIndex(Math.round(targetPos)) + 1, true);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        goToIndex(wrapIndex(Math.round(targetPos)) - 1, true);
      }
    });
  }

  function bindDrawer() {
    if (!burger || !drawer) return;
    const setOpen = (open) => {
      drawer.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("lock", open);
    };
    burger.addEventListener("click", () => {
      setOpen(!drawer.classList.contains("open"));
    });
    drawer.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setOpen(false));
    });
  }

  function bindTransport() {
    const syncDurationUI = () => {
      const sec = durations[durIdx];
      if (tpVal) tpVal.textContent = `${sec}s`;
      if (tpMinus) tpMinus.disabled = durIdx === 0;
      if (tpPlus) tpPlus.disabled = durIdx === durations.length - 1;
    };

    const syncPlayUI = () => {
      if (!tpBtn) return;
      tpBtn.classList.toggle("playing", playing);
      tpBtn.setAttribute("aria-pressed", String(playing));
      tpBtn.setAttribute("aria-label", playing ? "Pause auto advance" : "Play auto advance");
    };

    tpBtn?.addEventListener("click", () => {
      playing = !playing;
      elapsed = 0;
      syncPlayUI();
    });

    tpMinus?.addEventListener("click", () => {
      if (durIdx > 0) {
        durIdx -= 1;
        elapsed = 0;
        syncDurationUI();
      }
    });

    tpPlus?.addEventListener("click", () => {
      if (durIdx < durations.length - 1) {
        durIdx += 1;
        elapsed = 0;
        syncDurationUI();
      }
    });

    syncDurationUI();
    syncPlayUI();
  }

  function bindCoilPanel() {
    const updateRangeFill = (input) => {
      if (!input) return;
      const min = parseFloat(input.min) || 0;
      const max = parseFloat(input.max) || 100;
      const val = parseFloat(input.value) || 0;
      const pct = ((val - min) / (max - min || 1)) * 100;
      input.style.setProperty("--fill", `${pct.toFixed(1)}%`);
    };

    const syncCoil = () => {
      if (sRx) {
        root.style.setProperty("--rx", sRx.value);
        if (vRx) vRx.textContent = sRx.value;
        updateRangeFill(sRx);
      }
      if (sRy) {
        root.style.setProperty("--ry", sRy.value);
        if (vRy) vRy.textContent = sRy.value;
        updateRangeFill(sRy);
      }
      if (sFall) {
        root.style.setProperty("--fall", sFall.value);
        if (vFall) vFall.textContent = Number(sFall.value).toFixed(2);
        updateRangeFill(sFall);
      }
      if (stateOut) {
        stateOut.textContent = `Rx ${sRx?.value ?? 600} · Ry ${sRy?.value ?? 54}`;
      }
      layoutPlates(currentPos);
    };

    fab?.addEventListener("click", () => {
      panel?.classList.add("open");
      fab.classList.add("gone");
    });

    closePanel?.addEventListener("click", () => {
      panel?.classList.remove("open");
      fab?.classList.remove("gone");
    });

    [sRx, sRy, sFall].forEach((el) => {
      el?.addEventListener("input", syncCoil);
    });

    syncCoil();
  }

  function bindReveals() {
    const items = [...document.querySelectorAll(".rv")];
    if (!items.length) return;
    if (reducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    items.forEach((el) => io.observe(el));
  }

  function loop(now) {
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;

    if (playing && !draggingStage && total > 1) {
      const interval = durations[durIdx] || 2;
      elapsed += dt;
      const progress = Math.min(1, elapsed / interval);
      if (tpFill) tpFill.style.width = `${(progress * 100).toFixed(1)}%`;
      if (elapsed >= interval) {
        elapsed = 0;
        targetPos += 1;
      }
    } else if (tpFill && !playing) {
      tpFill.style.width = "0%";
    }

    const easing = reducedMotion ? 1 : 1 - Math.exp(-10 * dt);
    currentPos += (targetPos - currentPos) * easing;
    if (Math.abs(targetPos - currentPos) < 0.0005) {
      currentPos = targetPos;
    }

    layoutPlates(currentPos);
    requestAnimationFrame(loop);
  }

  window.addEventListener("mortx:content-updated", () => {
    hydratePlateMedia();
    buildTicks();
    updateCaption(activeIndex);
    layoutPlates(currentPos);
  });

  hydratePlateMedia();
  buildTicks();
  updateCaption(0);
  layoutPlates(0);
  bindStageEvents();
  bindScrubber();
  bindDrawer();
  bindTransport();
  bindCoilPanel();
  bindReveals();
  window.addEventListener("resize", () => layoutPlates(currentPos));
  requestAnimationFrame(loop);
})();
             
