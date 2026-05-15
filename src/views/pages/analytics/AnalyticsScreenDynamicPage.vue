<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useElementFullscreen } from "../../../composables/useElementFullscreen.js";
import { useSafeMindApp } from "../../../composables/useSafeMindApp.js";
import { loadScreenWidgetsFromStorage } from "./analyticsScreenLayout.js";

const sm = useSafeMindApp();
const { targetRef: screenFsRef, isFullscreen: isScreenFullscreen, toggle: toggleScreenFullscreen, exit: exitScreenFullscreen } =
  useElementFullscreen();

const widgets = ref(loadScreenWidgetsFromStorage());

/** ---------- 筛选（左侧） ---------- */
const filterTime = ref("30d");
const filterArea = ref("all");
const filterDevice = ref("all");

const filterTimeOptions = [
  { value: "today", label: "今日" },
  { value: "7d", label: "近7天" },
  { value: "30d", label: "近30天" },
  { value: "ytd", label: "本年累计" },
];
const filterAreaOptions = [
  { value: "all", label: "全企业" },
  { value: "z1", label: "生产一区" },
  { value: "z2", label: "生产二区" },
  { value: "asm", label: "装配车间" },
];
const filterDeviceOptions = [
  { value: "all", label: "全部设备" },
  { value: "rotating", label: "旋转设备" },
  { value: "electrical", label: "电气类" },
  { value: "pressure", label: "压力容器" },
];

/** ---------- 刷新设置 ---------- */
const refreshSettingsOpen = ref(false);
const autoRefresh = ref(true);
const refreshIntervalSec = ref(30);
const refreshIntervalOptions = [
  { value: 10, label: "每 10 秒" },
  { value: 30, label: "每 30 秒" },
  { value: 60, label: "每 1 分钟" },
];

const lastRefreshAt = ref("");
const latencyMs = ref(0);
const refreshing = ref(false);
let refreshTimerId = null;
let streamTimerId = null;

/** ---------- 大屏数据 ---------- */
const equipmentOnlineRate = ref(98.5);
const hazardBars = ref([]);
const trendPoints = ref([]);

const activeAlarms = ref([]);

const drillOpen = ref(false);
const drillTitle = ref("");
const drillRows = ref([]);
const drillLevel = ref(0);

const alarmDetailOpen = ref(false);
const alarmDetail = ref(null);

