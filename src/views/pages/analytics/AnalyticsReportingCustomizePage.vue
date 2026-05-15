<script setup>
import { computed, ref, watch } from "vue";
import { useSafeMindApp } from "../../../composables/useSafeMindApp.js";

const sm = useSafeMindApp();

/** 旧版单模板键（迁移后删除） */
const LEGACY_TEMPLATE_KEY = "safety-analytics-reporting-customize-v1";
const TEMPLATES_LIST_KEY = "safety-analytics-reporting-templates-v2";

function generateTemplateId() {
  return `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function migrateLegacyTemplatesIfNeeded() {
  try {
    if (localStorage.getItem(TEMPLATES_LIST_KEY)) {
      if (localStorage.getItem(LEGACY_TEMPLATE_KEY)) localStorage.removeItem(LEGACY_TEMPLATE_KEY);
      return;
    }
    const legacyRaw = localStorage.getItem(LEGACY_TEMPLATE_KEY);
    if (!legacyRaw) return;
    const payload = JSON.parse(legacyRaw);
    if (!payload || typeof payload !== "object") return;
    const now = new Date().toISOString();
    const list = [
      {
        id: generateTemplateId(),
        name: "历史模板（迁移）",
        createdAt: now,
        updatedAt: now,
        payload,
      },
    ];
    localStorage.setItem(TEMPLATES_LIST_KEY, JSON.stringify(list));
    localStorage.removeItem(LEGACY_TEMPLATE_KEY);
  } catch {
    /* ignore */
  }
}

function readTemplatesRaw() {
  migrateLegacyTemplatesIfNeeded();
  try {
    const raw = localStorage.getItem(TEMPLATES_LIST_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeTemplatesList(list) {
  localStorage.setItem(TEMPLATES_LIST_KEY, JSON.stringify(list));
}

/** ---------- 查询条件 ---------- */
const timeScope = ref("month");
const timeScopeOptions = [
  { value: "month", label: "月度" },
  { value: "quarter", label: "季度" },
  { value: "year", label: "年度" },
];

const areaScope = ref("enterprise");
const areaScopeOptions = [
  { value: "enterprise", label: "全企业" },
  { value: "workshop", label: "特定车间" },
  { value: "zone", label: "特定区域" },
];
const areaDetailWorkshop = ref("熔炼车间");
const areaDetailZone = ref("危化品仓储区");

const deviceScope = ref("all");
const deviceScopeOptions = [
  { value: "all", label: "全部设备" },
  { value: "compressor", label: "压缩机类" },
  { value: "fan", label: "风机类" },
  { value: "pump", label: "泵类" },
  { value: "boiler", label: "锅炉类" },
];

/** ---------- 报表类型（可多选） ---------- */
const reportCatalog = [
  { id: "monthly_safety", label: "月度安全生产形势分析报告" },
  { id: "quarterly_equipment", label: "季度设备故障统计报表" },
  { id: "annual_accident", label: "年度安全事故总结报告" },
  { id: "personnel_training", label: "人员安全培训统计报表" },
  { id: "equipment_maintenance", label: "设备运维分析报告" },
];
const selectedReportIds = ref(["monthly_safety"]);

/** ---------- 自定义显示内容 ---------- */
const showStatistics = ref(true);
const showChart = ref(true);
const showAnomaly = ref(false);
const showSuggestion = ref(false);

/** ---------- 生成与预览 ---------- */
const previewGenerated = ref(false);
const activeReportId = ref("monthly_safety");
const generatedBundle = ref(null);

const tableFilter = ref("");
const columnOrder = ref(["category", "qty", "mom", "status"]);

const detailModalOpen = ref(false);
const detailRow = ref(null);

const periodLabel = computed(() => {
  const d = new Date();
  if (timeScope.value === "month") {
    return `${d.getFullYear()}年${d.getMonth() + 1}月`;
  }
  if (timeScope.value === "quarter") {
    const q = Math.floor(d.getMonth() / 3) + 1;
    return `${d.getFullYear()}年第${q}季度`;
  }
  return `${d.getFullYear()}年度`;
});

const areaDisplayLabel = computed(() => {
  if (areaScope.value === "enterprise") return "全企业";
  if (areaScope.value === "workshop") return `车间：${areaDetailWorkshop.value || "—"}`;
  return `区域：${areaDetailZone.value || "—"}`;
});

const deviceDisplayLabel = computed(() => {
  const m = Object.fromEntries(deviceScopeOptions.map((o) => [o.value, o.label]));
  return m[deviceScope.value] || "全部设备";
});

function buildPreviewBody(reportId) {
  const scope = areaDisplayLabel.value;
  const dev = deviceDisplayLabel.value;
  const period = periodLabel.value;

  const rowsMonthly = [
    { category: "安全隐患", qty: 28, mom: -12.5, status: "下降", trend: "down", detail: "隐患闭环 26 条，在办 2 条；现场抽查 4 次。" },
    { category: "设备故障", qty: 16, mom: -18.8, status: "下降", trend: "down", detail: "以泵体密封与电气连接类为主，已纳入预防性维护。" },
    { category: "培训人次", qty: 186, mom: 8.7, status: "上升", trend: "up", detail: "含岗前/复训/专项，其中专项占比 32%。" },
  ];

  const byReport = {
    monthly_safety: {
      title: `${period} 安全生产形势分析报告`,
      overviewLines: [
        `统计口径：${scope}；时间范围按「${timeScopeOptions.find((x) => x.value === timeScope.value)?.label}」聚合；设备范围：${dev}。`,
        `监测设备 246 台套，在线率 98.2%；数据采集完整性 ${showStatistics.value ? "纳入统计章节" : "未勾选统计则不展开明细"}。`,
      ],
      statRows: rowsMonthly,
      conclusion:
        "总体来看，本期安全生产形势平稳可控：隐患与故障类指标环比回落，培训覆盖面持续提升。建议继续关注高风险单元巡检频次与异常闭环时效，保持当前改进节奏。",
    },
    quarterly_equipment: {
      title: `${period} 设备故障统计报表（季度）`,
      overviewLines: [
        `范围：${scope}；设备：${dev}。按季度汇总故障单、停机时长与备件消耗。`,
        "本季度平均修复时长较上季缩短 6.2%，重复故障率下降。",
      ],
      statRows: [
        { category: "机械类故障", qty: 42, mom: -5.2, status: "下降", trend: "down", detail: "轴承/密封类占 58%。" },
        { category: "电气类故障", qty: 27, mom: 2.1, status: "略升", trend: "up", detail: "柜体温升与端子松动需关注。" },
        { category: "仪控/通讯", qty: 11, mom: -8.0, status: "下降", trend: "down", detail: "固件升级后误报率降低。" },
      ],
      conclusion: "建议对机械类故障实施预测性维护试点，并完善备件安全库存策略。",
    },
    annual_accident: {
      title: `${new Date().getFullYear()}年度 安全事故总结报告`,
      overviewLines: [`统计范围：${scope}。按事件等级、致因类型、责任部门展开。`],
      statRows: [
        { category: "一般事件", qty: 5, mom: -16.7, status: "下降", trend: "down", detail: "均已闭环并复盘。" },
        { category: "险性事件", qty: 1, mom: 0, status: "持平", trend: "flat", detail: "已升级管控措施。" },
        { category: "应急演练", qty: 12, mom: 9.1, status: "上升", trend: "up", detail: "分厂/车间联合演练增加。" },
      ],
      conclusion: "继续推进致因类培训与现场行为观察，压降重复性违章。",
    },
    personnel_training: {
      title: `${period} 人员安全培训统计报表`,
      overviewLines: [`组织范围：${scope}；按培训类型、岗位、完成率统计。`],
      statRows: [
        { category: "计划完成率", qty: 96, mom: 1.2, status: "上升", trend: "up", detail: "延迟项主要为外协排期。" },
        { category: "考核通过率", qty: 92, mom: -0.5, status: "略降", trend: "down", detail: "新题型难度上调。" },
        { category: "证书到期换证", qty: 38, mom: 4.0, status: "上升", trend: "up", detail: "已建立到期前 30 天提醒。" },
      ],
      conclusion: "建议对低分岗位开展小班强化与现场跟班评估。",
    },
    equipment_maintenance: {
      title: `${period} 设备运维分析报告`,
      overviewLines: [`对象：${dev}；覆盖 ${scope}。`],
      statRows: [
        { category: "计划工单", qty: 210, mom: 3.4, status: "上升", trend: "up", detail: "含定检/润滑/标定。" },
        { category: "非计划停机", qty: 9, mom: -10.0, status: "下降", trend: "down", detail: "以预防性维护效果为主因。" },
        { category: "备件消耗额(万)", qty: 42, mom: 1.1, status: "略升", trend: "up", detail: "高价值密封件采购增加。" },
      ],
      conclusion: "建议将高重复故障设备纳入状态监测与备件战略库存。",
    },
  };

  return byReport[reportId] || byReport.monthly_safety;
}

function runGenerate() {
  if (selectedReportIds.value.length === 0) {
    sm.showMessage("请至少勾选一种报表/报告类型", "error");
    return;
  }
  const bundle = {};
  for (const id of selectedReportIds.value) {
    bundle[id] = buildPreviewBody(id);
  }
  generatedBundle.value = bundle;
  activeReportId.value = selectedReportIds.value[0];
  previewGenerated.value = true;
  sm.showMessage("已根据条件生成报表/报告预览", "success");
}

const currentPreview = computed(() => {
  if (!generatedBundle.value || !activeReportId.value) return null;
  return generatedBundle.value[activeReportId.value] || null;
});

const filteredStatRows = computed(() => {
  if (!currentPreview.value?.statRows) return [];
  const q = tableFilter.value.trim();
  if (!q) return currentPreview.value.statRows;
  return currentPreview.value.statRows.filter((r) => r.category.includes(q));
});

const colDefs = {
  category: { key: "category", label: "类别" },
  qty: { key: "qty", label: "数量" },
  mom: { key: "mom", label: "环比" },
  status: { key: "status", label: "状态" },
};

const orderedColumns = computed(() => columnOrder.value.map((k) => colDefs[k]).filter(Boolean));

function moveColumn(index, dir) {
  const arr = [...columnOrder.value];
  const j = index + dir;
  if (j < 0 || j >= arr.length) return;
  [arr[index], arr[j]] = [arr[j], arr[index]];
  columnOrder.value = arr;
}

function openRowDetail(row) {
  detailRow.value = row;
  detailModalOpen.value = true;
}

function collectPayload() {
  return {
    timeScope: timeScope.value,
    areaScope: areaScope.value,
    areaDetailWorkshop: areaDetailWorkshop.value,
    areaDetailZone: areaDetailZone.value,
    deviceScope: deviceScope.value,
    selectedReportIds: [...selectedReportIds.value],
    showStatistics: showStatistics.value,
    showChart: showChart.value,
    showAnomaly: showAnomaly.value,
    showSuggestion: showSuggestion.value,
    columnOrder: [...columnOrder.value],
  };
}

function applyPayload(p) {
  if (!p || typeof p !== "object") return;
  timeScope.value = p.timeScope ?? "month";
  areaScope.value = p.areaScope ?? "enterprise";
  areaDetailWorkshop.value = p.areaDetailWorkshop ?? "熔炼车间";
  areaDetailZone.value = p.areaDetailZone ?? "危化品仓储区";
  deviceScope.value = p.deviceScope ?? "all";
  selectedReportIds.value = Array.isArray(p.selectedReportIds) ? [...p.selectedReportIds] : ["monthly_safety"];
  showStatistics.value = p.showStatistics !== false;
  showChart.value = p.showChart !== false;
  showAnomaly.value = !!p.showAnomaly;
  showSuggestion.value = !!p.showSuggestion;
  if (Array.isArray(p.columnOrder) && p.columnOrder.length) columnOrder.value = [...p.columnOrder];
}

/** ---------- 模板：保存 / 管理 ---------- */
const saveTemplateModalOpen = ref(false);
const newTemplateName = ref("");
const editingTemplateId = ref(null);

const templateMgrOpen = ref(false);
const templatesList = ref([]);
const editNameModalOpen = ref(false);
const editingNameTemplateId = ref(null);
const editNameInput = ref("");

function defaultTemplateName() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `报表模板_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function refreshTemplatesList() {
  templatesList.value = readTemplatesRaw();
}

function formatTplTime(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleString("zh-CN", { hour12: false });
  } catch {
    return String(iso);
  }
}

