const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const themeButton = $("#themeToggle");
function applyTheme(mode) {
  document.body.classList.toggle("light-theme", mode === "light");
  if (themeButton) {
    themeButton.textContent = mode === "light" ? "☾ Dark mode" : "☀ Light mode";
    themeButton.setAttribute(
      "aria-label",
      mode === "light" ? "Switch to dark mode" : "Switch to light mode"
    );
  }
  try {
    localStorage.setItem("tradelog-theme", mode);
  } catch {}
}
let savedTheme = "dark";
try {
  savedTheme = localStorage.getItem("tradelog-theme") || "dark";
} catch {}
applyTheme(savedTheme);
if (themeButton)
  themeButton.addEventListener("click", () =>
    applyTheme(
      document.body.classList.contains("light-theme") ? "dark" : "light"
    )
  );
let db = { accounts: [], trades: [] },
  month = new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  activeAccount = "",
  activeImage = "";
const money = (n) =>
    Number(n || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + "$",
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c])
    );
async function api(url, opts = {}) {
  let r = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...opts,
    }),
    x = await r.json();
  if (!r.ok) throw Error(x.error || "Request failed");
  return x;
}
async function load() {
  db = await api("/api/data");
  render();
}
const tradesFor = (name) => {
    const a = db.accounts.find(
      (x) => x.account_name === name || String(x.id) === String(name)
    );
    return db.trades
      .map((t, i) => ({ ...t, _i: i }))
      .filter((t) => a && Number(t.account_id) === Number(a.id));
  },
  sum = (ts) => ts.reduce((s, t) => s + Number(t.amount || 0), 0),
  wins = (ts) => ts.filter((t) => t.pnl === "Win").length,
  losses = (ts) => ts.filter((t) => t.pnl === "Lose").length,
  be = (ts) => ts.filter((t) => t.pnl === "BE").length,
  wr = (ts) => (ts.length ? (wins(ts) / ts.length) * 100 : 0),
  avgRR = (ts) =>
    ts.length ? ts.reduce((s, t) => s + Number(t.rr || 0), 0) / ts.length : 0;
