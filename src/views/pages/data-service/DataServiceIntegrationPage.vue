<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { DATA_SERVICE_MODULE } from "./dataServiceMenus.js";

const STORAGE_KEY = "data-service-integration-config-v1";

const internalModules = [
  { key: "prod", icon: "🏭", title: "生产数据", desc: "生产监控、产量、工艺参数", status: "已连接" },
  { key: "safety", icon: "🛡", title: "安全数据", desc: "隐患、预警、事故、风险", status: "已连接" },
  { key: "equip", icon: "⚙", title: "设备数据", desc: "设备台账、运行、故障、运维", status: "已连接" },
  { key: "person", icon: "👥", title: "人员数据", desc: "人员信息、资质、岗位、考勤", status: "已连接" },
  { key: "train", icon: "🎓", title: "培训数据", desc: "培训计划、课程、考核、记录", status: "已连接" },
  { key: "analytics", icon: "📊", title: "分析数据", desc: "统计报表、可视化、分析结果", status: "已连接" },
];

const externalSystems = [
  { key: "erp", icon: "📑", title: "ERP 系统", desc: "物资、资产、财务、供应链", status: "已对接" },
  { key: "mes", icon: "🔧", title: "MES 系统", desc: "生产执行、工序、工单、质检", status: "已对接" },
  { key: "att", icon: "🕐", title: "考勤系统", desc: "出勤、请假、加班、排班", status: "已对接" },
  { key: "sec", icon: "📹", title: "安防系统", desc: "监控、门禁、报警、巡检", status: "已对接" },
];

const realtimeIntervalSec = ref(5);
const realtimeOptions = [
  { value: 1, label: "秒级汇聚 (1秒)", freqText: "1秒" },
  { value: 3, label: "秒级汇聚 (3秒)", freqText: "3秒" },
  { value: 5, label: "秒级汇聚 (5秒)", freqText: "5秒" },
];

const staticConvergePreset = ref("daily-dawn");
const staticPresets = [
  { value: "15m", label: "每 15 分钟汇聚", freqText: "每15分钟" },
  { value: "hourly", label: "每小时汇聚", freqText: "每小时" },
  { value: "daily-dawn", label: "每日凌晨汇聚", freqText: "每日" },
];

const qualityRules = ref([
  { key: "dup", label: "重复数据过滤", on: true },
  { key: "invalid", label: "无效数据剔除", on: true },
  { key: "format", label: "数据格式标准化", on: true },
  { key: "missing", label: "缺失数据补全", on: true },
]);

const saveHint = ref("");
const activeModal = ref(null);

const realtimeFreqText = computed(() => {
  const o = realtimeOptions.find((x) => x.value === realtimeIntervalSec.value);
  return o?.freqText || `${realtimeIntervalSec.value}秒`;
});

const staticFreqText = computed(() => {
  const p = staticPresets.find((x) => x.value === staticConvergePreset.value);
  return p?.freqText || "每日";
});

const freqSummaryRows = computed(() => [
  {
    dataType: "生产监控 / 安全预警 / 人员定位",
    method: "实时汇聚",
    freq: realtimeFreqText.value,
    status: "运行中",
  },
  {
    dataType: "设备台账 / 人员信息 / 培训资源",
    method: "定时汇聚",
    freq: staticFreqText.value,
    status: "运行中",
  },
]);

const allQualityRulesOn = computed(() => qualityRules.value.every((r) => r.on));
const qualityOnCount = computed(() => qualityRules.value.filter((r) => r.on).length);

function openModal(id) {
  activeModal.value = id;
}

function closeModal() {
  activeModal.value = null;
}

function onEsc(e) {
  if (e.key === "Escape" && activeModal.value) closeModal();
}