function openSaveTemplateModal() {
  if (editingTemplateId.value) {
    const row = readTemplatesRaw().find((x) => x.id === editingTemplateId.value);
    newTemplateName.value = row?.name ?? defaultTemplateName();
  } else {
    newTemplateName.value = defaultTemplateName();
  }
  saveTemplateModalOpen.value = true;
}

function confirmSaveTemplate() {
  const name = (newTemplateName.value || "").trim() || defaultTemplateName();
  const payload = collectPayload();
  try {
    let list = readTemplatesRaw();
    const now = new Date().toISOString();

    if (editingTemplateId.value) {
      const idx = list.findIndex((x) => x.id === editingTemplateId.value);
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          name,
          updatedAt: now,
          payload,
        };
      } else {
        sm.showMessage("未找到要更新的模板", "error");
        return;
      }
      editingTemplateId.value = null;
    } else {
      list.push({
        id: generateTemplateId(),
        name,
        createdAt: now,
        updatedAt: now,
        payload,
      });
    }

    writeTemplatesList(list);
    refreshTemplatesList();
    saveTemplateModalOpen.value = false;
    sm.showMessage("模板已保存（本地存储）", "success");
  } catch {
    sm.showMessage("保存失败，请检查浏览器存储权限", "error");
  }
}

function openTemplateManager() {
  refreshTemplatesList();
  templateMgrOpen.value = true;
}

