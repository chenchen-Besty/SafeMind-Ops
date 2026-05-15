<script setup>
import { computed, ref } from "vue";
import { DATA_SERVICE_MODULE } from "./dataServiceMenus.js";
import { qualitySharedAnomalies } from "./dataServiceQualityShared.js";

const dimensions = [
  { key: "complete", label: "数据完整性", value: "99.2%", tone: "good", sub: "完整无缺漏" },
  { key: "accurate", label: "数据准确性", value: "98.7%", tone: "good", sub: "错误率极低" },
  { key: "consistent", label: "数据一致性", value: "99.5%", tone: "good", sub: "跨系统一致" },
  { key: "timely", label: "数据时效性", value: "92.3%", tone: "warn", sub: "部分数据延期" },
  { key: "legal", label: "数据合法性", value: "100%", tone: "good", sub: "合规无违规" },
];

const anomalies = qualitySharedAnomalies;
const pendingCount = computed(() => anomalies.value.length);

const monitorHelpOpen = ref(false);
const processModal = ref(null);
const processNote = ref("");

function openMonitorHelp() {
  monitorHelpOpen.value = true;
}
function closeMonitorHelp() {
  monitorHelpOpen.value = false;
}

function openProcess(row) {
  processModal.value = row;
  processNote.value = "";
}
function closeProcess() {
  processModal.value = null;
  processNote.value = "";
}
function submitProcess() {
  const id = processModal.value?.id;
  if (!id) return;
  anomalies.value = anomalies.value.filter((x) => x.id !== id);
  closeProcess();
}
</script>

<template>
  <article class="panel adapter-page-head dsq-head">
    <div>
      <h3>数据质量监控</h3>
      <p>{{ DATA_SERVICE_MODULE }} &gt; 数据质量监控与治理 &gt; 数据质量监控</p>
    </div>
    <button type="button" class="action-btn dsq-head-btn" @click="openMonitorHelp">监控说明</button>
  </article>

  <article class="panel dsq-card">
    <header class="dsq-card-head">
      <div>
        <h4 class="dsq-card-title">数据质量全景监控</h4>
        <p class="dsq-card-desc">
          全方位监控数据完整性、准确性、一致性、时效性、合法性，自动识别异常数据并告警推送。
        </p>
      </div>
    </header>
    <div class="dsq-metric-row">
      <article
        v-for="d in dimensions"
        :key="d.key"
        class="dsq-metric"
        :class="d.tone === 'warn' ? 'dsq-metric--warn' : 'dsq-metric--good'"
      >
        <p class="dsq-metric-label">{{ d.label }}</p>
        <p class="dsq-metric-value">{{ d.value }}</p>
        <p class="dsq-metric-sub">{{ d.sub }}</p>
      </article>
    </div>
  </article>

  <article class="panel dsq-card">
    <header class="dsq-card-head dsq-card-head--split">
      <div>
        <h4 class="dsq-card-title">异常数据自动识别与告警</h4>
        <p class="dsq-card-desc">针对缺失、错误、重复、过期、违规数据自动识别并标记，推送数据管理员处理。</p>
      </div>
      <span class="dsq-pending">共 {{ pendingCount }} 条待处理异常</span>
    </header>

    <ul v-if="anomalies.length" class="dsq-alert-list">
      <li v-for="row in anomalies" :key="row.id" class="dsq-alert-item" :class="`dsq-alert-item--${row.tone}`">
        <div class="dsq-alert-accent" aria-hidden="true" />
        <div class="dsq-alert-body">
          <span class="dsq-alert-kind">{{ row.kind }}</span>
          <p class="dsq-alert-text">{{ row.desc }}</p>
        </div>
        <button
          type="button"
          class="dsq-process-btn"
          :class="row.tone === 'danger' ? 'dsq-process-btn--danger' : 'dsq-process-btn--warn'"
          @click="openProcess(row)"
        >
          立即处理
        </button>
      </li>
    </ul>
    <p v-else class="dsq-empty">当前无待处理异常，监控任务运行正常。</p>
  </article>

  <Teleport to="body">
    <div
      v-if="monitorHelpOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsq-mon-help"
      @click.self="closeMonitorHelp"
    >
      <div class="adapter-modal dsq-modal" @click.stop>
        <header class="adapter-modal-head dsq-modal-head">
          <h4 id="dsq-mon-help">数据质量监控说明</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeMonitorHelp">×</button>
        </header>
        <div class="adapter-modal-body dsq-modal-body">
          <p>
            开启全方位数据质量监控，指标涵盖<strong>完整性、准确性、一致性、时效性、合法性</strong>；针对缺失、错误、重复、过期、违规数据自动识别、标记告警，推送至数据管理员及时处理。
          </p>
        </div>
        <footer class="dsq-modal-foot">
          <button type="button" class="action-btn primary" @click="closeMonitorHelp">知道了</button>
        </footer>
      </div>
    </div>

    <div
      v-if="processModal"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsq-p-title"
      @click.self="closeProcess"
    >
      <div class="adapter-modal dsq-modal dsq-modal--narrow" @click.stop>
        <header class="adapter-modal-head dsq-modal-head">
          <h4 id="dsq-p-title">处理异常：{{ processModal?.kind }}</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeProcess">×</button>
        </header>
        <div class="adapter-modal-body dsq-modal-body">
          <p class="dsq-process-detail">{{ processModal.desc }}</p>
          <label class="dsq-field">
            <span>处理说明（可选）</span>
            <textarea v-model="processNote" class="dsq-textarea" rows="3" placeholder="记录处理措施，便于审计与复盘" />
          </label>
        </div>
        <footer class="dsq-modal-foot">
          <button type="button" class="action-btn" @click="closeProcess">取消</button>
          <button type="button" class="action-btn primary" @click="submitProcess">标记已处理</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dsq-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 0;
}