function toggleQualityRule(key) {
  const r = qualityRules.value.find((x) => x.key === key);
  if (r) r.on = !r.on;
}

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (typeof o.realtimeIntervalSec === "number") realtimeIntervalSec.value = o.realtimeIntervalSec;
    if (typeof o.staticConvergePreset === "string") {
      let sp = o.staticConvergePreset;
      if (sp === "daily2") sp = "daily-dawn";
      if (staticPresets.some((p) => p.value === sp)) staticConvergePreset.value = sp;
    }
    if (o.qualityRules && typeof o.qualityRules === "object") {
      for (const r of qualityRules.value) {
        if (typeof o.qualityRules[r.key] === "boolean") r.on = o.qualityRules[r.key];
      }
    } else if (typeof o.validationEnabled === "boolean") {
      qualityRules.value.forEach((r) => {
        r.on = o.validationEnabled;
      });
    }
  } catch {
    /* ignore */
  }
}

function saveConfig() {
  const qualityRulesObj = Object.fromEntries(qualityRules.value.map((r) => [r.key, r.on]));
  const payload = {
    realtimeIntervalSec: realtimeIntervalSec.value,
    staticConvergePreset: staticConvergePreset.value,
    qualityRules: qualityRulesObj,
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  saveHint.value = "配置已保存。";
  window.setTimeout(() => {
    saveHint.value = "";
  }, 2400);
}

function saveFreqAndClose() {
  saveConfig();
  closeModal();
}

watch(activeModal, (v) => {
  window.removeEventListener("keydown", onEsc);
  if (v) window.addEventListener("keydown", onEsc);
});

onMounted(() => {
  loadConfig();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onEsc);
});
</script>

