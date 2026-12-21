(() => {
  "use strict";

  // ====== Data Tables ======
  const RANKS = [
    { name: "인턴사원", baseSalary: 600000, maxAmt: 3000, req: { language: 0, speech: 0, economics: 0, stamina: 0 }, unlockedDenoms: [10, 50, 100, 500], queueBase: 6 },
    { name: "정직원", baseSalary: 1000000, maxAmt: 10000, req: { language: 1, speech: 1, economics: 0, stamina: 1 }, unlockedDenoms: [10, 50, 100, 500, 1000], queueBase: 7 },
    { name: "대리", baseSalary: 1200000, maxAmt: 50000, req: { language: 2, speech: 2, economics: 2, stamina: 2 }, unlockedDenoms: [10, 50, 100, 500, 1000, 5000], queueBase: 8 },
    { name: "과장", baseSalary: 1500000, maxAmt: 200000, req: { language: 2, speech: 3, economics: 3, stamina: 3 }, unlockedDenoms: [10, 50, 100, 500, 1000, 5000, 10000], queueBase: 9 },
    { name: "차장", baseSalary: 2000000, maxAmt: 1000000, req: { language: 3, speech: 4, economics: 4, stamina: 3 }, unlockedDenoms: [10, 50, 100, 500, 1000, 5000, 10000, 100000], queueBase: 10 },
    { name: "부장", baseSalary: 2500000, maxAmt: 10000000, req: { language: 5, speech: 6, economics: 5, stamina: 4 }, unlockedDenoms: [10, 50, 100, 500, 1000, 5000, 10000, 100000, 1000000], queueBase: 10 },
    { name: "상무", baseSalary: 3500000, maxAmt: 500000000, req: { language: 7, speech: 8, economics: 7, stamina: 6 }, unlockedDenoms: [10, 50, 100, 500, 1000, 5000, 10000, 100000, 1000000, 10000000], queueBase: 11 },
    { name: "은행장", baseSalary: 0, maxAmt: 500000000, req: { language: 10, speech: 11, economics: 10, stamina: 9 }, unlockedDenoms: [10, 50, 100, 500, 1000, 5000, 10000, 100000, 1000000, 10000000], queueBase: 12 }
  ];

  const ALL_DENOMS = [10, 50, 100, 500, 1000, 5000, 10000, 100000, 1000000, 10000000];
  const STAT_META = [
    { key: "language", label: "어학", emoji: "🌍", desc: "외국인/특별 손님 대화 해독" },
    { key: "speech", label: "화술", emoji: "🗣️", desc: "상담 시간 감소 & 진상 방어 완화" },
    { key: "economics", label: "경제학", emoji: "📊", desc: "고액 화폐 단위 해금" },
    { key: "stamina", label: "체력", emoji: "💪", desc: "최대 체력 상승" }
  ];

  const LEVEL_COSTS = [230000, 270000, 350000, 430000, 500000, 600000, 800000, 1100000, 1500000, 2000000, 2600000];
  const LEVEL_NEED_EXP = [100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 1000];

  const CUSTOMERS = [
    { name: "어린아이", emoji: "🧒", mood: "😊", minRank: 0 },
    { name: "아줌마", emoji: "👩", mood: "😐", minRank: 0 },
    { name: "백수 청년", emoji: "🧢", mood: "😑", minRank: 0 },
    { name: "아가씨", emoji: "👧", mood: "😊", minRank: 0 },
    { name: "모범학생", emoji: "🤓", mood: "😊", minRank: 1 },
    { name: "불량학생", emoji: "😎", mood: "😠", minRank: 2 },
    { name: "할아버지", emoji: "👴", mood: "😐", minRank: 4 },
    { name: "사장님", emoji: "🤵", mood: "😠", minRank: 5 },
    { name: "프레이스(외국인)", emoji: "🤠", mood: "😊", minRank: 1, foreign: true }
  ];

  const COMPLAINT_LINES = [
    "지점장 나와!", "내가 누군지 알아?", "수수료 깎아줘!",
    "줄이 왜 이렇게 길어!", "당장 해줘!", "민원 넣는다!", "말도 안 돼!"
  ];

  const SAVE_KEY = "momo_bank_pilot_save_v1";

  // ====== Sound Engine (Web Audio API) ======
  let audioCtx = null;
  let soundEnabled = true;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playTone(freq, dur = 0.08, type = "triangle", vol = 0.14) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  const sfx = {
    bell: () => { playTone(880, 0.12, "sine", 0.16); setTimeout(() => playTone(1320, 0.18, "sine", 0.12), 70); },
    coin: () => playTone(740 + Math.random() * 140, 0.06, "triangle", 0.12),
    undo: () => playTone(300, 0.06, "square", 0.08),
    perfect: () => { playTone(523, 0.08); setTimeout(() => playTone(659, 0.08), 60); setTimeout(() => playTone(784, 0.16), 120); },
    good: () => { playTone(523, 0.08); setTimeout(() => playTone(659, 0.12), 70); },
    bad: () => playTone(220, 0.22, "sawtooth", 0.14),
    hit: () => playTone(460, 0.08, "square", 0.12),
    alarm: () => { playTone(620, 0.1, "sawtooth", 0.14); setTimeout(() => playTone(480, 0.1, "sawtooth", 0.14), 110); }
  };

  // ====== State ======
  function createInitialState() {
    return {
      year: 1,
      month: 1,
      rankIndex: 0,
      gold: 300000,
      stamina: 70,
      maxStamina: 70,
      stats: {
        language: { level: 0, exp: 0 },
        speech: { level: 0, exp: 0 },
        economics: { level: 0, exp: 0 },
        stamina: { level: 0, exp: 0 }
      },
      inventory: { bakkasu: 1, punch: 1 },
      lottoBoughtThisMonth: false,
      zeroPerfStreak: 0,
      // Per-month runtime
      clockMin: 540, // 09:00
      queueLeft: 6,
      perf: 0,
      combo: 0,
      currentTask: null,
      vaultCounts: {},
      inVault: false,
      quickMode: false
    };
  }

  let state = createInitialState();
  let patienceTimer = null;
  let patienceVal = 100;
  let pressTimer = null;
  let pressInterval = null;
  let rhythmRAF = null;
  let robberyInterval = null;
  let activeRpsStat = null;
  let onPresidentClose = null;

  // ====== Helpers ======
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n).toLocaleString("ko-KR") + "원";
  const fmtShort = (n) => {
    if (n >= 10000000) return `${n / 10000000}천만`;
    if (n >= 1000000) return `${n / 1000000}백만`;
    if (n >= 10000) return `${n / 10000}만`;
    if (n >= 1000) return `${n / 1000}천`;
    return `${n}`;
  };
  const fmtClock = (min) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  };

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    $(id).classList.add("active");
  }

  function saveGame() {
    if (state.quickMode) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore */ }
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function showJudge(text, type) {
    const el = $("judge-toast");
    el.textContent = text;
    el.className = `judge-toast ${type}`;
    setTimeout(() => el.classList.add("hidden"), 900);
  }

  function openPresidentModal(title, msg, cb) {
    $("president-title").textContent = title;
    $("president-msg").textContent = msg;
    onPresidentClose = cb || null;
    $("modal-president").classList.remove("hidden");
  }

  // ====== UI Refresh ======
  function updateHUD() {
    const rank = RANKS[state.rankIndex];
    $("hud-date").textContent = `${state.year}년 ${state.month}월`;
    $("hud-rank").textContent = rank.name;
    $("hud-clock").textContent = fmtClock(state.clockMin);
    $("hud-queue-count").textContent = state.queueLeft;

    const icons = [];
    for (let i = 0; i < Math.min(state.queueLeft, 6); i++) {
      icons.push(i === 0 ? "🧍" : "🙂");
    }
    $("hud-queue-icons").textContent = icons.join("");

    const comboEl = $("hud-combo");
    comboEl.textContent = `COMBO ${state.combo}`;
    comboEl.classList.toggle("active", state.combo >= 2);

    $("hud-stamina-text").textContent = `${state.stamina}/${state.maxStamina}`;
    $("hud-stamina-bar").style.width = `${Math.max(0, Math.min(100, (state.stamina / state.maxStamina) * 100))}%`;
    $("hud-perf").textContent = state.perf;
    $("hud-gold").textContent = fmt(state.gold);

    $("cnt-bakkasu").textContent = state.inventory.bakkasu;
    $("cnt-punch").textContent = state.inventory.punch;
    $("stat-lang").textContent = state.stats.language.level;
    $("stat-speech").textContent = state.stats.speech.level;
    $("stat-econ").textContent = state.stats.economics.level;
    $("stat-stam").textContent = state.stats.stamina.level;

    // Rival change at 과장 (rank 3)
    if (state.rankIndex >= 3) {
      $("rival-avatar").textContent = "😤";
      $("rival-name").textContent = "최고야 과장";
      $("rival-bubble").textContent = "벌써 10명 처리했지~";
    } else {
      $("rival-avatar").textContent = "😅";
      $("rival-name").textContent = "이사람";
      $("rival-bubble").textContent = "모모 이거 좀 도와줘..";
    }

    $("btn-bell").disabled = !!state.currentTask || state.queueLeft <= 0 || state.clockMin >= 1080;
  }

  // ====== Task Generation ======
  function roundToSmallestUnlocked(val) {
    return Math.max(10, Math.floor(val / 10) * 10);
  }

  function generateTask() {
    const rank = RANKS[state.rankIndex];
    const pool = CUSTOMERS.filter((c) => c.minRank <= state.rankIndex);
    const cust = pool[Math.floor(Math.random() * pool.length)];

    // Trigger special events occasionally
    const roll = Math.random();
    if (state.rankIndex >= 1 && roll < 0.16) {
      return { kind: "robbery", cust };
    }
    if (state.rankIndex >= 1 && roll < 0.30) {
      return { kind: "rhythm", cust };
    }
    if (state.rankIndex >= 1 && roll < 0.44) {
      return { kind: "counterfeit", cust };
    }

    // Normal vault task: 입금 / 출금 / 교환
    const types = ["입금", "출금"];
    if (state.rankIndex >= 0) types.push("교환");
    const taskType = types[Math.floor(Math.random() * types.length)];

    // Pick friendly amount within rank range & unlocked denominations
    const unlocked = rank.unlockedDenoms;
    let amount = 0;
    const pickCount = 1 + Math.floor(Math.random() * Math.min(3, unlocked.length));
    for (let i = 0; i < pickCount; i++) {
      const d = unlocked[Math.floor(Math.random() * unlocked.length)];
      const qty = 1 + Math.floor(Math.random() * 3);
      amount += d * qty;
    }
    amount = Math.min(amount, rank.maxAmt);
    amount = roundToSmallestUnlocked(amount);

    const garbled = cust.foreign && state.stats.language.level < 2;
    let dialogue = `${fmt(amount)} ${taskType}해 주세요!`;
    if (taskType === "교환") {
      dialogue = `${fmt(amount)}을(를) 같은 금액으로 교환해 주세요!`;
    }
    if (garbled) {
      dialogue = `◆▲★ ${fmt(amount)} ◇●♥ (${taskType}?)`;
    }

    return {
      kind: "vault",
      taskType,
      amount,
      cust,
      dialogue,
      garbled,
      startedAt: Date.now()
    };
  }

  function renderCustomerCard(task) {
    const card = $("customer-card");
    if (!task) {
      card.className = "customer-card empty";
      card.innerHTML = `<div class="empty-prompt">${state.queueLeft > 0 && state.clockMin < 1080 ? "우측 하단 <b>[다음 손님 🔔]</b> 버튼을 눌러주세요!" : "오늘 영업 종료! 하단 <b>퇴근하기</b>를 눌러 정산하세요."}</div>`;
      $("btn-go-vault").classList.add("hidden");
      return;
    }

    card.className = "customer-card";
    const typeLabel = task.kind === "vault" ? task.taskType : "돌발 이벤트";
    card.innerHTML = `
      <div class="cust-head">
        <div class="cust-emoji">${task.cust.emoji}</div>
        <div class="cust-meta">
          <div class="cust-name-row">
            <span class="cust-name">${task.cust.name}</span>
            <span class="cust-type">${typeLabel}</span>
          </div>
          <div class="cust-patience-bar">
            <div id="cust-patience-fill" class="cust-patience-fill" style="width:${patienceVal}%"></div>
          </div>
        </div>
      </div>
      <div class="cust-dialogue ${task.garbled ? "garbled" : ""}">${task.dialogue}</div>
    `;

    $("btn-go-vault").classList.toggle("hidden", task.kind !== "vault");
  }

  function startPatienceTimer() {
    stopPatienceTimer();
    patienceVal = 100;
    const speed = Math.max(1.2, 2.8 - state.stats.speech.level * 0.16);
    patienceTimer = setInterval(() => {
      patienceVal -= speed;
      const fill = $("cust-patience-fill");
      if (fill) fill.style.width = `${Math.max(0, patienceVal)}%`;
      if (patienceVal <= 0) {
        stopPatienceTimer();
        handleMissTask("손님이 화나서 그냥 갔습니다!");
      }
    }, 300);
  }

  function stopPatienceTimer() {
    if (patienceTimer) {
      clearInterval(patienceTimer);
      patienceTimer = null;
    }
  }

  // ====== Bell & Flow ======
  function onPressBell() {
    if (state.currentTask) return;
    if (state.queueLeft <= 0 || state.clockMin >= 1080) {
      endWorkDay();
      return;
    }
    if (state.stamina <= 0) {
      openPresidentModal("은행장", "체력이 바닥났잖아! 당장 퇴근해서 쉬고 와!", () => endWorkDay());
      return;
    }

    sfx.bell();
    state.queueLeft -= 1;
    state.clockMin = Math.min(1080, state.clockMin + Math.max(15, 45 - state.stats.speech.level * 2));
    state.stamina = Math.max(0, state.stamina - 6);

    const task = generateTask();
    state.currentTask = task;

    if (task.kind === "robbery") {
      updateHUD();
      startRobberyMiniGame(false);
      return;
    }
    if (task.kind === "rhythm") {
      updateHUD();
      startRhythmDefense(false);
      return;
    }
    if (task.kind === "counterfeit") {
      updateHUD();
      startCounterfeitScan(false);
      return;
    }

    state.vaultCounts = {};
    renderCustomerCard(task);
    startPatienceTimer();
    updateHUD();
  }

  function finishTask(perfDelta, judgeType, judgeLabel) {
    stopPatienceTimer();
    state.currentTask = null;
    state.inVault = false;
    $("stage-slider").classList.remove("vault-mode");

    if (judgeType === "perfect") {
      state.combo += 1;
      perfDelta = Math.round(perfDelta * (1 + Math.min(state.combo, 5) * 0.1));
      sfx.perfect();
    } else if (judgeType === "good") {
      sfx.good();
    } else {
      state.combo = 0;
      sfx.bad();
    }

    state.perf += perfDelta;
    showJudge(judgeLabel, judgeType);
    renderCustomerCard(null);
    updateHUD();
    saveGame();

    if (state.queueLeft <= 0 || state.clockMin >= 1080) {
      setTimeout(() => endWorkDay(), 650);
    }
  }

  function handleMissTask(msg) {
    finishTask(-20, "miss", "MISS! -20");
    if (msg) $("park-bubble").textContent = msg;
  }

  // ====== Vault Pad ======
  function getVaultTotal() {
    let total = 0;
    for (const [k, v] of Object.entries(state.vaultCounts)) {
      total += Number(k) * v;
    }
    return total;
  }

  function renderVaultPad() {
    const rank = RANKS[state.rankIndex];
    const unlockedSet = new Set(rank.unlockedDenoms);
    const pad = $("vault-pad");
    pad.innerHTML = "";

    ALL_DENOMS.forEach((denom) => {
      const unlocked = unlockedSet.has(denom);
      const cnt = state.vaultCounts[denom] || 0;
      const btn = document.createElement("div");
      btn.className = `denom-btn ${unlocked ? "" : "locked"}`;
      btn.innerHTML = `
        ${cnt > 0 ? `<span class="denom-minus" data-minus="${denom}">−</span>` : ""}
        <span class="denom-val">${fmtShort(denom)}</span>
        <span class="denom-cnt">${unlocked ? `${cnt}장` : "잠김"}</span>
      `;

      if (unlocked) {
        const startAdd = (e) => {
          if (e.target.dataset.minus) return;
          e.preventDefault();
          addDenom(denom, 1);
          clearPress();
          pressTimer = setTimeout(() => {
            pressInterval = setInterval(() => addDenom(denom, 1), 90);
          }, 280);
        };
        btn.addEventListener("pointerdown", startAdd);
        btn.addEventListener("pointerup", clearPress);
        btn.addEventListener("pointerleave", clearPress);
        btn.addEventListener("pointercancel", clearPress);
        btn.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          addDenom(denom, -1);
        });
        btn.addEventListener("click", (e) => {
          if (e.target.dataset.minus) {
            e.stopPropagation();
            addDenom(denom, -1);
          }
        });
      }

      pad.appendChild(btn);
    });

    const target = state.currentTask ? state.currentTask.amount : 0;
    const current = getVaultTotal();
    $("vault-step-badge").textContent = state.currentTask ? state.currentTask.taskType : "금고";
    $("vault-target-amt").textContent = fmt(target);
    $("vault-current-amt").textContent = fmt(current);
    $("vault-current-amt").style.color = current === target ? "#16a34a" : current > target ? "#dc2626" : "#2563eb";
  }

  function clearPress() {
    if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
    if (pressInterval) { clearInterval(pressInterval); pressInterval = null; }
  }

  function addDenom(denom, delta) {
    const next = Math.max(0, (state.vaultCounts[denom] || 0) + delta);
    state.vaultCounts[denom] = next;
    if (delta > 0) sfx.coin(); else sfx.undo();
    renderVaultPad();
  }

  function openVault() {
    if (!state.currentTask || state.currentTask.kind !== "vault") return;
    state.inVault = true;
    $("stage-slider").classList.add("vault-mode");
    renderVaultPad();
  }

  function closeVault() {
    state.inVault = false;
    $("stage-slider").classList.remove("vault-mode");
  }

  function submitVault() {
    if (!state.currentTask || state.currentTask.kind !== "vault") return;
    const target = state.currentTask.amount;
    const current = getVaultTotal();

    if (current === target) {
      if (patienceVal >= 65) {
        finishTask(45, "perfect", "PERFECT! +45");
      } else if (patienceVal >= 30) {
        finishTask(30, "good", "GOOD! +30");
      } else {
        finishTask(15, "bad", "BAD +15");
      }
    } else if (current > target) {
      finishTask(-25, "miss", "초과 지급! -25");
      openPresidentModal("은행장", "아니! 돈을 더 주면 어떡해!! 당장 내 월급에서 까고 싶어?!");
    } else {
      finishTask(-15, "bad", "금액 부족! -15");
    }
  }

  // ====== Mini-Game 1: Counterfeit UV Scanner ======
  function startCounterfeitScan(quickMode) {
    state.quickMode = !!quickMode;
    const isFake = Math.random() < 0.55;
    const faults = [
      { text: "🕶️ 선글라스 쓴 위조 초상화!", stamp: "모모은행 짝퉁" },
      { text: "⚠️ 숨은 그림 누락!", stamp: "가짜 워터마크" },
      { text: "🚨 위조 일련번호 발견!", stamp: "복사 지폐 주의" }
    ];
    const fault = faults[Math.floor(Math.random() * faults.length)];

    $("uv-fault-text").textContent = isFake ? fault.text : "✨ 정상 홀로그램 확인";
    $("uv-stamp").textContent = isFake ? fault.stamp : "한국모모은행 정품";
    $("bill-serial").textContent = isFake ? "SN: XX-FAKE-0000" : "SN: MM-2026-0842";
    $("scan-feedback").classList.add("hidden");
    $("bill-uv").style.clipPath = "circle(0px at 50% 50%)";
    $("uv-lens").style.display = "none";

    $("modal-counterfeit").classList.remove("hidden");

    const surface = $("scan-surface");
    const moveLens = (e) => {
      const rect = surface.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
      $("bill-uv").style.clipPath = `circle(48px at ${x}px ${y}px)`;
      const lens = $("uv-lens");
      lens.style.display = "block";
      lens.style.left = `${x}px`;
      lens.style.top = `${y}px`;
    };

    surface.onpointermove = moveLens;
    surface.onpointerdown = moveLens;

    const resolveScan = (reportedFake) => {
      const correct = reportedFake === isFake;
      const fb = $("scan-feedback");
      fb.classList.remove("hidden");
      if (correct) {
        sfx.perfect();
        fb.textContent = isFake ? "🎉 위조 적발 성공! 성과치 +60" : "✅ 정상 거래 승인! 성과치 +35";
        fb.style.color = "#16a34a";
      } else {
        sfx.bad();
        fb.textContent = isFake ? "😱 위조 지폐를 통과시켰다! -40" : "💢 정상 고객을 의심했다! -25";
        fb.style.color = "#dc2626";
      }
      setTimeout(() => {
        $("modal-counterfeit").classList.add("hidden");
        if (!quickMode) {
          finishTask(correct ? (isFake ? 60 : 35) : (isFake ? -40 : -25), correct ? "perfect" : "miss", correct ? "적발 성공!" : "판별 실패!");
        }
        state.quickMode = false;
      }, 950);
    };

    $("btn-scan-approve").onclick = () => resolveScan(false);
    $("btn-scan-report").onclick = () => resolveScan(true);
  }

  // ====== Mini-Game 2: Complaint Rhythm Defense ======
  function startRhythmDefense(quickMode) {
    state.quickMode = !!quickMode;
    cancelAnimationFrame(rhythmRAF);
    const totalNotes = 6;
    let blocked = 0;
    let missed = 0;
    const hitX = 52;
    const notes = [];

    for (let i = 0; i < 3; i++) $(`lane-notes-${i}`).innerHTML = "";
    $("rhythm-feedback").classList.add("hidden");
    $("rhythm-score").textContent = `방어 0 / ${totalNotes}`;
    $("modal-rhythm").classList.remove("hidden");

    const baseSpeed = Math.max(95, 165 - state.stats.speech.level * 8); // px/sec
    const startTime = performance.now();

    for (let i = 0; i < totalNotes; i++) {
      const lane = Math.floor(Math.random() * 3);
      const text = COMPLAINT_LINES[Math.floor(Math.random() * COMPLAINT_LINES.length)];
      const el = document.createElement("div");
      el.className = "rhythm-note";
      el.textContent = text;
      $(`lane-notes-${lane}`).appendChild(el);
      notes.push({
        lane,
        el,
        spawnAt: i * 1150,
        x: 360,
        resolved: false
      });
    }

    const triggerGuard = (lane) => {
      const target = notes.find((n) => !n.resolved && n.lane === lane && Math.abs(n.x - hitX) <= 68);
      if (target) {
        target.resolved = true;
        target.el.remove();
        blocked += 1;
        sfx.hit();
        $("rhythm-score").textContent = `방어 ${blocked} / ${totalNotes}`;
        const fb = $("rhythm-feedback");
        fb.classList.remove("hidden");
        fb.textContent = Math.abs(target.x - hitX) <= 28 ? "✨ PERFECT 방어!" : "👍 GOOD 방어!";
        fb.style.color = "#16a34a";
      } else {
        sfx.undo();
      }
    };

    document.querySelectorAll(".btn-guard").forEach((b) => {
      b.onclick = () => triggerGuard(Number(b.dataset.guard));
    });

    const keyHandler = (e) => {
      if (e.key === "1" || e.key === "ArrowUp") triggerGuard(0);
      if (e.key === "2" || e.key === "ArrowRight") triggerGuard(1);
      if (e.key === "3" || e.key === "ArrowDown") triggerGuard(2);
    };
    window.addEventListener("keydown", keyHandler);

    let last = performance.now();
    const tick = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      const elapsed = now - startTime;

      let activeRemaining = 0;
      for (const n of notes) {
        if (n.resolved) continue;
        activeRemaining += 1;
        if (elapsed >= n.spawnAt) {
          n.x -= baseSpeed * dt;
          n.el.style.left = `${n.x}px`;
          if (n.x < -90) {
            n.resolved = true;
            n.el.remove();
            missed += 1;
            sfx.bad();
            const fb = $("rhythm-feedback");
            fb.classList.remove("hidden");
            fb.textContent = "💢 피격! 멘탈 흔들림!";
            fb.style.color = "#dc2626";
          }
        } else {
          n.el.style.left = "420px";
        }
      }

      if (activeRemaining === 0 || blocked + missed >= totalNotes) {
        window.removeEventListener("keydown", keyHandler);
        const success = blocked >= 4;
        setTimeout(() => {
          $("modal-rhythm").classList.add("hidden");
          if (!quickMode) {
            finishTask(success ? 55 : -25, success ? "perfect" : "bad", success ? `방어 성공! (${blocked}/${totalNotes})` : `멘탈 붕괴! (${blocked}/${totalNotes})`);
          }
          state.quickMode = false;
        }, 650);
        return;
      }

      rhythmRAF = requestAnimationFrame(tick);
    };
    rhythmRAF = requestAnimationFrame(tick);
  }

  // ====== Mini-Game 3: Bank Robbery ======
  function startRobberyMiniGame(quickMode) {
    state.quickMode = !!quickMode;
    clearInterval(robberyInterval);
    sfx.alarm();

    const pool = [100, 500, 1000, 5000, 10000];
    const targetList = [];
    for (let i = 0; i < 6; i++) {
      targetList.push(pool[Math.floor(Math.random() * pool.length)]);
    }

    let timeLeft = 15;
    $("robbery-timer").textContent = `${timeLeft}s`;
    $("robbery-feedback").classList.add("hidden");
    $("modal-robbery").classList.remove("hidden");

    const renderTargets = () => {
      $("robbery-targets").innerHTML = targetList
        .map((v) => `<span class="loot-chip">${fmtShort(v)}</span>`)
        .join("");
    };
    renderTargets();

    const pad = $("robbery-pad");
    pad.innerHTML = "";
    pool.forEach((v) => {
      const btn = document.createElement("button");
      btn.className = "btn btn-secondary";
      btn.textContent = fmtShort(v);
      btn.onclick = () => {
        const idx = targetList.indexOf(v);
        if (idx >= 0) {
          targetList.splice(idx, 1);
          sfx.coin();
          renderTargets();
          if (targetList.length === 0) {
            clearInterval(robberyInterval);
            const fb = $("robbery-feedback");
            fb.classList.remove("hidden");
            fb.textContent = "🎉 강도 검거 완료! 성과치 +70!";
            fb.style.color = "#16a34a";
            setTimeout(() => {
              $("modal-robbery").classList.add("hidden");
              if (!quickMode) finishTask(70, "perfect", "강도 검거! +70");
              state.quickMode = false;
            }, 700);
          }
        } else {
          sfx.undo();
        }
      };
      pad.appendChild(btn);
    });

    robberyInterval = setInterval(() => {
      timeLeft -= 1;
      $("robbery-timer").textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        clearInterval(robberyInterval);
        const fb = $("robbery-feedback");
        fb.classList.remove("hidden");
        fb.textContent = "😱 강도가 도주했습니다! -35";
        fb.style.color = "#dc2626";
        setTimeout(() => {
          $("modal-robbery").classList.add("hidden");
          if (!quickMode) finishTask(-35, "miss", "강도 도주! -35");
          state.quickMode = false;
        }, 700);
      }
    }, 1000);
  }

  // ====== End Work Day & After Work ======
  function endWorkDay() {
    stopPatienceTimer();
    clearPress();
    state.currentTask = null;

    const rank = RANKS[state.rankIndex];
    const bonus = state.perf > 0 ? state.perf * (2000 + state.rankIndex * 1000) : 0;
    const salary = rank.baseSalary + bonus;
    state.gold += salary;

    if (state.perf <= 0) {
      state.zeroPerfStreak += 1;
    } else {
      state.zeroPerfStreak = 0;
    }

    if (state.zeroPerfStreak >= 3) {
      showEnding("bad", "정리해고 배드엔딩", "3달 연속 성과치가 0 이하가 되어 해고되었습니다… 밤에 은행을 털다 잡혔습니다!");
      return;
    }

    // Check promotion (Jan or Jun)
    let promoText = "";
    const nextRank = RANKS[state.rankIndex + 1];
    if (nextRank && (state.month === 1 || state.month === 6 || state.rankIndex === 0 && state.month >= 6)) {
      const ok = Object.keys(nextRank.req).every((k) => state.stats[k].level >= nextRank.req[k]);
      if (ok) {
        state.rankIndex += 1;
        promoText = `🎊 축하합니다! [${RANKS[state.rankIndex].name}](으)로 승진했습니다!`;
        sfx.perfect();
        if (state.rankIndex === RANKS.length - 1) {
          showEnding("happy", "은행장 해피엔딩!", "마침내 모모가 모모은행의 은행장이 되었습니다! 축하합니다!");
          return;
        }
      } else {
        promoText = `진급 심사 안내 (${nextRank.name} 필요): 어학${nextRank.req.language} · 화술${nextRank.req.speech} · 경제${nextRank.req.economics} · 체력${nextRank.req.stamina}`;
      }
    }

    $("after-title").textContent = `${state.year}년 ${state.month}월 퇴근 후 · 모모의 방`;
    $("after-gold-val").textContent = fmt(state.gold);
    $("after-rank").textContent = RANKS[state.rankIndex].name;
    $("after-perf").textContent = state.perf;
    $("after-salary").textContent = `+${fmt(salary)}`;
    $("after-stamina").textContent = `${state.stamina}/${state.maxStamina}`;

    const pn = $("promo-notice");
    if (promoText) {
      pn.textContent = promoText;
      pn.classList.remove("hidden");
    } else {
      pn.classList.add("hidden");
    }

    renderSelfDevList();
    updateLottoUI();
    showScreen("screen-afterwork");
    saveGame();
  }

  function renderSelfDevList() {
    const list = $("selfdev-list");
    list.innerHTML = "";
    STAT_META.forEach((m) => {
      const s = state.stats[m.key];
      const cost = LEVEL_COSTS[Math.min(s.level, LEVEL_COSTS.length - 1)];
      const need = LEVEL_NEED_EXP[Math.min(s.level, LEVEL_NEED_EXP.length - 1)];
      const row = document.createElement("div");
      row.className = "selfdev-item";
      row.innerHTML = `
        <div>
          <strong>${m.emoji} ${m.label} Lv.${s.level}</strong>
          <p>${m.desc} (EXP ${s.exp}/${need})</p>
        </div>
        <button class="btn btn-sm btn-primary" ${s.level >= 11 ? "disabled" : ""}>
          ${s.level >= 11 ? "MAX" : `${cost / 10000}만원`}
        </button>
      `;
      row.querySelector("button").onclick = () => openRpsModal(m.key, cost);
      list.appendChild(row);
    });
  }

  function openRpsModal(statKey, cost) {
    if (state.gold < cost) {
      alert("소지금이 부족합니다!");
      return;
    }
    state.gold -= cost;
    $("after-gold-val").textContent = fmt(state.gold);
    activeRpsStat = statKey;

    $("rps-title").textContent = `${STAT_META.find((m) => m.key === statKey).label} 자기개발`;
    $("rps-status").textContent = "가위 · 바위 · 보 중 하나를 선택하세요!";
    $("rps-result").classList.add("hidden");
    $("btn-rps-close").classList.add("hidden");
    $("modal-rps").classList.remove("hidden");
  }

  function playRps(choice) {
    const names = ["✌️ 가위", "✊ 바위", "🖐️ 보"];
    const ai = Math.floor(Math.random() * 3);
    let outcome = "draw";
    if ((choice - ai + 3) % 3 === 1) outcome = "win";
    else if ((choice - ai + 3) % 3 === 2) outcome = "lose";

    const st = state.stats[activeRpsStat];
    const expGain = outcome === "win" ? 80 : outcome === "draw" ? 50 : 25;
    st.exp += expGain;
    let leveled = false;
    const need = LEVEL_NEED_EXP[Math.min(st.level, LEVEL_NEED_EXP.length - 1)];
    if (st.exp >= need && st.level < 11) {
      st.exp -= need;
      st.level += 1;
      leveled = true;
      if (activeRpsStat === "stamina") {
        state.maxStamina += 15;
        state.stamina = Math.min(state.maxStamina, state.stamina + 15);
      }
    }

    if (outcome === "win") sfx.perfect();
    else if (outcome === "draw") sfx.good();
    else sfx.undo();

    const label = outcome === "win" ? "승리! 공부가 잘돼요!" : outcome === "draw" ? "무승부! 꾸준히 성장!" : "패배… 그래도 최소 EXP!";
    $("rps-result").classList.remove("hidden");
    $("rps-result").innerHTML = `나: ${names[choice]} vs 강사: ${names[ai]}<br/><b>${label}</b> (+${expGain} EXP)${leveled ? "<br/>🎊 레벨 업!" : ""}`;
    $("btn-rps-close").classList.remove("hidden");
    renderSelfDevList();
    $("after-stamina").textContent = `${state.stamina}/${state.maxStamina}`;
    saveGame();
  }

  // ====== Player Lotto (5x Real 6/45 Odds) ======
  function rollSingleLotto() {
    const roll = Math.floor(Math.random() * 8145060);
    if (roll < 5) return { rank: 1, prize: 100000000 };
    if (roll < 35) return { rank: 2, prize: 20000000 };
    if (roll < 1175) return { rank: 3, prize: 1500000 };
    if (roll < 56750) return { rank: 4, prize: 50000 };
    if (roll < 970650) return { rank: 5, prize: 5000 };
    return { rank: 0, prize: 0 };
  }

  function updateLottoUI() {
    const qty = Number($("lotto-qty").value);
    $("lotto-qty-val").textContent = qty;
    $("lotto-cost-val").textContent = fmt(qty * 10000);
    $("btn-buy-lotto").disabled = state.lottoBoughtThisMonth && !state.quickMode;
    $("btn-buy-lotto").textContent = state.lottoBoughtThisMonth && !state.quickMode ? "이번 달 구매 완료" : "구매하고 바로 추첨!";
  }

  function buyAndDrawLotto() {
    const qty = Number($("lotto-qty").value);
    const cost = qty * 10000;
    if (!state.quickMode && state.lottoBoughtThisMonth) return;
    if (!state.quickMode && state.gold < cost) {
      alert("소지금이 부족합니다!");
      return;
    }

    if (!state.quickMode) {
      state.gold -= cost;
      state.lottoBoughtThisMonth = true;
    }

    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalPrize = 0;
    for (let i = 0; i < qty; i++) {
      const r = rollSingleLotto();
      if (r.rank > 0) {
        counts[r.rank] += 1;
        totalPrize += r.prize;
      }
    }

    if (!state.quickMode) {
      state.gold += totalPrize;
      $("after-gold-val").textContent = fmt(state.gold);
      saveGame();
    }

    const lines = [];
    for (let r = 1; r <= 5; r++) {
      if (counts[r] > 0) lines.push(`${r}등: ${counts[r]}장`);
    }

    if (totalPrize > 0) sfx.perfect(); else sfx.undo();
    const res = $("lotto-result");
    res.classList.remove("hidden");
    res.innerHTML = lines.length
      ? `🎉 <b>당첨!</b> (${lines.join(", ")})<br/>총 당첨금: <b>${fmt(totalPrize)}</b>`
      : "😅 꽝입니다… 다음 달을 노려보세요!";
    updateLottoUI();
  }

  function startNextMonth() {
    state.month += 1;
    if (state.month > 12) {
      state.month = 1;
      state.year += 1;
    }
    if (state.year > 15) {
      showEnding("bad", "15년 초과 배드엔딩", "15년 안에 은행장이 되지 못했습니다. 다시 도전해 보세요!");
      return;
    }

    const rank = RANKS[state.rankIndex];
    state.clockMin = 540;
    state.queueLeft = rank.queueBase;
    state.perf = 0;
    state.combo = 0;
    state.currentTask = null;
    state.lottoBoughtThisMonth = false;
    state.inVault = false;
    $("stage-slider").classList.remove("vault-mode");
    $("lotto-result").classList.add("hidden");

    renderCustomerCard(null);
    updateHUD();
    showScreen("screen-game");
    saveGame();

    openPresidentModal(
      `${state.year}년 ${state.month}월 아침 조회`,
      state.month === 1 || state.month === 6
        ? "이번 달은 진급 심사 달이다! 똑바로 일해서 성과 좀 올려!"
        : "오늘도 손님 밀리기 전에 벨 누르고 빠르게 처리해라!"
    );
  }

  function showEnding(type, title, desc) {
    $("ending-emoji").textContent = type === "happy" ? "👑🎉" : "😭🚔";
    $("ending-title").textContent = title;
    $("ending-desc").textContent = desc;
    $("ending-stats").innerHTML = `최종 기간: ${state.year}년 ${state.month}월<br/>최종 직급: ${RANKS[state.rankIndex].name}<br/>최종 소지금: ${fmt(state.gold)}`;
    $("modal-ending").classList.remove("hidden");
  }

  // ====== Bind Events ======
  $("btn-new-game").onclick = () => {
    state = createInitialState();
    state.quickMode = false;
    renderCustomerCard(null);
    updateHUD();
    showScreen("screen-game");
    saveGame();
    openPresidentModal("은행장", "모모은행에 온 걸 환영한다! 신입사원, 우측 하단 벨부터 눌러라!");
  };

  $("btn-continue").onclick = () => {
    const loaded = loadGame();
    if (loaded) {
      state = loaded;
      state.quickMode = false;
      renderCustomerCard(null);
      updateHUD();
      showScreen("screen-game");
    }
  };

  document.querySelectorAll("[data-quick]").forEach((btn) => {
    btn.onclick = () => {
      const q = btn.dataset.quick;
      if (q === "counterfeit") startCounterfeitScan(true);
      if (q === "rhythm") startRhythmDefense(true);
      if (q === "robbery") startRobberyMiniGame(true);
      if (q === "lotto") {
        state = createInitialState();
        state.quickMode = true;
        state.gold = 9999999;
        showScreen("screen-afterwork");
        document.querySelectorAll(".tab-btn").forEach((t) => t.classList.toggle("active", t.dataset.tab === "lotto"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === "tab-lotto"));
        $("after-gold-val").textContent = "체험 모드";
        updateLottoUI();
      }
    };
  });

  $("btn-sound").onclick = () => {
    soundEnabled = !soundEnabled;
    $("btn-sound").textContent = soundEnabled ? "🔊" : "🔇";
  };

  $("btn-bell").onclick = onPressBell;
  $("btn-go-vault").onclick = openVault;
  $("btn-back-counter").onclick = closeVault;
  $("btn-vault-reset").onclick = () => { state.vaultCounts = {}; sfx.undo(); renderVaultPad(); };
  $("btn-vault-submit").onclick = submitVault;
  $("btn-end-day").onclick = endWorkDay;

  $("btn-item-bakkasu").onclick = () => {
    if (state.inventory.bakkasu <= 0) return;
    state.inventory.bakkasu -= 1;
    state.stamina = Math.min(state.maxStamina, state.stamina + 30);
    sfx.good();
    showJudge("체력 +30!", "good");
    updateHUD();
  };

  $("btn-item-punch").onclick = () => {
    if (state.inventory.punch <= 0 || !state.currentTask) return;
    state.inventory.punch -= 1;
    stopPatienceTimer();
    state.currentTask = null;
    closeVault();
    renderCustomerCard(null);
    sfx.hit();
    showJudge("🥊 손님 퇴출!", "perfect");
    updateHUD();
  };

  $("btn-president-ok").onclick = () => {
    $("modal-president").classList.add("hidden");
    if (onPresidentClose) {
      const cb = onPresidentClose;
      onPresidentClose = null;
      cb();
    }
  };

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".tab-btn").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(`tab-${btn.dataset.tab}`).classList.add("active");
    };
  });

  $("btn-buy-bakkasu").onclick = () => {
    if (state.gold < 150000) return alert("소지금이 부족합니다!");
    state.gold -= 150000;
    state.inventory.bakkasu += 1;
    sfx.coin();
    $("after-gold-val").textContent = fmt(state.gold);
    saveGame();
  };

  $("btn-buy-punch").onclick = () => {
    if (state.gold < 250000) return alert("소지금이 부족합니다!");
    state.gold -= 250000;
    state.inventory.punch += 1;
    sfx.coin();
    $("after-gold-val").textContent = fmt(state.gold);
    saveGame();
  };

  $("btn-rest-now").onclick = () => {
    const rec = state.stamina === 0 ? 60 : 35;
    state.stamina = Math.min(state.maxStamina, state.stamina + rec);
    sfx.good();
    $("after-stamina").textContent = `${state.stamina}/${state.maxStamina}`;
    alert(`푹 쉬어서 체력이 +${rec} 회복되었습니다!`);
    saveGame();
  };

  document.querySelectorAll(".btn-rps").forEach((btn) => {
    btn.onclick = () => playRps(Number(btn.dataset.rps));
  });
  $("btn-rps-close").onclick = () => $("modal-rps").classList.add("hidden");

  $("lotto-qty").oninput = updateLottoUI;
  $("btn-buy-lotto").onclick = buyAndDrawLotto;
  $("btn-next-month").onclick = () => {
    if (state.quickMode) {
      showScreen("screen-title");
      state.quickMode = false;
      return;
    }
    startNextMonth();
  };

  $("btn-ending-restart").onclick = () => {
    $("modal-ending").classList.add("hidden");
    localStorage.removeItem(SAVE_KEY);
    showScreen("screen-title");
  };

  // Init
  if (loadGame()) $("btn-continue").classList.remove("hidden");
})();
