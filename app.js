'use strict';

const STORAGE_KEY = 'family_budget_pwa_v1';

const TAB_TITLES = {
  overview: '预算总览',
  expenses: '固定支出',
  income: '月度收入',
  assets: '资产与负债',
  settings: '备份与设置'
};

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function emptyState() {
  return {
    version: 1,
    period: currentMonthLabel(),
    updatedAt: null,
    expenseGroups: [],
    incomes: [],
    cash: [],
    loans: [],
    mortgageSplit: []
  };
}

function blankTemplateState() {
  return {
    version: 1,
    period: currentMonthLabel(),
    updatedAt: new Date().toISOString(),
    expenseGroups: [
      {
        id: uid('grp'),
        name: '自住房 Monthly Payment',
        collapsed: false,
        items: [
          { id: uid('exp'), name: 'Property Tax', amount: 0, note: '' },
          { id: uid('exp'), name: 'House Insurance', amount: 0, note: '' },
          { id: uid('exp'), name: 'Utility (Electricity + Gas + Water)', amount: 0, note: '' },
          { id: uid('exp'), name: 'Monthly Mortgage Payment', amount: 0, note: '' }
        ]
      },
      {
        id: uid('grp'),
        name: '投资房 Monthly Payment',
        collapsed: false,
        items: [
          { id: uid('exp'), name: 'Property Tax', amount: 0, note: '' },
          { id: uid('exp'), name: 'House Insurance', amount: 0, note: '' },
          { id: uid('exp'), name: 'Utility (Electricity + Gas + Water)', amount: 0, note: '' },
          { id: uid('exp'), name: 'Monthly Mortgage Payment', amount: 0, note: '' }
        ]
      },
      {
        id: uid('grp'),
        name: 'Monthly Fixed Payment',
        collapsed: false,
        items: [
          { id: uid('exp'), name: 'Investment Loan', amount: 0, note: '' },
          { id: uid('exp'), name: 'Auto Insurance', amount: 0, note: '' },
          { id: uid('exp'), name: 'Subscriptions & Bills', amount: 0, note: '' },
          { id: uid('exp'), name: 'Education Budget', amount: 0, note: '' },
          { id: uid('exp'), name: 'House Cleaning', amount: 0, note: '' }
        ]
      }
    ],
    incomes: [
      { id: uid('inc'), name: 'Monthly Net Pay 1', amount: 0, note: '' },
      { id: uid('inc'), name: 'Monthly Net Pay 2', amount: 0, note: '' },
      { id: uid('inc'), name: 'Rental Income', amount: 0, note: '' }
    ],
    cash: [
      { id: uid('csh'), name: 'Checking Account', amount: 0, note: '' },
      { id: uid('csh'), name: 'Saving Account', amount: 0, note: '' }
    ],
    loans: [
      { id: uid('lon'), name: 'Primary Mortgage', amount: 0, note: '' },
      { id: uid('lon'), name: 'Investment Mortgage', amount: 0, note: '' },
      { id: uid('lon'), name: 'DUKA Loan', amount: 0, note: '' }
    ],
    mortgageSplit: [
      { id: uid('spl'), name: 'Member A', amount: 0, note: '' },
      { id: uid('spl'), name: 'Member B', amount: 0, note: '' }
    ]
  };
}

