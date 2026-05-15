<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { DATA_SERVICE_MODULE } from "./dataServiceMenus.js";

const STORAGE_KEY = "data-service-storage-config-v1";
const RECOVERY_LOG_KEY = "data-service-recovery-logs-v1";
const RECOVERY_LOG_MAX = 50;

const importanceOptions = [
  { value: "core", label: "核心业务" },
  { value: "important", label: "重要" },
  { value: "normal", label: "一般" },
];

const frequencyOptions = [
  { value: "high", label: "高频（实时/准实时）" },
  { value: "mid", label: "中频" },
  { value: "low", label: "低频（归档倾向）" },
];

const targetOptions = [
  { value: "highspeed", label: "高速数据库集群" },
  { value: "capacity", label: "大容量存储服务器" },
];

/** 根据类型、重要程度、访问频率推导默认存储目标（两档） */
function defaultTargetForRow(row) {
  if (row.category === "backup" || row.category === "archive") return "capacity";
  if (row.frequency === "high") return "highspeed";
  if (row.frequency === "low") return "capacity";
  if (row.frequency === "mid") {
    if (row.importance === "core" || row.importance === "important") return "highspeed";
    return "capacity";
  }
  return "capacity";
}

const storageRows = ref([
  {
    id: "r1",
    category: "ops",
    dataType: "生产监控、工艺与产量数据",
    importance: "core",
    frequency: "high",
    target: "highspeed",
    autoTarget: true,
  },
  {
    id: "r2",
    category: "ops",
    dataType: "安全预警、隐患与风险数据",
    importance: "core",
    frequency: "high",
    target: "highspeed",
    autoTarget: true,
  },
  {
    id: "r3",
    category: "ops",
    dataType: "设备运行工况与预测维护数据",
    importance: "important",
    frequency: "mid",
    target: "highspeed",
    autoTarget: true,
  },
  {
    id: "r4",
    category: "ops",
    dataType: "人员定位、轨迹与合规记录",
    importance: "important",
    frequency: "mid",
    target: "highspeed",
    autoTarget: true,
  },
  {
    id: "r5",
    category: "ops",
    dataType: "培训、考核与资源数据",
    importance: "normal",
    frequency: "mid",
    target: "capacity",
    autoTarget: true,
  },
  {
    id: "r6",
    category: "archive",
    dataType: "历史归档与统计分析结果",
    importance: "normal",
    frequency: "low",
    target: "capacity",
    autoTarget: true,
  },
  {
    id: "r7",
    category: "backup",
    dataType: "备份镜像与灾备副本",
    importance: "core",
    frequency: "low",
    target: "capacity",
    autoTarget: true,
  },
]);

const backupRealtime = ref(true);
const backupScheduled = ref(true);
const scheduleGranularity = ref("daily");
const scheduleOptions = [
  { value: "daily", label: "每日" },
  { value: "weekly", label: "每周" },
  { value: "monthly", label: "每月" },
];

const backupFull = ref(true);
const backupIncremental = ref(true);

const remoteBackupHost = ref("dr-backup-01.safemind.internal");
const remoteBackupRegion = ref("异地机房 B · 独立备份域");

const retentionGeneralYears = ref(1);
const retentionCoreYears = ref(3);

const saveHint = ref("");
const saveError = ref("");
const policyModalOpen = ref(false);
const backupModalOpen = ref(false);
const recoverModalOpen = ref(false);
const recoverLogModalOpen = ref(false);
const recoverLogExpandId = ref(null);
const recoverStep = ref(1);
const recoverRunning = ref(false);
const recoverProgress = ref(0);
const recoverError = ref("");
const recoverSuccess = ref("");

const lossReasonOptions = [
  { value: "delete", label: "数据误删" },
  { value: "corrupt", label: "数据损坏" },
  { value: "failure", label: "系统故障导致丢失" },
];

const backupFileOptions = [
  {
    id: "bf1",
    name: "FULL_core_20260512_0200.bak",
    scope: "核心业务库 · 全量",
    time: "2026-04-12 02:00",
    size: "18.2 GB",
    node: "dr-backup-01",
  },
  {
    id: "bf2",
    name: "INCR_ops_20260513_0600.zip",
    scope: "生产与安全数据 · 增量",
    time: "2026-04-13 06:00",
    size: "620 MB",
    node: "dr-backup-01",
  },
  {
    id: "bf3",
    name: "FULL_archive_20260501_0300.tar",
    scope: "归档与报表 · 全量",
    time: "2026-04-01 03:00",
    size: "42.8 GB",
    node: "异地机房 B",
  },
];

const lossReason = ref("delete");
const selectedBackupId = ref(backupFileOptions[0].id);
const recoveryOperator = ref("");
const recoveryOpNote = ref("");

const verifyComplete = ref(false);
const verifyAccuracy = ref(false);
const verifyBiz = ref(false);

const recoveryLogs = ref([]);

const selectedBackup = computed(() => backupFileOptions.find((b) => b.id === selectedBackupId.value) || backupFileOptions[0]);

const recoverVerifyOk = computed(() => verifyComplete.value && verifyAccuracy.value && verifyBiz.value);
const recoveryNoteOk = computed(() => recoveryOpNote.value.trim().length >= 6);

const recoverFinalEnabled = computed(() => recoverVerifyOk.value && recoveryNoteOk.value);

const recoveryLogsDesc = computed(() => [...recoveryLogs.value].reverse());

