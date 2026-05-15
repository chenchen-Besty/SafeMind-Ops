<script setup>
import { computed, ref } from "vue";
import { useSafeMindApp } from "../../../composables/useSafeMindApp.js";

const sm = useSafeMindApp();

const miningTab = ref("association");

const tabCopy = {
  association:
    "分析设备故障与生产操作参数、环境因素的关联关系，定位故障关键因素",
  cluster: "对安全事故分类，挖掘事故共同特征与发生规律",
};

const tabDescription = computed(() => tabCopy[miningTab.value] || "");

const equipmentOptions = [
  { id: "compressor", label: "压缩机" },
  { id: "fan", label: "风机" },
  { id: "pump", label: "泵体" },
  { id: "boiler", label: "锅炉" },
];

const productionOptions = [
  { id: "temperature", label: "温度" },
  { id: "pressure", label: "压力" },
  { id: "rpm", label: "转速" },
  { id: "current", label: "电流" },
];

const environmentOptions = [
  { id: "humidity", label: "湿度" },
  { id: "dust", label: "粉尘浓度" },
  { id: "vibration", label: "振动" },
];

const selectedEquipment = ref([]);
const selectedProduction = ref([]);
const selectedEnvironment = ref([]);

/** 聚类分析 · 筛选参数 */
const clusterTimeRange = ref("last3m");
const clusterTimeRangeOptions = [
  { value: "last7d", label: "近7天" },
  { value: "last1m", label: "近1个月" },
  { value: "last3m", label: "近3个月" },
  { value: "last6m", label: "近6个月" },
  { value: "last1y", label: "近一年" },
];
const clusterArea = ref("zone1");
const clusterAreaOptions = [
  { value: "zone1", label: "生产一区" },
  { value: "zone2", label: "生产二区" },
  { value: "zone3", label: "仓储物流区" },
  { value: "plant", label: "全厂区" },
];
const accidentTypeOptions = [
  { id: "equipment", label: "设备事故" },
  { id: "injury", label: "人身伤害" },
  { id: "fire", label: "火灾隐患" },
];
const selectedAccidentTypes = ref([]);

const miningRunning = ref(false);
const associationOutcome = ref(null);
const clusterOutcome = ref(null);

const expandedRuleIds = ref(new Set());
const expandedClusterIds = ref(new Set());

