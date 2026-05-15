<script setup>
import { computed, ref, watch } from "vue";
import { useSafeMindApp } from "../../../composables/useSafeMindApp.js";

const sm = useSafeMindApp();

/** ---------- 筛选条件 ---------- */
const dataType = ref("fault");
const dataTypeOptions = [
  { value: "fault", label: "设备故障数据" },
  { value: "hazard", label: "隐患分布数据" },
  { value: "accident", label: "事故统计数据" },
  { value: "training", label: "培训完成数据" },
];

const timeRange = ref("30d");
const timeRangeOptions = [
  { value: "7d", label: "近7天" },
  { value: "30d", label: "近30天" },
  { value: "90d", label: "近90天" },
  { value: "ytd", label: "本年累计" },
];

const areaScope = ref("all");
const areaScopeOptions = [
  { value: "all", label: "全企业" },
  { value: "z1", label: "生产一区" },
  { value: "z2", label: "生产二区" },
  { value: "asm", label: "装配车间" },
  { value: "storage", label: "仓储区域" },
];

const deviceScope = ref("all");
const deviceScopeOptions = [
  { value: "all", label: "全部设备" },
  { value: "rotating", label: "旋转设备" },
  { value: "electrical", label: "电气类" },
  { value: "pressure", label: "压力容器" },
];

/** ---------- 图表状态 ---------- */
const chartBuilt = ref(false);
const chartKind = ref("bar");
const chartKinds = [
  { id: "bar", label: "柱状图", icon: "▤" },
  { id: "line", label: "折线图", icon: "╱" },
  { id: "pie", label: "饼图", icon: "◔" },
  { id: "radar", label: "雷达图", icon: "◇" },
];

const showChartTitle = ref(true);
const showDataLabels = ref(true);
const smoothLine = ref(false);
const showLegend = ref(false);

const chartTitleText = ref("数据可视化图表");
const legendLabel = computed(() => {
  const m = {
    fault: "故障次数",
    hazard: "隐患数量",
    accident: "事故件数",
    training: "培训人次",
  };
  return m[dataType.value] || "数值";
});

/** 数据集（随筛选联动变化） */
const categories = ["生产一区", "生产二区", "装配车间", "仓储区域", "办公区"];

const mainSeries = ref([]);
const trendSeries = ref([]);