const recoverFinalHint = computed(() => {
  if (recoverSuccess.value || recoverStep.value !== 4) return "";
  const missing = [];
  if (!verifyComplete.value) missing.push("完整性确认");
  if (!verifyAccuracy.value) missing.push("准确性确认");
  if (!verifyBiz.value) missing.push("业务确认");
  if (!recoveryNoteOk.value) missing.push("操作记录（不少于 6 字）");
  if (!missing.length) return "";
  return `提交前请完成：${missing.join("、")}。`;
});

function loadRecoveryLogs() {
  try {
    const raw = localStorage.getItem(RECOVERY_LOG_KEY);
    if (!raw) {
      recoveryLogs.value = [];
      return;
    }
    const arr = JSON.parse(raw);
    recoveryLogs.value = Array.isArray(arr) ? arr.slice(-RECOVERY_LOG_MAX) : [];
  } catch {
    recoveryLogs.value = [];
  }
}

function appendRecoveryLog(entry) {
  const next = [...recoveryLogs.value, entry].slice(-RECOVERY_LOG_MAX);
  recoveryLogs.value = next;
  localStorage.setItem(RECOVERY_LOG_KEY, JSON.stringify(next));
}

const recentRecoveryLogs = computed(() => [...recoveryLogs.value].reverse().slice(0, 8));

function formatRecoveryAt(iso) {
  try {
    return new Date(iso).toLocaleString("zh-CN");
  } catch {
    return String(iso);
  }
}

function resetRecoverWizard() {
  recoverStep.value = 1;
  recoverRunning.value = false;
  recoverProgress.value = 0;
  recoverError.value = "";
  recoverSuccess.value = "";
  lossReason.value = "delete";
  selectedBackupId.value = backupFileOptions[0].id;
  recoveryOperator.value = "";
  recoveryOpNote.value = "";
  verifyComplete.value = false;
  verifyAccuracy.value = false;
  verifyBiz.value = false;
}

function openRecoverModal() {
  resetRecoverWizard();
  loadRecoveryLogs();
  recoverModalOpen.value = true;
}

function closeRecoverModal() {
  recoverModalOpen.value = false;
  if (recoverRunning.value) {
    recoverRunning.value = false;
  }
}

function openRecoverLogModal() {
  loadRecoveryLogs();
  recoverLogExpandId.value = null;
  recoverLogModalOpen.value = true;
}

/** 从恢复向导内跳转查看完整记录：先关闭向导再打开记录弹窗，避免双层遮罩 */
function openRecoverLogAfterClose() {
  closeRecoverModal();
  openRecoverLogModal();
}

function closeRecoverLogModal() {
  recoverLogModalOpen.value = false;
  recoverLogExpandId.value = null;
}

function toggleRecoverLogExpand(id) {
  recoverLogExpandId.value = recoverLogExpandId.value === id ? null : id;
}

function goRecoverStep(n) {
  recoverError.value = "";
  if (n < 1 || n > 4) return;
  if (n > recoverStep.value && recoverStep.value === 1 && !selectedBackupId.value) {
    recoverError.value = "请选择用于恢复的备份文件。";
    return;
  }
  if (n > recoverStep.value && recoverStep.value === 3 && recoverRunning.value) {
    recoverError.value = "恢复任务执行中，请稍候。";
    return;
  }
  recoverStep.value = n;
}

function runRecoverExecute() {
  if (recoverRunning.value) return;
  recoverError.value = "";
  recoverRunning.value = true;
  recoverProgress.value = 0;
  const steps = [20, 45, 72, 100];
  let i = 0;
  const tick = () => {
    if (!recoverRunning.value) return;
    if (i < steps.length) {
      recoverProgress.value = steps[i];
      i += 1;
      window.setTimeout(tick, 500);
    } else {
      recoverRunning.value = false;
      recoverStep.value = 4;
    }
  };
  window.setTimeout(tick, 400);
}

function confirmRecoverFinish() {
  recoverError.value = "";
  recoverSuccess.value = "";
  if (!recoverFinalEnabled.value) {
    if (!recoverVerifyOk.value) recoverError.value = "请勾选全部三项：数据完整性、准确性抽检及业务确认。";
    else recoverError.value = "请填写操作记录（不少于 6 字），便于全程留痕与审计。";
    return;
  }
  const reasonMeta = lossReasonOptions.find((o) => o.value === lossReason.value);
  const bk = selectedBackup.value;
  appendRecoveryLog({
    id: `rcv-${Date.now()}`,
    at: new Date().toISOString(),
    lossReason: lossReason.value,
    lossReasonLabel: reasonMeta?.label || "",
    backupId: bk.id,
    backupName: bk.name,
    backupScope: bk.scope,
    backupTime: bk.time,
    backupSize: bk.size,
    backupNode: bk.node,
    operationNote: recoveryOpNote.value.trim(),
    operator: recoveryOperator.value.trim() || "未登记",
    platformResumed: true,
    verifyComplete: verifyComplete.value,
    verifyAccuracy: verifyAccuracy.value,
    verifyBiz: verifyBiz.value,
    status: "已完成",
  });
  recoverSuccess.value = "已写入恢复留痕，可按规程恢复平台对外服务。可在「恢复记录」中查看本条详情。";
}

function onEsc(e) {
  if (e.key !== "Escape") return;
  if (recoverLogModalOpen.value) {
    closeRecoverLogModal();
    return;
  }
  if (recoverModalOpen.value) {
    if (!recoverRunning.value) closeRecoverModal();
    return;
  }
  if (backupModalOpen.value) {
    closeBackupModal();
    return;
  }
  if (policyModalOpen.value) closePolicyModal();
}

function openPolicyModal() {
  policyModalOpen.value = true;
}
function closePolicyModal() {
  policyModalOpen.value = false;
}