function toggleRuleDetail(id) {
  const next = new Set(expandedRuleIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  expandedRuleIds.value = next;
}

function toggleClusterDetail(id) {
  const next = new Set(expandedClusterIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  expandedClusterIds.value = next;
}

function labelMap(options, ids) {
  const m = Object.fromEntries(options.map((o) => [o.id, o.label]));
  return ids.map((id) => m[id] || id).join("、");
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function buildDemoAssociationResult(selection) {
  const eqLabels = labelMap(equipmentOptions, selection.equipment);
  const prodLabels = labelMap(productionOptions, selection.production);
  const envLabels = labelMap(environmentOptions, selection.environment);

  return {
    generatedAt: new Date().toLocaleString("zh-CN"),
    narrative:
      "基于所选维度完成频繁项集与关联规则挖掘。结果表明：工况与环境异常组合与特定设备故障呈现较强关联，可作为制定预测性维护与点检策略的重点依据。",
    keyFactors: [
      "高温/高振并存时，泵体与风机类设备润滑失效类故障关联度升高，建议缩短润滑周期并加强在线振动监测。",
      "粉尘浓度与电气类异常（电流波动）共现度较高，建议同步治理除尘系统与电气柜密封。",
      "压力与温度同时越限时，压缩机喘振与联锁停机风险上升，应优先检查冷却回路与泄压设定。",
    ],
    rules: [
      {
        id: "R1",
        antecedent: `${prodLabels.includes("温度") ? "温度偏高" : "负载升高"} ∧ ${eqLabels.split("、")[0] || "旋转设备"}`,
        consequent: "轴承温升预警",
        support: 0.186,
        confidence: 0.74,
        lift: 1.42,
        detail:
          "规则在选定设备子集内支持度稳定；后续可将该规则接入工单系统，对触发场景自动生成润滑/更换提醒。",
      },
      {
        id: "R2",
        antecedent: `${envLabels.includes("振动") ? "环境振动升高" : "工况波动"} ∧ 电流异常波动`,
        consequent: "联轴器不对中隐患",
        support: 0.142,
        confidence: 0.68,
        lift: 1.28,
        detail:
          "与电气与机械耦合特征一致；建议在检修窗口安排对中与动平衡复核，并记录闭环验证数据。",
      },
      {
        id: "R3",
        antecedent: "压力短时突变 ∧ 锅炉/泵体",
        consequent: "密封泄漏风险",
        support: 0.119,
        confidence: 0.61,
        lift: 1.19,
        detail: "典型于启停与负荷切换阶段；可结合历史工单比对密封件批次与更换周期。",
      },
    ],
  };
}

function buildDemoClusterResult(params) {
  const areaLabel = clusterAreaOptions.find((o) => o.value === params.area)?.label || "";
  const timeLabel = clusterTimeRangeOptions.find((o) => o.value === params.timeRange)?.label || "";

  return {
    generatedAt: new Date().toLocaleString("zh-CN"),
    narrative:
      `在「${timeLabel}」「${areaLabel}」范围内完成事故案例聚类，形成若干典型簇；各簇在致因结构、场景要素上具有可区分特征，可用于差异化防控与培训演练重点设定。`,
    clusters: [
      {
        id: "C1",
        name: "簇 A · 机械类突发故障",
        count: 42,
        share: 0.34,
        traits: ["多见于交接班后首两小时", "与润滑/点检遗漏共现度高", "同类区域复发占比高"],
        prevention:
          "强化交接班设备巡检清单与润滑台账闭环；对高发单元加装状态监测与预警阈值复核。",
      },
      {
        id: "C2",
        name: "簇 B · 环境与防护缺陷耦合",
        count: 31,
        share: 0.25,
        traits: ["粉尘/气体浓度波动与个体防护缺失并存", "动火与清扫交叉作业占比高"],
        prevention:
          "推行粉尘分区管控与动火分级审批；典型场景纳入班组桌面推演与突击抽查。",
      },
      {
        id: "C3",
        name: "簇 C · 人机交互与违章处置",
        count: 28,
        share: 0.23,
        traits: ["违章重复类型集中", "监护与确认环节薄弱"],
        prevention:
          "针对高频违章类型更新图文规程与现身说法案例库；关键作业双人确认数字化留痕。",
      },
    ],
  };
}

async function startMining() {
  if (miningRunning.value) return;

  if (miningTab.value === "association") {
    const payload = {
      miningType: "association",
      equipment: [...selectedEquipment.value],
      production: [...selectedProduction.value],
      environment: [...selectedEnvironment.value],
    };
    if (
      payload.equipment.length === 0 &&
      payload.production.length === 0 &&
      payload.environment.length === 0
    ) {
      sm.showMessage("请至少勾选一个分析维度", "error");
      return;
    }
    miningRunning.value = true;
    try {
      await delay(1400);
      associationOutcome.value = buildDemoAssociationResult(payload);
      sm.showMessage("关联规则挖掘已完成，关键成因与规则见下方结果区", "success");
    } finally {
      miningRunning.value = false;
    }
    return;
  }

  const payload = {
    miningType: "cluster",
    timeRange: clusterTimeRange.value,
    area: clusterArea.value,
    accidentTypes: [...selectedAccidentTypes.value],
    accidentTypesUnrestricted: selectedAccidentTypes.value.length === 0,
  };

  miningRunning.value = true;
  try {
    await delay(1400);
    clusterOutcome.value = buildDemoClusterResult(payload);
    sm.showMessage("聚类分析已完成，分类与特征见下方结果区", "success");
  } finally {
    miningRunning.value = false;
  }
}

const exportDisabled = computed(() => !associationOutcome.value && !clusterOutcome.value);

async function exportExcel() {
  if (exportDisabled.value) {
    sm.showMessage("请先完成至少一次挖掘后再导出", "error");
    return;
  }
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  if (associationOutcome.value) {
    const o = associationOutcome.value;
    const header = [["关联规则挖掘结果"], [], ["生成时间", o.generatedAt], [], ["说明", o.narrative], []];
    const factorLines = o.keyFactors.map((t, i) => [`关键因素 ${i + 1}`, t]);
    const ruleHeader = [["规则ID", "前项", "后项", "支持度", "置信度", "提升度"]];
    const ruleBody = o.rules.map((r) => [
      r.id,
      r.antecedent,
      r.consequent,
      (r.support * 100).toFixed(1) + "%",
      (r.confidence * 100).toFixed(1) + "%",
      r.lift.toFixed(2),
    ]);
    const detailRows = o.rules.flatMap((r) => [
      [`${r.id} 详情`, r.detail],
      [],
    ]);
    const aoa = [...header, ...factorLines, [], ...ruleHeader, ...ruleBody, [], ["详细说明"], ...detailRows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, "关联规则");
  }

  if (clusterOutcome.value) {
    const o = clusterOutcome.value;
    const header = [["聚类分析结果"], [], ["生成时间", o.generatedAt], [], ["综述", o.narrative], []];
    const bodyHeader = [["簇编号", "名称", "样本占比", "样本量", "典型特征（摘要）", "预防参考"]];
    const body = o.clusters.map((c) => [
      c.id,
      c.name,
      (c.share * 100).toFixed(0) + "%",
      c.count,
      c.traits.join("；"),
      c.prevention,
    ]);
    const traitDetail = o.clusters.flatMap((c) => [
      [`${c.id} 特征明细`, c.traits.join("\n")],
      [],
    ]);
    const aoa = [...header, ...bodyHeader, ...body, [], ["特征展开"], ...traitDetail];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, "聚类分析");
  }

  const fname = `数据挖掘分析结果_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fname);
  sm.showMessage(`已导出 ${fname}`, "success");
}

function exportPdf() {
  if (exportDisabled.value) {
    sm.showMessage("请先完成至少一次挖掘后再导出", "error");
    return;
  }
  const w = window.open("", "_blank");
  if (!w) {
    sm.showMessage("请允许弹出窗口以生成 PDF", "error");
    return;
  }

  const esc = (s) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>数据挖掘分析报告</title>
  <style>
    body{font-family:Segoe UI,PingFang SC,Microsoft YaHei,sans-serif;padding:24px;color:#1e293b;font-size:13px;line-height:1.5;}
    h1{font-size:18px;margin:0 0 16px;}
    h2{font-size:15px;margin:20px 0 10px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;}
    table{border-collapse:collapse;width:100%;margin:8px 0;}
    th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;}
    th{background:#f1f5f9;}
    .muted{color:#64748b;font-size:12px;}
    ul{margin:6px 0;padding-left:20px;}
  </style></head><body>
  <h1>数据挖掘分析报告</h1>
  <p class="muted">请在打印对话框中选择「另存为 PDF」或虚拟 PDF 打印机。</p>`;

  if (associationOutcome.value) {
    const o = associationOutcome.value;
    html += `<h2>关联规则挖掘结果</h2><p><strong>生成时间：</strong>${esc(o.generatedAt)}</p><p>${esc(o.narrative)}</p><h3>关键因素</h3><ul>`;
    o.keyFactors.forEach((t) => {
      html += `<li>${esc(t)}</li>`;
    });
    html += `</ul><h3>关联规则列表</h3><table><tr><th>规则</th><th>前项</th><th>后项</th><th>支持度</th><th>置信度</th><th>提升度</th></tr>`;
    o.rules.forEach((r) => {
      html += `<tr><td>${esc(r.id)}</td><td>${esc(r.antecedent)}</td><td>${esc(r.consequent)}</td><td>${(r.support * 100).toFixed(1)}%</td><td>${(r.confidence * 100).toFixed(1)}%</td><td>${r.lift.toFixed(2)}</td></tr>`;
    });
    html += `</table><h3>规则详情</h3>`;
    o.rules.forEach((r) => {
      html += `<p><strong>${esc(r.id)}</strong> — ${esc(r.detail)}</p>`;
    });
  }

  if (clusterOutcome.value) {
    const o = clusterOutcome.value;
    html += `<h2>聚类分析结果</h2><p><strong>生成时间：</strong>${esc(o.generatedAt)}</p><p>${esc(o.narrative)}</p>`;
    o.clusters.forEach((c) => {
      html += `<h3>${esc(c.name)}（${esc(c.id)}）</h3><p>样本量 ${c.count}，占比 ${(c.share * 100).toFixed(0)}%</p><ul>`;
      c.traits.forEach((t) => {
        html += `<li>${esc(t)}</li>`;
      });
      html += `</ul><p><strong>事故预防参考：</strong>${esc(c.prevention)}</p>`;
    });
  }

  html += `</body></html>`;
  w.document.write(html);
  w.document.close();
  w.onload = () => {
    w.focus();
    w.print();
  };
  sm.showMessage("已打开打印预览，可选择另存为 PDF", "success");
}
</script>

<template>
  <article class="panel adapter-page-head adm-wb-head">
    <div class="adm-wb-head-text">
      <h3>数据挖掘操作</h3>
      <p class="adm-wb-breadcrumb">
        {{ sm.ANALYTICS_VISUALIZATION_MODULE }} &gt; {{ sm.analyticsActiveGroupLabel }} &gt; 数据挖掘操作
      </p>
    </div>
    <div class="adm-wb-head-actions">
      <details class="adm-export-details">
        <summary class="action-btn primary adm-export-summary" :title="exportDisabled ? '请先完成挖掘' : '导出挖掘结果'">
          导出 ▾
        </summary>
        <div class="adm-export-menu">
          <button type="button" class="adm-export-item" :disabled="exportDisabled" @click="exportExcel">
            导出为 Excel
          </button>
          <button type="button" class="adm-export-item" :disabled="exportDisabled" @click="exportPdf">
            导出为 PDF…
          </button>
        </div>
      </details>
      <button type="button" class="action-btn" @click="sm.goToPage('analytics-deep-mining')">← 返回</button>
    </div>
  </article>

  <article class="panel adm-wb-panel">

    <h4 class="adm-wb-section-title">挖掘类型选择</h4>

    <div class="adm-wb-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        :class="['adm-wb-tab', miningTab === 'association' ? 'is-active' : '']"
        @click="miningTab = 'association'"
      >
        关联规则挖掘
      </button>
      <button
        type="button"
        role="tab"
        :class="['adm-wb-tab', miningTab === 'cluster' ? 'is-active' : '']"
        @click="miningTab = 'cluster'"
      >
        聚类分析
      </button>
    </div>

    <p class="adm-wb-desc">{{ tabDescription }}</p>

    <div v-show="miningTab === 'association'" class="adm-wb-groups">
      <section class="adm-wb-group">
        <h5 class="adm-wb-group-title">设备类型</h5>
        <div class="adm-wb-check-grid">
          <label v-for="opt in equipmentOptions" :key="opt.id" class="adm-wb-check">
            <input v-model="selectedEquipment" type="checkbox" :value="opt.id" />
            <span>{{ opt.label }}</span>
          </label>
        </div>
      </section>

      <section class="adm-wb-group">
        <h5 class="adm-wb-group-title">生产操作参数</h5>
        <div class="adm-wb-check-grid">
          <label v-for="opt in productionOptions" :key="opt.id" class="adm-wb-check">
            <input v-model="selectedProduction" type="checkbox" :value="opt.id" />
            <span>{{ opt.label }}</span>
          </label>
        </div>
      </section>

      <section class="adm-wb-group">
        <h5 class="adm-wb-group-title">环境因素</h5>
        <div class="adm-wb-check-grid">
          <label v-for="opt in environmentOptions" :key="opt.id" class="adm-wb-check">
            <input v-model="selectedEnvironment" type="checkbox" :value="opt.id" />
            <span>{{ opt.label }}</span>
          </label>
        </div>
      </section>
    </div>

    <div v-show="miningTab === 'cluster'" class="adm-wb-cluster-form">
      <div class="adm-wb-cluster-row">
        <label class="adm-wb-field">
          <span class="adm-wb-field-label">时间范围</span>
          <select v-model="clusterTimeRange" class="adm-wb-select">
            <option v-for="o in clusterTimeRangeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </label>
        <label class="adm-wb-field">
          <span class="adm-wb-field-label">区域范围</span>
          <select v-model="clusterArea" class="adm-wb-select">
            <option v-for="o in clusterAreaOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </label>
        <div class="adm-wb-field adm-wb-field--checks">
          <span class="adm-wb-field-label">事故类型</span>
          <div class="adm-wb-check-grid adm-wb-check-grid--inline">
            <label v-for="opt in accidentTypeOptions" :key="opt.id" class="adm-wb-check">
              <input v-model="selectedAccidentTypes" type="checkbox" :value="opt.id" />
              <span>{{ opt.label }}</span>
            </label>
          </div>
        </div>
      </div>
    </div>

    <div class="adm-wb-actions">
      <button type="button" class="adm-wb-start-btn" :disabled="miningRunning" @click="startMining">
        <span class="adm-wb-start-icon" aria-hidden="true">◇</span>
        {{ miningRunning ? "算法运行中…" : "开始挖掘" }}
      </button>
    </div>
  </article>

  <!-- 挖掘结果 -->
  <article v-if="associationOutcome" class="panel adm-result-panel">
    <div class="adm-result-head">
      <h4 class="adm-result-title">关联规则挖掘结果</h4>
      <span class="adm-result-meta">生成时间 {{ associationOutcome.generatedAt }}</span>
    </div>
    <p class="adm-result-lead">{{ associationOutcome.narrative }}</p>
    <div class="adm-result-block">
      <h5 class="adm-result-subtitle">关键因素（维护策略依据）</h5>
      <ul class="adm-result-list">
        <li v-for="(line, idx) in associationOutcome.keyFactors" :key="'kf-' + idx">{{ line }}</li>
      </ul>
    </div>
    <div class="adm-result-block">
      <h5 class="adm-result-subtitle">关联规则列表</h5>
      <div class="pla-table-scroll">
        <table class="priority-config-table pla-table adm-result-table">
          <thead>
            <tr>
              <th>规则</th>
              <th>前项</th>
              <th>后项</th>
              <th>支持度</th>
              <th>置信度</th>
              <th>提升度</th>
              <th class="adm-col-detail">详情</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="r in associationOutcome.rules" :key="r.id">
              <tr>
                <td>{{ r.id }}</td>
                <td>{{ r.antecedent }}</td>
                <td>{{ r.consequent }}</td>
                <td>{{ (r.support * 100).toFixed(1) }}%</td>
                <td>{{ (r.confidence * 100).toFixed(1) }}%</td>
                <td>{{ r.lift.toFixed(2) }}</td>
                <td>
                  <button type="button" class="action-btn adm-detail-btn" @click="toggleRuleDetail(r.id)">
                    {{ expandedRuleIds.has(r.id) ? "收起" : "查看详细规则" }}
                  </button>
                </td>
              </tr>
              <tr v-if="expandedRuleIds.has(r.id)" class="adm-result-detail-row">
                <td colspan="7">{{ r.detail }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>
  </article>

  <article v-if="clusterOutcome" class="panel adm-result-panel">
    <div class="adm-result-head">
      <h4 class="adm-result-title">聚类分析结果</h4>
      <span class="adm-result-meta">生成时间 {{ clusterOutcome.generatedAt }}</span>
    </div>
    <p class="adm-result-lead">{{ clusterOutcome.narrative }}</p>
    <div class="adm-result-block">
      <h5 class="adm-result-subtitle">分类结果与特征</h5>
      <div class="adm-cluster-cards">
        <article v-for="c in clusterOutcome.clusters" :key="c.id" class="adm-cluster-card">
          <header class="adm-cluster-card-head">
            <span class="adm-cluster-name">{{ c.name }}</span>
            <span class="adm-cluster-badge">{{ (c.share * 100).toFixed(0) }}% · {{ c.count }} 条</span>
          </header>
          <ul class="adm-result-list adm-cluster-traits">
            <li v-for="(t, i) in c.traits" :key="c.id + '-t-' + i">{{ t }}</li>
          </ul>
          <button type="button" class="action-btn adm-detail-btn" @click="toggleClusterDetail(c.id)">
            {{ expandedClusterIds.has(c.id) ? "收起详情" : "查看聚类详情" }}
          </button>
          <p v-if="expandedClusterIds.has(c.id)" class="adm-cluster-prevention">{{ c.prevention }}</p>
        </article>
      </div>
    </div>
  </article>
</template>

<style scoped>
.adm-wb-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.adm-wb-head-actions {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
}

.adm-export-details {
  position: relative;
}

.adm-export-summary {
  list-style: none;
  cursor: pointer;
}

.adm-export-summary::-webkit-details-marker {
  display: none;
}

.adm-export-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  min-width: 168px;
  padding: 6px;
  background: #fff;
  border: 1px solid #d3deea;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
  z-index: 20;
}

.adm-export-item {
  display: block;
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 13px;
  color: #375678;
  cursor: pointer;
}

.adm-export-item:hover:not(:disabled) {
  background: #f1f5f9;
}

.adm-export-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.adm-wb-breadcrumb {
  margin: 6px 0 0;
  font-size: 13px;
  color: #64748b;
}

.adm-wb-panel {
  margin-top: 12px;
}

.adm-wb-operation-hint {
  padding: 12px 14px;
  margin-bottom: 18px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.65;
  color: #475569;
}

.adm-wb-operation-hint p {
  margin: 0 0 10px;
}

.adm-wb-operation-hint p:last-child {
  margin-bottom: 0;
}

.adm-wb-operation-hint--sub {
  font-size: 12px;
  color: #64748b;
}

.adm-wb-section-title {
  margin: 0 0 14px;
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
}

.adm-wb-tabs {
  display: flex;
  gap: 28px;
  border-bottom: 1px solid #e2e8f0;
  margin-bottom: 12px;
}

.adm-wb-tab {
  padding: 10px 2px 12px;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 14px;
  color: #64748b;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}

.adm-wb-tab.is-active {
  color: #1f70d5;
  font-weight: 600;
  border-bottom-color: #1f70d5;
}

.adm-wb-desc {
  margin: 0 0 20px;
  font-size: 13px;
  line-height: 1.55;
  color: #64748b;
}

.adm-wb-groups {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.adm-wb-group-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}

.adm-wb-check-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
}

.adm-wb-check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #475569;
  cursor: pointer;
  user-select: none;
}

.adm-wb-check input {
  width: 16px;
  height: 16px;
  accent-color: #1f70d5;
}

.adm-wb-cluster-form {
  margin-top: 4px;
}

.adm-wb-cluster-row {
  display: grid;
  grid-template-columns: minmax(140px, 1fr) minmax(140px, 1fr) minmax(220px, 2fr);
  gap: 16px 24px;
  align-items: end;
}

@media (max-width: 960px) {
  .adm-wb-cluster-row {
    grid-template-columns: 1fr;
    align-items: stretch;
  }
}

.adm-wb-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.adm-wb-field-label {
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}

.adm-wb-select {
  width: 100%;
  max-width: 280px;
  padding: 8px 10px;
  font-size: 14px;
  border-radius: 8px;
  border: 1px solid #d3deea;
  background: #fff;
  color: #1f2937;
}

.adm-wb-field--checks .adm-wb-field-label {
  margin-bottom: 0;
}

.adm-wb-field--checks {
  align-items: flex-start;
}

.adm-wb-check-grid--inline {
  padding-top: 2px;
}

.adm-wb-actions {
  margin-top: 28px;
}

.adm-wb-start-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 22px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(180deg, #22c55e 0%, #16a34a 100%);
  box-shadow: 0 2px 8px rgba(22, 163, 74, 0.35);
}

.adm-wb-start-btn:hover:not(:disabled) {
  filter: brightness(1.05);
}

.adm-wb-start-btn:disabled {
  opacity: 0.75;
  cursor: not-allowed;
  filter: none;
}

.adm-wb-start-icon {
  font-size: 12px;
  opacity: 0.95;
}

.adm-result-panel {
  margin-top: 14px;
}

.adm-result-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.adm-result-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
}

