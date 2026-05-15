<script setup>
import { computed, onMounted, ref } from "vue";

const USERS_KEY = "safety-system-users";
const ROLES_KEY = "safety-system-roles";
const CURRENT_USER_KEY = "safety-system-current-user";

const profileForm = ref({
  name: "",
  email: "",
  phone: "",
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});
const profileError = ref("");
const toast = ref("");

const currentLogin = computed(() => {
  try {
    return (
      localStorage.getItem(CURRENT_USER_KEY) ||
      sessionStorage.getItem(CURRENT_USER_KEY) ||
      ""
    ).trim();
  } catch {
    return "";
  }
});

function loadRoles() {
  try {
    const raw = localStorage.getItem(ROLES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

const roleDisplayName = computed(() => {
  const users = getUsersRaw();
  const row = users.find((u) => u.username === currentLogin.value);
  const rk = row?.role;
  if (!rk) return "—";
  const roles = loadRoles();
  return roles.find((r) => r.key === rk)?.name || rk;
});

function getUsersRaw() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

const currentRow = computed(() => {
  const list = getUsersRaw();
  return list.find((u) => u.username === currentLogin.value) || null;
});

function syncForm() {
  const u = currentRow.value;
  if (!u) return;
  profileForm.value = {
    name: String(u.name || u.username || "").trim() || u.username,
    email: String(u.email || "").trim(),
    phone: String(u.phone || "").trim(),
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  };
  profileError.value = "";
}

function persistUsers(list) {
  localStorage.setItem(USERS_KEY, JSON.stringify(list));
}

function showToast(msg) {
  toast.value = msg;
  window.setTimeout(() => {
    toast.value = "";
  }, 2600);
}

function submitProfile() {
  profileError.value = "";
  const u = currentRow.value;
  if (!u) {
    profileError.value = "未找到当前账号信息，请重新登录。";
    return;
  }
  const name = profileForm.value.name.trim();
  if (!name) {
    profileError.value = "请填写显示姓名。";
    return;
  }
  const email = profileForm.value.email.trim();
  const phone = profileForm.value.phone.trim();
  const curPwd = profileForm.value.currentPassword;
  const newPwd = profileForm.value.newPassword.trim();
  const confirmPwd = profileForm.value.confirmPassword.trim();
  const anyPwd = Boolean(curPwd || newPwd || confirmPwd);
  if (anyPwd) {
    if (!curPwd) {
      profileError.value = "修改密码须填写当前密码。";
      return;
    }
    if (String(curPwd) !== String(u.password || "")) {
      profileError.value = "当前密码不正确。";
      return;
    }
    if (!newPwd || newPwd.length < 6) {
      profileError.value = "新密码长度须不少于 6 位。";
      return;
    }
    if (newPwd !== confirmPwd) {
      profileError.value = "两次输入的新密码不一致。";
      return;
    }
  }
  const list = getUsersRaw();
  const idx = list.findIndex((x) => x.username === u.username);
  if (idx < 0) {
    profileError.value = "保存失败：用户数据异常。";
    return;
  }
  const next = { ...list[idx], name, email, phone };
  if (newPwd) next.password = newPwd;
  list[idx] = next;
  persistUsers(list);
  syncForm();
  showToast(anyPwd ? "个人资料与密码已更新。" : "个人资料已保存。");
}

onMounted(() => {
  syncForm();
});
</script>

<template>
  <article class="panel adapter-page-head ap-head">
    <div>
      <h3>个人信息维护</h3>
      <p class="ap-head-sub">个人中心 &gt; 资料与登录安全</p>
    </div>
  </article>

  <article v-if="currentRow" class="panel ap-card">
    <header class="ap-card-head">
      <h4 class="ap-card-title">基本资料</h4>
      <p class="ap-card-desc">可维护展示姓名、联系方式与登录密码。登录账号与角色由管理员分配。</p>
    </header>

    <div class="ap-meta">
      <p>
        <span class="ap-meta-label">登录账号</span>
        <span class="ap-mono">{{ currentLogin }}</span>
      </p>
      <p>
        <span class="ap-meta-label">当前角色</span>
        {{ roleDisplayName }}
      </p>
    </div>

    <p v-if="toast" class="ap-toast">{{ toast }}</p>
    <p v-if="profileError" class="ap-form-err">{{ profileError }}</p>

    <div class="ap-grid">
      <label class="ap-field">
        <span>显示姓名</span>
        <input v-model="profileForm.name" type="text" class="ap-input" autocomplete="name" />
      </label>
      <label class="ap-field">
        <span>电子邮箱</span>
        <input v-model="profileForm.email" type="email" class="ap-input" placeholder="选填" autocomplete="email" />
      </label>
      <label class="ap-field">
        <span>手机号</span>
        <input v-model="profileForm.phone" type="tel" class="ap-input" placeholder="选填" autocomplete="tel" />
      </label>
    </div>

    <p class="ap-section-title">修改登录密码</p>
    <p class="ap-section-hint">若不修改密码，以下三项请全部留空。</p>
    <div class="ap-grid">
      <label class="ap-field">
        <span>当前密码</span>
        <input v-model="profileForm.currentPassword" type="password" class="ap-input" autocomplete="current-password" />
      </label>
      <label class="ap-field">
        <span>新密码</span>
        <input v-model="profileForm.newPassword" type="password" class="ap-input" autocomplete="new-password" />
      </label>
      <label class="ap-field">
        <span>确认新密码</span>
        <input v-model="profileForm.confirmPassword" type="password" class="ap-input" autocomplete="new-password" />
      </label>
    </div>

    <div class="ap-actions">
      <button type="button" class="action-btn primary" @click="submitProfile">保存</button>
    </div>
  </article>

  <article v-else class="panel ap-card">
    <p class="ap-empty">无法加载当前用户信息，请尝试重新登录。</p>
  </article>
</template>

<style scoped>
.ap-head {
  margin-bottom: 0;
}

.ap-head-sub {
  margin: 0;
  font-size: 13px;
  color: #64748b;
}

.ap-card {
  margin-top: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 18px 20px 22px;
  background: #fff;
}

.ap-card-head {
  margin-bottom: 14px;
}

.ap-card-title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
}

.ap-card-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #64748b;
}

.ap-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 28px;
  margin-bottom: 16px;
  padding: 12px 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 13px;
  color: #334155;
}

.ap-meta p {
  margin: 0;
}

.ap-meta-label {
  display: inline-block;
  min-width: 72px;
  margin-right: 8px;
  color: #64748b;
  font-weight: 500;
}

.ap-mono {
  font-family: ui-monospace, monospace;
  font-weight: 500;
}

.ap-toast {
  margin: 0 0 10px;
  font-size: 13px;
  color: #047857;
  font-weight: 500;
}

.ap-form-err {
  margin: 0 0 12px;
  font-size: 13px;
  color: #dc2626;
}

.ap-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px 16px;
  margin-bottom: 8px;
}

.ap-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: #334155;
}

.ap-input {
  border: 1px solid #d7e2ee;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13px;
  color: #0f172a;
}

.ap-section-title {
  margin: 20px 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.ap-section-hint {
  margin: 0 0 12px;
  font-size: 12px;
  color: #64748b;
}

.ap-actions {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #e8edf4;
}

.ap-empty {
  margin: 0;
  padding: 20px;
  text-align: center;
  font-size: 13px;
  color: #64748b;
}
</style>