function applyTemplateRecord(row) {
  applyPayload(row.payload);
  templateMgrOpen.value = false;
  sm.showMessage(`已应用模板「${row.name}」`, "success");
}

function editTemplateRecord(row) {
  applyPayload(row.payload);
  editingTemplateId.value = row.id;
  templateMgrOpen.value = false;
  sm.showMessage(`已载入模板「${row.name}」，修改左侧条件后点击「保存模板」覆盖保存`, "success");
}

function deleteTemplateRecord(row) {
  if (!confirm(`确定删除模板「${row.name}」？`)) return;
  try {
    let list = readTemplatesRaw().filter((x) => x.id !== row.id);
    writeTemplatesList(list);
    if (editingTemplateId.value === row.id) editingTemplateId.value = null;
    refreshTemplatesList();
    sm.showMessage("已删除模板", "success");
  } catch {
    sm.showMessage("删除失败", "error");
  }
}

function openRenameModal(row) {
  editingNameTemplateId.value = row.id;
  editNameInput.value = row.name;
  editNameModalOpen.value = true;
}

function confirmRenameTemplate() {
  const name = (editNameInput.value || "").trim();
  if (!name) {
    sm.showMessage("请输入模板名称", "error");
    return;
  }
  try {
    let list = readTemplatesRaw();
    const idx = list.findIndex((x) => x.id === editingNameTemplateId.value);
    if (idx < 0) return;
    list[idx] = {
      ...list[idx],
      name,
      updatedAt: new Date().toISOString(),
    };
    writeTemplatesList(list);
    refreshTemplatesList();
    editNameModalOpen.value = false;
    sm.showMessage("模板名称已更新", "success");
  } catch {
    sm.showMessage("更新失败", "error");
  }
}

