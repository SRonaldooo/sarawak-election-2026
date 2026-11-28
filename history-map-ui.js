(() => {
  if (window.__sarawakHistoryMapUIInstalled) return;
  window.__sarawakHistoryMapUIInstalled = true;
  const context = window.__sarawakMapContext;
  if (!context) {
    console.error("Sarawak history map: map context was not exposed by the atlas loader.");
    return;
  }
  const { state, map, byCode, styleFor } = context;

  const YEARS = [2026, 2021, 2016, 2011, 2006, 2001, 1996, 1991, 1987, 1983, 1979];
  const PALETTE = {
    BN: { label: "Barisan Nasional (BN)", color: "#315f91" },
    GPS: { label: "GPS", color: "#217a5b" },
    PH: { label: "Pakatan Harapan (PH)", color: "#c64b4b" },
    PR: { label: "Pakatan Rakyat (PR)", color: "#9457a5" },
    PSB: { label: "PSB", color: "#d18a2e" },
    DAP: { label: "DAP", color: "#2379b8" },
    PKR: { label: "PKR", color: "#d65b65" },
    PBDS: { label: "PBDS", color: "#7d5bb8" },
    SNAP: { label: "SNAP", color: "#547c8e" },
    PERMAS: { label: "PERMAS", color: "#9b78a8" },
    Independent: { label: "Independent", color: "#687789" },
    OTHER: { label: "Other / party not classified", color: "#87939e" },
    MIXED: { label: "Mixed predecessor winners", color: "#c89d42" },
    MISSING: { label: "No linked historical return", color: "#394657" }
  };

  let historyData = window.__sarawakHistoryData || null;
  let control = null;
  let root = null;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

  function classFromWinner(label) {
    const value = String(label || "").trim().toUpperCase();
    if (!value) return "OTHER";
    for (const coalition of ["BN", "GPS", "PH", "PR"]) {
      if (value === coalition || value.startsWith(coalition + " -")) return coalition;
    }
    if (value.includes("INDEPENDENT")) return "Independent";
    const party = value.split(/\s+-\s+/).pop().trim();
    if (["PSB", "DAP", "PKR", "PBDS", "SNAP", "PERMAS"].includes(party)) return party;
    return "OTHER";
  }

  function seatClass(code, year) {
    const records = historyData?.seats?.[String(code).padStart(2, "0")]?.[String(year)] || [];
    if (!records.length) return "MISSING";
    const classes = [...new Set(records.map(record => classFromWinner(record.result?.winningParty)))];
    return classes.length === 1 ? classes[0] : "MIXED";
  }

  window.__sarawakHistoryColor = (code, year) => {
    const key = seatClass(code, year);
    return (PALETTE[key] || PALETTE.OTHER).color;
  };

  window.__sarawakHistoryTooltip = (code, year) => {
    const seat = byCode[String(code).padStart(2, "0")];
    const records = historyData?.seats?.[String(code).padStart(2, "0")]?.[String(year)] || [];
    const heading = '<div style="font-weight:800;color:#a9cfff">N' + esc(code) + ' ' + esc(seat?.seat || "") + '</div>' +
      '<div style="font-size:10px;color:#aabacc;margin:2px 0 5px">Historical result · ' + esc(year) + '</div>';
    if (!records.length) return heading + '<div style="font-size:11px">No linked historical return.</div>';
    const rows = records.map(record => {
      const result = record.result || {};
      return '<div style="font-size:11px;margin-top:3px"><b>' +
        esc(record.sourceSeat || result.seatName || "Predecessor seat") + '</b><br>' +
        esc(result.winnerCandidate || "Winner not recorded") + ' · ' +
        esc(result.winningParty || "Party not recorded") + '</div>';
    }).join("");
    const relation = records.length > 1
      ? '<div style="font-size:10px;color:#d7b56b;margin:3px 0">Linked predecessor seats: ' + records.length + '</div>'
      : "";
    return heading + relation + rows;
  };

  const style = document.createElement("style");
  style.textContent =
    ".history-map-control{width:224px;max-width:calc(100vw - 64px);padding:10px 11px;background:#111c29;color:#e8eef6;border:1px solid #43566b;border-radius:10px;box-shadow:0 3px 14px #0005;font:11px/1.45 system-ui,sans-serif}" +
    ".history-map-control .hm-title{font-size:10px;letter-spacing:.09em;font-weight:800;color:#a9cfff;margin:0 0 6px}" +
    ".history-map-control select{display:block;width:100%;padding:7px 8px;border:1px solid #455c73;border-radius:7px;background:#0a1420;color:#f1f5f9;font:12px system-ui,sans-serif}" +
    ".history-map-control select:focus{outline:2px solid #80a9d4;outline-offset:1px}" +
    ".history-map-control .hm-meta{font-size:10px;color:#b8c8d8;margin:7px 0 6px}" +
    ".history-map-control .hm-legend{display:grid;gap:4px}" +
    ".history-map-control .hm-legendrow{display:flex;align-items:center;gap:6px;font-size:10px;color:#d8e2ec}" +
    ".history-map-control .hm-swatch{width:10px;height:10px;border:1px solid #ffffff66;border-radius:3px;flex:0 0 10px}" +
    ".history-map-control .hm-count{margin-left:auto;color:#aabacc;font-variant-numeric:tabular-nums}" +
    ".history-map-control .hm-note{font-size:9px;line-height:1.4;color:#93a7bb;margin:8px 0 0;padding-top:7px;border-top:1px solid #34485d}" +
    ".history-map-control select option:disabled{color:#718096}" +
    "@media(max-width:650px){.history-map-control{width:196px;padding:8px}.history-map-control .hm-note{display:none}}";
  document.head.appendChild(style);

  function legendRow(color, label, count) {
    return '<div class="hm-legendrow"><span class="hm-swatch" style="background:' + esc(color) +
      '"></span><span>' + esc(label) + '</span><span class="hm-count">' + count + '</span></div>';
  }

  function renderControl() {
    if (!root) return;
    const select = root.querySelector("#historyMapYear");
    const legend = root.querySelector("#historyMapLegend");
    const meta = root.querySelector("#historyMapMeta");
    const note = root.querySelector("#historyMapNote");
    const year = String(state.mapYear || "2026");
    select.value = year;

    if (year === "2026") {
      const seats = Object.values(byCode);
      const unopposed = seats.filter(seat => seat.candidates.length === 1).length;
      const contested = seats.length - unopposed;
      meta.textContent = "2026 nomination snapshot · not election results";
      legend.innerHTML =
        legendRow("#16866c", "Returned unopposed", unopposed) +
        legendRow("#4f789e", "Contested", contested);
      note.textContent = "2026 shows nomination status only. Past election years show the party or coalition that won.";
      return;
    }

    if (!historyData) {
      meta.textContent = "Loading historical results…";
      legend.innerHTML = "";
      note.textContent = "Historical year choices will become available when the results file loads.";
      return;
    }

    const counts = {};
    for (const code of Object.keys(byCode)) {
      const key = seatClass(code, year);
      counts[key] = (counts[key] || 0) + 1;
    }
    const order = ["GPS", "BN", "PH", "PR", "PSB", "DAP", "PKR", "PBDS", "SNAP", "PERMAS", "Independent", "OTHER", "MIXED", "MISSING"];
    const rows = order.filter(key => counts[key]).map(key =>
      legendRow(PALETTE[key].color, PALETTE[key].label, counts[key])
    );
    const total = Object.keys(byCode).length;
    const linked = total - (counts.MISSING || 0);
    meta.textContent = year + " historical results · " + linked + "/" + total + " current seats linked";
    legend.innerHTML = rows.join("");
    note.textContent = "Older results are linked predecessor-seat returns, not reconstructed vote totals for today's boundaries. Amber means linked predecessors had different winners.";
  }

  function syncFilters() {
    const historical = String(state.mapYear || "2026") !== "2026";
    for (const id of ["partyFilter", "statusFilter"]) {
      const input = document.getElementById(id);
      if (input) {
        input.disabled = historical;
        input.title = historical ? "This filter applies to the 2026 candidate roster." : "";
      }
    }
  }

  function openSelectedHistoryYear() {
    const year = String(state.mapYear || "2026");
    if (year === "2026") return;
    const panel = document.getElementById("detail");
    if (!panel) return;
    panel.querySelectorAll(".history-year").forEach(item => {
      const label = item.querySelector(".year")?.textContent.trim();
      item.open = label === year;
    });
  }

  function chooseYear(year) {
    state.mapYear = String(year);
    window.__sarawakMapYear = state.mapYear;
    if (state.layer) state.layer.setStyle(styleFor);
    syncFilters();
    renderControl();
    openSelectedHistoryYear();
  }

  function installControl() {
    // The year selector is useful even when the external boundary source is
    // unavailable. Do not make the control depend on state.layer existing.
    if (control || !map) return;
    control = L.control({ position: "topright" });
    control.onAdd = () => {
      root = L.DomUtil.create("div", "history-map-control");
      const options = YEARS.map(year =>
        '<option value="' + year + '">' +
        (year === 2026 ? "2026 · nomination snapshot" : year + " · election results") + '</option>'
      ).join("");
      root.innerHTML = '<div class="hm-title">MAP ELECTION YEAR</div>' +
        '<select id="historyMapYear" aria-label="Select election year">' + options + '</select>' +
        '<div id="historyMapMeta" class="hm-meta"></div>' +
        '<div id="historyMapLegend" class="hm-legend"></div>' +
        '<div id="historyMapNote" class="hm-note"></div>';
      L.DomEvent.disableClickPropagation(root);
      L.DomEvent.disableScrollPropagation(root);
      root.querySelector("#historyMapYear").addEventListener("change", event => chooseYear(event.target.value));
      renderControl();
      return root;
    };
    control.addTo(map);
    syncFilters();
    renderControl();
  }

  function refreshHistoricalData() {
    historyData = window.__sarawakHistoryData || historyData;
    if (!historyData) return;
    if (root) {
      const select = root.querySelector("#historyMapYear");
      if (select) {
        [...select.options].forEach(option => {
          option.disabled = option.value !== "2026" && !historyData.elections.includes(Number(option.value));
        });
      }
    }
    renderControl();
    if (state.layer && String(state.mapYear) !== "2026") state.layer.setStyle(styleFor);
  }

  window.addEventListener("sarawak-history-ready", refreshHistoricalData);

  // Load independently of the detail-panel script so the map selector cannot
  // remain locked merely because the other script's fetch/event failed.
  if (!historyData) {
    fetch("./history.json", { cache: "no-cache" })
      .then(response => {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(data => {
        historyData = data;
        window.__sarawakHistoryData = data;
        refreshHistoricalData();
      })
      .catch(error => {
        console.error("Sarawak history map data failed to load:", error);
        if (root) root.querySelector("#historyMapNote").textContent =
          "Historical results could not be loaded (" + error.message + "). Refresh the page or check the history.json file.";
      });
  } else {
    refreshHistoricalData();
  }
  map.on("layeradd", () => queueMicrotask(installControl));
  // Install immediately; polygon loading is asynchronous and may fail.
  installControl();

  const detail = document.getElementById("detail");
  if (detail) new MutationObserver(openSelectedHistoryYear).observe(detail, { childList: true, subtree: true });
  const partyFilter = document.getElementById("partyFilter");
  if (partyFilter) partyFilter.addEventListener("change", renderControl);
  window.__sarawakChooseMapYear = chooseYear;
  chooseYear(state.mapYear || "2026");
})();