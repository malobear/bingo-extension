(() => {
  const called = new Set();
  let latest = null;
  let autoClick = false;
  // table -> Map(number|"free" -> { tries, last }): retry clicks the site ignored (e.g. clicked
  // before it registered the call). Keyed by number, not cell: Chaos Mode shuffles numbers between
  // cells on every roll (stamps move with the number), so a cell's contents aren't stable.
  const clickState = new WeakMap();
  const clickEntry = (table, key) => {
    let m = clickState.get(table);
    if (!m) clickState.set(table, (m = new Map()));
    if (!m.has(key)) m.set(key, { tries: 0, last: 0 });
    return m.get(key);
  };
  const MAX_TRIES = 4;
  const RETRY_MS = 1500;
  const SETTLE_MS = 500;
  const isStamped = (td) => !!td.querySelector(".stamp-overlay");
  const announced = new Set();

  const parseNum = (text) => {
    // Allow a letter prefix like "S54" / "H54" (no word boundary between letter and digits).
    const m = /(?:^|[^\d])(\d{1,2})(?!\d)/.exec(text || "");
    const n = m ? Number(m[1]) : NaN;
    return n >= 1 && n <= 75 ? n : null;
  };

  const isNumOrFree = (td) => /^\s*(\d{1,2}|free)\s*$/i.test(td.textContent);

  // A card is a table (outside the called-numbers board) with five rows of five number/FREE cells.
  const getCards = () => {
    const cards = [];
    document.querySelectorAll("table").forEach((table) => {
      if (table.closest("#calledNumbersBox")) return;
      const rows = [...table.rows]
        .map((r) => [...r.cells])
        .filter((cells) => cells.length === 5 && cells.every(isNumOrFree));
      if (rows.length === 5) cards.push({ table, grid: rows.slice(0, 5) });
    });
    return cards;
  };

  const isMarked = (td) => {
    const n = parseNum(td.textContent);
    return n === null || called.has(n); // FREE has no number
  };

  const LINES = (() => {
    const lines = [];
    for (let i = 0; i < 5; i++) {
      lines.push([0, 1, 2, 3, 4].map((j) => [i, j]));
      lines.push([0, 1, 2, 3, 4].map((j) => [j, i]));
    }
    lines.push([0, 1, 2, 3, 4].map((i) => [i, i]));
    lines.push([0, 1, 2, 3, 4].map((i) => [i, 4 - i]));
    return lines;
  })();

  // Lines needed for the current stage: 1, 2, or "full".
  const stageTarget = () => {
    const label = [...document.querySelectorAll("*")].find(
      (e) => e.children.length === 0 && /^current stage$/i.test(e.textContent.trim())
    );
    const txt = (label?.nextElementSibling?.textContent || "").toLowerCase();
    if (/full|black|cover/.test(txt)) return { need: "full", name: "Full Board" };
    if (/two|2/.test(txt)) return { need: 2, name: "Two Lines" };
    return { need: 1, name: "One Line" };
  };

  const collectCalled = () => {
    const found = [];
    // Chips read "1." + "H54": take the called-num part only, not the order number.
    document.querySelectorAll("#calledListItems .called-num").forEach((el) => {
      const n = parseNum(el.textContent);
      if (n) found.push(n);
    });
    const ball = parseNum(document.getElementById("ballNumber")?.textContent);
    if (ball) found.push(ball);
    return { found, ball };
  };

  const apply = () => {
    const { found, ball } = collectCalled();
    found.forEach((n) => called.add(n));
    if (ball) latest = ball;
    else if (found.length) latest = found[found.length - 1];

    const stage = stageTarget();
    const cards = getCards();
    const winners = [];
    let hits = 0;
    let bestAway = null;
    let bestCol = null;
    const winningNums = new Map(); // number -> [card numbers it would win right now]

    cards.forEach(({ table, grid }, idx) => {
      const lineCells = new Set();
      const nearCells = new Set(); // cells on a line that is one number away
      const needCells = new Set(); // the unmarked cell that would finish such a line
      let complete = 0;
      const lineMissing = LINES.map((line) => line.map(([r, c]) => grid[r][c]).filter((td) => !isMarked(td)));
      lineMissing.forEach((miss, i) => {
        const cells = LINES[i].map(([r, c]) => grid[r][c]);
        if (miss.length === 0) {
          complete++;
          cells.forEach((td) => lineCells.add(td));
        } else if (miss.length === 1 && stage.need !== "full") {
          cells.forEach((td) => nearCells.add(td));
          needCells.add(miss[0]);
        }
      });
      const unmarkedCells = grid.flat().filter((td) => !isMarked(td));
      const unmarked = unmarkedCells.length;
      const won = stage.need === "full" ? unmarked === 0 : complete >= stage.need;
      if (won) winners.push(idx + 1);

      // Distance from winning: missing numbers on the best 1/2 lines (rough for two lines).
      let away = 0;
      if (!won && stage.need !== "full") {
        const sorted = lineMissing.map((m) => m.length).sort((a, b) => a - b);
        away = sorted.slice(0, stage.need).reduce((a, b) => a + b, 0);
      } else if (!won) {
        away = unmarked;
        if (unmarked <= 3) unmarkedCells.forEach((td) => needCells.add(td));
      }
      if (!won && (bestAway === null || away < bestAway)) bestAway = away;

      // Columns never shuffle in Chaos Mode (numbers only move within their column).
      const colAway = Math.min(...lineMissing.filter((_, i) => i % 2 === 1 && i < 10).map((m) => m.length));
      if (bestCol === null || colAway < bestCol) bestCol = colAway;

      // Numbers that would win this card if called right now (before any reshuffle).
      if (!won) {
        unmarkedCells.forEach((td) => {
          const n = parseNum(td.textContent);
          if (n === null) return;
          const finishes = lineMissing.filter((m) => m.length === 1 && m[0] === td).length;
          const wins = stage.need === "full" ? unmarked === 1 : complete + finishes >= stage.need;
          if (wins) {
            if (!winningNums.has(n)) winningNums.set(n, []);
            winningNums.get(n).push(idx + 1);
          }
        });
      }

      placeBadge(grid, won, away);

      table.classList.toggle("bh-win", won);
      grid.flat().forEach((td) => {
        td.classList.toggle("bh-near", nearCells.has(td) && !lineCells.has(td));
        td.classList.toggle("bh-need", needCells.has(td));
        const n = parseNum(td.textContent);
        const isCalled = n !== null && called.has(n);
        td.classList.toggle("bh-called", isCalled);
        td.classList.toggle("bh-latest", n !== null && n === latest);
        td.classList.toggle("bh-line", lineCells.has(td));
        if (isCalled) hits++;
        const isFree = n === null;
        // Click until the site's stamp shows; never click a stamped cell (that would unmark it).
        // On each Chaos roll the site strips every stamp and re-adds it a few ms later, so only
        // click once a cell has stayed unstamped for SETTLE_MS (a click mid-redraw would unmark it).
        if ((isCalled || isFree) && autoClick) {
          const s = clickEntry(table, isFree ? "free" : n);
          const now = Date.now();
          if (isStamped(td)) {
            s.unstampedSince = 0;
          } else if (!s.unstampedSince) {
            s.unstampedSince = now;
            setTimeout(schedule, SETTLE_MS + 50);
          } else if (now - s.unstampedSince >= SETTLE_MS && s.tries < MAX_TRIES && now - s.last >= RETRY_MS) {
            s.tries++;
            s.last = now;
            td.click();
          }
        }
      });
    });

    stat.textContent = `Called: ${called.size} · Latest: ${latest ?? "-"} · Marked: ${hits}`;
    stageEl.textContent = `Stage: ${stage.name}` + (bestAway !== null && !winners.length ? ` · closest card needs ${bestAway}` : "");
    const nums = [...winningNums.entries()].sort((a, b) => a[0] - b[0]);
    nearEl.textContent =
      !winners.length && nums.length
        ? `Wins now with: ${nums.map(([n, c]) => `${n} (card ${c.join(",")})`).join(", ")}`
        : "";
    colEl.textContent =
      stage.need !== "full" && bestCol !== null ? `Best column (doesn't shuffle): needs ${bestCol}` : "";
    winEl.textContent = winners.length ? `BINGO! ${stage.name} on card${winners.length > 1 ? "s" : ""} ${winners.join(", ")} — claim it!` : "";
    panel.classList.toggle("bh-won", winners.length > 0);

    const key = `${stage.name}:${winners.join(",")}`;
    if (winners.length && !announced.has(key)) {
      announced.add(key);
      beep();
    }
  };

  // "Needs N" shown inside the card's FREE square (via CSS ::after from data attributes, so the
  // cell's text — which card detection reads — is untouched and it stays in the site's layout).
  const placeBadge = (grid, won, away) => {
    const free = grid.flat().find((td) => parseNum(td.textContent) === null);
    if (!free) return;
    const text = won ? "BINGO" : String(away);
    const level = won ? "win" : away <= 1 ? "hot" : away === 2 ? "warm" : "cold";
    if (free.dataset.bhNeed !== text) free.dataset.bhNeed = text;
    if (free.dataset.bhLevel !== level) free.dataset.bhLevel = level;
  };

  const beep = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.connect(ctx.destination);
      osc.frequency.value = 880;
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
      /* audio may be blocked before a user gesture */
    }
  };

  const panel = document.createElement("div");
  panel.id = "bh-panel";
  panel.innerHTML =
    `<div class="bh-brand"><img src="${chrome.runtime.getURL("icons/icon32.png")}" alt="">` +
    '<strong>Lucky <span>Dauber</span></strong></div>' +
    '<label><input type="checkbox" id="bh-auto"> Auto-daub called numbers</label>' +
    '<div class="bh-stage"></div>' +
    '<div class="bh-stat"></div>' +
    '<div class="bh-near-msg"></div>' +
    '<div class="bh-col"></div>' +
    '<div class="bh-win-msg"></div>';
  document.body.appendChild(panel);
  const nearEl = panel.querySelector(".bh-near-msg");
  const colEl = panel.querySelector(".bh-col");
  const stat = panel.querySelector(".bh-stat");
  const stageEl = panel.querySelector(".bh-stage");
  const winEl = panel.querySelector(".bh-win-msg");
  panel.querySelector("#bh-auto").addEventListener("change", (e) => {
    autoClick = e.target.checked;
    apply();
  });

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      apply();
    });
  };

  // Ignore our own panel updates, or every apply() would trigger the next one.
  const isOurs = (node) => {
    const el = node.nodeType === 1 ? node : node.parentElement;
    return !!el?.closest?.("#bh-panel");
  };
  new MutationObserver((muts) => {
    if (muts.some((m) => !isOurs(m.target))) schedule();
  }).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  setInterval(apply, 1000); // safety net if the site updates without DOM mutations
  apply();
})();