migrateLegacyTemplatesIfNeeded();
refreshTemplatesList();

async function exportExcel() {
  if (!previewGenerated.value || !generatedBundle.value) {
    sm.showMessage("请先生成报表/报告", "error");
    return;
  }
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const ids = selectedReportIds.value.filter((id) => generatedBundle.value[id]);
  for (const id of ids) {
    const body = generatedBundle.value[id];
    const sheetName = reportCatalog.find((r) => r.id === id)?.label?.slice(0, 20) || id;
    const lines = [
      [body.title],
      [],
      ["一、统计概况"],
      ...body.overviewLines.map((t) => [t]),
      [],
      ["二、数据明细"],
      ["类别", "数量", "环比(%)", "状态"],
      ...body.statRows.map((r) => [r.category, r.qty, r.mom, r.status]),
      [],
      ["三、分析结论"],
      [body.conclusion],
    ];
    const ws = XLSX.utils.aoa_to_sheet(lines);
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  }
  const fname = `统计报表与分析报告_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fname);
  sm.showMessage(`已导出 ${fname}`, "success");
}

function exportPdf() {
  if (!previewGenerated.value || !currentPreview.value) {
    sm.showMessage("请先生成报表/报告", "error");
    return;
  }
  const w = window.open("", "_blank");
  if (!w) {
    sm.showMessage("请允许弹出窗口以导出 PDF", "error");
    return;
  }
  const body = currentPreview.value;
  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(body.title)}</title>
  <style>
    body{font-family:Segoe UI,PingFang SC,Microsoft YaHei,sans-serif;padding:24px;font-size:13px;color:#1e293b;}
    h1{font-size:18px;} h2{font-size:15px;margin-top:18px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;}
    table{border-collapse:collapse;width:100%;margin:10px 0;} th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;} th{background:#f1f5f9;}
    .muted{color:#64748b;font-size:12px;}
  </style></head><body>`;
  html += `<h1>${esc(body.title)}</h1><h2>一、统计概况</h2>`;
  body.overviewLines.forEach((t) => {
    html += `<p>${esc(t)}</p>`;
  });
  html += `<h2>二、${showStatistics.value ? "安全数据统计" : "数据摘要"}</h2><table><tr><th>类别</th><th>数量</th><th>环比</th><th>状态</th></tr>`;
  body.statRows.forEach((r) => {
    html += `<tr><td>${esc(r.category)}</td><td>${r.qty}</td><td>${r.mom}%</td><td>${esc(r.status)}</td></tr>`;
  });
  html += `</table><h2>三、分析结论</h2><p>${esc(body.conclusion)}</p></body></html>`;
  w.document.write(html);
  w.document.close();
  w.onload = () => {
    w.focus();
    w.print();
  };
  sm.showMessage("已打开打印预览，可选择另存为 PDF", "success");
}