function hashSeed(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function buildDataset() {
  const key = `${dataType.value}|${timeRange.value}|${areaScope.value}|${deviceScope.value}`;
  const seed = hashSeed(key);

  const scale = timeRange.value === "7d" ? 0.85 : timeRange.value === "90d" ? 1.12 : timeRange.value === "ytd" ? 1.25 : 1;
  const areaBias =
    areaScope.value === "all" ? 1 : areaScope.value === "z1" ? 1.15 : areaScope.value === "z2" ? 1.08 : 0.92;

  const baseVals = [28, 16, 32, 9, 4];
  const jitter = (i) => ((seed >> (i * 3)) % 7) - 3;

  mainSeries.value = categories.map((name, i) => {
    let v = Math.round((baseVals[i] + jitter(i)) * scale * areaBias);
    v = Math.max(1, v);
    return {
      name,
      value: v,
      detail: `${name}：在「${dataTypeOptions.find((d) => d.value === dataType.value)?.label}」口径下，本期计数 ${v}。`,
    };
  });

  const months = ["1月", "2月", "3月", "4月", "5月", "6月"];
  trendSeries.value = months.map((m, i) => ({
    name: m,
    value: Math.max(4, Math.round((12 + ((seed + i * 11) % 15)) * scale * 0.8)),
  }));
}

function runGenerate() {
  buildDataset();
  chartBuilt.value = true;
  sm.showMessage("已根据筛选条件生成可视化数据", "success");
}

watch([dataType, timeRange, areaScope, deviceScope], () => {
  if (!chartBuilt.value) return;
  buildDataset();
  sm.showMessage("筛选条件已变更，图表已联动更新", "success");
});

const trendPolylinePoints = computed(() => {
  const ts = trendSeries.value;
  if (!ts.length) return "";
  const maxV = Math.max(...ts.map((x) => x.value), 1);
  const n = ts.length;
  return ts
    .map((t, i) => {
      const x = 40 + (n <= 1 ? 260 : (i / (n - 1)) * 520);
      const y = 110 - (t.value / maxV) * 90;
      return `${x},${y}`;
    })
    .join(" ");
});

const trendPointsGeom = computed(() => {
  const ts = trendSeries.value;
  if (!ts.length) return [];
  const maxV = Math.max(...ts.map((x) => x.value), 1);
  const n = ts.length;
  return ts.map((t, i) => ({
    ...t,
    cx: 40 + (n <= 1 ? 260 : (i / (n - 1)) * 520),
    cy: 110 - (t.value / maxV) * 90,
    i,
  }));
});

const colorPalettes = [
  ["#3b82f6", "#22c55e", "#f97316", "#ef4444", "#94a3b8"],
  ["#6366f1", "#14b8a6", "#eab308", "#db2777", "#64748b"],
  ["#0ea5e9", "#84cc16", "#f59e0b", "#dc2626", "#78716c"],
];
const paletteIndex = ref(0);
const activePalette = computed(() => colorPalettes[paletteIndex.value % colorPalettes.length]);

function cycleColors() {
  paletteIndex.value++;
}

const chartSize = ref("md");
const sizePresets = ["sm", "md", "lg"];
function cycleSize() {
  const i = sizePresets.indexOf(chartSize.value);
  chartSize.value = sizePresets[(i + 1) % sizePresets.length];
}

const chartAreaClass = computed(() => {
  if (chartSize.value === "sm") return "avp-chart-area avp-chart-area--sm";
  if (chartSize.value === "lg") return "avp-chart-area avp-chart-area--lg";
  return "avp-chart-area avp-chart-area--md";
});

/** ---------- SVG 几何计算 ---------- */
const viewW = 640;
const viewH = 320;

const pad = computed(() => ({
  l: 48,
  r: 24,
  t: showChartTitle.value ? 56 : 36,
  b: 48,
}));

const barGeom = computed(() => {
  const p = pad.value;
  const vals = mainSeries.value.map((x) => x.value);
  const maxV = Math.max(8, ...vals, 1);
  const n = vals.length || 1;
  const bw = ((viewW - p.l - p.r) / n) * 0.55;
  const gap = (viewW - p.l - p.r) / n;
  return vals.map((v, i) => ({
    x: p.l + gap * i + (gap - bw) / 2,
    y: p.t + ((maxV - v) / maxV) * (viewH - p.t - p.b),
    w: bw,
    h: (v / maxV) * (viewH - p.t - p.b),
    value: v,
    idx: i,
  }));
});

const maxMainVal = computed(() => Math.max(8, ...mainSeries.value.map((x) => x.value), 1));

const lineGeom = computed(() => {
  const p = pad.value;
  const pts = mainSeries.value;
  const maxV = maxMainVal.value;
  const n = pts.length;
  const gw = viewW - p.l - p.r;
  return pts.map((point, i) => ({
    x: p.l + (n <= 1 ? gw / 2 : (i / (n - 1)) * gw),
    y: p.t + ((maxV - point.value) / maxV) * (viewH - p.t - p.b),
    ...point,
    i,
  }));
});

const linePathD = computed(() => {
  const pts = lineGeom.value;
  if (!pts.length) return "";
  if (smoothLine.value && pts.length > 1) {
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const cx = (prev.x + cur.x) / 2;
      d += ` Q ${prev.x} ${prev.y} ${cx} ${(prev.y + cur.y) / 2}`;
      d += ` T ${cur.x} ${cur.y}`;
    }
    return d;
  }
  return pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
});

const pieGeom = computed(() => {
  const data = mainSeries.value;
  const sum = data.reduce((s, x) => s + x.value, 0) || 1;
  let a0 = -Math.PI / 2;
  const cx = viewW / 2;
  const cy = viewH / 2 + 10;
  const r = Math.min(viewW, viewH) * 0.28;
  return data.map((item, i) => {
    const angle = (item.value / sum) * Math.PI * 2;
    const a1 = a0 + angle;
    const large = angle > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const path =
      sum <= 0
        ? ""
        : `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} Z`;
    const slice = { path, item, i, midAngle: (a0 + a1) / 2 };
    a0 = a1;
    return slice;
  });
});

