/* ============================================================
   SmartSteelOps — Frontend Application
   Backend: http://localhost:5000
   ============================================================ */

const API = 'http://localhost:5000/api';
let trendChart = null;
let conveyorStatusChart = null;
let pieceStatusChart = null;
let slagStatusChart = null;
let refreshInterval = null;

/* ──────────────────────── UTILS ──────────────────────── */
function $(id) { return document.getElementById(id); }

function toast(msg, type = 'info') {
  const tc = $('toast-container');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  tc.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function fmt(val, dec = 1) {
  if (val === null || val === undefined) return '—';
  return Number(val).toFixed(dec);
}

function fmtTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function healthColor(score) {
  if (score >= 75) return '#10b981';
  if (score >= 50) return '#eab308';
  return '#ef4444';
}

function sevClass(sev) {
  if (!sev) return 'sev-low';
  const s = sev.toLowerCase();
  if (s === 'critical' || s === 'high') return 'sev-critical';
  if (s === 'medium' || s === 'warning') return 'sev-warning';
  return 'sev-low';
}

function pillClass(status) {
  if (!status) return 'pill-normal';
  const s = status.toLowerCase();
  if (s === 'critical' || s === 'critical slag carryover') return 'pill-critical';
  if (s === 'warning' || s === 'shortage' || s === 'excess count' || s === 'slag detected') return 'pill-warning';
  return 'pill-normal';
}

async function apiFetch(path, opts = {}) {
  const res = await fetch(API + path, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* ──────────────────────── CLOCK ──────────────────────── */
function startClock() {
  const el = $('live-clock');
  function tick() {
    el.textContent = new Date().toLocaleString('en-IN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      day: '2-digit', month: 'short', year: 'numeric'
    });
  }
  tick();
  setInterval(tick, 1000);
}

/* ──────────────────────── API STATUS ──────────────────────── */
async function checkApiStatus() {
  try {
    await fetch('http://localhost:5000/');
    $('api-status-dot').className = 'status-dot online';
    $('api-status-text').textContent = 'Backend Online';
  } catch {
    $('api-status-dot').className = 'status-dot offline';
    $('api-status-text').textContent = 'Backend Offline';
  }
}

/* ──────────────────────── TAB NAVIGATION ──────────────────────── */
const TABS = ['dashboard', 'conveyors', 'piececount', 'slag'];
const TAB_TITLES = {
  dashboard: ['Operations Dashboard', 'Real-time plant intelligence'],
  conveyors: ['Conveyor Health Monitor', 'Belt & drive health tracking'],
  piececount: ['Piece Count System', 'Batch accuracy & sensor tracking'],
  slag: ['Slag Detection Module', 'Thermal camera & PLC monitoring']
};

function switchTab(tab) {
  TABS.forEach(t => {
    $(`tab-${t}`).classList.remove('active');
    $(`nav-${t}`).classList.remove('active');
  });
  $(`tab-${tab}`).classList.add('active');
  $(`nav-${tab}`).classList.add('active');
  $('page-title').textContent = TAB_TITLES[tab][0];
  $('page-subtitle').textContent = TAB_TITLES[tab][1];
  loadTab(tab);
}

function loadTab(tab) {
  if (tab === 'dashboard') loadDashboard();
  else if (tab === 'conveyors') loadConveyors();
  else if (tab === 'piececount') loadPieceCount();
  else if (tab === 'slag') loadSlag();
}

/* ──────────────────────── DONUT CHART HELPER ──────────────────────── */
const CHART_DEFAULTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { position: 'right', labels: { get color() { return document.documentElement.getAttribute('data-theme') === 'dark' ? '#94a3b8' : '#475569'; }, font: { size: 11 }, boxWidth: 10, padding: 10 } } }
};

function buildDonut(canvasId, labels, data, colors) {
  const ctx = $(canvasId).getContext('2d');
  return new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }] },
    options: { ...CHART_DEFAULTS, cutout: '65%' }
  });
}