function openBackupModal() {
  saveError.value = "";
  saveHint.value = "";
  backupModalOpen.value = true;
}
function closeBackupModal() {
  backupModalOpen.value = false;
}

function applyAutoTargets() {
  for (const row of storageRows.value) {
    if (row.category === "backup" || row.category === "archive") {
      row.autoTarget = true;
      row.target = "capacity";
      continue;
    }
    if (!row.autoTarget) continue;
    row.target = defaultTargetForRow(row);
  }
}

watch(
  storageRows,
  () => {
    for (const row of storageRows.value) {
      if (row.category === "backup" || row.category === "archive") {
        row.autoTarget = true;
        row.target = "capacity";
        continue;
      }
      if (row.autoTarget) row.target = defaultTargetForRow(row);
    }
  },
  { deep: true }
);

const highspeedCount = computed(() => storageRows.value.filter((r) => r.target === "highspeed").length);
const capacityCount = computed(() => storageRows.value.filter((r) => r.target === "capacity").length);

const retentionOk = computed(() => {
  const g = Number(retentionGeneralYears.value);
  const c = Number(retentionCoreYears.value);
  return Number.isFinite(g) && g >= 1 && Number.isFinite(c) && c >= 3;
});

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (Array.isArray(o.storageRows)) {
      const byId = new Map(storageRows.value.map((r) => [r.id, { ...r }]));
      for (const incoming of o.storageRows) {
        const base = byId.get(incoming.id);
        if (!base) continue;
        if (["core", "important", "normal"].includes(incoming.importance)) base.importance = incoming.importance;
        if (["high", "mid", "low"].includes(incoming.frequency)) base.frequency = incoming.frequency;
        if (["highspeed", "capacity"].includes(incoming.target)) base.target = incoming.target;
        if (typeof incoming.autoTarget === "boolean") base.autoTarget = incoming.autoTarget;
      }
      storageRows.value = storageRows.value.map((r) => byId.get(r.id) || r);
    }
    if (typeof o.backupRealtime === "boolean") backupRealtime.value = o.backupRealtime;
    if (typeof o.backupScheduled === "boolean") backupScheduled.value = o.backupScheduled;
    if (["daily", "weekly", "monthly"].includes(o.scheduleGranularity)) scheduleGranularity.value = o.scheduleGranularity;
    if (typeof o.backupFull === "boolean") backupFull.value = o.backupFull;
    if (typeof o.backupIncremental === "boolean") backupIncremental.value = o.backupIncremental;
    if (typeof o.remoteBackupHost === "string") remoteBackupHost.value = o.remoteBackupHost;
    if (typeof o.remoteBackupRegion === "string") remoteBackupRegion.value = o.remoteBackupRegion;
    if (typeof o.retentionGeneralYears === "number" && o.retentionGeneralYears >= 1)
      retentionGeneralYears.value = o.retentionGeneralYears;
    if (typeof o.retentionCoreYears === "number" && o.retentionCoreYears >= 3)
      retentionCoreYears.value = o.retentionCoreYears;
  } catch {
    /* ignore */
  }
  applyAutoTargets();
}

function saveConfig() {
  saveError.value = "";
  const g = Number(retentionGeneralYears.value);
  const c = Number(retentionCoreYears.value);
  if (!Number.isFinite(g) || g < 1) {
    saveError.value = "一般类备份数据保留时长须不低于 1 年。";
    return;
  }
  if (!Number.isFinite(c) || c < 3) {
    saveError.value = "核心业务数据保留时长须不低于 3 年。";
    return;
  }
  if (!backupFull.value && !backupIncremental.value) {
    saveError.value = "请至少启用一种备份形态：全量或增量。";
    return;
  }
  const payload = {
    storageRows: storageRows.value.map((r) => ({
      id: r.id,
      importance: r.importance,
      frequency: r.frequency,
      target: r.target,
      autoTarget: r.autoTarget,
    })),
    backupRealtime: backupRealtime.value,
    backupScheduled: backupScheduled.value,
    scheduleGranularity: scheduleGranularity.value,
    backupFull: backupFull.value,
    backupIncremental: backupIncremental.value,
    remoteBackupHost: remoteBackupHost.value.trim(),
    remoteBackupRegion: remoteBackupRegion.value.trim(),
    retentionGeneralYears: Number(retentionGeneralYears.value),
    retentionCoreYears: Number(retentionCoreYears.value),
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  saveHint.value = "存储与备份策略已保存。";
  window.setTimeout(() => {
    saveHint.value = "";
  }, 2600);
}

watch([policyModalOpen, backupModalOpen, recoverModalOpen, recoverLogModalOpen], ([p, b, r, l]) => {
  window.removeEventListener("keydown", onEsc);
  if (p || b || r || l) window.addEventListener("keydown", onEsc);
});

onMounted(() => {
  loadConfig();
  loadRecoveryLogs();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onEsc);
});

function targetLabel(v) {
  return targetOptions.find((t) => t.value === v)?.label || v;
}

function rowLocked(row) {
  return row.category === "backup" || row.category === "archive";
}
</script>