function currentMonthLabel() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatMoney(num) {
  const n = Number(num) || 0;
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  return `${sign}$${abs.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function parseMoney(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const cleaned = String(raw || '').replace(/[,$\s￥¥]/g, '');
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? Math.round(val * 100) / 100 : 0;
}

function sumList(list) {
  return (list || []).reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const normItems = (arr, prefix) =>
    Array.isArray(arr)
      ? arr.map((x) => ({
          id: x.id || uid(prefix),
          name: String(x.name || '未命名'),
          amount: Math.round((Number(x.amount) || 0) * 100) / 100,
          note: String(x.note || '')
        }))
      : [];

  base.period = String(raw.period || currentMonthLabel());
  base.updatedAt = raw.updatedAt || null;
  base.expenseGroups = Array.isArray(raw.expenseGroups)
    ? raw.expenseGroups.map((g) => ({
        id: g.id || uid('grp'),
        name: String(g.name || '未命名分类'),
        collapsed: Boolean(g.collapsed),
        items: normItems(g.items, 'exp')
      }))
    : [];
  base.incomes = normItems(raw.incomes, 'inc');
  base.cash = normItems(raw.cash, 'csh');
  base.loans = normItems(raw.loans, 'lon');
  base.mortgageSplit = normItems(raw.mortgageSplit, 'spl');
  return base;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return emptyState();
  }
}

function saveState(silent = false) {
  state.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (!silent) showToast('已保存到本机');
}

let state = loadState();
let modalContext = null;
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2000);
}

function isCompletelyEmpty() {
  return (
    state.expenseGroups.length === 0 &&
    state.incomes.length === 0 &&
    state.cash.length === 0 &&
    state.loans.length === 0
  );
}

function computeTotals() {
  const groupTotals = state.expenseGroups.map((g) => ({
    id: g.id,
    name: g.name,
    total: sumList(g.items)
  }));
  const totalExpense = groupTotals.reduce((a, g) => a + g.total, 0);
  const totalIncome = sumList(state.incomes);
  const remaining = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (remaining / totalIncome) * 100 : 0;
  const totalCash = sumList(state.cash);
  const totalDebt = sumList(state.loans);
  const totalSplit = sumList(state.mortgageSplit);
  const cashMonths = totalExpense > 0 ? totalCash / totalExpense : 0;

  return {
    groupTotals,
    totalExpense,
    totalIncome,
    remaining,
    savingsRate,
    totalCash,
    totalDebt,
    totalSplit,
    cashMonths
  };
}

function renderAll() {
  const t = computeTotals();

  document.getElementById('periodLabel').textContent = state.period;
  document.getElementById('settingsPeriodHint').textContent = state.period;

  // Empty Banner
  document.getElementById('emptyBanner').classList.toggle('hidden', !isCompletelyEmpty());

  // Overview Hero
  document.getElementById('heroRemaining').textContent = formatMoney(t.remaining);
  document.getElementById('heroIncome').textContent = formatMoney(t.totalIncome);
  document.getElementById('heroExpense').textContent = formatMoney(t.totalExpense);

  const pill = document.getElementById('savingsRatePill');
  pill.textContent = `结余率 ${t.savingsRate.toFixed(1)}%`;
  pill.classList.toggle('negative', t.remaining < 0);

  // Overview Bars
  const barsEl = document.getElementById('overviewExpenseBars');
  if (t.groupTotals.length === 0) {
    barsEl.innerHTML = '<div class="empty-row">暂无支出分类，可点击右上角「去编辑」或导入 JSON。</div>';
  } else {
    barsEl.innerHTML = t.groupTotals
      .map((g) => {
        const pct = t.totalExpense > 0 ? (g.total / t.totalExpense) * 100 : 0;
        return `
          <div class="bar-row">
            <div class="bar-top">
              <span>${escapeHtml(g.name)}</span>
              <strong>${formatMoney(g.total)}<span class="bar-pct">${pct.toFixed(0)}%</span></strong>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${Math.min(100, Math.max(0, pct)).toFixed(1)}%"></div>
            </div>
          </div>`;
      })
      .join('');
  }

  // Overview KPIs
  document.getElementById('overviewCash').textContent = formatMoney(t.totalCash);
  document.getElementById('overviewCashMonths').textContent = `可覆盖 ${t.cashMonths.toFixed(1)} 个月固定支出`;
  document.getElementById('overviewDebt').textContent = formatMoney(t.totalDebt);
  document.getElementById('overviewDebtCount').textContent = `${state.loans.length} 笔贷款`;

  // Overview Mortgage Split
  const splitCard = document.getElementById('overviewSplitCard');
  if (state.mortgageSplit.length === 0) {
    splitCard.innerHTML = '<div class="empty-row">暂未设置房贷月供分摊</div>';
  } else {
    splitCard.innerHTML = state.mortgageSplit
      .map(
        (s) => `
        <div class="item-row" style="cursor:default">
          <div class="item-info">
            <span class="item-name">${escapeHtml(s.name)}</span>
            ${s.note ? `<span class="item-note">${escapeHtml(s.note)}</span>` : ''}
          </div>
          <span class="item-amount">${formatMoney(s.amount)}</span>
        </div>`
      )
      .join('');
  }

  // Expenses Tab
  document.getElementById('expenseTotalTop').textContent = formatMoney(t.totalExpense);
  const groupsEl = document.getElementById('expenseGroupsContainer');
  if (state.expenseGroups.length === 0) {
    groupsEl.innerHTML = '<div class="card"><div class="empty-row">暂无支出分类，点击下方按钮新增或到「备份」导入 JSON。</div></div>';
  } else {
    groupsEl.innerHTML = state.expenseGroups
      .map((g) => {
        const gTotal = sumList(g.items);
        const rowsHtml = g.items.length
          ? g.items
              .map(
                (item) => `
                <button class="item-row" type="button" data-action="edit-expense" data-group-id="${escapeHtml(g.id)}" data-item-id="${escapeHtml(item.id)}">
                  <div class="item-info">
                    <span class="item-name">${escapeHtml(item.name)}</span>
                    ${item.note ? `<span class="item-note">${escapeHtml(item.note)}</span>` : ''}
                  </div>
                  <span class="item-amount">${formatMoney(item.amount)}</span>
                </button>`
              )
              .join('')
          : '<div class="empty-row">此分类暂无项目</div>';

        return `
          <div class="card group-card">
            <button class="group-toggle ${g.collapsed ? 'collapsed' : ''}" type="button" data-action="toggle-group" data-group-id="${escapeHtml(g.id)}">
              <div class="group-title-wrap">
                <div class="group-title-row">
                  <span class="chevron">▼</span>
                  <span class="group-title">${escapeHtml(g.name)}</span>
                </div>
              </div>
              <div class="group-right">
                <strong class="card-total">${formatMoney(gTotal)}</strong>
              </div>
            </button>
            <div class="${g.collapsed ? 'hidden' : ''}">
              <div class="list-rows">${rowsHtml}</div>
              <div class="group-footer">
                <button class="row-add-btn" type="button" data-action="add-expense" data-group-id="${escapeHtml(g.id)}">+ 添加项目</button>
                <button class="row-add-btn row-del-group" type="button" data-action="delete-group" data-group-id="${escapeHtml(g.id)}">删分类</button>
              </div>
            </div>
          </div>`;
      })
      .join('');
  }

  // Income Tab
  document.getElementById('incomeTotalTop').textContent = formatMoney(t.totalIncome);
  document.getElementById('incomeCountBadge').textContent = `${state.incomes.length} 项`;
  renderSimpleList('incomeList', state.incomes, 'income', true);

  // Assets Tab
  document.getElementById('cashTotalBadge').textContent = formatMoney(t.totalCash);
  renderSimpleList('cashList', state.cash, 'cash', false);

  document.getElementById('debtTotalBadge').textContent = formatMoney(t.totalDebt);
  renderSimpleList('debtList', state.loans, 'loans', false);

  document.getElementById('splitTotalBadge').textContent = formatMoney(t.totalSplit);
  renderSimpleList('splitList', state.mortgageSplit, 'mortgageSplit', false);

  // Settings last saved
  const savedEl = document.getElementById('lastSavedText');
  if (state.updatedAt) {
    const dt = new Date(state.updatedAt);
    savedEl.textContent = `上次保存：${dt.toLocaleString('zh-CN', { hour12: false })}`;
  } else {
    savedEl.textContent = '上次保存：尚未保存';
  }
}

function renderSimpleList(containerId, items, listKey, isIncome) {
  const el = document.getElementById(containerId);
  if (!items || items.length === 0) {
    el.innerHTML = '<div class="empty-row">暂无记录，点击下方按钮添加</div>';
    return;
  }
  el.innerHTML = items
    .map(
      (item) => `
      <button class="item-row" type="button" data-action="edit-simple" data-list="${listKey}" data-item-id="${escapeHtml(item.id)}">
        <div class="item-info">
          <span class="item-name">${escapeHtml(item.name)}</span>
          ${item.note ? `<span class="item-note">${escapeHtml(item.note)}</span>` : ''}
        </div>
        <span class="item-amount ${isIncome ? 'income' : ''}">${formatMoney(item.amount)}</span>
      </button>`
    )
    .join('');
}

// Tab switching
function switchTab(tabName) {
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tabName}`);
  });
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.getElementById('pageTitle').textContent = TAB_TITLES[tabName] || '家庭预算';
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// Modal helpers
function openModal(ctx) {
  modalContext = ctx;
  const backdrop = document.getElementById('modalBackdrop');
  const titleEl = document.getElementById('modalTitle');
  const nameWrap = document.getElementById('fieldNameWrap');
  const amountWrap = document.getElementById('fieldAmountWrap');
  const noteWrap = document.getElementById('fieldNoteWrap');
  const inputName = document.getElementById('inputName');
  const inputAmount = document.getElementById('inputAmount');
  const inputNote = document.getElementById('inputNote');
  const delBtn = document.getElementById('btnDeleteItem');

  titleEl.textContent = ctx.title;
  nameWrap.classList.toggle('hidden', Boolean(ctx.hideName));
  amountWrap.classList.toggle('hidden', Boolean(ctx.hideAmount));
  noteWrap.classList.toggle('hidden', Boolean(ctx.hideNote));

  inputName.required = !ctx.hideName;
  inputAmount.required = !ctx.hideAmount;

  inputName.value = ctx.name || '';
  inputAmount.value = ctx.amount !== undefined && ctx.amount !== null ? String(ctx.amount) : '';
  inputNote.value = ctx.note || '';

  delBtn.classList.toggle('hidden', !ctx.canDelete);
  backdrop.classList.remove('hidden');

  setTimeout(() => {
    if (!ctx.hideAmount && ctx.focusAmount) {
      inputAmount.focus();
      inputAmount.select();
    } else if (!ctx.hideName) {
      inputName.focus();
    }
  }, 60);
}