function exportWord() {
  if (!previewGenerated.value || !currentPreview.value) {
    sm.showMessage("请先生成报表/报告", "error");
    return;
  }
  const body = currentPreview.value;
  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(body.title)}</title></head><body>`;
  html += `<h2>${esc(body.title)}</h2>`;
  html += `<h3>一、统计概况</h3>`;
  body.overviewLines.forEach((t) => {
    html += `<p>${esc(t)}</p>`;
  });
  html += `<h3>二、数据明细</h3><table border="1" cellspacing="0" cellpadding="6">`;
  html += `<tr><th>类别</th><th>数量</th><th>环比</th><th>状态</th></tr>`;
  body.statRows.forEach((r) => {
    html += `<tr><td>${esc(r.category)}</td><td>${r.qty}</td><td>${r.mom}%</td><td>${esc(r.status)}</td></tr>`;
  });
  html += `</table><h3>三、分析结论</h3><p>${esc(body.conclusion)}</p></body></html>`;
  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${body.title.replace(/\s+/g, "_")}.doc`;
  a.click();
  URL.revokeObjectURL(a.href);
  sm.showMessage("已下载 Word 兼容文档（.doc）", "success");
}

watch(activeReportId, () => {
  tableFilter.value = "";
});
</script>

<template>
  <article class="panel adapter-page-head arc-head">
    <div>
      <h3>统计报表与分析报告定制</h3>
      <p class="arc-breadcrumb">
        {{ sm.ANALYTICS_VISUALIZATION_MODULE }} &gt; {{ sm.analyticsActiveGroupLabel }} &gt; 统计报表与分析报告
      </p>
    </div>
    <div class="arc-head-actions">
      <button type="button" class="action-btn primary" @click="openTemplateManager">模板管理</button>
    </div>
  </article>

  <!-- 查询条件 -->
  <article class="panel arc-panel">
    <div class="panel-head">
      <h4>查询条件设置</h4>
    </div>
    <div class="arc-filter-row">
      <label class="arc-field">
        <span>时间范围</span>
        <select v-model="timeScope" class="arc-select">
          <option v-for="o in timeScopeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>
      <label class="arc-field">
        <span>区域范围</span>
        <select v-model="areaScope" class="arc-select">
          <option v-for="o in areaScopeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>
      <label class="arc-field">
        <span>设备类型</span>
        <select v-model="deviceScope" class="arc-select">
          <option v-for="o in deviceScopeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>
    </div>
    <div v-if="areaScope === 'workshop'" class="arc-sub-filter">
      <label class="arc-field arc-field--grow">
        <span>车间名称</span>
        <input v-model.trim="areaDetailWorkshop" type="text" class="arc-input" placeholder="如：熔炼车间" />
      </label>
    </div>
    <div v-if="areaScope === 'zone'" class="arc-sub-filter">
      <label class="arc-field arc-field--grow">
        <span>区域名称</span>
        <input v-model.trim="areaDetailZone" type="text" class="arc-input" placeholder="如：危化品仓储区" />
      </label>
    </div>
    <p class="arc-hint">
      可根据工作重点依次选择时间粒度、区域与设备范围；选择「特定车间/区域」时需补充名称以便精准筛选。
    </p>
  </article>

  <!-- 定制 + 预览 -->
  <div class="arc-split">
    <aside class="panel arc-side">
      <div class="panel-head">
        <h4>报表与报告类型定制</h4>
      </div>

      <p class="arc-side-label">勾选需要生成的报表/报告</p>
      <div class="arc-check-list">
        <label v-for="r in reportCatalog" :key="r.id" class="arc-check">
          <input v-model="selectedReportIds" type="checkbox" :value="r.id" />
          <span>{{ r.label }}</span>
        </label>
      </div>

      <p class="arc-side-label">自定义显示内容</p>
      <div class="arc-check-list">
        <label class="arc-check">
          <input v-model="showStatistics" type="checkbox" />
          <span>数据统计</span>
        </label>
        <label class="arc-check">
          <input v-model="showChart" type="checkbox" />
          <span>图表分析</span>
        </label>
        <label class="arc-check">
          <input v-model="showAnomaly" type="checkbox" />
          <span>异常说明</span>
        </label>
        <label class="arc-check">
          <input v-model="showSuggestion" type="checkbox" />
          <span>改进建议</span>
        </label>
      </div>

      <div class="arc-side-actions">
        <button type="button" class="action-btn primary" @click="runGenerate">生成</button>
        <details class="arc-export-details">
          <summary class="action-btn arc-export-summary">导出 ▾</summary>
          <div class="arc-export-menu">
            <button type="button" class="arc-export-item" @click="exportExcel">导出 Excel</button>
            <button type="button" class="arc-export-item" @click="exportPdf">导出 PDF…</button>
            <button type="button" class="arc-export-item" @click="exportWord">导出 Word</button>
          </div>
        </details>
        <button type="button" class="action-btn" @click="openSaveTemplateModal">保存模板</button>
      </div>
    </aside>

    <section class="panel arc-preview">
      <div class="arc-preview-head">
        <h4>报表/报告预览</h4>
        <span v-if="previewGenerated" class="arc-preview-meta">{{ periodLabel }} · {{ areaDisplayLabel }}</span>
      </div>

      <div v-if="!previewGenerated" class="arc-preview-empty">
        <p>请设置左侧查询条件与报表类型，点击「生成」后在此查看统计报表与分析报告。</p>
      </div>

      <template v-else>
        <div v-if="selectedReportIds.length > 1" class="arc-preview-tabs">
          <button
            v-for="id in selectedReportIds"
            :key="'tab-' + id"
            type="button"
            :class="['arc-preview-tab', activeReportId === id ? 'is-active' : '']"
            @click="activeReportId = id"
          >
            {{ reportCatalog.find((x) => x.id === id)?.label }}
          </button>
        </div>

        <template v-if="currentPreview">
          <h3 class="arc-doc-title">{{ currentPreview.title }}</h3>

          <section class="arc-doc-section">
            <h5 class="arc-doc-h">一、统计概况</h5>
            <p v-for="(line, i) in currentPreview.overviewLines" :key="'ov-' + i" class="arc-doc-p">{{ line }}</p>
            <p v-if="showAnomaly" class="arc-doc-note">异常说明：本期未触发集团级预警阈值；局部波动已在工单系统闭环。</p>
          </section>

          <section v-if="showStatistics" class="arc-doc-section">
            <h5 class="arc-doc-h">二、安全数据统计</h5>
            <div class="arc-table-tools">
              <input v-model.trim="tableFilter" type="search" class="arc-input arc-table-filter" placeholder="筛选类别…" />
              <div class="arc-col-tools">
                <span class="arc-col-tools-label">调整列顺序</span>
                <span v-for="(k, idx) in columnOrder" :key="'col-' + k" class="arc-col-pair">
                  <button type="button" class="arc-col-mini" :disabled="idx === 0" title="上移" @click="moveColumn(idx, -1)">
                    ↑
                  </button>
                  <span class="arc-col-name">{{ colDefs[k]?.label }}</span>
                  <button
                    type="button"
                    class="arc-col-mini"
                    :disabled="idx === columnOrder.length - 1"
                    title="下移"
                    @click="moveColumn(idx, 1)"
                  >
                    ↓
                  </button>
                </span>
              </div>
            </div>
            <div class="pla-table-scroll">
              <table class="priority-config-table pla-table arc-table">
                <thead>
                  <tr>
                    <th v-for="c in orderedColumns" :key="c.key">{{ c.label }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(row, ri) in filteredStatRows"
                    :key="'sr-' + ri"
                    class="arc-table-row"
                    @click="openRowDetail(row)"
                  >
                    <td v-for="c in orderedColumns" :key="c.key">
                      <template v-if="c.key === 'mom'">{{ row.mom }}%</template>
                      <template v-else>{{ row[c.key] }}</template>
                    </td>
                  </tr>
                  <tr v-if="filteredStatRows.length === 0">
                    <td :colspan="orderedColumns.length" class="arc-table-empty">无匹配数据，请调整筛选</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="arc-row-hint">点击表格行可查看该类别的明细说明。</p>
          </section>

          <section v-if="showChart" class="arc-doc-section">
            <h5 class="arc-doc-h">图表分析</h5>
            <div class="arc-chart-mock">
              <div
                v-for="(row, ci) in currentPreview.statRows"
                :key="'ch-' + ci"
                class="arc-chart-bar-wrap"
              >
                <span class="arc-chart-label">{{ row.category }}</span>
                <div class="arc-chart-bar-outer">
                  <div
                    class="arc-chart-bar-inner"
                    :style="{ width: Math.min(100, Math.abs(row.qty) * 2) + '%' }"
                  />
                </div>
                <span class="arc-chart-val">{{ row.qty }}</span>
              </div>
            </div>
          </section>

          <section class="arc-doc-section">
            <h5 class="arc-doc-h">三、分析结论</h5>
            <p class="arc-doc-p">{{ currentPreview.conclusion }}</p>
            <p v-if="showSuggestion" class="arc-doc-note">
              改进建议：① 强化高风险单元周检；② 推进隐患数字化闭环；③ 开展针对性复训与演练。
            </p>
          </section>
        </template>
      </template>
    </section>
  </div>

  <Teleport to="body">
    <div v-if="saveTemplateModalOpen" class="adapter-modal-mask" @click.self="saveTemplateModalOpen = false">
      <article class="adapter-modal arc-save-tpl-modal">
        <header class="adapter-modal-head">
          <h4>{{ editingTemplateId ? "保存模板（覆盖）" : "保存为新模板" }}</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="saveTemplateModalOpen = false">×</button>
        </header>
        <div class="adapter-modal-body">
          <label class="arc-field">
            <span>模板名称</span>
            <input v-model.trim="newTemplateName" type="text" class="arc-input" placeholder="请输入模板名称" />
          </label>
          <p class="arc-save-tpl-hint">将保存当前查询条件、报表/报告类型及显示选项（浏览器本地）。</p>
        </div>
        <footer class="adapter-modal-foot">
          <button type="button" class="action-btn" @click="saveTemplateModalOpen = false">取消</button>
          <button type="button" class="action-btn primary" @click="confirmSaveTemplate">保存</button>
        </footer>
      </article>
    </div>
  </Teleport>

  <Teleport to="body">
    <div v-if="templateMgrOpen" class="adapter-modal-mask" @click.self="templateMgrOpen = false">
      <article class="adapter-modal arc-tpl-mgr-modal">
        <header class="adapter-modal-head">
          <h4>模板管理</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="templateMgrOpen = false">×</button>
        </header>
        <div class="adapter-modal-body arc-tpl-mgr-body">
          <p v-if="templatesList.length === 0" class="arc-tpl-empty">
            暂无保存的模板。请先在页面左侧设置条件后点击「保存模板」；已保存的模板可在此查看、应用、编辑与删除。
          </p>
          <div v-else class="pla-table-scroll">
            <table class="priority-config-table pla-table arc-tpl-table">
              <thead>
                <tr>
                  <th>模板名称</th>
                  <th>更新时间</th>
                  <th class="arc-tpl-actions-col">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in templatesList" :key="row.id">
                  <td>{{ row.name }}</td>
                  <td>{{ formatTplTime(row.updatedAt) }}</td>
                  <td class="arc-tpl-actions">
                    <button type="button" class="action-btn" @click="applyTemplateRecord(row)">应用</button>
                    <button type="button" class="action-btn" @click="editTemplateRecord(row)">编辑</button>
                    <button type="button" class="action-btn" @click="openRenameModal(row)">改名</button>
                    <button type="button" class="action-btn" @click="deleteTemplateRecord(row)">删除</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <footer class="adapter-modal-foot">
          <button type="button" class="action-btn primary" @click="templateMgrOpen = false">关闭</button>
        </footer>
      </article>
    </div>
  </Teleport>

  <Teleport to="body">
    <div v-if="editNameModalOpen" class="adapter-modal-mask" @click.self="editNameModalOpen = false">
      <article class="adapter-modal arc-rename-tpl-modal">
        <header class="adapter-modal-head">
          <h4>编辑模板名称</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="editNameModalOpen = false">×</button>
        </header>
        <div class="adapter-modal-body">
          <label class="arc-field">
            <span>新名称</span>
            <input v-model.trim="editNameInput" type="text" class="arc-input" />
          </label>
        </div>
        <footer class="adapter-modal-foot">
          <button type="button" class="action-btn" @click="editNameModalOpen = false">取消</button>
          <button type="button" class="action-btn primary" @click="confirmRenameTemplate">确定</button>
        </footer>
      </article>
    </div>
  </Teleport>

  <Teleport to="body">
    <div v-if="detailModalOpen" class="adapter-modal-mask" @click.self="detailModalOpen = false">
      <article class="adapter-modal arc-detail-modal">
        <header class="adapter-modal-head">
          <h4>数据明细 · {{ detailRow?.category }}</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="detailModalOpen = false">×</button>
        </header>
        <div class="adapter-modal-body">
          <dl class="arc-detail-dl">
            <dt>数量</dt>
            <dd>{{ detailRow?.qty }}</dd>
            <dt>环比</dt>
            <dd>{{ detailRow?.mom }}%</dd>
            <dt>状态</dt>
            <dd>{{ detailRow?.status }}</dd>
            <dt>明细说明</dt>
            <dd>{{ detailRow?.detail }}</dd>
          </dl>
        </div>
        <footer class="adapter-modal-foot">
          <button type="button" class="action-btn primary" @click="detailModalOpen = false">关闭</button>
        </footer>
      </article>
    </div>
  </Teleport>
</template>

<style scoped>
.arc-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}