const radarGeom = computed(() => {
  const data = mainSeries.value;
  const n = data.length || 5;
  const cx = viewW / 2;
  const cy = viewH / 2 + 8;
  const maxR = Math.min(viewW, viewH) * 0.36;
  const maxV = maxMainVal.value;
  const pts = data.map((d, i) => {
    const ang = -Math.PI / 2 + (i * (2 * Math.PI)) / n;
    const rr = maxR * (d.value / maxV);
    return {
      x: cx + rr * Math.cos(ang),
      y: cy + rr * Math.sin(ang),
      lx: cx + maxR * Math.cos(ang),
      ly: cy + maxR * Math.sin(ang),
      ...d,
      i,
    };
  });
  const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
  return { pts, poly, cx, cy, maxR, n };
});

/** ---------- 交互 ---------- */
const detailOpen = ref(false);
const detailPayload = ref(null);

function openDetail(entry) {
  detailPayload.value = entry;
  detailOpen.value = true;
}

/** ---------- 导出 ---------- */
async function exportExcel() {
  if (!chartBuilt.value) {
    sm.showMessage("请先生成可视化图表", "error");
    return;
  }
  const XLSX = await import("xlsx");
  const header = [["类别", "数值", "筛选口径"]];
  const ctx = `${dataTypeOptions.find((d) => d.value === dataType.value)?.label} / ${timeRangeOptions.find((t) => t.value === timeRange.value)?.label}`;
  const body = mainSeries.value.map((r) => [r.name, r.value, ctx]);
  const trendH = [["月份", "趋势值（联动）"]];
  const trendB = trendSeries.value.map((r) => [r.name, r.value]);
  const ws1 = XLSX.utils.aoa_to_sheet([["主图表数据"], [], ...header, ...body]);
  const ws2 = XLSX.utils.aoa_to_sheet([["联动趋势"], [], ...trendH, ...trendB]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws1, "图表数据");
  XLSX.utils.book_append_sheet(wb, ws2, "联动趋势");
  const fname = `数据可视化_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fname);
  sm.showMessage(`已导出 ${fname}`, "success");
}

function exportChartImage() {
  if (!chartBuilt.value) {
    sm.showMessage("请先生成可视化图表", "error");
    return;
  }
  const svg = document.getElementById("avp-export-svg");
  if (!svg) {
    sm.showMessage("未找到图表节点", "error");
    return;
  }
  const clone = svg.cloneNode(true);
  const xml = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `数据可视化图表_${chartKind.value}.svg`;
  a.click();
  URL.revokeObjectURL(url);
  sm.showMessage("已下载 SVG 矢量图（可用设计工具转 PNG）", "success");
}

function shareLink() {
  const path = "/analytics-visualization/statistics-deep/viz-present";
  const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${path}`;
  navigator.clipboard.writeText(url).then(
    () => sm.showMessage("图表页面链接已复制到剪贴板", "success"),
    () => sm.showMessage("复制失败，请手动复制地址栏链接", "error")
  );
}
</script>

