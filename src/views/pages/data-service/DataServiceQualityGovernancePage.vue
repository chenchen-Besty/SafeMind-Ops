<script setup>
import { onMounted, ref, watch } from "vue";
import { DATA_SERVICE_MODULE } from "./dataServiceMenus.js";
import { qualitySharedAnomalies } from "./dataServiceQualityShared.js";

const governanceModalOpen = ref(false);
const anomalies = qualitySharedAnomalies;

const governanceRows = ref([
  { type: "缺失数据补全", count: 3, status: "待处理", progress: "0%" },
  { type: "错误数据修正", count: 2, status: "待处理", progress: "0%" },
  { type: "重复数据删除", count: 5, status: "待处理", progress: "0%" },
  { type: "过期数据清理", count: 12, status: "待处理", progress: "0%" },
]);

const processSteps = [
  { step: 1, title: "缺失数据补全", sub: "自动/人工补全信息" },
  { step: 2, title: "错误数据修正", sub: "校验并修正错误" },
  { step: 3, title: "重复数据删除", sub: "去重保留有效信息" },
  { step: 4, title: "过期数据归档", sub: "清理/归档历史数据" },
];

const standardItems = [
  "建立统一数据质量管控标准",
  "定期开展数据治理工作",
  "自动生成数据质量报告",
  "持续优化平台数据质量，确保数据合规可用",
];

function openGovernanceModal() {
  governanceModalOpen.value = true;
}
function closeGovernanceModal() {
  governanceModalOpen.value = false;
}

function syncGovernanceFromAnomalies() {
  const pick = (kind) => anomalies.value.find((a) => a.kind === kind);
  const parseNum = (desc) => {
    const m = String(desc).match(/(\d+)\s*(条|台|人)/);
    return m ? Number(m[1]) : 0;
  };
  const rows = governanceRows.value;
  const apply = (idx, kind) => {
    const a = pick(kind);
    const n = a ? parseNum(a.desc) : 0;
    rows[idx].count = n;
    if (n === 0) {
      rows[idx].status = "已完成";
      rows[idx].progress = "100%";
    } else {
      rows[idx].status = "待处理";
      rows[idx].progress = "0%";
    }
  };
  apply(0, "缺失数据");
  apply(1, "错误数据");
  apply(2, "重复数据");
  apply(3, "过期数据");
}

watch(anomalies, syncGovernanceFromAnomalies, { deep: true });
onMounted(() => {
  syncGovernanceFromAnomalies();
});
</script>

