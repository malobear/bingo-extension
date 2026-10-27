(() => {
  const called = new Set();
  let latest = null;
  let autoClick = false;
  const clicked = new WeakSet();

  const parseNum = (text) => {
    const m = /\b(\d{1,2})\b/.exec(text || "");
    const n = m ? Number(m[1]) : NaN;
    return n >= 1 && n <= 75 ? n : null;
  };

  // Card cells are plain <td> with a bare number; skip the called-numbers board.
  const cardCells = () =>
    [...document.querySelectorAll("table td")].filter(
      (td) => !td.closest("#calledNumbersBox") && /^\s*\d{1,2}\s*$/.test(td.textContent)
    );

  const collectCalled = () => {
    const found = [];
    document.querySelectorAll("#calledListItems > *").forEach((el) => {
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

    let hits = 0;
    for (const td of cardCells()) {
      const n = parseNum(td.textContent);
      const isCalled = called.has(n);
      td.classList.toggle("bh-called", isCalled);
      td.classList.toggle("bh-latest", n === latest);
      if (isCalled) hits++;
      if (isCalled && autoClick && !clicked.has(td)) {
        clicked.add(td);
        td.click();
      }
    }
    stat.textContent = `Called: ${called.size} · Latest: ${latest ?? "-"} · Marked: ${hits}`;
  };

  const panel = document.createElement("div");
  panel.id = "bh-panel";
  panel.innerHTML =
    '<strong>Bingo Helper</strong>' +
    '<label><input type="checkbox" id="bh-auto"> Auto-click called numbers</label>' +
    '<div class="bh-stat"></div>';
  document.body.appendChild(panel);
  const stat = panel.querySelector(".bh-stat");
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