.arc-breadcrumb {
  margin: 6px 0 0;
  font-size: 13px;
  color: #64748b;
}

.arc-panel {
  margin-top: 12px;
}

.arc-filter-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  align-items: end;
}

@media (max-width: 900px) {
  .arc-filter-row {
    grid-template-columns: 1fr;
  }
}

.arc-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: #334155;
}

.arc-field--grow {
  max-width: 480px;
}

.arc-select,
.arc-input {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid #d3deea;
  font-size: 14px;
}

.arc-sub-filter {
  margin-top: 12px;
}

.arc-hint {
  margin: 12px 0 0;
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
}

.arc-split {
  display: grid;
  grid-template-columns: minmax(280px, 340px) minmax(0, 1fr);
  gap: 14px;
  margin-top: 14px;
  align-items: start;
}

@media (max-width: 1024px) {
  .arc-split {
    grid-template-columns: 1fr;
  }
}

.arc-side-label {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}

.arc-check-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.arc-check {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: #475569;
  line-height: 1.45;
  cursor: pointer;
}

.arc-check input {
  margin-top: 3px;
  accent-color: #1f70d5;
}

.arc-side-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px solid #e2e8f0;
}

.arc-export-details {
  position: relative;
}

.arc-export-summary {
  list-style: none;
  cursor: pointer;
  width: 100%;
  text-align: center;
}