/* ──────────────────────── DASHBOARD ──────────────────────── */
async function loadDashboard() {
  try {
    const [cDash, pDash, sDash, cAlerts, pAlerts, sAlerts] = await Promise.all([
      apiFetch('/conveyors/dashboard/summary'),
      apiFetch('/piece-count/dashboard/summary'),
      apiFetch('/slag/dashboard/summary'),
      apiFetch('/conveyors/alerts/active'),
      apiFetch('/piece-count/alerts/active'),
      apiFetch('/slag/alerts/active')
    ]);

    const cd = cDash.data, pd = pDash.data, sd = sDash.data;

    // Conveyor KPIs
    $('kpi-total-conv').textContent = cd.total_conveyors;
    $('kpi-conv-normal').textContent = cd.normal_conveyors;
    $('kpi-conv-warn').textContent = cd.warning_conveyors;
    $('kpi-conv-crit').textContent = cd.critical_conveyors;
    const hs = cd.average_health_score || 0;
    $('kpi-avg-health').textContent = fmt(hs, 1);
    $('health-bar-fill').style.width = hs + '%';

    // Piece KPIs
    $('kpi-total-pieces').textContent = pd.total_pieces_counted ?? '—';
    $('kpi-accuracy').textContent = fmt(pd.average_accuracy, 1);
    $('kpi-batches').textContent = pd.total_batches;

    // Slag KPIs
    $('kpi-slag-pct').textContent = fmt(sd.average_slag_percentage, 1) + '%';
    $('kpi-slag-events').textContent = sd.total_events;
    $('kpi-slag-crit').textContent = sd.critical_events;

    // Total alerts
    const totalAlerts = (cAlerts.data?.length || 0) + (pAlerts.data?.length || 0) + (sAlerts.data?.length || 0);
    $('kpi-total-alerts').textContent = totalAlerts;
    updateBadges(cAlerts.data?.length, pAlerts.data?.length, sAlerts.data?.length);

    // Conveyor Donut
    if (conveyorStatusChart) conveyorStatusChart.destroy();
    conveyorStatusChart = buildDonut('chart-conveyor-status',
      ['Normal', 'Warning', 'Critical'],
      [cd.normal_conveyors, cd.warning_conveyors, cd.critical_conveyors],
      ['#10b981', '#eab308', '#ef4444']
    );

    // Piece Donut
    if (pieceStatusChart) pieceStatusChart.destroy();
    pieceStatusChart = buildDonut('chart-piece-status',
      ['Completed', 'Shortage', 'Excess', 'In Progress'],
      [pd.completed_batches, pd.shortage_batches, pd.excess_batches,
       pd.total_batches - pd.completed_batches - pd.shortage_batches - pd.excess_batches],
      ['#10b981', '#ef4444', '#f97316', '#3b82f6']
    );

    // Slag Donut
    if (slagStatusChart) slagStatusChart.destroy();
    slagStatusChart = buildDonut('chart-slag-status',
      ['Normal', 'Warning', 'Slag Detected', 'Critical'],
      [sd.normal_events, sd.warning_events, sd.slag_detected_events, sd.critical_events],
      ['#10b981', '#eab308', '#f97316', '#ef4444']
    );

    // Combined alerts list
    const all = [
      ...(cAlerts.data || []).map(a => ({ ...a, source: 'Conveyor' })),
      ...(pAlerts.data || []).map(a => ({ ...a, source: 'Piece Count' })),
      ...(sAlerts.data || []).map(a => ({ ...a, source: 'Slag' }))
    ];
    renderAlertsList('dashboard-alerts-list', all, true);

  } catch (e) {
    toast('Failed to load dashboard: ' + e.message, 'error');
  }
}

function updateBadges(c = 0, p = 0, s = 0) {
  ['conv-alert-badge', 'piece-alert-badge', 'slag-alert-badge'].forEach((id, i) => {
    const val = [c, p, s][i];
    const el = $(id);
    el.textContent = val;
    el.classList.toggle('show', val > 0);
  });
}