function closeModal() {
  modalContext = null;
  document.getElementById('modalBackdrop').classList.add('hidden');
}

function handleModalSubmit(e) {
  e.preventDefault();
  if (!modalContext) return;

  const name = document.getElementById('inputName').value.trim();
  const amount = parseMoney(document.getElementById('inputAmount').value);
  const note = document.getElementById('inputNote').value.trim();

  if (modalContext.mode === 'period') {
    if (!name) return;
    state.period = name;
  } else if (modalContext.mode === 'add-group') {
    if (!name) return;
    state.expenseGroups.push({ id: uid('grp'), name, collapsed: false, items: [] });
  } else if (modalContext.mode === 'add-expense') {
    const grp = state.expenseGroups.find((g) => g.id === modalContext.groupId);
    if (!grp || !name) return;
    grp.items.push({ id: uid('exp'), name, amount, note });
  } else if (modalContext.mode === 'edit-expense') {
    const grp = state.expenseGroups.find((g) => g.id === modalContext.groupId);
    const item = grp && grp.items.find((i) => i.id === modalContext.itemId);
    if (!item || !name) return;
    item.name = name;
    item.amount = amount;
    item.note = note;
  } else if (modalContext.mode === 'add-simple') {
    const list = getSimpleArray(modalContext.listKey);
    if (!list || !name) return;
    list.push({ id: uid('itm'), name, amount, note });
  } else if (modalContext.mode === 'edit-simple') {
    const list = getSimpleArray(modalContext.listKey);
    const item = list && list.find((i) => i.id === modalContext.itemId);
    if (!item || !name) return;
    item.name = name;
    item.amount = amount;
    item.note = note;
  }

  saveState();
  renderAll();
  closeModal();
}

