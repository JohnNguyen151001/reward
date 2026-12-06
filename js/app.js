(() => {
  "use strict";

  // Chỉ ô "Voucher ăn uống" là trúng. Kim luôn dừng ở ô đó, rồi mở thưởng.
  const PRIZES = [
    { label: "Voucher ăn uống", lines: ["Voucher", "ăn uống"], color: "#1e5eff", text: "#fff", win: true },
    { label: "Chúc may mắn lần sau", lines: ["Chúc", "may mắn"], color: "#e8eef8", text: "#1a2332", win: false },
    { label: "Thẻ quà 500K", lines: ["Thẻ quà", "500K"], color: "#0d3bb8", text: "#fff", win: false },
    { label: "Phiếu mua sắm", lines: ["Phiếu", "mua sắm"], color: "#c9a227", text: "#1a2332", win: false },
    { label: "Tai nghe", lines: ["Tai nghe"], color: "#f0f4fa", text: "#1a2332", win: false },
    { label: "Chúc may mắn lần sau", lines: ["May mắn", "lần sau"], color: "#334155", text: "#fff", win: false },
  ];

  const WIN_INDEX = PRIZES.findIndex((p) => p.win);

  const els = {
    body: document.body,
    formScreen: document.getElementById("screen-form"),
    wheelScreen: document.getElementById("screen-wheel"),
    winScreen: document.getElementById("screen-win"),
    form: document.getElementById("entry-form"),
    formError: document.getElementById("form-error"),
    btnSubmit: document.getElementById("btn-submit"),
    btnLabel: document.querySelector("#btn-submit .btn__label"),
    btnLoading: document.querySelector("#btn-submit .btn__loading"),
    btnSpin: document.getElementById("btn-spin"),
    canvas: document.getElementById("wheel"),
    winnerName: document.getElementById("winner-name"),
    cuteFx: document.getElementById("cute-fx"),
    snow: document.getElementById("snow"),
    sparkles: document.getElementById("sparkles"),
    confetti: document.getElementById("confetti"),
    floatingHearts: document.getElementById("floating-hearts"),
    lightbox: document.getElementById("lightbox"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxCap: document.getElementById("lightbox-cap"),
    lightboxClose: document.getElementById("lightbox-close"),
    fold: document.getElementById("fold"),
    foldCover: document.getElementById("fold-cover"),
    phone: document.getElementById("phone"),
  };

  const state = {
    spinning: false,
    rotation: 0,
    userName: "",
    snowReady: false,
    sparklesReady: false,
    openTimer: 0,
  };

  const ctx = els.canvas.getContext("2d");
  const size = els.canvas.width;
  const center = size / 2;
  const radius = center - 8;
  const slice = (Math.PI * 2) / PRIZES.length;

  /* ---------- Snow (chỉ khi trúng) ---------- */
  function createSnow(count = 56) {
    if (state.snowReady || !els.snow) return;
    const flakes = ["❄", "❅", "❆", "•"];
    for (let i = 0; i < count; i++) {
      const flake = document.createElement("span");
      const near = i % 3 === 0;
      flake.className = near ? "snowflake snowflake--near" : "snowflake snowflake--far";
      flake.textContent = flakes[i % flakes.length];
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.fontSize = near ? `${14 + Math.random() * 12}px` : `${7 + Math.random() * 8}px`;
      flake.style.animationDuration = near ? `${5.5 + Math.random() * 4}s` : `${9 + Math.random() * 8}s`;
      flake.style.animationDelay = `${Math.random() * 7}s`;
      flake.style.setProperty("--drift", `${(Math.random() - 0.5) * (near ? 80 : 40)}px`);
      els.snow.appendChild(flake);
    }
    state.snowReady = true;
  }

  function createSparkles(count = 26) {
    if (state.sparklesReady || !els.sparkles) return;
    for (let i = 0; i < count; i++) {
      const star = document.createElement("i");
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 100}%`;
      star.style.animationDelay = `${Math.random() * 2.4}s`;
      star.style.animationDuration = `${1.8 + Math.random() * 2.2}s`;
      els.sparkles.appendChild(star);
    }
    state.sparklesReady = true;
  }

  function enableCuteMode() {
    els.body.classList.remove("mode-corp");
    els.body.classList.add("mode-win");
    els.cuteFx.hidden = false;
    createSnow();
    createSparkles();
  }

  /* ---------- Wheel drawing (corporate look) ---------- */
  function drawWheel(rotation = 0) {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(rotation);

    PRIZES.forEach((prize, i) => {
      const start = i * slice - Math.PI / 2;
      const end = start + slice;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = prize.color;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.rotate(start + slice / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = prize.text;
      ctx.font = "bold 13px Be Vietnam Pro, sans-serif";
      const lines = prize.lines || [prize.label];
      lines.forEach((line, lineIndex) => {
        const y = (lineIndex - (lines.length - 1) / 2) * 16;
        ctx.fillText(line, radius * 0.62, y);
      });
      ctx.restore();
    });

    // center hub — corporate
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#1e5eff";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#0d3bb8";
    ctx.font = "bold 11px Be Vietnam Pro, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SPIN", 0, 1);

    ctx.restore();
  }

  function landedIndex(rotation) {
    const pointerAngle = ((-rotation) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(pointerAngle / slice) % PRIZES.length;
  }

  function targetRotation() {
    const base = -WIN_INDEX * slice - slice / 2;
    const turns = 5 + Math.floor(Math.random() * 3);
    const normalized = ((state.rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let delta = base - normalized;
    while (delta < 0) delta += Math.PI * 2;
    return state.rotation + delta + turns * Math.PI * 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function spinWheel() {
    if (state.spinning) return;
    state.spinning = true;
    els.btnSpin.disabled = true;
    els.btnSpin.textContent = "Đang quay...";

    const from = state.rotation;
    const to = targetRotation();
    const duration = 4800;
    const start = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = easeOutCubic(t);
      state.rotation = from + (to - from) * eased;
      drawWheel(state.rotation);

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        state.spinning = false;
        const prize = PRIZES[landedIndex(state.rotation)];
        if (prize && prize.win) setTimeout(showWin, 500);
      }
    }

    requestAnimationFrame(frame);
  }

  /* ---------- Screens ---------- */
  function showScreen(screen) {
    [els.formScreen, els.wheelScreen, els.winScreen].forEach((s) => {
      s.classList.remove("screen--active");
    });
    screen.classList.add("screen--active");
  }

  function openCard(event) {
    if (!els.fold || els.fold.classList.contains("is-open")) return;
    if (event) event.preventDefault();
    window.clearTimeout(state.openTimer);
    els.fold.classList.add("is-open");
    if (els.foldCover) els.foldCover.blur();
    let revealed = false;
    const revealAfter = () => {
      if (revealed || !els.fold) return;
      revealed = true;
      els.fold.classList.add("is-grown");
      state.openTimer = window.setTimeout(() => {
        els.fold.classList.add("is-ready");
      }, 450);
    };
    if (els.foldCover) {
      els.foldCover.addEventListener("animationend", revealAfter, { once: true });
    }
    window.setTimeout(revealAfter, 1200);
    burstConfetti(72);
    burstHearts();
  }

  function showWin() {
    enableCuteMode();
    if (els.winnerName) els.winnerName.textContent = state.userName || "chị yêu";
    if (els.fold) {
      els.fold.classList.remove("is-open", "is-grown", "is-ready");
    }
    showScreen(els.winScreen);
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.clearTimeout(state.openTimer);
  }

  if (els.foldCover) {
    els.foldCover.addEventListener("click", openCard);
  }

  function burstConfetti(count = 70) {
    const colors = ["#c41e3a", "#f0c14b", "#0f6b3c", "#ff6b8a", "#fff6d8", "#fff"];
    for (let i = 0; i < count; i++) {
      const bit = document.createElement("i");
      if (i % 3 === 0) bit.className = "is-round";
      bit.style.left = `${Math.random() * 100}%`;
      bit.style.background = colors[i % colors.length];
      bit.style.animationDuration = `${2.4 + Math.random() * 2.2}s`;
      bit.style.animationDelay = `${Math.random() * 1.1}s`;
      bit.style.setProperty("--drift", `${(Math.random() - 0.5) * 180}px`);
      els.confetti.appendChild(bit);
    }
    setTimeout(() => {
      els.confetti.innerHTML = "";
    }, 6200);
  }

  function burstHearts(count = 22) {
    if (!els.floatingHearts) return;
    const hearts = ["💕", "💗", "❤️", "✨"];
    els.floatingHearts.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const h = document.createElement("span");
      h.textContent = hearts[i % hearts.length];
      h.style.left = `${4 + Math.random() * 92}%`;
      h.style.fontSize = `${12 + Math.random() * 16}px`;
      h.style.animationDuration = `${4.2 + Math.random() * 3.2}s`;
      h.style.animationDelay = `${Math.random() * 2.2}s`;
      h.style.setProperty("--sway", `${(Math.random() - 0.5) * 80}px`);
      els.floatingHearts.appendChild(h);
    }
    setTimeout(() => {
      els.floatingHearts.innerHTML = "";
    }, 9000);
  }

  function openNote(button) {
    if (!els.lightbox) return;
    if (els.fold && !els.fold.classList.contains("is-ready")) return;
    els.lightboxImg.src = button.dataset.note;
    els.lightboxImg.alt = button.dataset.cap || "";
    els.lightboxCap.textContent = button.dataset.cap || "";
    els.lightbox.hidden = false;
  }

  function closeNote() {
    if (!els.lightbox) return;
    els.lightbox.hidden = true;
  }

  document.querySelectorAll("[data-note]").forEach((button) => {
    button.addEventListener("click", () => openNote(button));
  });

  const downloadButton = document.getElementById("download-vouchers");
  if (downloadButton) {
    downloadButton.addEventListener("click", () => downloadVouchers(downloadButton));
  }

  function isIphone() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function saveFile(file) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function downloadVouchers(button) {
    const cards = [...document.querySelectorAll(".voucher-code")];
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Đang chuẩn bị ảnh...";

    try {
      const files = [];
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        const response = await fetch(card.dataset.note);
        if (!response.ok) throw new Error("Không tải được ảnh");
        const blob = await response.blob();
        const name = `${(card.dataset.cap || "Phieu").replace(/\s+/g, "-")}.jpeg`;
        files.push(new File([blob], name, { type: blob.type || "image/jpeg" }));
        button.textContent = `Đang lấy ảnh ${i + 1}/${cards.length}`;
      }

      if (isIphone() && navigator.canShare && navigator.canShare({ files })) {
        button.textContent = "Chọn Lưu ảnh";
        await navigator.share({ files, title: "10 phiếu Golden Gate" });
        return;
      }

      for (let i = 0; i < files.length; i += 1) {
        button.textContent = `Đang lưu ${i + 1}/${files.length}`;
        saveFile(files[i]);
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
    } catch (error) {
      if (error && error.name === "AbortError") return;
      button.textContent = "Chưa lưu được, thử lại";
      await new Promise((resolve) => setTimeout(resolve, 1600));
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  if (els.lightbox) {
    els.lightbox.addEventListener("click", (event) => {
      if (event.target === els.lightbox || event.target === els.lightboxClose) {
        closeNote();
      }
    });
  }
  if (els.lightboxClose) {
    els.lightboxClose.addEventListener("click", closeNote);
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNote();
  });

  /* ---------- Validation & submit ---------- */
  function normalizePhone(raw) {
    return String(raw || "").replace(/\D/g, "");
  }

  function validate(data) {
    if (!/^0\d{9}$/.test(data.phone)) {
      return "Số điện thoại phải gồm 10 số và bắt đầu bằng 0.";
    }
    return "";
  }

  function setSubmitting(on) {
    els.btnSubmit.disabled = on;
    els.btnLabel.hidden = on;
    els.btnLoading.hidden = !on;
  }

  async function saveToSheet(payload) {
    const url = ((window.APP_CONFIG && window.APP_CONFIG.SCRIPT_URL) || "").trim();
    if (!url) {
      console.info("SCRIPT_URL trống — bỏ qua lưu Google Sheet.");
      return { ok: true, skipped: true };
    }

    const res = await fetch(url, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Sheet HTTP ${res.status}`);
    }
    return res.json().catch(() => ({ ok: true }));
  }

  els.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    els.formError.hidden = true;

    const phoneInput = document.getElementById("phone");
    if (!phoneInput) {
      els.formError.textContent = "Không tìm thấy ô số điện thoại. Hãy tải lại trang.";
      els.formError.hidden = false;
      return;
    }

    const data = {
      phone: normalizePhone(phoneInput.value),
      timestamp: new Date().toISOString(),
    };

    const err = validate(data);
    if (err) {
      els.formError.textContent = err;
      els.formError.hidden = false;
      return;
    }

    state.userName = "";
    setSubmitting(true);

    try {
      await saveToSheet(data);
    } catch (error) {
      console.warn("Không lưu được Sheet, vẫn tiếp tục quay:", error);
    }

    setSubmitting(false);
    showScreen(els.wheelScreen);
    els.btnSpin.disabled = false;
    els.btnSpin.textContent = "Quay thưởng";
  });

  els.btnSpin.addEventListener("click", spinWheel);

  /* ---------- Init ---------- */
  drawWheel(0);
})();