function renderAlertsList(containerId, alerts, showSource = false) {
  const el = $(containerId);
  if (!alerts || alerts.length === 0) {
    el.innerHTML = '<div class="no-data">✓ No active alerts</div>';
    return;
  }
  el.innerHTML = alerts.map(a => `
    <div class="alert-row">
      <span class="alert-sev ${sevClass(a.severity)}">${a.severity || 'Low'}</span>
      <span class="alert-msg">${a.message || a.alert_message || '—'}</span>
      ${showSource ? `<span class="alert-source">${a.source || ''}</span>` : ''}
      <span class="alert-time">${fmtTime(a.created_at)}</span>
      <button class="btn-resolve" data-id="${a.id}" data-src="${a.source || ''}">Resolve</button>
    </div>
  `).join('');

  el.querySelectorAll('.btn-resolve').forEach(btn => {
    btn.addEventListener('click', () => resolveAlert(btn.dataset.id, btn.dataset.src));
  });
}

async function resolveAlert(id, src) {
  try {
    let path = '/conveyors/alerts/';
    if (src === 'Piece Count') path = '/piece-count/alerts/';
    else if (src === 'Slag') path = '/slag/alerts/';
    await apiFetch(`${path}${id}/resolve`, { method: 'PUT' });
    toast('Alert resolved', 'success');
    loadDashboard();
  } catch (e) { toast('Failed to resolve alert', 'error'); }
}

/* ──────────────────────── CONVEYORS ──────────────────────── */
async function loadConveyors() {
  try {
    const res = await apiFetch('/conveyors');
    const conveyors = res.data || [];
    $('conv-count-label').textContent = `${conveyors.length} conveyors`;
    renderConveyors(conveyors);
  } catch (e) {
    toast('Failed to load conveyors: ' + e.message, 'error');
    $('conveyor-grid').innerHTML = '<div class="loading-row">Failed to load conveyors</div>';
  }
}

function renderConveyors(conveyors) {
  const grid = $('conveyor-grid');
  if (!conveyors.length) {
    grid.innerHTML = '<div class="loading-row">No conveyors found. Add some first.</div>';
    return;
  }
  grid.innerHTML = conveyors.map(c => {
    const hs = c.health_score ?? 0;
    const st = c.status || 'Normal';
    const stLower = st.toLowerCase().replace(/\s+/g, '-');
    return `
      <div class="conv-card status-${stLower}" id="ccard-${c.conveyor_id}">
        <div class="conv-header">
          <div>
            <div class="conv-id">${c.conveyor_id}</div>
            <div class="conv-name">${c.name || c.conveyor_id}</div>
            <div class="conv-location">${c.location || '—'}</div>
          </div>
          <span class="status-pill pill-${stLower}">${st}</span>
        </div>
        <div class="health-score-row">
          <div>
            <div class="hs-number" style="color:${healthColor(hs)}">${fmt(hs, 0)}</div>
            <div class="hs-label">Health Score</div>
          </div>
          <div style="flex:1">
            <div class="hs-bar-wrap">
              <div class="hs-bar" style="width:${hs}%;background:${healthColor(hs)}"></div>
            </div>
          </div>
        </div>
        <div class="metrics-grid">
          <div class="metric-box"><div class="metric-val">${fmt(c.speed)} m/s</div><div class="metric-lbl">Speed</div></div>
          <div class="metric-box"><div class="metric-val">${fmt(c.load_value)} t</div><div class="metric-lbl">Load</div></div>
          <div class="metric-box"><div class="metric-val">${fmt(c.vibration)} mm/s</div><div class="metric-lbl">Vibration</div></div>
          <div class="metric-box"><div class="metric-val">${fmt(c.temperature)}°C</div><div class="metric-lbl">Temperature</div></div>
        </div>
        <div class="conv-actions">
          <button class="btn-trend" data-id="${c.conveyor_id}" data-name="${c.name || c.conveyor_id}">📈 Trend</button>
          <button class="btn-sim-conv" data-id="${c.conveyor_id}">⚡ Simulate</button>
        </div>
      </div>`;
  }).join('');

  grid.querySelectorAll('.btn-trend').forEach(btn => {
    btn.addEventListener('click', () => openTrend(btn.dataset.id, btn.dataset.name));
  });
  grid.querySelectorAll('.btn-sim-conv').forEach(btn => {
    btn.addEventListener('click', () => simulateConveyor(btn.dataset.id));
  });
}