function handleModalDelete() {
  if (!modalContext) return;
  if (modalContext.mode === 'edit-expense') {
    const grp = state.expenseGroups.find((g) => g.id === modalContext.groupId);
    if (grp) grp.items = grp.items.filter((i) => i.id !== modalContext.itemId);
  } else if (modalContext.mode === 'edit-simple') {
    const listKey = modalContext.listKey;
    if (listKey === 'income') state.incomes = state.incomes.filter((i) => i.id !== modalContext.itemId);
    else if (listKey === 'cash') state.cash = state.cash.filter((i) => i.id !== modalContext.itemId);
    else if (listKey === 'loans') state.loans = state.loans.filter((i) => i.id !== modalContext.itemId);
    else if (listKey === 'mortgageSplit') state.mortgageSplit = state.mortgageSplit.filter((i) => i.id !== modalContext.itemId);
  }
  saveState();
  renderAll();
  closeModal();
}

function getSimpleArray(listKey) {
  if (listKey === 'income') return state.incomes;
  if (listKey === 'cash') return state.cash;
  if (listKey === 'loans') return state.loans;
  if (listKey === 'mortgageSplit') return state.mortgageSplit;
  return null;
}

// Export / Import
function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportJson() {
  const safePeriod = state.period.replace(/[^\w-]/g, '_');
  downloadFile(
    `family_budget_${safePeriod}.json`,
    JSON.stringify(state, null, 2),
    'application/json'
  );
  showToast('已导出 JSON 备份');
}