.adm-result-meta {
  font-size: 12px;
  color: #64748b;
}

.adm-result-lead {
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 1.65;
  color: #475569;
}

.adm-result-block {
  margin-bottom: 18px;
}

.adm-result-subtitle {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 600;
  color: #334155;
}

.adm-result-list {
  margin: 0;
  padding-left: 20px;
  color: #475569;
  font-size: 13px;
  line-height: 1.6;
}

.adm-result-table {
  font-size: 13px;
}

.adm-col-detail {
  white-space: nowrap;
  width: 120px;
}

.adm-detail-btn {
  padding: 4px 10px;
  font-size: 12px;
}

.adm-result-detail-row td {
  background: #f8fafc;
  font-size: 13px;
  color: #475569;
  vertical-align: top;
}

.adm-cluster-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}

.adm-cluster-card {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px;
  background: #fff;
}

.adm-cluster-card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 10px;
}

.adm-cluster-name {
  font-weight: 600;
  font-size: 14px;
  color: #1e293b;
}

.adm-cluster-badge {
  font-size: 12px;
  color: #64748b;
  flex-shrink: 0;
}

.adm-cluster-traits {
  margin-bottom: 10px;
}

.adm-cluster-prevention {
  margin: 10px 0 0;
  padding-top: 10px;
  border-top: 1px dashed #e2e8f0;
  font-size: 13px;
  line-height: 1.55;
  color: #475569;
}
</style>