function hashSeed(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function buildDemoData() {
  const key = `${filterTime.value}|${filterArea.value}|${filterDevice.value}`;
  const seed = hashSeed(key);
  const areas = [
    { id: "z1", name: "生产一区" },
    { id: "z2", name: "生产二区" },
    { id: "asm", name: "装配车间" },
    { id: "storage", name: "仓储区域" },
  ];
  const filtered =
    filterArea.value === "all" ? areas : areas.filter((a) => a.id === filterArea.value || filterArea.value === "storage");

  hazardBars.value = (filtered.length ? filtered : areas).map((a, i) => {
    const base = [28, 16, 32, 9][i % 4];
    const v = Math.max(3, base + ((seed >> (i * 2)) % 9) - 4);
    return { id: a.id, name: a.name, value: v };
  });

  trendPoints.value = [12, 15, 11, 18, 14, 16, 13].map((base, i) => ({
    label: `${i + 1}日`,
    value: Math.max(4, base + ((seed + i) % 6) - 2),
  }));

  const rate = 97.5 + ((seed % 20) / 10);
  equipmentOnlineRate.value = Math.round(rate * 10) / 10;

  evaluateAlarms();
}

function evaluateAlarms() {
  const next = [];
  if (equipmentOnlineRate.value < 98) {
    next.push({
      id: "al-kpi",
      module: "关键设备运行状态",
      title: "设备在线率低于阈值",
      device: "全厂监测汇总",
      value: `${equipmentOnlineRate.value}%`,
      threshold: "≥ 98%",
      time: new Date().toLocaleString("zh-CN"),
      cleared: false,
    });
  }
  const hot = hazardBars.value.find((b) => b.value >= 30);
  if (hot) {
    next.push({
      id: `al-hz-${hot.id}`,
      module: "事故统计分析",
      title: `${hot.name} 隐患数量偏高`,
      device: `${hot.name} · 多设备汇总`,
      value: String(hot.value),
      threshold: "< 30",
      time: new Date().toLocaleString("zh-CN"),
      cleared: false,
    });
  }
  activeAlarms.value = next.filter((a) => !a.cleared);
}

function syncLayoutFromStorage() {
  widgets.value = loadScreenWidgetsFromStorage();
}

async function pullData({ manual = false } = {}) {
  if (refreshing.value) return;
  refreshing.value = true;
  const t0 = performance.now();
  await new Promise((r) => setTimeout(r, 180 + Math.random() * 520));
  syncLayoutFromStorage();
  buildDemoData();
  latencyMs.value = Math.round(performance.now() - t0);
  lastRefreshAt.value = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  refreshing.value = false;
  if (manual) sm.showMessage("大屏数据已手动刷新", "success");
}

function applyFilters() {
  pullData();
  sm.showMessage("已按筛选条件更新大屏", "success");
}

function resetFilters() {
  filterTime.value = "30d";
  filterArea.value = "all";
  filterDevice.value = "all";
  pullData();
  sm.showMessage("筛选已重置为默认", "success");
}

function scheduleAutoRefresh() {
  if (refreshTimerId) clearInterval(refreshTimerId);
  refreshTimerId = null;
  if (!autoRefresh.value) return;
  refreshTimerId = setInterval(() => pullData(), refreshIntervalSec.value * 1000);
}

function onAutoRefreshChange() {
  scheduleAutoRefresh();
}

function onIntervalChange() {
  scheduleAutoRefresh();
}

function manualRefresh() {
  pullData({ manual: true });
}

function openAlarmDetail(alarm) {
  alarmDetail.value = alarm;
  alarmDetailOpen.value = true;
}

function clearAlarm(alarm) {
  alarm.cleared = true;
  activeAlarms.value = activeAlarms.value.filter((a) => a.id !== alarm.id);
  alarmDetailOpen.value = false;
  sm.showMessage("告警已清除", "success");
}

const workshopDevices = {
  z1: [
    { name: "1# 压缩机", hazards: 5, progress: "已闭环 4 / 在办 1" },
    { name: "循环泵 A", hazards: 3, progress: "已闭环 2 / 在办 1" },
  ],
  z2: [
    { name: "2# 风机", hazards: 4, progress: "已闭环 3 / 在办 1" },
    { name: "配电柜 B3", hazards: 2, progress: "已闭环 2" },
  ],
  asm: [
    { name: "装配线机械臂", hazards: 6, progress: "已闭环 5 / 在办 1" },
    { name: "输送带 C2", hazards: 2, progress: "已闭环 1 / 在办 1" },
  ],
  storage: [{ name: "叉车通道监控", hazards: 2, progress: "已闭环 2" }],
};

function openDrillFromBar(bar) {
  drillLevel.value = 1;
  drillTitle.value = `${bar.name} · 设备隐患明细（下钻）`;
  drillRows.value = (workshopDevices[bar.id] || []).map((d) => ({
    ...d,
    area: bar.name,
  }));
  drillOpen.value = true;
}

function openDeviceDrill(row) {
  drillLevel.value = 2;
  drillTitle.value = `${row.name} · 隐患处理进度`;
  drillRows.value = [
    { label: "所属区域", value: row.area },
    { label: "隐患条数", value: String(row.hazards) },
    { label: "处理进度", value: row.progress },
    { label: "最近更新", value: new Date().toLocaleString("zh-CN") },
  ];
}

function closeDrill() {
  drillOpen.value = false;
  drillLevel.value = 0;
}

const hasActiveAlarm = computed(() => activeAlarms.value.length > 0);

function isWidgetAlarm(w) {
  if (w.id === "w-kpi") return activeAlarms.value.some((a) => a.id === "al-kpi");
  if (w.id === "w-bar") return activeAlarms.value.some((a) => a.id.startsWith("al-hz"));
  return false;
}

const trendPolylinePoints = computed(() => {
  const pts = trendPoints.value;
  if (!pts.length) return "10,50 80,35 150,45 220,25 290,40 340,30";
  const maxV = Math.max(...pts.map((t) => t.value), 1);
  const n = pts.length;
  return pts
    .map((p, i) => {
      const x = 10 + (n <= 1 ? 170 : (i / (n - 1)) * 330);
      const y = 60 - (p.value / maxV) * 45;
      return `${x},${y}`;
    })
    .join(" ");
});

const maxBar = computed(() => Math.max(...hazardBars.value.map((b) => b.value), 1));

watch([filterTime, filterArea, filterDevice], () => {
  if (!lastRefreshAt.value) return;
  pullData();
});

onMounted(async () => {
  await pullData();
  scheduleAutoRefresh();
  streamTimerId = setInterval(() => {
    if (!autoRefresh.value) return;
    const jitter = (Math.random() - 0.5) * 0.4;
    equipmentOnlineRate.value = Math.round((equipmentOnlineRate.value + jitter) * 10) / 10;
    evaluateAlarms();
  }, 2000);
});

onBeforeUnmount(() => {
  if (refreshTimerId) clearInterval(refreshTimerId);
  if (streamTimerId) clearInterval(streamTimerId);
});
</script>

<template>
  <div class="asd-root">
    <article class="panel adapter-page-head asd-head">
      <div class="asd-head-main">
        <h3>动态更新与交互</h3>
        <p class="asd-breadcrumb">
          {{ sm.ANALYTICS_VISUALIZATION_MODULE }} &gt; {{ sm.analyticsActiveGroupLabel }} &gt; 安全数据可视化大屏
        </p>
        <p class="asd-stream-meta">
          实时链路延迟约 <strong>{{ latencyMs }}</strong> ms（秒级以内）· 最近刷新 {{ lastRefreshAt || "—" }}
          <span v-if="refreshing" class="asd-stream-pulse">采集中…</span>
        </p>
      </div>
      <div class="asd-head-actions">
        <details class="asd-refresh-details" :open="refreshSettingsOpen" @toggle="refreshSettingsOpen = $event.target.open">
          <summary class="action-btn primary asd-refresh-summary">刷新设置</summary>
          <div class="asd-refresh-panel">
            <label class="asd-check">
              <input v-model="autoRefresh" type="checkbox" @change="onAutoRefreshChange" />
              <span>自动刷新</span>
            </label>
            <label class="asd-field">
              <span>刷新频率</span>
              <select v-model.number="refreshIntervalSec" class="asd-select" :disabled="!autoRefresh" @change="onIntervalChange">
                <option v-for="o in refreshIntervalOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
            </label>
            <button type="button" class="action-btn" :disabled="autoRefresh" @click="manualRefresh">手动刷新</button>
            <p class="asd-refresh-hint">进入大屏后自动采集传输数据；未勾选自动刷新时请使用手动刷新。</p>
          </div>
        </details>
      </div>
    </article>

    <div class="asd-body">
      <aside class="panel asd-filter">
        <h4>筛选</h4>
        <label class="asd-field">
          <span>时间</span>
          <select v-model="filterTime" class="asd-select">
            <option v-for="o in filterTimeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </label>
        <label class="asd-field">
          <span>区域</span>
          <select v-model="filterArea" class="asd-select">
            <option v-for="o in filterAreaOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </label>
        <label class="asd-field">
          <span>设备类型</span>
          <select v-model="filterDevice" class="asd-select">
            <option v-for="o in filterDeviceOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </label>
        <div class="asd-filter-actions">
          <button type="button" class="action-btn primary" @click="applyFilters">应用筛选</button>
          <button type="button" class="action-btn" @click="resetFilters">重置筛选</button>
        </div>
      </aside>

      <section class="panel asd-screen">
        <div class="asl-wrap-head">
          <h4>可视化大屏展示区</h4>
          <span class="asl-hint asl-hint--muted">布局与「界面布局个性化配置」一致，保存后自动同步</span>
          <button type="button" class="action-btn asl-fs-btn" @click="toggleScreenFullscreen">
            {{ isScreenFullscreen ? "退出全屏" : "全屏观看" }}
          </button>
        </div>
        <div
          ref="screenFsRef"
          class="asl-screen-fs"
          :class="{ 'asl-screen-fs--active': isScreenFullscreen }"
        >
          <div v-if="isScreenFullscreen" class="asl-fs-bar">
            <span class="asl-fs-title">安全数据可视化大屏</span>
            <span class="asl-fs-meta">最近刷新 {{ lastRefreshAt || "—" }} · 延迟 {{ latencyMs }} ms</span>
            <button type="button" class="action-btn primary asl-fs-exit" @click="exitScreenFullscreen">退出全屏</button>
          </div>
          <div class="asl-canvas">
          <div
            v-for="w in widgets"
            :key="w.id"
            class="asl-widget"
            :class="{ 'asl-widget--alarm': isWidgetAlarm(w) }"
            :style="{
              left: w.x + '%',
              top: w.y + '%',
              width: w.w + '%',
              height: w.h + '%',
            }"
          >
            <header class="asl-widget-head">
              <span class="asl-widget-title">{{ w.title }}</span>
            </header>
            <div class="asl-widget-body">
              <template v-if="w.type === 'kpi'">
                <div class="asl-kpi">
                  <strong class="asl-kpi-val">{{ equipmentOnlineRate }}%</strong>
                  <span class="asl-kpi-sub">设备在线率</span>
                </div>
              </template>

              <template v-else-if="w.type === 'bar'">
                <svg class="asl-mini-svg" viewBox="0 0 200 80">
                  <g v-for="(b, i) in hazardBars" :key="b.id">
                    <rect
                      :x="16 + i * 44"
                      :y="72 - (b.value / maxBar) * 52"
                      width="32"
                      :height="(b.value / maxBar) * 52"
                      fill="#3b82f6"
                      rx="2"
                      class="asd-hit"
                      @click="openDrillFromBar(b)"
                    />
                    <text :x="32 + i * 44" y="78" text-anchor="middle" font-size="8" fill="#94a3b8">
                      {{ b.name.length > 4 ? b.name.slice(0, 4) : b.name }}
                    </text>
                  </g>
                </svg>
              </template>

              <template v-else-if="w.type === 'risk'">
                <div
                  v-if="w.mapLinked"
                  class="asl-map"
                  :style="{ width: (w.mapW ?? 88) + '%', height: (w.mapH ?? 72) + '%' }"
                >
                  <div class="asl-map-grid">
                    <span class="asl-cell asl-cell--h">一区</span>
                    <span class="asl-cell asl-cell--m">二区</span>
                    <span class="asl-cell asl-cell--l">仓储</span>
                    <span class="asl-cell asl-cell--m">装配</span>
                  </div>
                  <p class="asl-map-cap">生产区域关联地图</p>
                </div>
                <div v-else class="asl-map-placeholder">
                  <span>未关联生产区域地图（可在布局配置页设置）</span>
                </div>
              </template>

              <template v-else-if="w.type === 'alarm'">
                <p v-if="!hasActiveAlarm" class="asl-alarm">暂无高频报警，系统运行正常</p>
                <ul v-else class="asd-alarm-list">
                  <li
                    v-for="al in activeAlarms"
                    :key="al.id"
                    class="asd-alarm-item asd-alarm-blink"
                    @click="openAlarmDetail(al)"
                  >
                    <strong>{{ al.module }}</strong> — {{ al.title }}
                  </li>
                </ul>
              </template>

              <template v-else-if="w.type === 'line'">
                <svg class="asl-line-svg" viewBox="0 0 360 70">
                  <polyline fill="none" stroke="#fb923c" stroke-width="2" :points="trendPolylinePoints" />
                  <text x="40" y="65" font-size="8" fill="#64748b">生产一区</text>
                  <text x="140" y="65" font-size="8" fill="#64748b">二区</text>
                  <text x="240" y="65" font-size="8" fill="#64748b">装配车间</text>
                  <text x="10" y="18" font-size="9" fill="#94a3b8">隐患数据</text>
                </svg>
              </template>
            </div>
          </div>
          </div>
        </div>
      </section>
    </div>

    <Teleport to="body">
      <div v-if="alarmDetailOpen && alarmDetail" class="adapter-modal-mask" @click.self="alarmDetailOpen = false">
        <article class="adapter-modal asd-modal">
          <header class="adapter-modal-head">
            <h4>异常告警详情</h4>
            <button type="button" class="modal-close-btn" aria-label="关闭" @click="alarmDetailOpen = false">×</button>
          </header>
          <div class="adapter-modal-body">
            <dl class="asd-dl">
              <dt>模块</dt>
              <dd>{{ alarmDetail.module }}</dd>
              <dt>异常设备</dt>
              <dd>{{ alarmDetail.device }}</dd>
              <dt>异常数值</dt>
              <dd>{{ alarmDetail.value }}</dd>
              <dt>阈值</dt>
              <dd>{{ alarmDetail.threshold }}</dd>
              <dt>发生时间</dt>
              <dd>{{ alarmDetail.time }}</dd>
            </dl>
          </div>
          <footer class="adapter-modal-foot">
            <button type="button" class="action-btn" @click="clearAlarm(alarmDetail)">清除告警</button>
            <button type="button" class="action-btn primary" @click="alarmDetailOpen = false">关闭</button>
          </footer>
        </article>
      </div>

      <div v-if="drillOpen" class="adapter-modal-mask" @click.self="closeDrill">
        <article class="adapter-modal asd-modal asd-modal--wide">
          <header class="adapter-modal-head">
            <h4>{{ drillTitle }}</h4>
            <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeDrill">×</button>
          </header>
          <div class="adapter-modal-body">
            <table v-if="drillLevel === 1" class="priority-config-table pla-table">
              <thead>
                <tr>
                  <th>设备</th>
                  <th>隐患数</th>
                  <th>处理进度</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in drillRows" :key="row.name">
                  <td>{{ row.name }}</td>
                  <td>{{ row.hazards }}</td>
                  <td>{{ row.progress }}</td>
                  <td>
                    <button type="button" class="action-btn" @click="openDeviceDrill(row)">下钻</button>
                  </td>
                </tr>
              </tbody>
            </table>
            <dl v-else class="asd-dl">
              <template v-for="row in drillRows" :key="row.label">
                <dt>{{ row.label }}</dt>
                <dd>{{ row.value }}</dd>
              </template>
            </dl>
          </div>
          <footer class="adapter-modal-foot">
            <button type="button" class="action-btn primary" @click="closeDrill">关闭</button>
          </footer>
        </article>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.asd-root {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.asd-breadcrumb {
  margin: 6px 0 0;
  font-size: 13px;
  color: #64748b;
}

.asd-stream-meta {
  margin: 8px 0 0;
  font-size: 12px;
  color: #475569;
}

.asd-stream-pulse {
  margin-left: 8px;
  color: #16a34a;
}

.asd-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
}