.arc-export-summary::-webkit-details-marker {
  display: none;
}

.arc-export-menu {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 6px);
  padding: 6px;
  background: #fff;
  border: 1px solid #d3deea;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
  z-index: 30;
}

.arc-export-item {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  text-align: left;
  font-size: 13px;
  color: #375678;
  cursor: pointer;
}

.arc-export-item:hover {
  background: #f1f5f9;
}

.arc-preview {
  min-height: 420px;
}

.arc-preview-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 12px;
}

.arc-preview-head h4 {
  margin: 0;
  font-size: 15px;
}

.arc-preview-meta {
  font-size: 12px;
  color: #64748b;
}

.arc-preview-empty {
  padding: 40px 20px;
  text-align: center;
  color: #64748b;
  font-size: 14px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px dashed #cbd5e1;
}

.arc-preview-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.arc-preview-tab {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid #d3deea;
  background: #fff;
  font-size: 12px;
  cursor: pointer;
  color: #475569;
}

.arc-preview-tab.is-active {
  border-color: #1f70d5;
  background: #eff6ff;
  color: #1d4ed8;
  font-weight: 600;
}

.arc-doc-title {
  margin: 0 0 16px;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}

.arc-doc-section {
  margin-bottom: 18px;
}

.arc-doc-h {
  margin: 0 0 10px;
  font-size: 15px;
  color: #1e293b;
}