<template>
  <article class="panel adapter-page-head dss-head">
    <div>
      <h3>数据存储与备份恢复</h3>
      <p>{{ DATA_SERVICE_MODULE }} &gt; 数据存储与备份恢复</p>
    </div>
    <div class="dss-head-actions">
      <button type="button" class="action-btn dss-head-btn" @click="openPolicyModal">策略说明</button>
      <button type="button" class="action-btn dss-head-btn" @click="openRecoverLogModal">恢复记录</button>
      <button type="button" class="action-btn dss-head-btn dss-head-btn--recover" @click="openRecoverModal">数据恢复</button>
      <button type="button" class="action-btn primary dss-head-btn" @click="openBackupModal">打开备份配置</button>
    </div>
  </article>

  <article class="panel dss-card">
    <header class="dss-card-head">
      <h4 class="dss-card-title">存储资源分层</h4>
      <p class="dss-card-desc">
        按数据类型、重要程度与访问频率分类落库：实时业务数据优先落在高速库，保障查询与调用延迟；历史归档与备份副本统一落在大容量池，降低单位成本。
      </p>
    </header>
    <div class="dss-tier-row">
      <article class="dss-tier dss-tier--hot">
        <h5>高速数据库集群</h5>
        <p class="dss-tier-stat">{{ highspeedCount }} 类数据路由至此</p>
        <p class="dss-tier-note">SSD / 内存加速 · 主从高可用 · 面向在线事务与高频检索</p>
      </article>
      <article class="dss-tier dss-tier--cold">
        <h5>大容量存储服务器</h5>
        <p class="dss-tier-stat">{{ capacityCount }} 类数据路由至此</p>
        <p class="dss-tier-note">温冷分层 · 纠删码 / 多副本 · 面向归档、备份与审计调取</p>
      </article>
    </div>
  </article>

  <article class="panel dss-card">
    <header class="dss-card-head dss-card-head--split">
      <div>
        <h4 class="dss-card-title">数据存储规则配置</h4>
        <p class="dss-card-desc">
          为每类数据设定重要程度与访问频率；开启「自动推荐」时由策略引擎匹配存储层级，也可对单行关闭后手工指定目标。
        </p>
      </div>
    </header>
    <div class="dss-table-wrap">
      <table class="adapter-table dss-table">
        <thead>
          <tr>
            <th>数据类型</th>
            <th>重要程度</th>
            <th>访问频率</th>
            <th>存储目标</th>
            <th>自动推荐</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in storageRows" :key="row.id">
            <td>
              <span class="dss-type">{{ row.dataType }}</span>
              <span v-if="rowLocked(row)" class="dss-pill dss-pill--lock">归档/备份固定大容量</span>
            </td>
            <td>
              <select v-model="row.importance" class="dss-select">
                <option v-for="o in importanceOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
            </td>
            <td>
              <select v-model="row.frequency" class="dss-select" :disabled="rowLocked(row)">
                <option v-for="o in frequencyOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
            </td>
            <td>
              <select v-model="row.target" class="dss-select" :disabled="row.autoTarget || rowLocked(row)">
                <option v-for="o in targetOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <p class="dss-cell-hint">{{ targetLabel(row.target) }}</p>
            </td>
            <td>
              <span v-if="rowLocked(row)" class="dss-muted">策略固定</span>
              <label v-else class="dss-switch">
                <input v-model="row.autoTarget" type="checkbox" />
                <span>自动推荐</span>
              </label>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </article>

  <Teleport to="body">
    <div
      v-if="policyModalOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dss-pol-title"
      @click.self="closePolicyModal"
    >
      <div class="adapter-modal dss-modal" @click.stop>
        <header class="adapter-modal-head dss-modal-head">
          <h4 id="dss-pol-title">存储与备份策略说明</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closePolicyModal">×</button>
        </header>
        <div class="adapter-modal-body dss-modal-body">
          <p>
            <strong>分类存储：</strong>结合数据类型、重要程度与访问频率，将高频、强时效业务放在高速数据库集群，缩短查询与联机调用路径；将历史归档、备份镜像及低频分析结果归集到大容量池，通过压缩与生命周期策略摊薄存储成本。
          </p>
          <p>
            <strong>备份机制：</strong>实时备份保障 RPO 趋近零；定时任务可按日/周/月执行全量或增量切片。备份写入独立备份域并完成异地复制，避免与生产 IO 争用。保留年限区分一般与核心业务，满足审计留痕与监管抽检的最低周期要求。
          </p>
        </div>
        <footer class="dss-modal-foot">
          <button type="button" class="action-btn primary" @click="closePolicyModal">知道了</button>
        </footer>
      </div>
    </div>

    <div
      v-if="backupModalOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dss-backup-title"
      @click.self="closeBackupModal"
    >
      <div class="adapter-modal dss-modal dss-modal--backup" @click.stop>
        <header class="adapter-modal-head dss-modal-head">
          <h4 id="dss-backup-title">数据自动备份机制</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeBackupModal">×</button>
        </header>
        <div class="adapter-modal-body dss-modal-body dss-modal-body--backup">
          <p class="dss-backup-lead">
            支持实时与定时任务组合；全量与增量可并行启用。备份流写入<strong>独立备份域</strong>并完成<strong>异地冗余</strong>，主站点故障仍可恢复。
          </p>

          <div class="dss-backup-grid">
            <section class="dss-backup-block">
              <h5 class="dss-subtitle">备份方式</h5>
              <label class="dss-check">
                <input v-model="backupRealtime" type="checkbox" />
                <span>实时备份（日志级连续保护）</span>
              </label>
              <label class="dss-check">
                <input v-model="backupScheduled" type="checkbox" />
                <span>定时备份</span>
              </label>
              <div v-show="backupScheduled" class="dss-inline">
                <span class="dss-inline-lbl">周期</span>
                <select
                  v-model="scheduleGranularity"
                  class="dss-select dss-select--narrow"
                  :disabled="!backupScheduled"
                >
                  <option v-for="o in scheduleOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                </select>
              </div>
              <label class="dss-check">
                <input v-model="backupFull" type="checkbox" />
                <span>全量备份</span>
              </label>
              <label class="dss-check">
                <input v-model="backupIncremental" type="checkbox" />
                <span>增量备份</span>
              </label>
            </section>

            <section class="dss-backup-block">
              <h5 class="dss-subtitle">异地与独立存储</h5>
              <label class="dss-field">
                <span>备份服务节点</span>
                <input v-model="remoteBackupHost" type="text" class="dss-input" placeholder="主机名或内网地址" />
              </label>
              <label class="dss-field">
                <span>备份域 / 机房说明</span>
                <input v-model="remoteBackupRegion" type="text" class="dss-input" placeholder="例如：异地机房、独立备份集群" />
              </label>
              <p class="dss-hint">
                备份数据与在线业务库物理隔离；支持跨可用区复制以满足「独立服务器 + 异地备份」要求，降低单点丢失风险。
              </p>
            </section>

            <section class="dss-backup-block dss-backup-block--span">
              <h5 class="dss-subtitle">备份数据保留（合规底线）</h5>
              <div class="dss-retention-row">
                <label class="dss-field dss-field--grow">
                  <span>一般业务备份保留（年）· 不低于 1</span>
                  <input
                    v-model.number="retentionGeneralYears"
                    type="number"
                    min="1"
                    step="1"
                    class="dss-input dss-input--num"
                  />
                </label>
                <label class="dss-field dss-field--grow">
                  <span>核心业务备份保留（年）· 不低于 3</span>
                  <input
                    v-model.number="retentionCoreYears"
                    type="number"
                    min="3"
                    step="1"
                    class="dss-input dss-input--num"
                  />
                </label>
              </div>
              <p class="dss-hint" :class="{ 'dss-hint--warn': !retentionOk }">
                <template v-if="retentionOk">
                  当前配置满足长期留存与审计抽样需求；到期策略可能触发自动转冷归档或法务冻结桶。
                </template>
                <template v-else>请调整保留年限：一般类 ≥ 1 年，核心业务 ≥ 3 年。</template>
              </p>
            </section>
          </div>
        </div>
        <footer class="dss-modal-foot dss-modal-foot--backup">
          <p v-if="saveError" class="dss-error">{{ saveError }}</p>
          <p v-else-if="saveHint" class="dss-success">{{ saveHint }}</p>
          <div class="dss-modal-foot-actions">
            <button type="button" class="action-btn" @click="closeBackupModal">关闭</button>
            <button type="button" class="action-btn primary" @click="saveConfig">保存配置</button>
          </div>
        </footer>
      </div>
    </div>

    <div
      v-if="recoverModalOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dss-recover-title"
      @click.self="!recoverRunning && closeRecoverModal()"
    >
      <div class="adapter-modal dss-modal dss-modal--recover" @click.stop>
        <header class="adapter-modal-head dss-modal-head">
          <h4 id="dss-recover-title">数据恢复</h4>
          <button
            type="button"
            class="modal-close-btn"
            aria-label="关闭"
            :disabled="recoverRunning"
            @click="closeRecoverModal"
          >
            ×
          </button>
        </header>
        <div class="adapter-modal-body dss-modal-body dss-modal-body--recover">
          <p class="dss-recover-lead">
            当出现<strong>数据误删</strong>、<strong>数据损坏</strong>或<strong>系统故障导致数据丢失</strong>时，请按向导选择备份、执行恢复，并在恢复后完成完整性与准确性校验，确认无误后再恢复平台正常运行；全过程须填写操作记录，做到<strong>全程留痕</strong>。
          </p>

          <ol class="dss-recover-stepbar" aria-label="恢复步骤">
            <li :class="{ 'dss-recover-stepbar-item--on': recoverStep >= 1 }">选择备份</li>
            <li :class="{ 'dss-recover-stepbar-item--on': recoverStep >= 2 }">操作指引</li>
            <li :class="{ 'dss-recover-stepbar-item--on': recoverStep >= 3 }">执行恢复</li>
            <li :class="{ 'dss-recover-stepbar-item--on': recoverStep >= 4 }">校验与留痕</li>
          </ol>

          <section v-show="recoverStep === 1" class="dss-recover-panel">
            <h5 class="dss-subtitle">丢失场景</h5>
            <div class="dss-recover-reasons">
              <label v-for="o in lossReasonOptions" :key="o.value" class="dss-recover-reason">
                <input v-model="lossReason" type="radio" name="lossReason" :value="o.value" />
                <span>{{ o.label }}</span>
              </label>
            </div>
            <h5 class="dss-subtitle">选择备份文件</h5>
            <ul class="dss-recover-filelist" role="listbox" aria-label="可选备份">
              <li v-for="f in backupFileOptions" :key="f.id">
                <label class="dss-recover-file" :class="{ 'dss-recover-file--active': selectedBackupId === f.id }">
                  <input v-model="selectedBackupId" type="radio" name="backupPick" :value="f.id" />
                  <div class="dss-recover-file-body">
                    <span class="dss-recover-file-name">{{ f.name }}</span>
                    <span class="dss-recover-file-meta">{{ f.scope }} · {{ f.time }} · {{ f.size }} · {{ f.node }}</span>
                  </div>
                </label>
              </li>
            </ul>
          </section>

          <section v-show="recoverStep === 2" class="dss-recover-panel">
            <h5 class="dss-subtitle">操作指引（请逐项落实）</h5>
            <ol class="dss-recover-guide">
              <li>在维护窗口或业务低峰期执行，提前通知相关业务与运维负责人。</li>
              <li>确认所选备份与丢失范围一致，核对备份校验和/签名（若平台已启用）。</li>
              <li>在隔离或备库环境完成试恢复（若条件允许），通过后再切换至生产恢复路径。</li>
              <li>执行恢复过程中禁止无关变更；由双人复核关键参数与目标实例。</li>
              <li>恢复完成后必须执行<strong>数据完整性</strong>与<strong>准确性</strong>校验，并与业务方确认无误后，再恢复平台对外服务。</li>
              <li>将时间、人员、备份编号、操作摘要与异常现象记入操作记录，满足审计留痕要求。</li>
            </ol>
          </section>

          <section v-show="recoverStep === 3" class="dss-recover-panel">
            <h5 class="dss-subtitle">执行恢复</h5>
            <p v-if="recoverProgress >= 100 && !recoverRunning" class="dss-hint">
              本备份已完成恢复执行（演示进度）。请进入「校验与留痕」完成抽检确认与操作记录。
            </p>
            <p v-else-if="!recoverRunning" class="dss-hint">
              点击下方按钮开始将备份数据写回目标环境（演示为进度模拟，生产环境请对接真实恢复任务）。
            </p>
            <div v-if="recoverRunning || recoverProgress > 0" class="dss-recover-progress-wrap">
              <div class="dss-recover-progress-bar" role="progressbar" :aria-valuenow="recoverProgress" aria-valuemin="0" aria-valuemax="100">
                <div class="dss-recover-progress-fill" :style="{ width: recoverProgress + '%' }" />
              </div>
              <p class="dss-recover-progress-txt">{{ recoverRunning ? "正在执行恢复…" : `进度 ${recoverProgress}%` }}</p>
            </div>
          </section>

          <section v-show="recoverStep === 4" class="dss-recover-panel">
            <h5 class="dss-subtitle">恢复后校验与确认</h5>
            <p class="dss-hint">恢复完成后请完成下列确认，再提交留痕记录并恢复平台正常运行。</p>
            <label class="dss-check">
              <input v-model="verifyComplete" type="checkbox" />
              <span>已完成数据完整性校验（结构、条数、关键约束）</span>
            </label>
            <label class="dss-check">
              <input v-model="verifyAccuracy" type="checkbox" />
              <span>已完成数据准确性抽检（与业务凭证或抽样规则一致）</span>
            </label>
            <label class="dss-check">
              <input v-model="verifyBiz" type="checkbox" />
              <span>已与业务方确认无误，同意恢复平台对外服务</span>
            </label>
            <label class="dss-field dss-field--recover">
              <span>操作人（可选，用于留痕）</span>
              <input v-model="recoveryOperator" type="text" class="dss-input" placeholder="姓名或工号" />
            </label>
            <label class="dss-field dss-field--recover">
              <span>操作记录（必填，不少于 6 字）</span>
              <textarea
                v-model="recoveryOpNote"
                class="dss-textarea"
                rows="4"
                placeholder="记录恢复原因、备份文件、关键步骤、校验结果与业务确认情况等"
              />
            </label>
            <p v-if="recoverFinalHint" class="dss-recover-final-hint">{{ recoverFinalHint }}</p>
          </section>

          <p v-if="recoverError" class="dss-recover-inline-err">{{ recoverError }}</p>
          <p v-if="recoverSuccess" class="dss-recover-inline-ok">{{ recoverSuccess }}</p>

          <section v-if="recentRecoveryLogs.length" class="dss-recover-audit">
            <div class="dss-recover-audit-head">
              <h5 class="dss-subtitle">最近恢复留痕</h5>
              <button type="button" class="action-btn" @click="openRecoverLogAfterClose">查看全部记录</button>
            </div>
            <ul class="dss-recover-audit-list">
              <li v-for="log in recentRecoveryLogs" :key="log.id" class="dss-recover-audit-item">
                <span class="dss-recover-audit-time">{{ formatRecoveryAt(log.at) }}</span>
                <span class="dss-recover-audit-body">{{ log.lossReasonLabel }} · {{ log.backupName }} · {{ log.operator }}</span>
              </li>
            </ul>
          </section>
        </div>
        <footer class="dss-modal-foot dss-modal-foot--recover">
          <template v-if="recoverStep === 1">
            <button type="button" class="action-btn" @click="closeRecoverModal">取消</button>
            <button type="button" class="action-btn primary" @click="goRecoverStep(2)">下一步：操作指引</button>
          </template>
          <template v-else-if="recoverStep === 2">
            <button type="button" class="action-btn" @click="goRecoverStep(1)">上一步</button>
            <button type="button" class="action-btn primary" @click="goRecoverStep(3)">下一步：执行恢复</button>
          </template>
          <template v-else-if="recoverStep === 3">
            <button type="button" class="action-btn" :disabled="recoverRunning" @click="goRecoverStep(2)">上一步</button>
            <button
              v-if="recoverProgress < 100"
              type="button"
              class="action-btn primary"
              :disabled="recoverRunning"
              @click="runRecoverExecute"
            >
              开始执行恢复
            </button>
            <button v-else type="button" class="action-btn primary" @click="goRecoverStep(4)">下一步：校验与留痕</button>
          </template>
          <template v-else>
            <button
              v-if="!recoverSuccess"
              type="button"
              class="action-btn"
              :disabled="recoverRunning"
              @click="goRecoverStep(3)"
            >
              上一步
            </button>
            <template v-if="!recoverSuccess">
              <button type="button" class="action-btn primary" @click="confirmRecoverFinish">确认恢复完成并恢复平台正常运行</button>
            </template>
            <button v-else type="button" class="action-btn primary" @click="closeRecoverModal">关闭</button>
          </template>
        </footer>
      </div>
    </div>

    <div
      v-if="recoverLogModalOpen"
      class="adapter-modal-mask dss-mask--log"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dss-recover-log-title"
      @click.self="closeRecoverLogModal"
    >
      <div class="adapter-modal dss-modal dss-modal--loglist" @click.stop>
        <header class="adapter-modal-head dss-modal-head">
          <h4 id="dss-recover-log-title">数据恢复记录</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeRecoverLogModal">×</button>
        </header>
        <div class="adapter-modal-body dss-modal-body dss-modal-body--loglist">
          <p class="dss-log-lead">以下为已落库的恢复操作留痕，支持展开查看完整操作记录与校验信息。</p>
          <div v-if="!recoveryLogsDesc.length" class="dss-log-empty">暂无恢复记录。完成一次「确认恢复完成」后将自动生成条目。</div>
          <div v-else class="dss-log-table-wrap">
            <table class="adapter-table dss-log-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>丢失场景</th>
                  <th>备份文件</th>
                  <th>操作人</th>
                  <th>状态</th>
                  <th style="width: 88px">操作</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="log in recoveryLogsDesc" :key="log.id">
                  <tr class="dss-log-row" @click="toggleRecoverLogExpand(log.id)">
                    <td>{{ formatRecoveryAt(log.at) }}</td>
                    <td>{{ log.lossReasonLabel || "—" }}</td>
                    <td class="dss-log-cell-file">{{ log.backupName || "—" }}</td>
                    <td>{{ log.operator || "—" }}</td>
                    <td>{{ log.status || "已完成" }}</td>
                    <td>
                      <button type="button" class="action-btn dss-log-expand-btn" @click.stop="toggleRecoverLogExpand(log.id)">
                        {{ recoverLogExpandId === log.id ? "收起" : "查看" }}
                      </button>
                    </td>
                  </tr>
                  <tr v-if="recoverLogExpandId === log.id" class="dss-log-detail">
                    <td colspan="6">
                      <div class="dss-log-detail-inner">
                        <p v-if="log.backupScope || log.backupTime" class="dss-log-detail-meta">
                          <span v-if="log.backupScope">范围：{{ log.backupScope }}</span>
                          <span v-if="log.backupTime"> · 备份点时间：{{ log.backupTime }}</span>
                          <span v-if="log.backupSize"> · 大小：{{ log.backupSize }}</span>
                          <span v-if="log.backupNode"> · 节点：{{ log.backupNode }}</span>
                        </p>
                        <p class="dss-log-detail-verify">
                          校验确认：完整性{{ log.verifyComplete === true ? "已确认" : "未记录" }} · 准确性{{
                            log.verifyAccuracy === true ? "已确认" : "未记录"
                          }}
                          · 业务{{ log.verifyBiz === true ? "已确认" : "未记录" }}
                        </p>
                        <p class="dss-log-detail-label">操作记录（全文）</p>
                        <pre class="dss-log-detail-note">{{ log.operationNote || "—" }}</pre>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>
        <footer class="dss-modal-foot">
          <button type="button" class="action-btn primary" @click="closeRecoverLogModal">关闭</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dss-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 0;
}