async function simulateConveyor(id) {
  try {
    await apiFetch(`/conveyors/${id}/simulate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    toast(`Simulated conveyor ${id}`, 'success');
    loadConveyors();
  } catch (e) { toast('Simulation failed', 'error'); }
}

async function openTrend(id, name) {
  try {
    const res = await apiFetch(`/conveyors/${id}/trend`);
    const rows = res.data || [];
    $('trend-modal-title').textContent = `Health Trend — ${name}`;
    $('trend-modal').style.display = 'flex';
    if (trendChart) trendChart.destroy();
    const ctx = $('chart-trend').getContext('2d');
    const activeTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const textColor = activeTheme === 'dark' ? '#94a3b8' : '#475569';
    const gridColor = activeTheme === 'dark' ? '#1e3050' : '#e2e8f0';

    trendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: rows.map(r => fmtTime(r.created_at)),
        datasets: [{
          label: 'Health Score', data: rows.map(r => r.health_score),
          borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,.1)',
          tension: 0.4, fill: true, pointRadius: 3
        },{
          label: 'Temperature', data: rows.map(r => r.temperature),
          borderColor: '#ef4444', backgroundColor: 'transparent',
          tension: 0.4, pointRadius: 2
        },{
          label: 'Vibration', data: rows.map(r => r.vibration),
          borderColor: '#3b82f6', backgroundColor: 'transparent',
          tension: 0.4, pointRadius: 2
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: textColor, font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: textColor, maxTicksLimit: 8 }, grid: { color: gridColor } },
          y: { ticks: { color: textColor }, grid: { color: gridColor } }
        }
      }
    });
  } catch (e) { toast('Failed to load trend', 'error'); }
}

/* ──────────────────────── PIECE COUNT ──────────────────────── */
async function loadPieceCount() {
  try {
    const [sumRes, batchRes, alertRes] = await Promise.all([
      apiFetch('/piece-count/dashboard/summary'),
      apiFetch('/piece-count/batches'),
      apiFetch('/piece-count/alerts/active')
    ]);
    const s = sumRes.data;
    $('ps-total').textContent = s.total_batches;
    $('ps-pieces').textContent = s.total_pieces_counted ?? 0;
    $('ps-accuracy').textContent = fmt(s.average_accuracy, 1) + '%';
    $('ps-shortage').textContent = s.shortage_batches;
    $('ps-excess').textContent = s.excess_batches;
    $('ps-alerts').textContent = alertRes.data?.length || 0;

    const batches = batchRes.data || [];
    $('piece-count-label').textContent = `${batches.length} batches`;
    renderBatches(batches);
  } catch (e) { toast('Failed to load piece count data', 'error'); }
}

function renderBatches(batches) {
  const tbody = $('batch-tbody');
  if (!batches.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="no-data">No batches found</td></tr>';
    return;
  }
  tbody.innerHTML = batches.map(b => {
    const acc = fmt(b.accuracy_percentage, 1);
    const st = b.status || '—';
    return `<tr>
      <td class="mono">${b.batch_id}</td>
      <td>${b.product_type || '—'}</td>
      <td>${b.expected_count}</td>
      <td>${b.actual_count}</td>
      <td>${acc}%</td>
      <td><span class="status-pill ${pillClass(st)}">${st}</span></td>
      <td>${b.shift || '—'}</td>
      <td>
        <button class="btn-resolve" data-bid="${b.batch_id}" style="margin-right:4px" onclick="simulatePiece('${b.batch_id}')">⚡ Sim</button>
        <button class="btn-resolve" onclick="verifyBatch('${b.batch_id}')">✓ Verify</button>
      </td>
    </tr>`;
  }).join('');
}

async function simulatePiece(batchId) {
  try {
    await apiFetch(`/piece-count/batches/${batchId}/simulate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    });
    toast(`Simulated reading for ${batchId}`, 'success');
    loadPieceCount();
  } catch (e) { toast('Simulate failed: ' + e.message, 'error'); }
}

async function verifyBatch(batchId) {
  try {
    await apiFetch(`/piece-count/batches/${batchId}/verify`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}'
    });
    toast(`Batch ${batchId} verified`, 'success');
    loadPieceCount();
  } catch (e) { toast('Verify failed', 'error'); }
}