.asd-refresh-details {
  position: relative;
}

.asd-refresh-summary {
  list-style: none;
  cursor: pointer;
}

.asd-refresh-summary::-webkit-details-marker {
  display: none;
}

.asd-refresh-panel {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  width: 260px;
  padding: 12px;
  background: #fff;
  border: 1px solid #d3deea;
  border-radius: 10px;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.12);
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.asd-refresh-hint {
  margin: 0;
  font-size: 11px;
  color: #64748b;
  line-height: 1.45;
}

.asd-body {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

@media (max-width: 900px) {
  .asd-body {
    grid-template-columns: 1fr;
  }
}

.asd-filter h4 {
  margin: 0 0 12px;
  font-size: 14px;
}

.asd-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #334155;
}

.asd-select {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid #d3deea;
  font-size: 14px;
}

.asd-filter-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.asd-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.asd-screen {
  padding: 12px;
  overflow: hidden;
}

.asl-wrap-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.asl-wrap-head h4 {
  margin: 0;
  font-size: 15px;
}

.asl-hint {
  font-size: 12px;
  color: #ea580c;
}

.asl-hint--muted {
  color: #64748b;
}

.asl-fs-btn {
  margin-left: auto;
}

.asl-screen-fs {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.asl-screen-fs--active {
  background: #0b1224;
}

.asl-screen-fs:fullscreen,
.asl-screen-fs:-webkit-full-screen {
  width: 100%;
  height: 100%;
  padding: 12px;
  box-sizing: border-box;
  background: #0b1224;
}

.asl-screen-fs--active:not(:fullscreen):not(:-webkit-full-screen) {
  position: fixed;
  inset: 0;
  z-index: 12000;
  padding: 12px;
}

.asl-fs-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
  margin-bottom: 10px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(51, 65, 85, 0.75);
}

