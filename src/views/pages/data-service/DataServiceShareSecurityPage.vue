<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { DATA_SERVICE_MODULE } from "./dataServiceMenus.js";

const STORAGE_KEY = "data-service-share-security-v1";

const secretPolicyOptions = [
  { value: "deny", label: "禁止共享核心/涉密" },
  { value: "approval", label: "审批后方可共享" },
  { value: "masked", label: "仅脱敏摘要可共享" },
];

const shareRuleRows = ref([
  {
    id: "sr1",
    role: "生产调度岗",
    modules: "生产监控、产量工艺、设备工况",
    crossDept: false,
    secretPolicy: "deny",
  },
  {
    id: "sr2",
    role: "安全管理员",
    modules: "安全预警、隐患风险、应急资源",
    crossDept: true,
    secretPolicy: "approval",
  },
  {
    id: "sr3",
    role: "设备工程师",
    modules: "设备台账、运维工单、预测维护",
    crossDept: false,
    secretPolicy: "masked",
  },
  {
    id: "sr4",
    role: "人事培训岗",
    modules: "培训计划、考核成绩、资质档案",
    crossDept: true,
    secretPolicy: "approval",
  },
]);

const crossDeptGlobalEnabled = ref(true);
const coreSecretStrict = ref(true);

const shareAuditDemo = ref([
  { who: "周建明", when: "2026-04-13 09:12", target: "内部 · 冲压车间看板", content: "产量与 OEE 日汇总（已授权范围）" },
  { who: "刘晓红", when: "2026-04-12 16:40", target: "跨部门 · 安全环保部", content: "隐患闭环统计（脱敏后）" },
  { who: "系统服务账号", when: "2026-04-12 11:05", target: "内部 · 数据分析 API", content: "设备故障率周报表（字段级水印）" },
  { who: "赵宏伟", when: "2026-04-11 14:22", target: "内部 · 移动端巡检", content: "巡检记录摘要（涉密字段已屏蔽）" },
]);

const secEncryptTransit = ref(true);
const secEncryptStorage = ref(true);
const secDesensitize = ref(true);
const secAccessStrict = ref(true);
const secExportDeleteApproval = ref(true);
const secAuditLog = ref(true);
const secAuditCycle = ref("monthly");
const auditCycleOptions = [
  { value: "weekly", label: "每周" },
  { value: "monthly", label: "每月" },
  { value: "quarterly", label: "每季度" },
  { value: "semiannual", label: "每半年" },
];

const saveHint = ref("");
const policyOpen = ref(false);
const securityModalOpen = ref(false);

const secCheckCount = computed(() =>
  [
    secEncryptTransit.value,
    secEncryptStorage.value,
    secDesensitize.value,
    secAccessStrict.value,
    secExportDeleteApproval.value,
    secAuditLog.value,
  ].filter(Boolean).length
);

function openPolicy() {
  policyOpen.value = true;
}
function closePolicy() {
  policyOpen.value = false;
}

function openSecurityModal() {
  saveHint.value = "";
  securityModalOpen.value = true;
}
function closeSecurityModal() {
  securityModalOpen.value = false;
}

function onEsc(e) {
  if (e.key !== "Escape") return;
  if (securityModalOpen.value) closeSecurityModal();
  else if (policyOpen.value) closePolicy();
}

watch([policyOpen, securityModalOpen], ([p, s]) => {
  window.removeEventListener("keydown", onEsc);
  if (p || s) window.addEventListener("keydown", onEsc);
});

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const o = JSON.parse(o);
    if (typeof o.crossDeptGlobalEnabled === "boolean") crossDeptGlobalEnabled.value = o.crossDeptGlobalEnabled;
    if (typeof o.coreSecretStrict === "boolean") coreSecretStrict.value = o.coreSecretStrict;
    if (typeof o.secEncryptTransit === "boolean") secEncryptTransit.value = o.secEncryptTransit;
    if (typeof o.secEncryptStorage === "boolean") secEncryptStorage.value = o.secEncryptStorage;
    if (typeof o.secDesensitize === "boolean") secDesensitize.value = o.secDesensitize;
    if (typeof o.secAccessStrict === "boolean") secAccessStrict.value = o.secAccessStrict;
    if (typeof o.secExportDeleteApproval === "boolean") secExportDeleteApproval.value = o.secExportDeleteApproval;
    if (typeof o.secAuditLog === "boolean") secAuditLog.value = o.secAuditLog;
    if (auditCycleOptions.some((x) => x.value === o.secAuditCycle)) secAuditCycle.value = o.secAuditCycle;
    if (Array.isArray(o.shareRuleRows)) {
      const byId = new Map(shareRuleRows.value.map((r) => [r.id, { ...r }]));
      for (const inc of o.shareRuleRows) {
        const b = byId.get(inc.id);
        if (!b) continue;
        if (typeof inc.crossDept === "boolean") b.crossDept = inc.crossDept;
        if (secretPolicyOptions.some((p) => p.value === inc.secretPolicy)) b.secretPolicy = inc.secretPolicy;
        if (typeof inc.modules === "string") b.modules = inc.modules;
      }
      shareRuleRows.value = shareRuleRows.value.map((r) => byId.get(r.id) || r);
    }
  } catch {
    /* ignore */
  }
}