<template>
  <article class="panel adapter-page-head dsq-head">
    <div>
      <h3>数据治理</h3>
      <p>{{ DATA_SERVICE_MODULE }} &gt; 数据质量监控与治理 &gt; 数据治理</p>
    </div>
    <button type="button" class="action-btn dsq-head-btn" @click="openGovernanceModal">治理标准与工作流</button>
  </article>

  <article class="panel dsq-card">
    <header class="dsq-card-head">
      <h4 class="dsq-card-title">常态化数据治理流程</h4>
      <p class="dsq-card-desc">按「补全 → 修正 → 去重 → 归档」闭环推进，与异常告警联动，形成可追踪治理台账。</p>
    </header>
    <div class="dsq-flow-row">
      <article v-for="s in processSteps" :key="s.step" class="dsq-flow-card">
        <div class="dsq-flow-num" aria-hidden="true">{{ s.step }}</div>
        <h5 class="dsq-flow-title">{{ s.title }}</h5>
        <p class="dsq-flow-sub">{{ s.sub }}</p>
      </article>
    </div>
    <div class="dsq-table-wrap">
      <table class="adapter-table dsq-gov-table">
        <thead>
          <tr>
            <th>治理类型</th>
            <th>问题数量</th>
            <th>处理状态</th>
            <th>完成进度</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, idx) in governanceRows" :key="idx">
            <td>{{ r.type }}</td>
            <td>{{ r.count }} 条</td>
            <td>
              <span :class="['dsq-status-pill', r.status === '已完成' ? 'dsq-status-pill--done' : 'dsq-status-pill--pend']">
                {{ r.status }}
              </span>
            </td>
            <td>{{ r.progress }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </article>

  <article class="panel dsq-card">
    <header class="dsq-card-head">
      <h4 class="dsq-card-title">数据质量管控标准与报告</h4>
      <p class="dsq-card-desc">固化标准、例行治理、自动报告与持续优化，保障数据合规可用。</p>
    </header>
    <ul class="dsq-std-list">
      <li v-for="(line, idx) in standardItems" :key="idx" class="dsq-std-item">
        <span class="dsq-std-check" aria-hidden="true">✓</span>
        <span>{{ line }}</span>
      </li>
    </ul>
    <p class="dsq-std-foot">
      <span class="dsq-std-check dsq-std-check--lg" aria-hidden="true">✓</span>
      当前平台整体数据质量达标率：<strong>98.6%</strong>
    </p>
  </article>

  <Teleport to="body">
    <div
      v-if="governanceModalOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsq-gov-title"
      @click.self="closeGovernanceModal"
    >
      <div class="adapter-modal dsq-modal" @click.stop>
        <header class="adapter-modal-head dsq-modal-head">
          <h4 id="dsq-gov-title">数据治理标准与工作流</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeGovernanceModal">×</button>
        </header>
        <div class="adapter-modal-body dsq-modal-body">
          <p>
            进入数据质量模块后，开启全方位质量监控，指标涵盖<strong>完整性、准确性、一致性、时效性、合法性</strong>；系统自动识别<strong>缺失、错误、重复、过期、违规</strong>数据并告警，推送数据管理员及时处理。
          </p>
          <p>
            常态化治理包括：对缺失数据<strong>补全</strong>、错误数据<strong>修正</strong>、重复数据<strong>删除或合并</strong>、过期数据<strong>归档清理</strong>；建立企业数据质量管控标准与治理流程，定期开展治理专项与复盘，形成<strong>数据质量报告</strong>，持续优化平台数据质量，确保数据符合使用与合规标准。
          </p>
        </div>
        <footer class="dsq-modal-foot">
          <button type="button" class="action-btn primary" @click="closeGovernanceModal">知道了</button>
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

.dsq-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  margin-top: 4px;
}

.dsq-gov-table {
  margin: 0;
  width: 100%;
  font-size: 13px;
}

.dsq-status-pill {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
}

.dsq-status-pill--pend {
  background: #fef3c7;
  color: #b45309;
  border: 1px solid #fcd34d;
}

.dsq-status-pill--done {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

.dsq-flow-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

@media (max-width: 900px) {
  .dsq-flow-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 480px) {
  .dsq-flow-row {
    grid-template-columns: 1fr;
  }
}

.dsq-flow-card {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 16px 14px 14px;
  background: #fafbfc;
  text-align: center;
}

.dsq-flow-num {
  width: 36px;
  height: 36px;
  margin: 0 auto 10px;
  border-radius: 50%;
  background: linear-gradient(145deg, #2563eb, #1d4ed8);
  color: #fff;
  font-size: 16px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.25);
}

.dsq-flow-title {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.dsq-flow-sub {
  margin: 0;
  font-size: 12px;
  color: #64748b;
  line-height: 1.45;
}

.dsq-std-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.dsq-std-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 0;
  font-size: 14px;
  color: #334155;
  line-height: 1.55;
  border-bottom: 1px solid #f1f5f9;
}

.dsq-std-item:last-of-type {
  border-bottom: none;
}

.dsq-std-check {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #22c55e;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
}

.dsq-std-check--lg {
  width: 22px;
  height: 22px;
  font-size: 12px;
  margin-top: 0;
}

.dsq-std-foot {
  margin: 16px 0 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #047857;
  font-weight: 500;
}

.dsq-std-foot strong {
  font-size: 16px;
  font-weight: 700;
}

.dsq-modal {
  width: min(720px, 100%) !important;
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
</style>