.dss-head-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.dss-head-btn {
  flex-shrink: 0;
}

.dss-card {
  margin-top: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 18px 20px 20px;
  background: #fff;
}

.dss-card-head {
  margin-bottom: 14px;
}

.dss-card-head--split {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.dss-card-title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
}

.dss-card-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
}

.dss-tier-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 720px) {
  .dss-tier-row {
    grid-template-columns: 1fr;
  }
}

.dss-tier {
  border-radius: 10px;
  padding: 16px;
  border: 1px solid #e2e8f0;
}

.dss-tier--hot {
  background: linear-gradient(160deg, #eff6ff 0%, #fff 55%);
  border-color: #bfdbfe;
}

.dss-tier--cold {
  background: linear-gradient(160deg, #f8fafc 0%, #fff 55%);
}

.dss-tier h5 {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.dss-tier-stat {
  margin: 0 0 8px;
  font-size: 20px;
  font-weight: 700;
  color: #1d4ed8;
}

.dss-tier--cold .dss-tier-stat {
  color: #475569;
}

.dss-tier-note {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: #64748b;
}

.dss-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.dss-table {
  margin: 0;
  width: 100%;
  font-size: 13px;
}

.dss-type {
  display: block;
  font-weight: 500;
  color: #334155;
}

.dss-pill {
  display: inline-block;
  margin-top: 6px;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
}

.dss-pill--lock {
  background: #fef3c7;
  color: #92400e;
}

.dss-select {
  width: 100%;
  max-width: 220px;
  border: 1px solid #d7e2ee;
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 13px;
  color: #0f172a;
  background: #fff;
}

.dss-select--narrow {
  max-width: 140px;
}

.dss-cell-hint {
  margin: 4px 0 0;
  font-size: 11px;
  color: #94a3b8;
}

.dss-muted {
  font-size: 12px;
  color: #94a3b8;
}

.dss-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
}

.dss-backup-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.dss-backup-block--span {
  grid-column: 1 / -1;
}

@media (max-width: 900px) {
  .dss-backup-grid {
    grid-template-columns: 1fr;
  }
}

.dss-backup-block {
  border: 1px solid #f1f5f9;
  border-radius: 8px;
  padding: 14px;
  background: #fafbfc;
}

.dss-subtitle {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}

.dss-check {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
}

.dss-inline {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0 12px 20px;
}

.dss-inline-lbl {
  font-size: 12px;
  color: #64748b;
}

.dss-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
  font-size: 12px;
  color: #475569;
}

.dss-field--grow {
  flex: 1;
  min-width: 0;
}

.dss-input {
  border: 1px solid #d7e2ee;
  border-radius: 6px;
  padding: 8px 10px;
  font-size: 13px;
  color: #0f172a;
}

.dss-input--num {
  max-width: 120px;
}

.dss-hint {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.55;
  color: #64748b;
}

.dss-hint--warn {
  color: #b45309;
  font-weight: 500;
}

.dss-retention-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.dss-foot {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #f1f5f9;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}

.dss-error {
  margin: 0 auto 0 0;
  font-size: 13px;
  color: #dc2626;
}

.dss-success {
  margin: 0 auto 0 0;
  font-size: 13px;
  color: #047857;
}

.dss-modal {
  width: min(640px, 100%) !important;
}

.dss-modal--backup {
  width: min(920px, 94vw) !important;
}

.dss-modal-body--backup {
  max-height: min(78vh, 720px);
}

.dss-backup-lead {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
}

.dss-modal-foot--backup {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.dss-modal-foot-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
}

.dss-modal-head :deep(h4),
.adapter-modal-head.dss-modal-head h4 {
  margin: 0;
  font-size: 17px !important;
  font-weight: 600;
  color: #0f172a;
}

.dss-modal-body {
  max-height: min(70vh, 480px);
  overflow-y: auto;
}

.dss-modal-body p {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.7;
  color: #334155;
}

.dss-modal-foot {
  display: flex;
  justify-content: flex-end;
  padding: 12px 18px;
  border-top: 1px solid #e8edf4;
  background: #fafbfc;
}

.dss-head-btn--recover {
  border-color: #fecaca;
  color: #b91c1c;
  background: #fff;
}

.dss-head-btn--recover:hover {
  background: #fef2f2;
}

.dss-modal--recover {
  width: min(720px, 94vw) !important;
}

.dss-modal-body--recover {
  max-height: min(82vh, 760px);
}

.dss-recover-lead {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
}

.dss-recover-stepbar {
  list-style: none;
  margin: 0 0 18px;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dss-recover-stepbar li {
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
}

.dss-recover-stepbar li.dss-recover-stepbar-item--on {
  background: #dbeafe;
  color: #1e40af;
  font-weight: 600;
}

.dss-recover-panel {
  margin-bottom: 4px;
}

.dss-recover-reasons {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 16px;
}

.dss-recover-reason {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
}

.dss-recover-filelist {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dss-recover-file {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  background: #fff;
}

.dss-recover-file--active {
  border-color: #3b82f6;
  background: #eff6ff;
  box-shadow: 0 0 0 1px rgba(59, 130, 246, 0.2);
}

.dss-recover-file-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.dss-recover-file-name {
  font-weight: 600;
  font-size: 13px;
  color: #0f172a;
  word-break: break-all;
}

.dss-recover-file-meta {
  font-size: 12px;
  color: #64748b;
  line-height: 1.45;
}

.dss-recover-guide {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  line-height: 1.75;
  color: #334155;
}

.dss-recover-guide li {
  margin-bottom: 6px;
}

.dss-recover-progress-wrap {
  margin-top: 12px;
}

.dss-recover-progress-bar {
  height: 10px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
}

.dss-recover-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #2563eb, #1d4ed8);
  transition: width 0.35s ease;
}

.dss-recover-progress-txt {
  margin: 8px 0 0;
  font-size: 12px;
  color: #64748b;
}

.dss-field--recover {
  margin-top: 12px;
}

.dss-textarea {
  width: 100%;
  border: 1px solid #d7e2ee;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13px;
  font-family: inherit;
  resize: vertical;
  color: #0f172a;
}

.dss-recover-inline-err {
  margin: 12px 0 0;
  font-size: 13px;
  color: #dc2626;
}

.dss-recover-inline-ok {
  margin: 12px 0 0;
  font-size: 13px;
  color: #047857;
  font-weight: 500;
}

.dss-recover-audit {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #f1f5f9;
}

.dss-recover-audit-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 160px;
  overflow-y: auto;
}

.dss-recover-audit-item {
  padding: 8px 0;
  border-bottom: 1px solid #f8fafc;
  font-size: 12px;
}

.dss-recover-audit-time {
  display: block;
  color: #64748b;
  margin-bottom: 2px;
}

.dss-recover-audit-body {
  color: #334155;
  word-break: break-word;
}

.dss-modal-foot--recover {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
}

.dss-recover-audit-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.dss-recover-final-hint {
  margin: 10px 0 0;
  font-size: 12px;
  line-height: 1.55;
  color: #b45309;
}

.adapter-modal-mask.dss-mask--log {
  z-index: 1100;
}

.dss-modal--loglist {
  width: min(960px, 96vw) !important;
}

.dss-modal-body--loglist {
  max-height: min(80vh, 720px);
}

.dss-log-lead {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.6;
  color: #64748b;
}

.dss-log-empty {
  padding: 28px 16px;
  text-align: center;
  font-size: 13px;
  color: #64748b;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px dashed #e2e8f0;
}

.dss-log-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.dss-log-table {
  margin: 0;
  width: 100%;
  font-size: 13px;
}

.dss-log-row {
  cursor: pointer;
}

.dss-log-row:hover {
  background: #f8fafc;
}

.dss-log-cell-file {
  max-width: 220px;
  word-break: break-all;
}

.dss-log-expand-btn {
  padding: 4px 10px;
  font-size: 12px;
}

.dss-log-detail td {
  padding: 0 !important;
  border-top: none;
  background: #f8fafc;
}

.dss-log-detail-inner {
  padding: 12px 16px 16px;
}

.dss-log-detail-meta {
  margin: 0 0 8px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.5;
}

.dss-log-detail-verify {
  margin: 0 0 10px;
  font-size: 12px;
  color: #334155;
}

.dss-log-detail-label {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
}

.dss-log-detail-note {
  margin: 0;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: #334155;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
}
</style>