<template>
  <article class="panel adapter-page-head avp-head">
    <div>
      <h3>数据可视化呈现</h3>
      <p class="avp-breadcrumb">
        {{ sm.ANALYTICS_VISUALIZATION_MODULE }} &gt; {{ sm.analyticsActiveGroupLabel }} &gt; 数据可视化呈现
      </p>
    </div>
  </article>

  <!-- 筛选 -->
  <article class="panel avp-panel">
    <div class="panel-head">
      <h4>可视化数据范围筛选</h4>
    </div>
    <div class="avp-filter-grid">
      <label class="avp-field">
        <span>数据类型</span>
        <select v-model="dataType" class="avp-select">
          <option v-for="o in dataTypeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>
      <label class="avp-field">
        <span>时间范围</span>
        <select v-model="timeRange" class="avp-select">
          <option v-for="o in timeRangeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>
      <label class="avp-field">
        <span>区域/车间</span>
        <select v-model="areaScope" class="avp-select">
          <option v-for="o in areaScopeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>
      <label class="avp-field">
        <span>设备类型</span>
        <select v-model="deviceScope" class="avp-select">
          <option v-for="o in deviceScopeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>
    </div>
    <div class="avp-gen-row">
      <button type="button" class="avp-gen-btn" @click="runGenerate">
        <span class="avp-gen-ico" aria-hidden="true">⟳</span>
        生成可视化图表
      </button>
    </div>
  </article>

  <!-- 图表区 -->
  <article class="panel avp-panel avp-chart-panel">
    <div class="panel-head">
      <h4>图表展示与操作</h4>
    </div>

    <div v-if="!chartBuilt" class="avp-placeholder">
      <p>请先在上方选择数据范围，点击「生成可视化图表」。</p>
    </div>

    <div v-else class="avp-chart-layout">
      <aside class="avp-chart-side">
        <p class="avp-side-title">选择图表类型</p>
        <div class="avp-type-grid">
          <button
            v-for="k in chartKinds"
            :key="k.id"
            type="button"
            :class="['avp-type-btn', chartKind === k.id ? 'is-active' : '']"
            @click="chartKind = k.id"
          >
            <span class="avp-type-ico">{{ k.icon }}</span>
            {{ k.label }}
          </button>
        </div>

        <p class="avp-side-title">图表个性化设置</p>
        <div class="avp-check-list">
          <label class="avp-check"><input v-model="showChartTitle" type="checkbox" /><span>显示标题</span></label>
          <label class="avp-check"><input v-model="showDataLabels" type="checkbox" /><span>显示数据标签</span></label>
          <label class="avp-check"><input v-model="smoothLine" type="checkbox" /><span>平滑曲线</span></label>
          <label class="avp-check"><input v-model="showLegend" type="checkbox" /><span>图例显示</span></label>
        </div>

        <label v-if="showChartTitle" class="avp-field avp-field--full">
          <span>图表标题</span>
          <input v-model.trim="chartTitleText" type="text" class="avp-select" />
        </label>
      </aside>

      <div class="avp-chart-main">
        <div class="avp-chart-toolbar">
          <button type="button" class="action-btn" title="切换图表区域高度" @click="cycleSize">⛶ 调整大小</button>
          <button type="button" class="action-btn" @click="cycleColors">🎨 切换颜色</button>
          <button type="button" class="action-btn primary" @click="exportChartImage">导出图表</button>
          <button type="button" class="action-btn" @click="exportExcel">导出 Excel</button>
          <button type="button" class="action-btn" @click="shareLink">分享</button>
        </div>

        <p class="avp-linkage-hint">
          筛选条件变更后主图与下方联动图将同步刷新；点击柱/折线点/扇区/雷达顶点可查看明细。
        </p>

        <div :class="chartAreaClass">
          <svg
            id="avp-export-svg"
            class="avp-svg"
            :viewBox="`0 0 ${viewW} ${viewH}`"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="100%" height="100%" fill="#fafafa" />

            <text v-if="showChartTitle" x="320" y="28" text-anchor="middle" font-size="16" font-weight="700" fill="#0f172a">
              {{ chartTitleText }}
            </text>

            <template v-if="chartKind === 'bar'">
              <line
                :x1="pad.l"
                :y1="viewH - pad.b"
                :x2="viewW - pad.r"
                :y2="viewH - pad.b"
                stroke="#cbd5e1"
                stroke-width="1"
              />
              <g v-for="(g, gi) in barGeom" :key="'b-' + gi">
                <rect
                  :x="g.x"
                  :y="g.y"
                  :width="g.w"
                  :height="g.h"
                  :fill="activePalette[gi % activePalette.length]"
                  stroke="#fff"
                  stroke-width="1"
                  class="avp-hit"
                  @click="openDetail(mainSeries[gi])"
                />
                <text
                  v-if="showDataLabels"
                  :x="g.x + g.w / 2"
                  :y="g.y - 6"
                  text-anchor="middle"
                  font-size="11"
                  fill="#334155"
                >
                  {{ mainSeries[gi]?.value }}
                </text>
                <text
                  :x="g.x + g.w / 2"
                  :y="viewH - pad.b + 18"
                  text-anchor="middle"
                  font-size="10"
                  fill="#64748b"
                >
                  {{ mainSeries[gi]?.name }}
                </text>
              </g>
              <text :x="18" :y="pad.t + 8" font-size="11" fill="#94a3b8">{{ legendLabel }}</text>
            </template>

            <template v-else-if="chartKind === 'line'">
              <line
                :x1="pad.l"
                :y1="viewH - pad.b"
                :x2="viewW - pad.r"
                :y2="viewH - pad.b"
                stroke="#cbd5e1"
              />
              <path
                :d="linePathD"
                fill="none"
                stroke="#2563eb"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <circle
                v-for="p in lineGeom"
                :key="'ln-' + p.i"
                :cx="p.x"
                :cy="p.y"
                r="5"
                fill="#1d4ed8"
                stroke="#fff"
                stroke-width="1"
                class="avp-hit"
                @click="openDetail(p)"
              />
              <text
                v-for="p in lineGeom"
                :key="'lt-' + p.i"
                v-show="showDataLabels"
                :x="p.x"
                :y="p.y - 12"
                text-anchor="middle"
                font-size="11"
                fill="#334155"
              >
                {{ p.value }}
              </text>
              <text
                v-for="p in lineGeom"
                :key="'lx-' + p.i"
                :x="p.x"
                :y="viewH - pad.b + 18"
                text-anchor="middle"
                font-size="10"
                fill="#64748b"
              >
                {{ p.name }}
              </text>
            </template>

            <template v-else-if="chartKind === 'pie'">
              <g v-for="(s, si) in pieGeom" :key="'p-' + si">
                <path
                  v-if="s.path"
                  :d="s.path"
                  :fill="activePalette[si % activePalette.length]"
                  stroke="#fff"
                  stroke-width="2"
                  class="avp-hit"
                  @click="openDetail(s.item)"
                />
                <text
                  v-if="showDataLabels && s.path"
                  :x="320 + 110 * Math.cos(s.midAngle)"
                  :y="175 + 110 * Math.sin(s.midAngle)"
                  text-anchor="middle"
                  font-size="11"
                  fill="#1e293b"
                >
                  {{ s.item?.value }}
                </text>
              </g>
              <text x="320" y="28" text-anchor="middle" font-size="12" fill="#64748b">{{ legendLabel }} · 占比分布</text>
            </template>

            <template v-else-if="chartKind === 'radar'">
              <g v-for="vp in radarGeom.pts" :key="'rg-' + vp.i">
                <line
                  :x1="radarGeom.cx"
                  :y1="radarGeom.cy"
                  :x2="vp.lx"
                  :y2="vp.ly"
                  stroke="#e2e8f0"
                  stroke-width="1"
                />
                <text
                  :x="vp.lx + (vp.lx - radarGeom.cx) * 0.22"
                  :y="vp.ly + (vp.ly - radarGeom.cy) * 0.22"
                  text-anchor="middle"
                  font-size="10"
                  fill="#475569"
                >
                  {{ vp.name }}
                </text>
              </g>
              <polygon
                v-if="radarGeom.poly"
                :points="radarGeom.poly"
                fill="rgba(37,99,235,0.25)"
                stroke="#2563eb"
                stroke-width="2"
              />
              <circle
                v-for="p in radarGeom.pts"
                :key="'rp-' + p.i"
                :cx="p.x"
                :cy="p.y"
                r="5"
                fill="#1d4ed8"
                class="avp-hit"
                @click="openDetail(p)"
              />
            </template>

            <rect
              v-if="showLegend"
              x="420"
              y="44"
              width="180"
              height="36"
              fill="#fff"
              stroke="#e2e8f0"
              rx="6"
            />
            <text v-if="showLegend" x="432" y="66" font-size="12" fill="#334155">
              ■ {{ legendLabel }}
            </text>
          </svg>
        </div>

        <!-- 联动副图：月度趋势 -->
        <div class="avp-subchart">
          <p class="avp-subchart-title">联动 · 月度趋势（随筛选同步）</p>
          <svg class="avp-svg avp-svg--sub" viewBox="0 0 600 140" xmlns="http://www.w3.org/2000/svg">
            <rect width="100%" height="100%" fill="#f8fafc" />
            <polyline :points="trendPolylinePoints" fill="none" stroke="#0ea5e9" stroke-width="2" />
            <circle
              v-for="tp in trendPointsGeom"
              :key="'tr-' + tp.i"
              :cx="tp.cx"
              :cy="tp.cy"
              r="4"
              fill="#0284c7"
              class="avp-hit"
              @click="
                openDetail({
                  name: tp.name + '趋势',
                  value: tp.value,
                  detail: '联动趋势序列上的数据点。',
                })
              "
            />
            <text
              v-for="tp in trendPointsGeom"
              :key="'tx-' + tp.i"
              :x="tp.cx"
              y="130"
              text-anchor="middle"
              font-size="9"
              fill="#64748b"
            >
              {{ tp.name }}
            </text>
          </svg>
        </div>
      </div>
    </div>
  </article>

  <Teleport to="body">
    <div v-if="detailOpen" class="adapter-modal-mask" @click.self="detailOpen = false">
      <article class="adapter-modal avp-detail-modal">
        <header class="adapter-modal-head">
          <h4>数据明细</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="detailOpen = false">×</button>
        </header>
        <div class="adapter-modal-body">
          <p v-if="detailPayload" class="avp-detail-text">
            <strong>{{ detailPayload.name }}</strong>
            · 数值 {{ detailPayload.value }}
          </p>
          <p v-if="detailPayload?.detail" class="avp-detail-text">{{ detailPayload.detail }}</p>
        </div>
        <footer class="adapter-modal-foot">
          <button type="button" class="action-btn primary" @click="detailOpen = false">关闭</button>
        </footer>
      </article>
    </div>
  </Teleport>