/* ──────────────────────── SLAG ──────────────────────── */
async function loadSlag() {
  try {
    const [sumRes, evRes, alertRes, plcRes] = await Promise.all([
      apiFetch('/slag/dashboard/summary'),
      apiFetch('/slag/events'),
      apiFetch('/slag/alerts/active'),
      apiFetch('/slag/plc-signals/latest')
    ]);
    const s = sumRes.data;
    $('ss-total').textContent = s.total_events;
    $('ss-normal').textContent = s.normal_events;
    $('ss-warning').textContent = s.warning_events;
    $('ss-detected').textContent = s.slag_detected_events;
    $('ss-critical').textContent = s.critical_events;
    $('ss-avg-pct').textContent = fmt(s.average_slag_percentage, 1) + '%';

    const events = evRes.data || [];
    $('slag-count-label').textContent = `${events.length} events`;
    renderSlagEvents(events);
    renderSlagAlerts(alertRes.data || []);
    renderPlcSignals(plcRes.data || []);
  } catch (e) { toast('Failed to load slag data', 'error'); }
}

function renderSlagEvents(events) {
  const tbody = $('slag-tbody');
  if (!events.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="no-data">No slag events found</td></tr>';
    return;
  }
  tbody.innerHTML = events.slice(0, 50).map(e => `<tr>
    <td class="mono">${e.event_id}</td>
    <td>${e.furnace_id || '—'}</td>
    <td>${fmt(e.slag_percentage, 1)}%</td>
    <td><span class="status-pill ${pillClass(e.status)}">${e.status || '—'}</span></td>
    <td><span class="alert-sev ${sevClass(e.severity)}">${e.severity || '—'}</span></td>
    <td class="mono" style="color:#14b8a6;font-size:11px">${e.plc_signal || '—'}</td>
  </tr>`).join('');
}

function renderSlagAlerts(alerts) {
  renderAlertsList('slag-alerts-list', alerts.map(a => ({ ...a, source: 'Slag' })));
}

function renderPlcSignals(signals) {
  const el = $('plc-list');
  if (!signals.length) {
    el.innerHTML = '<div class="no-data">No PLC signals</div>';
    return;
  }
  el.innerHTML = signals.map(s => `
    <div class="plc-row">
      <div style="width:10px;height:10px;border-radius:50%;background:${s.status === 'Sent' ? '#10b981' : '#ef4444'};flex-shrink:0"></div>
      <div class="plc-signal">${s.signal_type || s.signal_value || '—'}</div>
      <div class="plc-meta">Furnace: ${s.furnace_id || '—'} | Heat: ${s.heat_id || '—'}</div>
      <div class="plc-sent">${s.status || '—'}</div>
      <div class="alert-time">${fmtTime(s.created_at)}</div>
    </div>
  `).join('');
}

/* ──────────────────────── SIMULATE ALL ──────────────────────── */
async function simulateAll() {
  const btn = $('btn-simulate-all');
  btn.disabled = true;
  btn.textContent = 'Running…';
  try {
    await apiFetch('/conveyors/simulate/all', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    });
    toast('All conveyors simulated successfully', 'success');
    loadTab(document.querySelector('.nav-item.active')?.dataset.tab || 'dashboard');
  } catch (e) { toast('Simulation failed: ' + e.message, 'error'); }
  finally {
    btn.disabled = false;
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><polygon points="5 3 19 12 5 21 5 3"/></svg> Simulate All';
  }
}

/* ──────────────────────── CREATE BATCH FORM ──────────────────────── */
function openCreateBatch() { $('create-batch-modal').style.display = 'flex'; }
function closeCreateBatch() { $('create-batch-modal').style.display = 'none'; }

