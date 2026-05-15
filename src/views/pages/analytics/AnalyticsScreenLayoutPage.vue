<script setup>
import { onBeforeUnmount, ref, watch } from "vue";
import { useElementFullscreen } from "../../../composables/useElementFullscreen.js";
import { useSafeMindApp } from "../../../composables/useSafeMindApp.js";
import {
  SCREEN_LAYOUT_STORAGE_KEY,
  createDefaultScreenWidgets,
  loadScreenWidgetsFromStorage,
  saveScreenWidgetsToStorage,
} from "./analyticsScreenLayout.js";

const sm = useSafeMindApp();
const { targetRef: screenFsRef, isFullscreen: isScreenFullscreen, toggle: toggleScreenFullscreen, exit: exitScreenFullscreen } =
  useElementFullscreen();

const editMode = ref(false);
const widgets = ref(loadScreenWidgetsFromStorage());

const draggingId = ref(null);
const resizingId = ref(null);
const resizeHandle = ref("");
const dragStart = ref({ mx: 0, my: 0, x: 0, y: 0, w: 0, h: 0 });
const canvasRef = ref(null);

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function pctFromPx(px, total) {
  return (px / total) * 100;
}

function loadLayout() {
  widgets.value = loadScreenWidgetsFromStorage();
}

function saveLayout() {
  try {
    saveScreenWidgetsToStorage(widgets.value);
    sm.showMessage("布局已保存，下次进入将自动加载（本地存储）", "success");
  } catch {
    sm.showMessage("保存失败", "error");
  }
}

function resetLayout() {
  if (!confirm("确定恢复为系统默认布局？")) return;
  widgets.value = createDefaultScreenWidgets().map((w) => ({ ...w }));
  try {
    localStorage.removeItem(SCREEN_LAYOUT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  sm.showMessage("已恢复默认布局", "success");
}

function toggleEditMode() {
  editMode.value = !editMode.value;
  if (!editMode.value) {
    draggingId.value = null;
    resizingId.value = null;
  }
}

watch(editMode, (enabled) => {
  if (enabled && isScreenFullscreen.value) exitScreenFullscreen();
});

function finishEditing() {
  editMode.value = false;
  draggingId.value = null;
  resizingId.value = null;
  sm.showMessage("已退出布局编辑模式", "success");
}

function onCanvasPointerDown(e) {
  if (!editMode.value) return;
  const t = e.target;
  if (t && typeof t.closest === "function" && t.closest(".asl-widget")) return;
}

function getCanvasRect() {
  const el = canvasRef.value;
  if (!el) return null;
  return el.getBoundingClientRect();
}

function startDrag(e, w) {
  if (!editMode.value) return;
  e.preventDefault();
  e.stopPropagation();
  draggingId.value = w.id;
  const rect = getCanvasRect();
  if (!rect) return;
  dragStart.value = {
    mx: e.clientX,
    my: e.clientY,
    x: w.x,
    y: w.y,
    w: w.w,
    h: w.h,
  };
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp, { once: true });
}

function startResize(e, w, handle) {
  if (!editMode.value) return;
  e.preventDefault();
  e.stopPropagation();
  resizingId.value = w.id;
  resizeHandle.value = handle;
  dragStart.value = {
    mx: e.clientX,
    my: e.clientY,
    x: w.x,
    y: w.y,
    w: w.w,
    h: w.h,
  };
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp, { once: true });
}