.asl-fs-title {
  font-size: 14px;
  font-weight: 600;
  color: #e2e8f0;
}

.asl-fs-meta {
  font-size: 12px;
  color: #94a3b8;
}

.asl-fs-exit {
  margin-left: auto;
}

.asl-screen-fs:fullscreen .asl-canvas,
.asl-screen-fs:-webkit-full-screen .asl-canvas,
.asl-screen-fs--active .asl-canvas {
  flex: 1;
  min-height: 0;
  height: auto;
}

.asl-canvas {
  position: relative;
  width: 100%;
  min-height: max(820px, calc(100vh - 260px));
  background: linear-gradient(165deg, #0f172a 0%, #1e293b 48%, #0b1224 100%);
  border-radius: 12px;
  border: 1px solid #1e3a5f;
  overflow: hidden;
}

.asl-widget {
  position: absolute;
  display: flex;
  flex-direction: column;
  background: rgba(30, 41, 59, 0.92);
  border: 1px solid rgba(71, 85, 105, 0.65);
  border-radius: 10px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  min-width: 120px;
  min-height: 80px;
}

.asl-widget--alarm {
  animation: asd-alarm-flash 1.2s ease-in-out infinite;
  border-color: #ef4444;
}

@keyframes asd-alarm-flash {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.35);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(239, 68, 68, 0.15);
  }
}