function render() {
  renderDashboard();
  renderAccounts();
  if (activeAccount) renderAnalytics();
}
function renderDashboard() {
  $("#accountCount").textContent = `ⓘ Total: ${db.accounts.length} accounts`;
  $("#accountCards").innerHTML =
    db.accounts
      .map((a) => {
        let ts = tradesFor(a.account_name),
          p = sum(ts),
          fund = sum(ts.filter((t) => t.phase === "Funded")),
          score = wr(ts),
          w = wins(ts),
          l = losses(ts);
        return `<article class="account-card"><div class="card-accent"></div><div class="account-name"><span class="account-icon">▣</span><h2>${esc(
          a.account_name
        )}</h2></div><div class="balance-box"><small>STARTING BALANCE</small><strong>${
          a.starting_balance
        }$</strong></div><div class="metric-line"><span>PERFORMANCE SCORE</span><b>${score.toFixed(
          2
        )}%</b></div><div class="progress"><i style="width:${Math.min(
          score,
          100
        )}%"></i></div><div class="mini-stats"><div><small>TRADES</small><b>${
          ts.length
        }</b></div><div><small>AVG RR</small><b>${avgRR(ts).toFixed(
          2
        )}</b></div><div><small>WINS</small><b class="positive">${w}</b></div><div><small>LOSSES</small><b class="negative">${l}</b></div></div><div class="funded-block"><small>🏆 FUNDED ACCOUNT PNL</small><strong class="${
          fund >= 0 ? "positive" : "negative"
        }">${fund >= 0 ? "+" : ""}${money(
          fund
        )}</strong></div><div class="total-block"><small>TOTAL PNL (ALL PHASES)</small><strong class="${
          p >= 0 ? "positive" : "negative"
        }">${p >= 0 ? "+" : ""}${money(
          p
        )}</strong></div><button class="outline-btn" data-open-account="${esc(
          a.account_name
        )}">⊙ View Detailed Analytics</button></article>`;
      })
      .join("") ||
    '<div class="empty">No accounts yet. Add your first trading account.</div>';
}
function renderAccounts() {
  $("#accountList").innerHTML = db.accounts
    .map(
      (a) =>
        `<div class="manage-card"><b>${esc(
          a.account_name
        )}</b><span>Starting balance: ${money(
          a.starting_balance
        )}</span><button class="danger" data-account-delete="${
          a.id
        }">Delete account</button></div>`
    )
    .join("");
}
function showPage(p) {
  $$(".page").forEach((x) => x.classList.toggle("hidden", x.id !== p));
  $$(".nav").forEach((x) => x.classList.toggle("active", x.dataset.page === p));
  $("#pageTitle").textContent = {
    dashboard: "Dashboard",
    accounts: "Accounts",
    analytics: "Account Analytics",
    trades: "Account Trades",
  }[p];
  $("#crumb").textContent = p.toUpperCase();
}
function openAnalytics(name) {
  activeAccount = name;
  month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  $("#analyticsAccount").innerHTML = `<option value="${
    db.accounts.find((a) => a.account_name === name)?.id || ""
  }">${esc(name)}</option>`;
  $("#analyticsAccountLabel").textContent = "▣ " + name;
  showPage("analytics");
  renderAnalytics();
}
function renderAnalytics() {
  let name = activeAccount,
    a = db.accounts.find((x) => x.account_name === name),
    ts = tradesFor(name);
  if (!a) return;
  let phases = ["Phase 1", "Phase 2", "Funded"];
  $("#phaseCards").innerHTML = phases
    .map((ph, i) => {
      let q = ts.filter((t) => t.phase === ph),
        p = sum(q);
      return `<div class="phase-card phase-${i}"><div class="phase-head"><b>${
        i === 2 ? "♧" : `⓪${i + 1}`
      } &nbsp;${ph}</b><small>${q.length} trades</small></div><strong>${wr(
        q
      ).toFixed(
        1
      )}%</strong><small>Win Rate</small><div class="phase-rule"></div><div class="phase-row"><span>Wins</span><b>${wins(
        q
      )}</b></div><div class="phase-row"><span>Losses</span><b>${losses(
        q
      )}</b></div><div class="phase-row"><span>Break Even</span><b>${be(
        q
      )}</b></div><div class="phase-foot"><span>Avg. RR <b>${avgRR(q).toFixed(
        2
      )}</b></span><span>Total P/L <b class="${
        p >= 0 ? "positive" : "negative"
      }">${money(p)}</b></span></div></div>`;
    })
    .join("");
  let months = {};
  ts.forEach((t) => {
    let k = t.trade_day.slice(0, 7);
    (months[k] ??= []).push(t);
  });
  $("#monthlyCards").innerHTML =
    Object.keys(months)
      .sort()
      .reverse()
      .slice(0, 12)
      .map((k) => {
        let q = months[k],
          p = sum(q);
        return `<div class="month-card"><b>${new Date(
          k + "-02"
        ).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        })}</b><small>Trades: ${q.length}</small><small>Win Rate: ${wr(
          q
        ).toFixed(1)}%</small><strong class="${
          p >= 0 ? "positive" : "negative"
        }">${p < 0 ? "-" : ""}${money(Math.abs(p))}</strong></div>`;
      })
      .join("") || '<div class="empty">No monthly performance yet.</div>';
  renderCalendar();
  renderCharts(ts);
  $("#accountTradeTable").innerHTML = tradeTable(
    ts
      .slice()
      .sort((x, y) => y.trade_day.localeCompare(x.trade_day))
      .slice(0, 8)
  );
}
function tradeTable(ts) {
  if (!ts.length)
    return '<div class="empty">No trades recorded for this account.</div>';
  return `<div class="table-wrap"><table><thead><tr><th>DATE</th><th>PAIR</th><th>BIAS</th><th>SESSION</th><th>PHASE</th><th>RESULT</th><th>R:R</th><th>P/L</th><th>ACTION</th></tr></thead><tbody>${ts
    .map(
      (t) =>
        `<tr><td>${esc(t.trade_day)}</td><td><b>${esc(
          t.pair
        )}</b></td><td>${esc(t.bias)}</td><td>${esc(t.session)}</td><td>${esc(
          t.phase
        )}</td><td><span class="tag ${
          t.pnl === "Win" ? "win" : t.pnl === "Lose" ? "lose" : ""
        }">${esc(t.pnl)}</span></td><td>${Number(t.rr).toFixed(
          2
        )}R</td><td class="${
          Number(t.amount) >= 0 ? "positive" : "negative"
        }">${money(t.amount)}</td><td><button class="table-btn" data-detail="${
          t._i
        }">View</button> <button class="table-btn" data-edit="${
          t._i
        }">Edit</button></td></tr>`
    )
    .join("")}</tbody></table></div>`;
}
function renderCalendar() {

    const ts = tradesFor(activeAccount);

    const y = month.getFullYear();
    const m = month.getMonth();

    const monthKey =
        `${y}-${String(m + 1).padStart(2, '0')}`;

    const first = new Date(y, m, 1);
    const days = new Date(y, m + 1, 0).getDate();

    // Get trades only for selected month
    const monthlyTrades = ts.filter(t =>
        t.trade_day && t.trade_day.startsWith(monthKey)
    );

    // Monthly calculations
    const monthlyPNL = sum(monthlyTrades);
    const totalTrades = monthlyTrades.length;
    const totalWins = wins(monthlyTrades);
    const totalLosses = losses(monthlyTrades);

    // Update monthly summary
    const pnlElement = $('#monthlyNetPnl');

    pnlElement.textContent =
        `${monthlyPNL >= 0 ? '+' : ''}${money(monthlyPNL)}`;

    pnlElement.className =
        monthlyPNL > 0 ? 'positive' :
        monthlyPNL < 0 ? 'negative' : '';

    $('#monthlyTradeCount').textContent =
        `${totalTrades} Trades`;

    $('#monthlyWinLoss').textContent =
        `${totalWins} Wins / ${totalLosses} Losses`;

    // Month heading
    $('#monthTitle').textContent =
        month.toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric'
        });

    // Calendar weekdays
    let cells = [
        'SUN', 'MON', 'TUE', 'WED',
        'THU', 'FRI', 'SAT'
    ].map(day =>
        `<div class="cal-weekday">${day}</div>`
    ).join('');

    // Empty cells before first day
    for (let i = 0; i < first.getDay(); i++) {
        cells += `<div class="cal-cell blank"></div>`;
    }

    // Calendar days
    for (let d = 1; d <= days; d++) {

        const date =
            `${monthKey}-${String(d).padStart(2, '0')}`;

        const dayTrades = ts.filter(t =>
            t.trade_day === date
        );

        const dayPNL = sum(dayTrades);

        const cls = dayTrades.length
            ? dayPNL > 0 ? 'day-win'
            : dayPNL < 0 ? 'day-loss'
            : 'day-be'
            : '';

        const label = dayTrades.length
            ? `
                <small>${dayTrades.length} Trades</small>
                <b class="${dayPNL >= 0 ? 'positive' : 'negative'}">
                    ${dayPNL >= 0 ? '+' : ''}${money(dayPNL)}
                </b>
              `
            : `<small class="no-trades">No trades</small>`;

        cells += `
            <button
                class="cal-cell ${cls}"
                data-day="${date}"
            >
                <span>${d}</span>
                ${label}
            </button>
        `;
    }

    $('#calendarGrid').innerHTML = cells;
}
function svgChart(values, labels) {
  let max = Math.max(1, ...values.map(Math.abs)),
    w = 480,
    h = 180,
    pad = 25,
    step = (w - pad * 2) / Math.max(values.length, 1),
    bars = values
      .map((v, i) => {
        let bh = (Math.abs(v) / max) * (h - 50),
          x = pad + i * step + step * 0.2,
          y = h - 28 - bh;
        return `<rect x="${x}" y="${y}" width="${
          step * 0.6
        }" height="${bh}" rx="4" fill="${
          v >= 0 ? "#27bd7c" : "#e74e4e"
        }"/><text x="${x + step * 0.3}" y="${
          h - 8
        }" fill="#a8adba" font-size="10" text-anchor="middle">${esc(
          labels[i] || ""
        )}</text>`;
      })
      .join("");
  return `<svg viewBox="0 0 ${w} ${h}" role="img">${[0, 1, 2, 3]
    .map(
      (i) =>
        `<line x1="${pad}" y1="${25 + i * 38}" x2="${w - pad}" y2="${
          25 + i * 38
        }" stroke="#30323a"/>`
    )
    .join("")}${bars}</svg>`;
}
function renderCharts(ts) {
  let w = wins(ts),
    l = losses(ts),
    b = be(ts),
    total = Math.max(ts.length, 1),
    wp = (w / total) * 100,
    lp = (l / total) * 100,
    bp = (b / total) * 100;
  $(
    "#winDonut"
  ).innerHTML = `<div class="donut" style="background:conic-gradient(#29c77d 0 ${wp}%,#ed5146 ${wp}% ${
    wp + lp
  }%,#f0c419 ${wp + lp}% 100%)"><div><b>${
    ts.length ? wr(ts).toFixed(1) : "0.0"
  }%</b><small>Win rate</small></div></div><div class="donut-legend"><span>🟢 Wins ${w}</span><span>🔴 Losses ${l}</span><span>🟡 BE ${b}</span></div>`;
  let sorted = ts
      .slice()
      .sort((a, b) => a.trade_day.localeCompare(b.trade_day)),
    run = 0,
    eq = sorted.map((t) => (run += Number(t.amount || 0)));
  $("#equityChart").innerHTML = equitySvg(eq);
  let pairs = ["EUR/USD", "GBP/USD", "XAU/USD"];
  $("#pairChart").innerHTML = svgChart(
    pairs.map((p) => wr(ts.filter((t) => t.pair === p))),
    ["EURUSD", "GBPUSD", "XAUUSD"]
  );
  let sessions = ["NY", "London", "Asia"];
  $("#sessionChart").innerHTML = svgChart(
    sessions.map((p) => wr(ts.filter((t) => t.session === p))),
    sessions
  );
}
function equitySvg(vals) {
  if (!vals.length) return '<div class="empty">No equity data</div>';
  let min = Math.min(0, ...vals),
    max = Math.max(1, ...vals),
    points = vals
      .map(
        (v, i) =>
          `${20 + i * (440 / Math.max(vals.length - 1, 1))},${
            155 - ((v - min) / (max - min || 1)) * 125
          }`
      )
      .join(" ");
  return `<svg viewBox="0 0 480 180"><path d="M20 160 H460" stroke="#343943"/><polyline points="${points}" fill="none" stroke="#39a9e8" stroke-width="3"/>${vals
    .map(
      (v, i) =>
        `<circle cx="${20 + i * (440 / Math.max(vals.length - 1, 1))}" cy="${
          155 - ((v - min) / (max - min || 1)) * 125
        }" r="3" fill="#9de4c3"/>`
    )
    .join("")}</svg>`;
}
function openTrade(t, index = -1) {
  if (!db.accounts.length) {
    alert("Create an account first");
    showPage("accounts");
    return;
  }
  $("#tradeForm").reset();
  $("#tradeIndex").value = index;
  $("#tradeDialogTitle").textContent = t ? "Edit Trade" : "Add Trade";
  $("#fAccount").innerHTML = db.accounts
    .map((a) => `<option value="${a.id}">${esc(a.account_name)}</option>`)
    .join("");
  let selected =
    db.accounts.find((a) => Number(a.id) === Number(t?.account_id)) ||
    db.accounts.find((a) => a.account_name === activeAccount) ||
    db.accounts[0];
  $("#fAccount").value = selected.id;
  $("#fAccount").disabled = !!activeAccount;
  $("#fDay").value = t?.trade_day || new Date().toISOString().slice(0, 10);
  $("#fPair").value = t?.pair || "";
  $("#fBias").value = t?.bias || "Buy";
  $("#fSession").value = t?.session || "London";
  $("#fPhase").value = t?.phase || "Phase 1";
  $("#fPnl").value = t?.pnl || "Win";
  $("#fRR").value = t?.rr ?? "";
  $("#fAmount").value = t?.amount ?? "";
  activeImage = t?.image || "";
  $("#fImage").value = activeImage;
  $("#fRemark").value = t?.remark || "";
  previewImage(activeImage);
  $("#tradeDialog").showModal();
}
function previewImage(url) {
  $("#imageStatus").textContent = "";
  if (!url) {
    $("#imagePreview").classList.add("hidden");
    $("#imagePreview").removeAttribute("src");
    return;
  }
  $("#imagePreview").src = url;
  $("#imagePreview").classList.remove("hidden");
  $("#imagePreview").onload = () =>
    ($("#imageStatus").textContent = "Image loaded successfully");
  $("#imagePreview").onerror = () => {
    $("#imagePreview").classList.add("hidden");
    $("#imageStatus").textContent =
      "Could not load image. Check that this is a direct public image URL.";
  };
}
function showDetails(i) {
  let t = db.trades[i];
  if (!t) return;
  $("#detailTitle").textContent = t.pair + " · " + t.trade_day;
  $("#detailContent").innerHTML = `<div class="detail-grid">${[
    [
      "Account",
      db.accounts.find((a) => Number(a.id) === Number(t.account_id))
        ?.account_name || t.account_id,
    ],
    ["Date", t.trade_day],
    ["Pair", t.pair],
    ["Direction", t.bias],
    ["Session", t.session],
    ["Phase", t.phase],
    ["Result", t.pnl],
    ["Risk / Reward", Number(t.rr).toFixed(2) + "R"],
    ["Profit / Loss", money(t.amount)],
    ["Remark", t.remark || "—"],
    ["Created", t.created_at],
    ["Last updated", t.updated_at],
  ]
    .map(([k, v]) => `<div><small>${k}</small><b>${esc(v || "—")}</b></div>`)
    .join("")}</div>${
    t.image
      ? `<div class="image-url-label">TRADE CHART IMAGE · <a href="${esc(
          t.image
        )}" target="_blank" rel="noopener">Open image URL ↗</a></div><img class="detail-image" src="${esc(
          t.image
        )}" alt="Trade chart" onerror="this.outerHTML='<p class=empty>Image could not be fetched from this URL.</p>'">`
      : '<p class="empty">No chart image URL saved for this trade.</p>'
  }<div class="dialog-actions"><button class="primary" data-edit="${i}">Edit trade</button></div>`;
  $("#detailDialog").showModal();
}
$("#loginForm").onsubmit = async (e) => {
  e.preventDefault();
  $("#loginError").textContent = "";
  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify({
        username: $("#loginUser").value,
        password: $("#loginPass").value,
      }),
    });
    $("#loginScreen").classList.add("hidden");
    $("#app").classList.remove("hidden");
    await load();
  } catch (err) {
    $("#loginError").textContent = err.message;
  }
};
$("#logout").onclick = async () => {
  await api("/api/logout", { method: "POST" });
  $("#app").classList.add("hidden");
  $("#loginScreen").classList.remove("hidden");
  $("#loginPass").value = "";
};
$("#addTradeTop").onclick = () => {
  activeAccount = "";
  openTrade();
};
$("#addJournal").onclick = () => openTrade();
$("#addAccount").onclick = () => $("#accountDialog").showModal();
$("#backDashboard").onclick = () => {
  activeAccount = "";
  showPage("dashboard");
};
$("#showAllTrades").onclick = () => {
  showPage("trades");
  $("#tradesAccountCaption").textContent = activeAccount;
  $("#tradeSearch").value = "";
  renderTradePage();
};
$$("[data-close]").forEach(
  (b) => (b.onclick = () => b.closest("dialog").close())
);
$$(".nav").forEach(
  (b) =>
    (b.onclick = () => {
      activeAccount = "";
      showPage(b.dataset.page);
    })
);
$("#prevMonth").onclick = () => {
  month.setMonth(month.getMonth() - 1);
  renderCalendar();
};
$("#nextMonth").onclick = () => {
  month.setMonth(month.getMonth() + 1);
  renderCalendar();
};
$("#fImage").oninput = () => previewImage($("#fImage").value.trim());
$("#tradeSearch").oninput = renderTradePage;
function renderTradePage() {
  let q = ($("#tradeSearch").value || "").toLowerCase();
  $("#tradeTable").innerHTML = tradeTable(
    tradesFor(activeAccount)
      .filter((t) => (t.pair + " " + t.trade_day).toLowerCase().includes(q))
      .sort((a, b) => b.trade_day.localeCompare(a.trade_day))
  );
}
$("#tradeForm").onsubmit = async (e) => {
  e.preventDefault();
  try {
    let index = $("#tradeIndex").value,
      b = {
        index: index === "" ? undefined : Number(index),
        account_id: Number($("#fAccount").value),
        trade_day: $("#fDay").value,
        pair: $("#fPair").value,
        bias: $("#fBias").value,
        session: $("#fSession").value,
        phase: $("#fPhase").value,
        pnl: $("#fPnl").value,
        rr: $("#fRR").value,
        amount: $("#fAmount").value,
        image: $("#fImage").value.trim(),
        remark: $("#fRemark").value.trim(),
      };
    $("#fAccount").disabled = false;
    await api("/api/trades", { method: "POST", body: JSON.stringify(b) });
    $("#tradeDialog").close();
    await load();
  } catch (err) {
    $("#fAccount").disabled = !!activeAccount;
    alert(err.message);
  }
};
$("#accountForm").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("/api/accounts", {
      method: "POST",
      body: JSON.stringify({
        account_name: $("#aName").value,
        starting_balance: $("#aBalance").value,
      }),
    });
    $("#accountDialog").close();
    e.target.reset();
    await load();
  } catch (err) {
    alert(err.message);
  }
};
document.addEventListener("click", async (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.openAccount) {
    openAnalytics(b.dataset.openAccount);
    return;
  }
  if (b.dataset.detail !== undefined) {
    showDetails(Number(b.dataset.detail));
    return;
  }
  if (b.dataset.edit !== undefined) {
    let i = Number(b.dataset.edit),
      t = db.trades[i];
    $("#detailDialog").close();
    openTrade(t, i);
    return;
  }
  if (
    b.dataset.accountDelete &&
    confirm("Delete this account and all its trades?")
  ) {
    await api("/api/accounts/" + encodeURIComponent(b.dataset.accountDelete), {
      method: "DELETE",
    });
    await load();
  }
  if (b.dataset.day) {
    let q = tradesFor(activeAccount).filter(
      (t) => t.trade_day === b.dataset.day
    );
    if (q.length === 1) showDetails(q[0]._i);
    else if (q.length) {
      $("#dayTitle").textContent = b.dataset.day + " · " + q.length + " trades";
      $("#dayContent").innerHTML = tradeTable(q);
      $("#dayDialog").showModal();
    }
  }
});
(async () => {
  try {
    await api("/api/me");
    $("#loginScreen").classList.add("hidden");
    $("#app").classList.remove("hidden");
    await load();
  } catch {}
})();