.dsq-head-btn {
  flex-shrink: 0;
}

.dsq-card {
  margin-top: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 18px 20px 20px;
  background: #fff;
}

.dsq-card-head {
  margin-bottom: 16px;
}

.dsq-card-head--split {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.dsq-card-title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
}

.dsq-card-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
}

.dsq-pending {
  font-size: 13px;
  font-weight: 600;
  color: #dc2626;
  white-space: nowrap;
}

.dsq-metric-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 1100px) {
  .dsq-metric-row {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .dsq-metric-row {
    grid-template-columns: 1fr 1fr;
  }
}

.dsq-metric {
  border-radius: 10px;
  padding: 14px 12px;
  text-align: center;
  border: 1px solid #e2e8f0;
}

.dsq-metric--good {
  background: linear-gradient(180deg, #f0fdf4 0%, #fff 55%);
}

.dsq-metric--good .dsq-metric-value {
  color: #15803d;
}

.dsq-metric--warn {
  background: linear-gradient(180deg, #fffbeb 0%, #fff 55%);
  border-color: #fde68a;
}

.dsq-metric--warn .dsq-metric-value {
  color: #c2410c;
}

.dsq-metric-label {
  margin: 0 0 8px;
  font-size: 12px;
  color: #64748b;
}

.dsq-metric-value {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
}

.dsq-metric-sub {
  margin: 0;
  font-size: 11px;
  color: #94a3b8;
}

.dsq-alert-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dsq-alert-item {
  display: flex;
  align-items: stretch;
  gap: 0;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
  background: #fafbfc;
}

.dsq-alert-accent {
  width: 4px;
  flex-shrink: 0;
}

.dsq-alert-item--danger .dsq-alert-accent {
  background: #ef4444;
}

.dsq-alert-item--warn .dsq-alert-accent {
  background: #ea580c;
}

.dsq-alert-body {
  flex: 1;
  padding: 12px 14px;
  min-width: 0;
}

.dsq-alert-kind {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #334155;
  margin-bottom: 4px;
}

.dsq-alert-text {
  margin: 0;
  font-size: 13px;
  color: #475569;
  line-height: 1.5;
}

.dsq-process-btn {
  flex-shrink: 0;
  align-self: center;
  margin: 8px 12px 8px 0;
  padding: 8px 14px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  color: #fff;
}

.dsq-process-btn--danger {
  background: #ef4444;
}

.dsq-process-btn--danger:hover {
  background: #dc2626;
}

.dsq-process-btn--warn {
  background: #ea580c;
}

.dsq-process-btn--warn:hover {
  background: #c2410c;
}

.dsq-empty {
  margin: 0;
  padding: 16px;
  text-align: center;
  font-size: 13px;
  color: #64748b;
  background: #f8fafc;
  border-radius: 8px;
}

.dsq-modal {
  width: min(720px, 100%) !important;
}

.dsq-modal--narrow {
  width: min(480px, 100%) !important;
}

.dsq-modal-head :deep(h4),
.adapter-modal-head.dsq-modal-head h4 {
  margin: 0;
  font-size: 17px !important;
  font-weight: 600;
  color: #0f172a;
}

.dsq-modal-body {
  max-height: min(70vh, 520px);
  overflow-y: auto;
}

.dsq-modal-body p {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.7;
  color: #334155;
}

.dsq-modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid #e8edf4;
  background: #fafbfc;
}

.dsq-process-detail {
  margin: 0 0 14px !important;
  font-weight: 500;
  color: #0f172a !important;
}

.dsq-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: #334155;
}

.dsq-textarea {
  width: 100%;
  border: 1px solid #d7e2ee;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13px;
  font-family: inherit;
  resize: vertical;
  color: #2e435a;
}
</style>