.asl-widget-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  background: rgba(15, 23, 42, 0.65);
  border-bottom: 1px solid rgba(51, 65, 85, 0.6);
}

.asl-widget-title {
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
}

.asl-widget-body {
  flex: 1;
  padding: 10px;
  overflow: auto;
  min-height: 0;
}

.asl-kpi {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 72px;
}

.asl-kpi-val {
  font-size: 28px;
  color: #4ade80;
  font-weight: 800;
}

.asl-kpi-sub {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 6px;
}

.asl-mini-svg,
.asl-line-svg {
  width: 100%;
  height: auto;
  max-height: 140px;
}

.asl-map {
  margin: 0 auto;
  border-radius: 8px;
  border: 1px solid rgba(56, 189, 248, 0.35);
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px;
}

.asl-map-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  width: 100%;
  flex: 1;
  min-height: 48px;
}

.asl-cell {
  border-radius: 4px;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0f172a;
  font-weight: 600;
}

.asl-cell--h {
  background: rgba(239, 68, 68, 0.65);
}

.asl-cell--m {
  background: rgba(251, 191, 36, 0.75);
}

.asl-cell--l {
  background: rgba(74, 222, 128, 0.65);
}

.asl-map-cap {
  margin: 8px 0 0;
  font-size: 11px;
  color: #94a3b8;
  text-align: center;
}