<template>
  <article class="panel adapter-page-head dsi-head">
    <div>
      <h3>数据集成与汇聚</h3>
      <p>{{ DATA_SERVICE_MODULE }} &gt; 数据集成与汇聚</p>
    </div>
  </article>

  <article class="panel dsi-hub">
    <p class="dsi-hub-lead">
      统一汇聚平台内各业务模块与第三方系统数据；详细配置请通过下方入口在弹窗中查看与编辑，避免主页过长。
    </p>

    <div class="dsi-kpi-strip" role="group" aria-label="汇聚概览">
      <div class="dsi-kpi">
        <span class="dsi-kpi-val">6</span>
        <span class="dsi-kpi-lbl">内部模块已连接</span>
      </div>
      <div class="dsi-kpi">
        <span class="dsi-kpi-val">4</span>
        <span class="dsi-kpi-lbl">第三方已对接</span>
      </div>
      <div class="dsi-kpi">
        <span class="dsi-kpi-val">{{ realtimeFreqText }}</span>
        <span class="dsi-kpi-lbl">实时汇聚</span>
      </div>
      <div class="dsi-kpi">
        <span class="dsi-kpi-val">{{ staticFreqText }}</span>
        <span class="dsi-kpi-lbl">静态汇聚</span>
      </div>
      <div class="dsi-kpi">
        <span class="dsi-kpi-val">{{ qualityOnCount }}/4</span>
        <span class="dsi-kpi-lbl">校验规则开启</span>
      </div>
    </div>

    <div class="dsi-table-wrap dsi-table-wrap--compact">
      <table class="adapter-table dsi-sum-table">
        <thead>
          <tr>
            <th>数据类型</th>
            <th>汇聚方式</th>
            <th>频率</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in freqSummaryRows" :key="idx">
            <td>{{ row.dataType }}</td>
            <td>{{ row.method }}</td>
            <td>{{ row.freq }}</td>
            <td><span class="dsi-pill-run">{{ row.status }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="dsi-launch-grid">
      <button type="button" class="dsi-tile-btn" @click="openModal('internal')">
        <span class="dsi-tile-icon" aria-hidden="true">🔌</span>
        <span class="dsi-tile-label">多源对接规则</span>
        <span class="dsi-tile-sub">平台 6 类模块 · 卡片详情</span>
      </button>
      <button type="button" class="dsi-tile-btn" @click="openModal('external')">
        <span class="dsi-tile-icon" aria-hidden="true">🔗</span>
        <span class="dsi-tile-label">第三方系统对接</span>
        <span class="dsi-tile-sub">ERP / MES / 考勤 / 安防</span>
      </button>
      <button type="button" class="dsi-tile-btn" @click="openModal('freq')">
        <span class="dsi-tile-icon" aria-hidden="true">⏱</span>
        <span class="dsi-tile-label">汇聚频率配置</span>
        <span class="dsi-tile-sub">实时秒级 / 静态定时 · 保存</span>
      </button>
      <button type="button" class="dsi-tile-btn" @click="openModal('quality')">
        <span class="dsi-tile-icon" aria-hidden="true">✓</span>
        <span class="dsi-tile-label">数据质量校验</span>
        <span class="dsi-tile-sub">四条规则 · 达标率说明</span>
      </button>
    </div>

    <p v-if="saveHint" class="dsi-inline-hint">{{ saveHint }}</p>
  </article>

  <Teleport to="body">
    <div
      v-if="activeModal === 'internal'"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsi-m-int-title"
      @click.self="closeModal"
    >
      <div class="adapter-modal dsi-modal-wide" @click.stop>
        <header class="adapter-modal-head dsi-modal-head-tune">
          <h4 id="dsi-m-int-title">多源数据对接规则配置</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeModal">×</button>
        </header>
        <div class="adapter-modal-body dsi-modal-scroll">
          <p class="dsi-modal-lead">
            统一汇聚平台内部生产、安全、设备、人员、培训、分析全模块数据，通过标准化接口打破数据孤岛，构建企业统一数据资源池。
          </p>
          <div class="dsi-card-grid dsi-card-grid--6">
            <article v-for="m in internalModules" :key="m.key" class="dsi-card">
              <div class="dsi-card-top">
                <span class="dsi-card-icon" aria-hidden="true">{{ m.icon }}</span>
                <h5 class="dsi-card-title">{{ m.title }}</h5>
              </div>
              <p class="dsi-card-desc">{{ m.desc }}</p>
              <span class="dsi-badge dsi-badge--ok">{{ m.status }}</span>
            </article>
          </div>
        </div>
        <footer class="dsi-modal-foot">
          <button type="button" class="action-btn primary" @click="closeModal">关闭</button>
        </footer>
      </div>
    </div>

    <div
      v-if="activeModal === 'external'"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsi-m-ext-title"
      @click.self="closeModal"
    >
      <div class="adapter-modal dsi-modal-wide" @click.stop>
        <header class="adapter-modal-head dsi-modal-head-tune">
          <h4 id="dsi-m-ext-title">第三方系统对接（ERP / MES / 考勤 / 安防）</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeModal">×</button>
        </header>
        <div class="adapter-modal-body dsi-modal-scroll">
          <div class="dsi-card-grid dsi-card-grid--4">
            <article v-for="s in externalSystems" :key="s.key" class="dsi-card">
              <div class="dsi-card-top">
                <span class="dsi-card-icon dsi-card-icon--mono" aria-hidden="true">{{ s.icon }}</span>
                <h5 class="dsi-card-title">{{ s.title }}</h5>
              </div>
              <p class="dsi-card-desc">{{ s.desc }}</p>
              <span class="dsi-badge dsi-badge--ext">{{ s.status }}</span>
            </article>
          </div>
          <div class="dsi-foot dsi-foot--modal">
            <p><strong>接口方式</strong>：REST / WebService 等标准化 API 接口实现数据互通。</p>
            <p class="dsi-foot-ok">
              <span class="dsi-ok-icon" aria-hidden="true">✓</span>
              对接完成后由汇聚调度按频率拉取或订阅变更，保障与源头一致。
            </p>
          </div>
        </div>
        <footer class="dsi-modal-foot">
          <button type="button" class="action-btn primary" @click="closeModal">关闭</button>
        </footer>
      </div>
    </div>

    <div
      v-if="activeModal === 'freq'"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsi-m-freq-title"
      @click.self="closeModal"
    >
      <div class="adapter-modal dsi-modal-mid" @click.stop>
        <header class="adapter-modal-head dsi-modal-head-tune">
          <h4 id="dsi-m-freq-title">数据汇聚频率配置</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeModal">×</button>
        </header>
        <div class="adapter-modal-body dsi-modal-scroll">
          <div class="dsi-freq-cols">
            <div class="dsi-freq-col">
              <label class="dsi-freq-label">实时数据汇聚频率（监控 / 预警 / 定位）</label>
              <select v-model.number="realtimeIntervalSec" class="pla-input dsi-freq-select">
                <option v-for="o in realtimeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <p class="dsi-freq-hint">保证实时数据秒级更新</p>
            </div>
            <div class="dsi-freq-col">
              <label class="dsi-freq-label">静态数据汇聚频率（台账 / 信息 / 资源）</label>
              <select v-model="staticConvergePreset" class="pla-input dsi-freq-select">
                <option v-for="o in staticPresets" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <p class="dsi-freq-hint">定时同步，保证与源头数据一致</p>
            </div>
          </div>
          <div class="dsi-table-wrap">
            <table class="adapter-table dsi-sum-table">
              <thead>
                <tr>
                  <th>数据类型</th>
                  <th>汇聚方式</th>
                  <th>频率</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in freqSummaryRows" :key="idx">
                  <td>{{ row.dataType }}</td>
                  <td>{{ row.method }}</td>
                  <td>{{ row.freq }}</td>
                  <td><span class="dsi-pill-run">{{ row.status }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <footer class="dsi-modal-foot">
          <button type="button" class="action-btn" @click="closeModal">取消</button>
          <button type="button" class="action-btn primary" @click="saveFreqAndClose">保存并关闭</button>
        </footer>
      </div>
    </div>

    <div
      v-if="activeModal === 'quality'"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsi-m-q-title"
      @click.self="closeModal"
    >
      <div class="adapter-modal dsi-modal-mid" @click.stop>
        <header class="adapter-modal-head dsi-modal-head-tune">
          <h4 id="dsi-m-q-title">数据质量自动校验</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeModal">×</button>
        </header>
        <div class="adapter-modal-body dsi-modal-scroll">
          <p class="dsi-quality-lead">
            汇聚过程自动完成数据初步校验，过滤无效、重复数据，提升数据资源池质量
          </p>
          <ul class="dsi-rule-list">
            <li v-for="r in qualityRules" :key="r.key" class="dsi-rule-row">
              <button type="button" class="dsi-rule-btn" @click="toggleQualityRule(r.key)">
                <span class="dsi-rule-name">{{ r.label }}</span>
                <span :class="['dsi-pill-rule', r.on ? 'dsi-pill-rule--on' : 'dsi-pill-rule--off']">
                  {{ r.on ? "已开启" : "已关闭" }}
                </span>
              </button>
            </li>
          </ul>
          <p v-if="allQualityRulesOn" class="dsi-quality-foot">
            <span class="dsi-ok-icon" aria-hidden="true">✓</span>
            数据校验规则已启用，数据质量达标率 99.8%
          </p>
          <p v-else class="dsi-quality-foot dsi-quality-foot--warn">
            <span class="dsi-warn-dot" aria-hidden="true">!</span>
            部分校验规则已关闭，达标率将随实际汇聚结果动态评估
          </p>
        </div>
        <footer class="dsi-modal-foot">
          <button type="button" class="action-btn" @click="closeModal">关闭</button>
          <button type="button" class="action-btn primary" @click="saveConfig">保存规则</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dsi-head {
  margin-bottom: 0;
}

.dsi-hub {
  margin-top: 14px;
}

.dsi-hub-lead {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
}

.dsi-kpi-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.dsi-kpi {
  flex: 1 1 120px;
  min-width: 100px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  text-align: center;
}

.dsi-kpi-val {
  display: block;
  font-size: 18px;
  font-weight: 700;
  color: #1e40af;
}

.dsi-kpi-lbl {
  font-size: 11px;
  color: #64748b;
  margin-top: 4px;
  display: block;
}

.dsi-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  margin-bottom: 18px;
}

.dsi-table-wrap--compact :deep(.adapter-table) {
  font-size: 13px;
}

.dsi-sum-table {
  margin: 0;
  width: 100%;
}

.dsi-pill-run {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

.dsi-launch-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (min-width: 900px) {
  .dsi-launch-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.dsi-tile-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 14px 16px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  font: inherit;
}

.dsi-tile-btn:hover {
  border-color: #93c5fd;
  box-shadow: 0 4px 12px rgba(30, 64, 175, 0.08);
}

.dsi-tile-icon {
  font-size: 22px;
  line-height: 1;
}

.dsi-tile-label {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.dsi-tile-sub {
  font-size: 12px;
  color: #94a3b8;
}

.dsi-inline-hint {
  margin: 14px 0 0;
  font-size: 13px;
  color: #047857;
}

/* modal head title size override */
.dsi-modal-head-tune :deep(h4),
.adapter-modal-head.dsi-modal-head-tune h4 {
  margin: 0;
  font-size: 17px !important;
  font-weight: 600;
  color: #0f172a;
}

.dsi-modal-wide {
  width: min(920px, 100%) !important;
}

.dsi-modal-mid {
  width: min(640px, 100%) !important;
}

.dsi-modal-scroll {
  max-height: min(72vh, 620px);
  overflow-y: auto;
}

.dsi-modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid #e8edf4;
  background: #fafbfc;
}

.dsi-modal-lead {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
}

.dsi-card-grid {
  display: grid;
  gap: 12px;
}

.dsi-card-grid--6 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.dsi-card-grid--4 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 700px) {
  .dsi-card-grid--6 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 480px) {
  .dsi-card-grid--6,
  .dsi-card-grid--4 {
    grid-template-columns: 1fr;
  }
}

.dsi-card {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px;
  background: #fafbfc;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 110px;
}

.dsi-card-top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dsi-card-icon {
  font-size: 22px;
  line-height: 1;
}

.dsi-card-icon--mono {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(145deg, #e0f2fe, #dbeafe);
  color: #1d4ed8;
  font-size: 16px;
  font-weight: 700;
}

.dsi-card-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #1e3a8a;
}

.dsi-card-desc {
  margin: 0;
  flex: 1;
  font-size: 11px;
  line-height: 1.5;
  color: #64748b;
}

.dsi-badge {
  align-self: flex-start;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  font-weight: 500;
}

.dsi-badge--ok,
.dsi-badge--ext {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

.dsi-foot--modal {
  margin-top: 16px;
  padding-top: 14px;
}

.dsi-foot {
  font-size: 12px;
  line-height: 1.6;
  color: #475569;
}

.dsi-foot-ok {
  margin: 8px 0 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: #047857;
  font-weight: 500;
}

.dsi-ok-icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #10b981;
  color: #fff;
  font-size: 11px;
}

.dsi-freq-cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

@media (max-width: 560px) {
  .dsi-freq-cols {
    grid-template-columns: 1fr;
  }
}

.dsi-freq-label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: #334155;
  margin-bottom: 6px;
}

.dsi-freq-select {
  width: 100%;
}

.dsi-freq-hint {
  margin: 4px 0 0;
  font-size: 12px;
  color: #94a3b8;
}

.dsi-quality-lead {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
  color: #94a3b8;
}

.dsi-rule-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
}

.dsi-rule-row + .dsi-rule-row {
  border-top: 1px solid #e2e8f0;
}

.dsi-rule-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border: none;
  background: #fafbfc;
  cursor: pointer;
  text-align: left;
  font: inherit;
}

.dsi-rule-btn:hover {
  background: #f1f5f9;
}

.dsi-rule-name {
  font-size: 13px;
  color: #334155;
}

.dsi-pill-rule {
  flex-shrink: 0;
  font-size: 11px;
  padding: 2px 10px;
  border-radius: 999px;
  font-weight: 500;
}

.dsi-pill-rule--on {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

.dsi-pill-rule--off {
  background: #f1f5f9;
  color: #64748b;
  border: 1px solid #e2e8f0;
}

.dsi-quality-foot {
  margin: 14px 0 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #047857;
}

.dsi-quality-foot--warn {
  color: #b45309;
}

.dsi-warn-dot {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fbbf24;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
</style>