function exportCsv() {
  const rows = [['Category', 'Item', 'Amount_CAD', 'Note']];
  state.expenseGroups.forEach((g) => {
    g.items.forEach((i) => rows.push([g.name, i.name, i.amount.toFixed(2), i.note || '']));
  });
  state.incomes.forEach((i) => rows.push(['Income', i.name, i.amount.toFixed(2), i.note || '']));
  state.cash.forEach((i) => rows.push(['Cash', i.name, i.amount.toFixed(2), i.note || '']));
  state.loans.forEach((i) => rows.push(['Mortgage_Loan', i.name, i.amount.toFixed(2), i.note || '']));
  state.mortgageSplit.forEach((i) => rows.push(['Mortgage_Split', i.name, i.amount.toFixed(2), i.note || '']));

  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const safePeriod = state.period.replace(/[^\w-]/g, '_');
  downloadFile(`family_budget_${safePeriod}.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
  showToast('已导出 CSV 表格');
}

function triggerImportJson() {
  const input = document.getElementById('jsonFileInput');
  input.value = '';
  input.click();
}

function handleJsonFileSelected(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
      state = normalizeState(parsed);
      saveState(true);
      renderAll();
      showToast('导入成功，已保存到本机');
      switchTab('overview');
    } catch {
      alert('导入失败：JSON 文件格式不正确。');
    }
  };
  reader.readAsText(file, 'utf-8');
}

// Events
function bindEvents() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.goto));
  });

  document.getElementById('btnEditPeriod').addEventListener('click', () => {
    openModal({
      mode: 'period',
      title: '修改月份标签',
      name: state.period,
      hideAmount: true,
      hideNote: true
    });
  });

  document.getElementById('btnSettingsPeriod').addEventListener('click', () => {
    openModal({
      mode: 'period',
      title: '修改月份标签',
      name: state.period,
      hideAmount: true,
      hideNote: true
    });
  });

  document.getElementById('btnQuickImport').addEventListener('click', triggerImportJson);
  document.getElementById('btnImportJson').addEventListener('click', triggerImportJson);
  document.getElementById('jsonFileInput').addEventListener('change', handleJsonFileSelected);
  document.getElementById('btnExportJson').addEventListener('click', exportJson);
  document.getElementById('btnExportCsv').addEventListener('click', exportCsv);

  document.getElementById('btnLoadDemo').addEventListener('click', () => {
    state = blankTemplateState();
    saveState(true);
    renderAll();
    showToast('已加载空白模板');
  });

  document.getElementById('btnSettingsDemo').addEventListener('click', () => {
    if (!confirm('确定重置为空白模板？当前本地数据会被覆盖（建议先导出 JSON 备份）。')) return;
    state = blankTemplateState();
    saveState(true);
    renderAll();
    showToast('已重置为空白模板');
  });

  document.getElementById('btnClearAll').addEventListener('click', () => {
    if (!confirm('确定清空本机所有预算数据？此操作无法撤销。')) return;
    state = emptyState();
    localStorage.removeItem(STORAGE_KEY);
    renderAll();
    showToast('已清空本机数据');
  });

  document.getElementById('btnAddGroup').addEventListener('click', () => {
    openModal({
      mode: 'add-group',
      title: '新增支出分类',
      hideAmount: true,
      hideNote: true
    });
  });

  document.getElementById('btnAddIncome').addEventListener('click', () => {
    openModal({ mode: 'add-simple', listKey: 'income', title: '添加收入项' });
  });
  document.getElementById('btnAddCash').addEventListener('click', () => {
    openModal({ mode: 'add-simple', listKey: 'cash', title: '添加现金账户' });
  });
  document.getElementById('btnAddDebt').addEventListener('click', () => {
    openModal({ mode: 'add-simple', listKey: 'loans', title: '添加贷款余额' });
  });
  document.getElementById('btnAddSplit').addEventListener('click', () => {
    openModal({ mode: 'add-simple', listKey: 'mortgageSplit', title: '添加房贷分摊' });
  });

  // Delegated clicks
  document.getElementById('expenseGroupsContainer').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const groupId = btn.dataset.groupId;
    const grp = state.expenseGroups.find((g) => g.id === groupId);
    if (!grp) return;

    if (action === 'toggle-group') {
      grp.collapsed = !grp.collapsed;
      saveState(true);
      renderAll();
    } else if (action === 'add-expense') {
      openModal({ mode: 'add-expense', groupId, title: `添加到 ${grp.name}` });
    } else if (action === 'edit-expense') {
      const item = grp.items.find((i) => i.id === btn.dataset.itemId);
      if (!item) return;
      openModal({
        mode: 'edit-expense',
        groupId,
        itemId: item.id,
        title: '编辑支出',
        name: item.name,
        amount: item.amount.toFixed(2),
        note: item.note,
        canDelete: true,
        focusAmount: true
      });
    } else if (action === 'delete-group') {
      if (!confirm(`确定删除分类「${grp.name}」及其所有项目？`)) return;
      state.expenseGroups = state.expenseGroups.filter((g) => g.id !== groupId);
      saveState();
      renderAll();
    }
  });

  ['incomeList', 'cashList', 'debtList', 'splitList'].forEach((id) => {
    document.getElementById(id).addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action="edit-simple"]');
      if (!btn) return;
      const listKey = btn.dataset.list;
      const list = getSimpleArray(listKey);
      const item = list && list.find((i) => i.id === btn.dataset.itemId);
      if (!item) return;
      openModal({
        mode: 'edit-simple',
        listKey,
        itemId: item.id,
        title: '编辑项目',
        name: item.name,
        amount: item.amount.toFixed(2),
        note: item.note,
        canDelete: true,
        focusAmount: true
      });
    });
  });

  document.getElementById('btnCloseModal').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.getElementById('modalForm').addEventListener('submit', handleModalSubmit);
  document.getElementById('btnDeleteItem').addEventListener('click', handleModalDelete);
}

// Service Worker for offline usage on iOS
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

bindEvents();
renderAll();