function onPointerMove(e) {
  const rect = getCanvasRect();
  if (!rect) return;
  const dx = pctFromPx(e.clientX - dragStart.value.mx, rect.width);
  const dy = pctFromPx(e.clientY - dragStart.value.my, rect.height);

  if (draggingId.value) {
    const w = widgets.value.find((x) => x.id === draggingId.value);
    if (!w) return;
    w.x = clamp(dragStart.value.x + dx, 0, 100 - w.w);
    w.y = clamp(dragStart.value.y + dy, 0, 100 - w.h);
  } else if (resizingId.value) {
    const w = widgets.value.find((x) => x.id === resizingId.value);
    if (!w) return;
    const handle = resizeHandle.value;
    let nx = dragStart.value.x;
    let ny = dragStart.value.y;
    let nww = dragStart.value.w;
    let nhh = dragStart.value.h;

    if (handle.includes("e")) {
      nww = clamp(dragStart.value.w + dx, 12, 100 - nx);
    }
    if (handle.includes("s")) {
      nhh = clamp(dragStart.value.h + dy, 10, 100 - ny);
    }
    if (handle.includes("w")) {
      nx = clamp(dragStart.value.x + dx, 0, dragStart.value.x + dragStart.value.w - 12);
      nww = clamp(dragStart.value.w - (nx - dragStart.value.x), 12, 100 - nx);
    }
    if (handle.includes("n")) {
      ny = clamp(dragStart.value.y + dy, 0, dragStart.value.y + dragStart.value.h - 10);
      nhh = clamp(dragStart.value.h - (ny - dragStart.value.y), 10, 100 - ny);
    }

    w.x = nx;
    w.y = ny;
    w.w = nww;
    w.h = nhh;
  }
}

function onPointerUp() {
  draggingId.value = null;
  resizingId.value = null;
  resizeHandle.value = "";
  window.removeEventListener("pointermove", onPointerMove);
}

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onPointerMove);
});

function toggleMapLink(w) {
  w.mapLinked = !w.mapLinked;
  sm.showMessage(w.mapLinked ? "已关联生产区域地图" : "已取消地图关联", "success");
}

function adjustMapSize(w, delta) {
  w.mapW = clamp((w.mapW ?? 88) + delta, 40, 98);
  w.mapH = clamp((w.mapH ?? 72) + delta * 0.6, 28, 95);
}

loadLayout();

</script>