.arc-doc-p {
  margin: 0 0 8px;
  font-size: 13px;
  line-height: 1.65;
  color: #475569;
}

.arc-doc-note {
  margin: 10px 0 0;
  padding: 10px 12px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  font-size: 13px;
  color: #92400e;
  line-height: 1.55;
}

.arc-table-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-bottom: 10px;
}

.arc-table-filter {
  max-width: 220px;
}

.arc-col-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #64748b;
}

.arc-col-tools-label {
  margin-right: 4px;
  flex-shrink: 0;
}

.arc-col-pair {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}

.arc-col-name {
  font-size: 12px;
  color: #475569;
  max-width: 72px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.arc-col-mini {
  padding: 2px 6px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  background: #fff;
  font-size: 11px;
  cursor: pointer;
  line-height: 1.2;
}

.arc-col-mini:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.arc-table-row {
  cursor: pointer;
}

.arc-table-row:hover {
  background: #f1f5f9;
}

.arc-table-empty {
  text-align: center;
  color: #94a3b8;
  padding: 16px;
}

.arc-row-hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: #94a3b8;
}

.arc-chart-mock {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.arc-chart-bar-wrap {
  display: grid;
  grid-template-columns: 100px 1fr 40px;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}

.arc-chart-label {
  color: #475569;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.arc-chart-bar-outer {
  height: 10px;
  background: #e2e8f0;
  border-radius: 6px;
  overflow: hidden;
}

.arc-chart-bar-inner {
  height: 100%;
  background: linear-gradient(90deg, #3b82f6, #1d4ed8);
  border-radius: 6px;
  min-width: 4px;
}

.arc-chart-val {
  text-align: right;
  color: #1e293b;
  font-weight: 600;
}

.arc-detail-modal {
  max-width: 480px;
}

.arc-detail-dl {
  margin: 0;
  display: grid;
  grid-template-columns: 88px 1fr;
  gap: 8px 12px;
  font-size: 13px;
}

.arc-detail-dl dt {
  color: #64748b;
  margin: 0;
}

.arc-detail-dl dd {
  margin: 0;
  color: #1e293b;
}

.arc-save-tpl-modal {
  max-width: 440px;
}

.arc-save-tpl-hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
}

.arc-tpl-mgr-modal {
  max-width: 820px;
  width: min(96vw, 820px);
}

.arc-tpl-mgr-body {
  max-height: min(60vh, 520px);
  overflow: auto;
}

.arc-tpl-empty {
  margin: 0;
  color: #64748b;
  font-size: 14px;
  line-height: 1.65;
}

.arc-tpl-table {
  font-size: 13px;
}

.arc-tpl-actions-col {
  min-width: 240px;
}

.arc-tpl-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.arc-rename-tpl-modal {
  max-width: 420px;
}
</style>