.asl-map-placeholder {
  font-size: 12px;
  color: #64748b;
  padding: 12px 8px;
  text-align: center;
}

.asl-alarm {
  margin: 0;
  font-size: 14px;
  color: #fb923c;
  text-align: center;
  padding: 16px 8px;
}

.asd-hit {
  cursor: pointer;
}

.asd-hit:hover {
  opacity: 0.88;
}

.asd-alarm-ok {
  color: #fb923c;
  font-size: 14px;
  padding: 8px 0;
}

.asd-alarm-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.asd-alarm-item {
  padding: 10px 12px;
  margin-bottom: 8px;
  border-radius: 8px;
  background: rgba(127, 29, 29, 0.35);
  border: 1px solid #ef4444;
  color: #fecaca;
  font-size: 13px;
  cursor: pointer;
}

.asd-alarm-blink {
  animation: asd-alarm-flash 1s ease-in-out infinite;
}

.asd-dl {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 8px 12px;
  font-size: 13px;
  margin: 0;
}

.asd-dl dt {
  color: #64748b;
  margin: 0;
}

.asd-dl dd {
  margin: 0;
  color: #1e293b;
}

.asd-modal {
  max-width: 480px;
}

.asd-modal--wide {
  max-width: 640px;
}

:global(body.asl-screen-fs-lock) {
  overflow: hidden;
}
</style>