<template>
  <div class="asl-root">
  <article class="panel adapter-page-head asl-head">
    <div class="asl-head-main">
      <h3>界面布局个性化配置</h3>
      <p class="asl-breadcrumb">
        首页 &gt; {{ sm.ANALYTICS_VISUALIZATION_MODULE }} &gt; {{ sm.analyticsActiveGroupLabel }} &gt; 布局配置
      </p>
    </div>
    <div class="asl-toolbar">
      <button
        type="button"
        :class="['asl-tb-btn', 'asl-tb-btn--orange', editMode ? 'is-on' : '']"
        @click="toggleEditMode"
      >
        ✎ 布局配置
      </button>
      <button type="button" class="asl-tb-btn asl-tb-btn--green" @click="saveLayout">💾 保存配置</button>
      <button type="button" class="asl-tb-btn asl-tb-btn--white" @click="resetLayout">⟲ 重置布局</button>
      <button type="button" class="asl-tb-btn asl-tb-btn--blue" @click="finishEditing">✓ 完成编辑</button>
    </div>
  </article>

  <article class="panel asl-wrap">
    <div class="asl-wrap-head">
      <h4>可视化大屏布局编辑区</h4>
      <span v-if="editMode" class="asl-hint">编辑模式：可拖拽模块位置、拉伸调整大小</span>
      <span v-else class="asl-hint asl-hint--muted">预览模式：点击「布局配置」进入编辑</span>
      <button
        type="button"
        class="action-btn asl-fs-btn"
        :disabled="editMode"
        :title="editMode ? '请先退出布局编辑再全屏观看' : ''"
        @click="toggleScreenFullscreen"
      >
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
        <span class="asl-fs-meta">布局预览 · Esc 退出全屏</span>
        <button type="button" class="action-btn primary asl-fs-exit" @click="exitScreenFullscreen">退出全屏</button>
      </div>
      <div
        ref="canvasRef"
        class="asl-canvas"
        :class="{ 'asl-canvas--edit': editMode }"
        @pointerdown="onCanvasPointerDown"
      >
      <div
        v-for="w in widgets"
        :key="w.id"
        class="asl-widget"
        :class="{ 'asl-widget--drag': draggingId === w.id, 'asl-widget--edit': editMode }"
        :style="{
          left: w.x + '%',
          top: w.y + '%',
          width: w.w + '%',
          height: w.h + '%',
        }"
      >
        <header class="asl-widget-head" @pointerdown="startDrag($event, w)">
          <span class="asl-widget-title">{{ w.title }}</span>
          <span v-if="editMode" class="asl-widget-handle" title="拖拽">+</span>
        </header>

        <div class="asl-widget-body">
          <template v-if="w.type === 'kpi'">
            <div class="asl-kpi">
              <strong class="asl-kpi-val">98.5%</strong>
              <span class="asl-kpi-sub">设备在线率</span>
            </div>
          </template>

          <template v-else-if="w.type === 'bar'">
            <svg class="asl-mini-svg" viewBox="0 0 200 80">
              <rect x="20" y="40" width="36" height="32" fill="#3b82f6" rx="2" />
              <rect x="72" y="28" width="36" height="44" fill="#3b82f6" rx="2" />
              <rect x="124" y="35" width="36" height="37" fill="#3b82f6" rx="2" />
              <text x="32" y="78" font-size="9" fill="#94a3b8">一月</text>
              <text x="84" y="78" font-size="9" fill="#94a3b8">二月</text>
              <text x="136" y="78" font-size="9" fill="#94a3b8">三月</text>
            </svg>
          </template>

          <template v-else-if="w.type === 'risk'">
            <div class="asl-risk-toolbar">
              <button
                type="button"
                :class="['asl-map-btn', w.mapLinked ? 'is-on' : '']"
                @click.stop="toggleMapLink(w)"
              >
                📍 关联地图
              </button>
              <template v-if="w.mapLinked">
                <button type="button" class="asl-map-size" @click.stop="adjustMapSize(w, -4)">−</button>
                <button type="button" class="asl-map-size" @click.stop="adjustMapSize(w, 4)">+</button>
              </template>
            </div>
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
              <span>点击「关联地图」结合风险与区域分布</span>
            </div>
          </template>

          <template v-else-if="w.type === 'alarm'">
            <p class="asl-alarm">暂无高频报警，系统运行正常</p>
          </template>

          <template v-else-if="w.type === 'line'">
            <svg class="asl-line-svg" viewBox="0 0 360 70">
              <polyline
                fill="none"
                stroke="#fb923c"
                stroke-width="2"
                points="10,50 80,35 150,45 220,25 290,40 340,30"
              />
              <text x="40" y="65" font-size="8" fill="#64748b">生产一区</text>
              <text x="140" y="65" font-size="8" fill="#64748b">二区</text>
              <text x="240" y="65" font-size="8" fill="#64748b">装配车间</text>
              <text x="10" y="18" font-size="9" fill="#94a3b8">隐患数据</text>
            </svg>
          </template>
        </div>

        <template v-if="editMode">
          <span
            class="asl-rz asl-rz--nw"
            @pointerdown.stop="startResize($event, w, 'nw')"
          />
          <span class="asl-rz asl-rz--n" @pointerdown.stop="startResize($event, w, 'n')" />
          <span class="asl-rz asl-rz--ne" @pointerdown.stop="startResize($event, w, 'ne')" />
          <span class="asl-rz asl-rz--e" @pointerdown.stop="startResize($event, w, 'e')" />
          <span class="asl-rz asl-rz--se" @pointerdown.stop="startResize($event, w, 'se')" />
          <span class="asl-rz asl-rz--s" @pointerdown.stop="startResize($event, w, 's')" />
          <span class="asl-rz asl-rz--sw" @pointerdown.stop="startResize($event, w, 'sw')" />
          <span class="asl-rz asl-rz--w" @pointerdown.stop="startResize($event, w, 'w')" />
        </template>
      </div>
      </div>
    </div>
  </article>
  </div>
</template>