function saveConfig() {
  const payload = {
    crossDeptGlobalEnabled: crossDeptGlobalEnabled.value,
    coreSecretStrict: coreSecretStrict.value,
    shareRuleRows: shareRuleRows.value.map((r) => ({
      id: r.id,
      modules: r.modules,
      crossDept: r.crossDept,
      secretPolicy: r.secretPolicy,
    })),
    secEncryptTransit: secEncryptTransit.value,
    secEncryptStorage: secEncryptStorage.value,
    secDesensitize: secDesensitize.value,
    secAccessStrict: secAccessStrict.value,
    secExportDeleteApproval: secExportDeleteApproval.value,
    secAuditLog: secAuditLog.value,
    secAuditCycle: secAuditCycle.value,
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  saveHint.value = "配置已保存。";
  window.setTimeout(() => {
    saveHint.value = "";
  }, 2400);
}

function secretPolicyLabel(v) {
  return secretPolicyOptions.find((p) => p.value === v)?.label || v;
}

onMounted(() => {
  loadConfig();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onEsc);
});
</script>

<template>
  <article class="panel adapter-page-head dshs-head">
    <div>
      <h3>数据共享与安全防护</h3>
      <p>{{ DATA_SERVICE_MODULE }} &gt; 数据共享与安全防护</p>
    </div>
    <div class="dshs-head-actions">
      <button type="button" class="action-btn dshs-head-btn" @click="openPolicy">策略说明</button>
      <button type="button" class="action-btn primary dshs-head-btn" @click="openSecurityModal">数据安全防护</button>
    </div>
  </article>

  <article class="panel dshs-card">
    <header class="dshs-card-head">
      <h4 class="dshs-card-title">数据共享</h4>
      <p class="dshs-card-desc">
        按照企业数据管理规范与权限要求配置共享规则，按<strong>岗位、模块</strong>划定共享范围，仅开放授权内数据；<strong>严禁涉密数据、核心数据随意共享</strong>。支持<strong>内部共享</strong>与<strong>跨部门共享</strong>，共享过程<strong>全程记录</strong>，可追溯共享人员、时间与数据内容。
      </p>
    </header>

    <div class="dshs-toolbar">
      <label class="dshs-switch">
        <input v-model="crossDeptGlobalEnabled" type="checkbox" />
        <span>启用跨部门数据共享（仍受岗位规则与涉密策略约束）</span>
      </label>
      <label class="dshs-switch">
        <input v-model="coreSecretStrict" type="checkbox" />
        <span>强化模式：核心/涉密数据默认禁止出域，仅审批或脱敏通道</span>
      </label>
    </div>

    <div class="dshs-table-wrap">
      <table class="adapter-table dshs-table">
        <thead>
          <tr>
            <th>岗位 / 角色</th>
            <th>可共享模块与数据范围</th>
            <th>跨部门</th>
            <th>核心 / 涉密策略</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in shareRuleRows" :key="row.id">
            <td>{{ row.role }}</td>
            <td>
              <input v-model="row.modules" type="text" class="dshs-input dshs-input--wide" />
            </td>
            <td>
              <label class="dshs-inline-check">
                <input v-model="row.crossDept" type="checkbox" :disabled="!crossDeptGlobalEnabled" />
                <span>允许</span>
              </label>
            </td>
            <td>
              <select v-model="row.secretPolicy" class="dshs-select">
                <option v-for="o in secretPolicyOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
              </select>
              <p class="dshs-cell-hint">{{ secretPolicyLabel(row.secretPolicy) }}</p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <h5 class="dshs-subtitle">共享追溯（示例）</h5>
    <p class="dshs-hint">以下为平台记录的共享行为样例，生产环境可与统一审计中心对接。</p>
    <div class="dshs-table-wrap dshs-table-wrap--tight">
      <table class="adapter-table dshs-table dshs-table--audit">
        <thead>
          <tr>
            <th>共享人员 / 主体</th>
            <th>共享时间</th>
            <th>共享对象</th>
            <th>数据内容摘要</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(a, idx) in shareAuditDemo" :key="idx">
            <td>{{ a.who }}</td>
            <td>{{ a.when }}</td>
            <td>{{ a.target }}</td>
            <td>{{ a.content }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="dshs-foot dshs-foot--share">
      <p v-if="saveHint && !securityModalOpen" class="dshs-success">{{ saveHint }}</p>
      <button type="button" class="action-btn primary" @click="saveConfig">保存共享规则</button>
    </footer>
  </article>

  <Teleport to="body">
    <div
      v-if="policyOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dshs-pol-title"
      @click.self="closePolicy"
    >
      <div class="adapter-modal dshs-modal" @click.stop>
        <header class="adapter-modal-head dshs-modal-head">
          <h4 id="dshs-pol-title">数据共享与安全策略说明</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closePolicy">×</button>
        </header>
        <div class="adapter-modal-body dshs-modal-body">
          <p>
            <strong>数据共享：</strong>以岗位与业务模块为粒度配置授权，默认最小权限；核心与涉密数据禁止无审批出域。内部与跨部门共享均写入审计链路，支持按人员、时间、数据集追溯。
          </p>
          <p>
            <strong>安全防护：</strong>通过链路/落盘加密降低窃听与介质风险；脱敏保障展示与协作中的敏感字段不外泄；细粒度权限与高危操作审批抑制误操作与内部威胁；日志与周期性审计用于发现异常模式与合规举证。
          </p>
        </div>
        <footer class="dshs-modal-foot">
          <button type="button" class="action-btn primary" @click="closePolicy">知道了</button>
        </footer>
      </div>
    </div>

    <div
      v-if="securityModalOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dshs-sec-modal-title"
      @click.self="closeSecurityModal"
    >
      <div class="adapter-modal dshs-modal dshs-modal--security" @click.stop>
        <header class="adapter-modal-head dshs-modal-head">
          <h4 id="dshs-sec-modal-title">数据安全防护</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeSecurityModal">×</button>
        </header>
        <div class="adapter-modal-body dshs-modal-body dshs-modal-body--security">
          <p class="dshs-sec-modal-lead">
            开启<strong>数据加密、数据脱敏、访问权限管控、操作日志审计</strong>四重安全防护机制；传输与存储全程加密；涉密数据自动脱敏展示；严格管控访问、修改、导出、删除；所有操作留痕并支持定期安全审计，防范泄露、篡改、非法访问与丢失。
          </p>

          <div class="dshs-sec-grid">
            <section class="dshs-sec-block">
              <h5 class="dshs-subtitle dshs-subtitle--inblock">1. 数据加密</h5>
              <label class="dshs-check">
                <input v-model="secEncryptTransit" type="checkbox" />
                <span>传输全程加密（TLS / 专线 / 消息签名）</span>
              </label>
              <label class="dshs-check">
                <input v-model="secEncryptStorage" type="checkbox" />
                <span>存储加密（库表透明加密 / 对象存储服务端加密）</span>
              </label>
            </section>
            <section class="dshs-sec-block">
              <h5 class="dshs-subtitle dshs-subtitle--inblock">2. 数据脱敏</h5>
              <label class="dshs-check">
                <input v-model="secDesensitize" type="checkbox" />
                <span>涉密与个人信息自动脱敏展示（动态掩码、令牌化）</span>
              </label>
              <p class="dshs-hint">导出与水印策略可与备份策略联动，防止二次扩散。</p>
            </section>
            <section class="dshs-sec-block">
              <h5 class="dshs-subtitle dshs-subtitle--inblock">3. 访问权限管控</h5>
              <label class="dshs-check">
                <input v-model="secAccessStrict" type="checkbox" />
                <span>按角色 / 数据分级严格管控访问与修改</span>
              </label>
              <label class="dshs-check">
                <input v-model="secExportDeleteApproval" type="checkbox" />
                <span>导出、删除等高危操作需二次审批与留痕</span>
              </label>
            </section>
            <section class="dshs-sec-block">
              <h5 class="dshs-subtitle dshs-subtitle--inblock">4. 操作日志审计</h5>
              <label class="dshs-check">
                <input v-model="secAuditLog" type="checkbox" />
                <span>全量记录访问、变更、导出、删除等行为</span>
              </label>
              <div class="dshs-audit-row">
                <span class="dshs-audit-lbl">定期安全审计周期</span>
                <select v-model="secAuditCycle" class="dshs-select dshs-select--narrow" :disabled="!secAuditLog">
                  <option v-for="o in auditCycleOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                </select>
              </div>
            </section>
          </div>

          <p class="dshs-foot-note dshs-foot-note--modal">
            当前已勾选安全可选项：<strong>{{ secCheckCount }}</strong> / 6（含传输/存储加密、脱敏、权限、高危审批与审计）
          </p>
        </div>
        <footer class="dshs-modal-foot dshs-modal-foot--security">
          <p v-if="saveHint" class="dshs-success">{{ saveHint }}</p>
          <div class="dshs-modal-foot-actions">
            <button type="button" class="action-btn" @click="closeSecurityModal">关闭</button>
            <button type="button" class="action-btn primary" @click="saveConfig">保存配置</button>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dshs-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 0;
}