async function handleCreateBatch(e) {
  e.preventDefault();
  const payload = {
    batch_id: $('f-batch-id').value.trim(),
    product_type: $('f-product-type').value,
    expected_count: Number($('f-expected').value),
    grade: $('f-grade').value.trim() || undefined,
    shift: $('f-shift').value,
    operator_name: $('f-operator').value.trim() || undefined
  };
  try {
    await apiFetch('/piece-count/batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    toast('Batch created!', 'success');
    closeCreateBatch();
    e.target.reset();
    loadPieceCount();
  } catch (err) { toast('Failed to create batch', 'error'); }
}

/* ──────────────────────── AUTO REFRESH ──────────────────────── */
function startAutoRefresh() {
  clearInterval(refreshInterval);
  refreshInterval = setInterval(() => {
    const tab = document.querySelector('.nav-item.active')?.dataset.tab || 'dashboard';
    loadTab(tab);
    checkApiStatus();
  }, 15000);
}

/* ──────────────────────── THEME TOGGLE ──────────────────────── */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  
  const icon = $('theme-icon');
  if (icon) {
    if (theme === 'dark') {
      icon.innerHTML = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
    } else {
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
    }
  }

  if (typeof Chart !== 'undefined') {
    Chart.defaults.color = theme === 'dark' ? '#94a3b8' : '#475569';
  }

  updateChartColors(conveyorStatusChart, theme);
  updateChartColors(pieceStatusChart, theme);
  updateChartColors(slagStatusChart, theme);
  updateChartColors(trendChart, theme);
}

function updateChartColors(chart, theme) {
  if (!chart) return;
  const textColor = theme === 'dark' ? '#94a3b8' : '#475569';
  const gridColor = theme === 'dark' ? '#1e3050' : '#e2e8f0';

  if (chart.options.plugins && chart.options.plugins.legend && chart.options.plugins.legend.labels) {
    chart.options.plugins.legend.labels.color = textColor;
  }
  
  if (chart.options.scales) {
    if (chart.options.scales.x) {
      if (chart.options.scales.x.ticks) chart.options.scales.x.ticks.color = textColor;
      if (chart.options.scales.x.grid) chart.options.scales.x.grid.color = gridColor;
    }
    if (chart.options.scales.y) {
      if (chart.options.scales.y.ticks) chart.options.scales.y.ticks.color = textColor;
      if (chart.options.scales.y.grid) chart.options.scales.y.grid.color = gridColor;
    }
  }
  chart.update();
}

function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  applyTheme(savedTheme);

  $('btn-theme-toggle').addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
  });
}

/* ──────────────────────── INIT ──────────────────────── */
function init() {
  initTheme();
  startClock();
  checkApiStatus();

  // Nav clicks
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      switchTab(item.dataset.tab);
    });
  });

  // Simulate all
  $('btn-simulate-all').addEventListener('click', simulateAll);

  // Refresh btn
  $('btn-refresh').addEventListener('click', () => {
    const btn = $('btn-refresh');
    btn.classList.add('spin');
    const tab = document.querySelector('.nav-item.active')?.dataset.tab || 'dashboard';
    loadTab(tab);
    setTimeout(() => btn.classList.remove('spin'), 700);
  });

  // Conveyor simulate all btn
  $('btn-sim-all-conv').addEventListener('click', async () => {
    try {
      await apiFetch('/conveyors/simulate/all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      toast('All conveyors simulated', 'success');
      loadConveyors();
    } catch (e) { toast('Failed', 'error'); }
  });

  // Trend modal close
  $('trend-modal-close').addEventListener('click', () => {
    $('trend-modal').style.display = 'none';
    if (trendChart) { trendChart.destroy(); trendChart = null; }
  });
  $('trend-modal').addEventListener('click', e => {
    if (e.target === $('trend-modal')) {
      $('trend-modal').style.display = 'none';
      if (trendChart) { trendChart.destroy(); trendChart = null; }
    }
  });

  // Create batch modal
  $('btn-create-batch').addEventListener('click', openCreateBatch);
  $('create-batch-close').addEventListener('click', closeCreateBatch);
  $('create-batch-cancel').addEventListener('click', closeCreateBatch);
  $('create-batch-form').addEventListener('submit', handleCreateBatch);
  $('create-batch-modal').addEventListener('click', e => {
    if (e.target === $('create-batch-modal')) closeCreateBatch();
  });

  // Load initial tab
  loadDashboard();
  startAutoRefresh();
}

document.addEventListener('DOMContentLoaded', init);