</template>

<style scoped>
.avp-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.avp-breadcrumb {
  margin: 6px 0 0;
  font-size: 13px;
  color: #64748b;
}

.avp-panel {
  margin-top: 12px;
}

.avp-filter-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

@media (max-width: 1024px) {
  .avp-filter-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 560px) {
  .avp-filter-grid {
    grid-template-columns: 1fr;
  }
}

.avp-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: #334155;
}

.avp-field--full {
  margin-top: 12px;
}

.avp-select {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid #d3deea;
  font-size: 14px;
}

.avp-gen-row {
  margin-top: 18px;
}

.avp-gen-btn {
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

.avp-gen-btn:hover {
  filter: brightness(1.05);
}

.avp-gen-ico {
  font-size: 15px;
}

.avp-placeholder {
  padding: 36px 20px;
  text-align: center;
  color: #64748b;
  font-size: 14px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px dashed #cbd5e1;
}

.avp-chart-layout {
  display: grid;
  grid-template-columns: minmax(220px, 260px) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

@media (max-width: 900px) {
  .avp-chart-layout {
    grid-template-columns: 1fr;
  }
}

.avp-chart-side {
  padding: 4px 4px 12px;
  border-right: 1px solid #e2e8f0;
}

@media (max-width: 900px) {
  .avp-chart-side {
    border-right: none;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 16px;
  }
}

.avp-side-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
}

.avp-type-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 18px;
}