.dshs-head-btn {
  flex-shrink: 0;
}

.dshs-head-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.dshs-card {
  margin-top: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 18px 20px 20px;
  background: #fff;
}

.dshs-card-head {
  margin-bottom: 14px;
}

.dshs-card-title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
}

.dshs-card-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
}

.dshs-toolbar {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 14px;
  padding: 12px 14px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #f1f5f9;
}

.dshs-switch {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
  line-height: 1.5;
}

.dshs-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  margin-bottom: 16px;
}

.dshs-table-wrap--tight {
  margin-bottom: 0;
}

.dshs-table {
  margin: 0;
  width: 100%;
  font-size: 13px;
}

.dshs-table--audit td {
  font-size: 12px;
  color: #475569;
}

.dshs-input {
  width: 100%;
  max-width: 360px;
  border: 1px solid #d7e2ee;
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 13px;
  color: #0f172a;
}

.dshs-input--wide {
  max-width: none;
}

.dshs-select {
  max-width: 220px;
  border: 1px solid #d7e2ee;
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 13px;
  color: #0f172a;
  background: #fff;
}

.dshs-select--narrow {
  max-width: 140px;
}

.dshs-cell-hint {
  margin: 4px 0 0;
  font-size: 11px;
  color: #94a3b8;
}

.dshs-inline-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  cursor: pointer;
}