<style scoped>
.asl-root {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: calc(100vh - 72px);
}

.asl-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
}

.asl-breadcrumb {
  margin: 6px 0 0;
  font-size: 13px;
  color: #64748b;
}

.asl-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.asl-tb-btn {
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  border: 1px solid transparent;
  font-weight: 600;
}

.asl-tb-btn--orange {
  background: #fff7ed;
  border-color: #fdba74;
  color: #c2410c;
}

.asl-tb-btn--orange.is-on {
  background: #ea580c;
  border-color: #ea580c;
  color: #fff;
}

.asl-tb-btn--green {
  background: #ecfdf5;
  border-color: #6ee7b7;
  color: #047857;
}

.asl-tb-btn--white {
  background: #fff;
  border-color: #d3deea;
  color: #375678;
}

.asl-tb-btn--blue {
  background: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.asl-wrap {
  margin-top: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.asl-wrap-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  flex-shrink: 0;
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

.asl-fs-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.asl-screen-fs {
  display: flex;
  flex-direction: column;
  flex: 1;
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
  flex: 1;
  width: 100%;
  min-height: max(820px, calc(100vh - 220px));
  background: linear-gradient(165deg, #0f172a 0%, #1e293b 48%, #0b1224 100%);
  border-radius: 12px;
  border: 1px solid #1e3a5f;
  overflow: hidden;
}

.asl-canvas--edit {
  outline: 2px dashed rgba(148, 163, 184, 0.35);
  outline-offset: -2px;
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

.asl-widget--edit {
  border-color: rgba(96, 165, 250, 0.45);
}

.asl-widget--drag {
  opacity: 0.92;
  z-index: 20;
}

.asl-widget-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  background: rgba(15, 23, 42, 0.65);
  border-bottom: 1px solid rgba(51, 65, 85, 0.6);
  cursor: grab;
  user-select: none;
}

.asl-widget--edit .asl-widget-head {
  cursor: grab;
}

.asl-widget-title {
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
}

.asl-widget-handle {
  color: #94a3b8;
  font-weight: 700;
  font-size: 14px;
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

.asl-mini-svg {
  width: 100%;
  height: auto;
  max-height: 120px;
}

.asl-risk-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.asl-map-btn {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid #475569;
  background: rgba(51, 65, 85, 0.6);
  color: #e2e8f0;
  font-size: 12px;
  cursor: pointer;
}

.asl-map-btn.is-on {
  border-color: #38bdf8;
  color: #7dd3fc;
}

.asl-map-size {
  width: 26px;
  height: 26px;
  border-radius: 4px;
  border: 1px solid #475569;
  background: rgba(30, 41, 59, 0.9);
  color: #e2e8f0;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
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

.asl-line-svg {
  width: 100%;
  height: auto;
}

.asl-rz {
  position: absolute;
  width: 10px;
  height: 10px;
  background: #38bdf8;
  border: 1px solid #0ea5e9;
  border-radius: 2px;
  z-index: 5;
}

.asl-rz--nw {
  top: -5px;
  left: -5px;
  cursor: nwse-resize;
}
.asl-rz--n {
  top: -5px;
  left: 50%;
  transform: translateX(-50%);
  cursor: ns-resize;
}
.asl-rz--ne {
  top: -5px;
  right: -5px;
  cursor: nesw-resize;
}
.asl-rz--e {
  top: 50%;
  right: -5px;
  transform: translateY(-50%);
  cursor: ew-resize;
}
.asl-rz--se {
  bottom: -5px;
  right: -5px;
  cursor: nwse-resize;
}
.asl-rz--s {
  bottom: -5px;
  left: 50%;
  transform: translateX(-50%);
  cursor: ns-resize;
}
.asl-rz--sw {
  bottom: -5px;
  left: -5px;
  cursor: nesw-resize;
}
.asl-rz--w {
  top: 50%;
  left: -5px;
  transform: translateY(-50%);
  cursor: ew-resize;
}
</style>