.avp-type-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  border-radius: 10px;
  border: 2px solid #e2e8f0;
  background: #fff;
  cursor: pointer;
  font-size: 13px;
  color: #475569;
}

.avp-type-btn.is-active {
  border-color: #2563eb;
  color: #1d4ed8;
  background: #eff6ff;
  font-weight: 600;
}

.avp-type-ico {
  font-size: 18px;
  opacity: 0.85;
}

.avp-check-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.avp-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #475569;
  cursor: pointer;
}

.avp-check input {
  accent-color: #2563eb;
}

.avp-chart-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.avp-linkage-hint {
  margin: 0 0 12px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
}

.avp-chart-area {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
}

.avp-chart-area--sm .avp-svg {
  height: 220px;
}

.avp-chart-area--md .avp-svg {
  height: 300px;
}

.avp-chart-area--lg .avp-svg {
  height: 400px;
}

.avp-svg {
  width: 100%;
  display: block;
}

.avp-hit {
  cursor: pointer;
}

.avp-hit:hover {
  opacity: 0.92;
}

.avp-subchart {
  margin-top: 14px;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
}

.avp-subchart-title {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}

.avp-svg--sub {
  height: 140px;
}

.avp-detail-modal {
  max-width: 440px;
}

.avp-detail-text {
  margin: 0 0 10px;
  font-size: 14px;
  line-height: 1.55;
  color: #334155;
}
</style>