.dshs-subtitle {
  margin: 18px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}

.dshs-hint {
  margin: 0 0 10px;
  font-size: 12px;
  line-height: 1.55;
  color: #64748b;
}

.dshs-sec-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 900px) {
  .dshs-sec-grid {
    grid-template-columns: 1fr;
  }
}

.dshs-sec-block {
  border: 1px solid #f1f5f9;
  border-radius: 8px;
  padding: 14px;
  background: #fafbfc;
}

.dshs-check {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
  line-height: 1.45;
}

.dshs-audit-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 8px;
}

.dshs-audit-lbl {
  font-size: 12px;
  color: #64748b;
}

.dshs-foot-note {
  margin: 14px 0 0;
  font-size: 12px;
  color: #64748b;
}

.dshs-foot--share {
  margin-top: 16px;
}

.dshs-foot {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
}

.dshs-success {
  margin: 0 auto 0 0;
  font-size: 13px;
  color: #047857;
}

.dshs-modal {
  width: min(640px, 100%) !important;
}

.dshs-modal--security {
  width: min(920px, 94vw) !important;
}

.dshs-modal-body--security {
  max-height: min(78vh, 720px);
}

.dshs-sec-modal-lead {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.65;
  color: #64748b;
}

.dshs-subtitle--inblock {
  margin: 0 0 10px !important;
}

.dshs-foot-note--modal {
  margin-top: 16px;
  margin-bottom: 0;
}

.dshs-modal-foot--security {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.dshs-modal-foot-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
}

.dshs-modal-head :deep(h4),
.adapter-modal-head.dshs-modal-head h4 {
  margin: 0;
  font-size: 17px !important;
  font-weight: 600;
  color: #0f172a;
}

.dshs-modal-body {
  max-height: min(70vh, 480px);
  overflow-y: auto;
}

.dshs-modal-body p {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.7;
  color: #334155;
}

.dshs-modal-foot {
  display: flex;
  justify-content: flex-end;
  padding: 12px 18px;
  border-top: 1px solid #e8edf4;
  background: #fafbfc;
}
</style>
