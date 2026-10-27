(() => {
  const called = new Set();
  let latest = null;
  let autoClick = false;
  const clicked = new WeakSet();
  const announced = new Set();

  const parseNum = (text) => {
    const m = /\b(\d{1,2})\b/.exec(text || "");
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

    cards.forEach(({ table, grid }, idx) => {
      const lineCells = new Set();
      let complete = 0;
      LINES.forEach((line) => {
        if (line.every(([r, c]) => isMarked(grid[r][c]))) {
          complete++;
          line.forEach(([r, c]) => lineCells.add(grid[r][c]));
        }
      });
      const unmarked = grid.flat().filter((td) => !isMarked(td)).length;
      const won = stage.need === "full" ? unmarked === 0 : complete >= stage.need;
      if (won) winners.push(idx + 1);

      // Distance from winning: missing numbers on the best 1/2 lines (rough for two lines).
      if (!won && stage.need !== "full") {
        const missing = LINES.map((l) => l.filter(([r, c]) => !isMarked(grid[r][c])).length).sort((a, b) => a - b);
        const away = missing.slice(0, stage.need).reduce((a, b) => a + b, 0);
        if (bestAway === null || away < bestAway) bestAway = away;
      } else if (!won) {
        if (bestAway === null || unmarked < bestAway) bestAway = unmarked;
      }

      table.classList.toggle("bh-win", won);
      grid.flat().forEach((td) => {
        const n = parseNum(td.textContent);
        const isCalled = n !== null && called.has(n);
        td.classList.toggle("bh-called", isCalled);
        td.classList.toggle("bh-latest", n !== null && n === latest);
        td.classList.toggle("bh-line", lineCells.has(td));
        if (isCalled) hits++;
        const isFree = n === null;
        if ((isCalled || isFree) && autoClick && !clicked.has(td)) {
          clicked.add(td);
          td.click();
        }
      });
    });

    stat.textContent = `Called: ${called.size} · Latest: ${latest ?? "-"} · Marked: ${hits}`;
    stageEl.textContent = `Stage: ${stage.name}` + (bestAway !== null && !winners.length ? ` · closest card needs ${bestAway}` : "");
    winEl.textContent = winners.length ? `BINGO! ${stage.name} on card${winners.length > 1 ? "s" : ""} ${winners.join(", ")} — claim it!` : "";
    panel.classList.toggle("bh-won", winners.length > 0);

    const key = `${stage.name}:${winners.join(",")}`;
    if (winners.length && !announced.has(key)) {
      announced.add(key);
      beep();
    }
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
    '<strong>Bingo Helper</strong>' +
    '<label><input type="checkbox" id="bh-auto"> Auto-click called numbers</label>' +
    '<div class="bh-stage"></div>' +
    '<div class="bh-stat"></div>' +
    '<div class="bh-win-msg"></div>';
  document.body.appendChild(panel);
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

  new MutationObserver(schedule).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  setInterval(apply, 1000); // safety net if the site updates without DOM mutations
  apply();
})();
