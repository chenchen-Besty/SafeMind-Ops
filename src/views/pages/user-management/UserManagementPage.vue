<script setup>
import { computed, onMounted, ref } from "vue";

const USERS_KEY = "safety-system-users";
const ROLES_KEY = "safety-system-roles";
const CURRENT_USER_KEY = "safety-system-current-user";
/** 升级演示数据批次：增大则重新合并内置演示账号（不覆盖已有同名账号） */
const UM_SEED_REV = 5;

const MODULE_TITLE = "用户管理";

/** 可授权能力项（扁平列表，按分组展示） */
const permissionCatalog = [
  { group: "业务模块", key: "module.home", label: "首页总览" },
  { group: "业务模块", key: "module.monitoring", label: "生产流程监控" },
  { group: "业务模块", key: "module.risk", label: "风险预警" },
  { group: "业务模块", key: "module.equipment", label: "设备健康" },
  { group: "业务模块", key: "module.personnel", label: "人员安全" },
  { group: "业务模块", key: "module.training", label: "培训教育" },
  { group: "业务模块", key: "module.analytics", label: "分析可视化" },
  { group: "业务模块", key: "module.data_service", label: "数据服务" },
  { group: "用户与权限", key: "user.directory", label: "查看用户目录" },
  { group: "用户与权限", key: "user.manage", label: "用户增删改与启用禁用" },
  { group: "用户与权限", key: "user.assign_role", label: "为用户分配角色" },
  { group: "用户与权限", key: "role.manage", label: "角色维护与授权" },
];

function catalogLabel(key) {
  return permissionCatalog.find((p) => p.key === key)?.label || key;
}

function roleHasPermission(roleDef, permKey) {
  if (!roleDef?.permissions?.length) return false;
  if (roleDef.permissions.includes("*")) return true;
  return roleDef.permissions.includes(permKey);
}

function createDefaultRoles() {
  return [
    {
      key: "admin",
      name: "超级管理员",
      description: "内置角色，拥有全部功能权限，账号标识为 admin。",
      system: true,
      permissions: ["*"],
    },
    {
      key: "safety_officer",
      name: "安全主管",
      description: "内置角色，侧重监控与风险，可查看用户并分配角色。",
      system: true,
      permissions: [
        "module.home",
        "module.monitoring",
        "module.risk",
        "module.equipment",
        "module.personnel",
        "module.training",
        "user.directory",
        "user.assign_role",
      ],
    },
    {
      key: "operator",
      name: "普通用户",
      description: "内置角色，默认业务访问范围。",
      system: true,
      permissions: ["module.home", "module.monitoring"],
    },
    {
      key: "auditor",
      name: "内审员",
      description: "演示用自定义角色模板，可再授权或复制思路新建角色。",
      system: false,
      permissions: ["module.home", "module.analytics", "module.data_service", "user.directory"],
    },
  ];
}

/** 演示账号（若本地尚无同名用户则合并；不修改已有用户密码） */
const DEMO_USERS = [
  {
    username: "liwei",
    password: "123456",
    name: "李伟",
    role: "safety_officer",
    email: "liwei@demo.local",
    phone: "13800001001",
    enabled: true,
  },
  {
    username: "wangfang",
    password: "123456",
    name: "王海霞",
    role: "operator",
    email: "wangfang@demo.local",
    phone: "13800001002",
    enabled: true,
  },
  {
    username: "zhangtao",
    password: "123456",
    name: "张涛",
    role: "safety_officer",
    email: "zhangtao@demo.local",
    phone: "13800001003",
    enabled: true,
  },
  {
    username: "chenjing",
    password: "123456",
    name: "陈静",
    role: "auditor",
    email: "chenjing@demo.local",
    phone: "13800001004",
    enabled: true,
  },
  {
    username: "zhaolei",
    password: "123456",
    name: "赵雷",
    role: "operator",
    email: "zhaolei@demo.local",
    phone: "13800001005",
    enabled: true,
  },
  {
    username: "sunmei",
    password: "123456",
    name: "孙梅",
    role: "operator",
    email: "sunmei@demo.local",
    phone: "13800001006",
    enabled: true,
  },
  {
    username: "heqiang",
    password: "123456",
    name: "何强",
    role: "auditor",
    email: "heqiang@demo.local",
    phone: "13800001007",
    enabled: false,
  },
  {
    username: "liuyang",
    password: "123456",
    name: "刘洋",
    role: "operator",
    email: "liuyang@demo.local",
    phone: "13800001008",
    enabled: true,
  },
];

const roles = ref([]);

const users = ref([]);
const keyword = ref("");
const toast = ref("");

const modalOpen = ref(false);
const modalMode = ref("add");
const editingUsername = ref("");
const form = ref({
  username: "",
  password: "",
  name: "",
  email: "",
  phone: "",
  role: "operator",
  enabled: true,
});
const formError = ref("");

/** 角色维护总览弹窗（列表 + 新增入口） */
const roleMaintenanceOpen = ref(false);

const assignOpen = ref(false);
const assignTarget = ref(null);
const assignRoleKey = ref("operator");
const assignError = ref("");

const roleModalOpen = ref(false);
const roleModalMode = ref("add");
const roleForm = ref({ key: "", name: "", description: "" });
const roleFormError = ref("");

const authModalOpen = ref(false);
const authRole = ref(null);
const authSelected = ref(new Set());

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

const currentUserRecord = computed(() => users.value.find((u) => u.username === currentLogin.value) || null);

const currentRoleDef = computed(() => roles.value.find((r) => r.key === currentUserRecord.value?.role) || null);

const canSeeDirectory = computed(
  () =>
    roleHasPermission(currentRoleDef.value, "user.directory") ||
    roleHasPermission(currentRoleDef.value, "user.manage") ||
    roleHasPermission(currentRoleDef.value, "user.assign_role")
);

const canManageUsers = computed(() => roleHasPermission(currentRoleDef.value, "user.manage"));
const canAssignRole = computed(
  () => roleHasPermission(currentRoleDef.value, "user.assign_role") || roleHasPermission(currentRoleDef.value, "user.manage")
);
const canManageRoles = computed(() => roleHasPermission(currentRoleDef.value, "role.manage"));

const permissionGroups = computed(() => {
  const map = new Map();
  for (const p of permissionCatalog) {
    if (!map.has(p.group)) map.set(p.group, []);
    map.get(p.group).push(p);
  }
  return [...map.entries()].map(([group, items]) => ({ group, items }));
});

function roleLabel(roleKey) {
  return roles.value.find((r) => r.key === roleKey)?.name || roleKey;
}

function normalizeUser(raw, allowedKeys) {
  const username = String(raw?.username || "").trim();
  if (!username) return null;
  const fallback = allowedKeys.has("operator") ? "operator" : [...allowedKeys][0] || "operator";
  const rk = String(raw?.role || "").trim();
  const role = allowedKeys.has(rk) ? rk : fallback;
  return {
    username,
    password: String(raw?.password || ""),
    name: String(raw?.name || raw?.username || "").trim() || username,
    email: String(raw?.email || "").trim(),
    phone: String(raw?.phone || "").trim(),
    role,
    enabled: raw?.enabled !== false,
    createdAt: typeof raw?.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
  };
}

function loadRoles() {
  try {
    const raw = localStorage.getItem(ROLES_KEY);
    if (!raw) {
      roles.value = [];
      return;
    }
    const arr = JSON.parse(raw);
    roles.value = Array.isArray(arr) ? arr : [];
  } catch {
    roles.value = [];
  }
}

function persistRoles() {
  localStorage.setItem(ROLES_KEY, JSON.stringify(roles.value));
}

function loadUsers() {
  const allowedKeys = new Set(roles.value.map((r) => r.key));
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      users.value = [];
      return;
    }
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) {
      users.value = [];
      return;
    }
    users.value = arr.map((u) => normalizeUser(u, allowedKeys)).filter(Boolean);
  } catch {
    users.value = [];
  }
}

function persistUsers() {
  localStorage.setItem(USERS_KEY, JSON.stringify(users.value));
}

function showToast(msg) {
  toast.value = msg;
  window.setTimeout(() => {
    toast.value = "";
  }, 2600);
}

function ensureRolesAndSeed() {
  loadRoles();
  if (!roles.value.length) {
    roles.value = createDefaultRoles();
    persistRoles();
  }
  const rev = Number(localStorage.getItem("safety-system-um-seed-rev") || "0");
  if (rev < UM_SEED_REV) {
    loadUsers();
    const byName = new Set(users.value.map((u) => u.username));
    for (const d of DEMO_USERS) {
      if (!byName.has(d.username)) {
        users.value.push({
          ...d,
          createdAt: new Date().toISOString(),
        });
        byName.add(d.username);
      }
    }
    const adminIdx = users.value.findIndex((u) => u.username === "admin");
    if (adminIdx >= 0) {
      const a = users.value[adminIdx];
      if (a.name === "系统管理员" || !a.name) {
        a.name = "超级管理员";
      }
      a.role = "admin";
    }
    for (const u of users.value) {
      if (u.username === "wangfang" && u.name === "王芳") u.name = "王海霞";
    }
    persistUsers();
    localStorage.setItem("safety-system-um-seed-rev", String(UM_SEED_REV));
  }
  loadUsers();
  const ai = users.value.findIndex((u) => u.username === "admin");
  if (ai >= 0 && users.value[ai].name === "系统管理员") {
    users.value[ai] = { ...users.value[ai], name: "超级管理员" };
    persistUsers();
    loadUsers();
  }
}

const filteredUsers = computed(() => {
  const k = keyword.value.trim().toLowerCase();
  const list = users.value;
  if (!k) return list;
  return list.filter((u) => {
    const rl = roleLabel(u.role).toLowerCase();
    return (
      u.username.toLowerCase().includes(k) ||
      u.name.toLowerCase().includes(k) ||
      rl.includes(k) ||
      (u.email || "").toLowerCase().includes(k) ||
      (u.phone || "").includes(k)
    );
  });
});

function countUsersWithRole(roleKey) {
  return users.value.filter((u) => u.role === roleKey).length;
}

function openAdd() {
  if (!canManageUsers.value) return;
  modalMode.value = "add";
  editingUsername.value = "";
  form.value = {
    username: "",
    password: "",
    name: "",
    email: "",
    phone: "",
    role: roles.value.some((r) => r.key === "operator") ? "operator" : roles.value[0]?.key || "operator",
    enabled: true,
  };
  formError.value = "";
  modalOpen.value = true;
}

function openEdit(row) {
  if (!canManageUsers.value) return;
  modalMode.value = "edit";
  editingUsername.value = row.username;
  form.value = {
    username: row.username,
    password: "",
    name: row.name,
    email: row.email || "",
    phone: row.phone || "",
    role: row.role,
    enabled: row.enabled,
  };
  formError.value = "";
  modalOpen.value = true;
}

function closeModal() {
  modalOpen.value = false;
}

function submitModal() {
  if (!canManageUsers.value) return;
  formError.value = "";
  const username = form.value.username.trim();
  const name = form.value.name.trim() || username;
  const email = form.value.email.trim();
  const phone = form.value.phone.trim();
  if (!username) {
    formError.value = "请填写登录账号。";
    return;
  }
  const rk = form.value.role;
  if (!roles.value.some((r) => r.key === rk)) {
    formError.value = "请选择有效角色。";
    return;
  }
  if (modalMode.value === "add") {
    if (users.value.some((u) => u.username === username)) {
      formError.value = "该账号已存在。";
      return;
    }
    const pwd = form.value.password.trim();
    if (!pwd || pwd.length < 6) {
      formError.value = "请设置不少于 6 位的初始密码。";
      return;
    }
    users.value.push({
      username,
      password: pwd,
      name,
      email,
      phone,
      role: rk,
      enabled: form.value.enabled,
      createdAt: new Date().toISOString(),
    });
    persistUsers();
    showToast("已新增用户。");
  } else {
    const idx = users.value.findIndex((u) => u.username === editingUsername.value);
    if (idx < 0) return;
    const pwd = form.value.password.trim();
    if (pwd && pwd.length < 6) {
      formError.value = "新密码长度须不少于 6 位。";
      return;
    }
    const prev = users.value[idx];
    const next = { ...prev, name, email, phone, role: rk, enabled: form.value.enabled };
    if (pwd) next.password = pwd;
    if (prev.username === "admin" && prev.role === "admin" && rk !== "admin") {
      const otherSuper = users.value.some((u) => u.username !== "admin" && u.role === "admin" && u.enabled);
      if (!otherSuper) {
        formError.value = "请至少保留一名超级管理员（admin 账号须保持为超级管理员角色）。";
        return;
      }
    }
    if (prev.role === "admin" && rk !== "admin") {
      const adminsLeft = users.value.filter((u) => u.role === "admin" && u.enabled).length;
      if (adminsLeft <= 1 && prev.enabled) {
        formError.value = "不能取消最后一位已启用超级管理员的管理员角色。";
        return;
      }
    }
    users.value[idx] = next;
    persistUsers();
    showToast("已保存修改。");
  }
  closeModal();
}

function removeUser(row) {
  if (!canManageUsers.value) return;
  if (row.username === currentLogin.value) {
    window.alert("不能删除当前登录账号。");
    return;
  }
  if (row.username === "admin") {
    window.alert("内置超级管理员账号 admin 不可删除。");
    return;
  }
  if (row.role === "admin" && users.value.filter((u) => u.role === "admin").length <= 1) {
    window.alert("请至少保留一名超级管理员角色用户。");
    return;
  }
  if (!window.confirm(`确定删除用户「${row.username}」？此操作不可撤销。`)) return;
  users.value = users.value.filter((u) => u.username !== row.username);
  persistUsers();
  showToast("已删除用户。");
}

function toggleEnabled(row) {
  if (!canManageUsers.value) return;
  if (row.username === currentLogin.value && row.enabled) {
    window.alert("不能禁用当前登录账号。");
    return;
  }
  if (row.username === "admin" && row.enabled) {
    window.alert("不能禁用超级管理员账号 admin。");
    return;
  }
  if (row.role === "admin" && row.enabled) {
    const other = users.value.some((u) => u.username !== row.username && u.role === "admin" && u.enabled);
    if (!other) {
      window.alert("请至少保留一名已启用的超级管理员。");
      return;
    }
  }
  row.enabled = !row.enabled;
  persistUsers();
  showToast(row.enabled ? "已启用账号。" : "已禁用账号。");
}

function openAssignRole(row) {
  if (!canAssignRole.value) return;
  if (row.username === "admin") {
    window.alert("超级管理员账号角色固定为「超级管理员」。");
    return;
  }
  assignTarget.value = row;
  assignRoleKey.value = row.role;
  assignError.value = "";
  assignOpen.value = true;
}

function closeAssign() {
  assignOpen.value = false;
  assignTarget.value = null;
}

function submitAssign() {
  assignError.value = "";
  const row = assignTarget.value;
  if (!row) return;
  if (!roles.value.some((r) => r.key === assignRoleKey.value)) {
    assignError.value = "请选择有效角色。";
    return;
  }
  if (row.role === "admin" && assignRoleKey.value !== "admin") {
    const others = users.value.some((u) => u.username !== row.username && u.role === "admin" && u.enabled);
    if (!others) {
      assignError.value = "不能取消最后一位超级管理员的管理员角色。";
      return;
    }
  }
  const idx = users.value.findIndex((u) => u.username === row.username);
  if (idx < 0) return;
  users.value[idx] = { ...users.value[idx], role: assignRoleKey.value };
  persistUsers();
  showToast(`已为用户「${row.username}」分配角色：${roleLabel(assignRoleKey.value)}。`);
  closeAssign();
}

function openRoleMaintenance() {
  if (!canManageRoles.value) return;
  roleMaintenanceOpen.value = true;
}

function closeRoleMaintenance() {
  roleMaintenanceOpen.value = false;
}

function openAddRole() {
  if (!canManageRoles.value) return;
  roleModalMode.value = "add";
  roleForm.value = { key: "", name: "", description: "" };
  roleFormError.value = "";
  roleModalOpen.value = true;
}

function openEditRoleMeta(row) {
  if (!canManageRoles.value) return;
  roleModalMode.value = "edit";
  roleForm.value = { key: row.key, name: row.name, description: row.description || "" };
  roleFormError.value = "";
  roleModalOpen.value = true;
}

function closeRoleModal() {
  roleModalOpen.value = false;
}

function submitRoleMeta() {
  roleFormError.value = "";
  const name = roleForm.value.name.trim();
  const description = roleForm.value.description.trim();
  if (!name) {
    roleFormError.value = "请填写角色名称。";
    return;
  }
  if (roleModalMode.value === "add") {
    const key = roleForm.value.key.trim().toLowerCase().replace(/\s+/g, "_");
    if (!/^[a-z][a-z0-9_]{1,31}$/.test(key)) {
      roleFormError.value = "角色编码须以小写字母开头，2–32 位小写字母、数字或下划线。";
      return;
    }
    if (roles.value.some((r) => r.key === key)) {
      roleFormError.value = "该角色编码已存在。";
      return;
    }
    if (key === "admin") {
      roleFormError.value = "角色编码 admin 为系统保留。";
      return;
    }
    roles.value.push({
      key,
      name,
      description,
      system: false,
      permissions: ["module.home"],
    });
    persistRoles();
    showToast("已新增角色，可在「授权」中勾选能力。");
  } else {
    const idx = roles.value.findIndex((r) => r.key === roleForm.value.key);
    if (idx < 0) return;
    const prev = roles.value[idx];
    roles.value[idx] = { ...prev, name, description: description || prev.description };
    persistRoles();
    showToast("已保存角色信息。");
  }
  closeRoleModal();
}

function openAuthModal(row) {
  if (!canManageRoles.value) return;
  authRole.value = row;
  if (row.permissions?.includes("*")) {
    authSelected.value = new Set(["*"]);
  } else {
    authSelected.value = new Set(row.permissions || []);
  }
  authModalOpen.value = true;
}

function closeAuthModal() {
  authModalOpen.value = false;
  authRole.value = null;
}

function isSuperRole(row) {
  return row?.permissions?.includes("*");
}

function toggleAuthPerm(key) {
  const row = authRole.value;
  if (!row || isSuperRole(row)) return;
  const next = new Set(authSelected.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  authSelected.value = next;
}

function submitAuth() {
  const row = authRole.value;
  if (!row || !canManageRoles.value) return;
  if (isSuperRole(row)) {
    closeAuthModal();
    return;
  }
  const keys = [...authSelected.value].filter((k) => k !== "*");
  const idx = roles.value.findIndex((r) => r.key === row.key);
  if (idx < 0) return;
  roles.value[idx] = { ...roles.value[idx], permissions: keys.length ? keys : ["module.home"] };
  persistRoles();
  showToast(`已更新角色「${row.name}」的权限。`);
  closeAuthModal();
}

function removeRoleRow(row) {
  if (!canManageRoles.value) return;
  if (row.system) {
    window.alert("内置系统角色不可删除。");
    return;
  }
  if (countUsersWithRole(row.key) > 0) {
    window.alert(`仍有 ${countUsersWithRole(row.key)} 名用户使用该角色，请先为其重新分配角色后再删除。`);
    return;
  }
  if (!window.confirm(`确定删除角色「${row.name}」？`)) return;
  roles.value = roles.value.filter((r) => r.key !== row.key);
  persistRoles();
  showToast("已删除角色。");
}

onMounted(() => {
  ensureRolesAndSeed();
  loadRoles();
  loadUsers();
});
</script>

<template>
  <article class="panel adapter-page-head um-head">
    <div>
      <h3>{{ MODULE_TITLE }}</h3>
      <p class="um-head-sub">系统管理 &gt; {{ MODULE_TITLE }} · 用户目录与角色权限</p>
    </div>
    <div class="um-head-actions">
      <button v-if="canManageRoles" type="button" class="action-btn um-head-btn" @click="openRoleMaintenance">
        角色维护
      </button>
      <button v-if="canManageUsers" type="button" class="action-btn primary um-head-btn" @click="openAdd">新增用户</button>
    </div>
  </article>

  <article v-if="canSeeDirectory" class="panel um-card">
    <header class="um-card-head">
      <div>
        <h4 class="um-card-title">用户目录</h4>
        <p class="um-card-desc">
          <template v-if="canManageUsers">维护账号、联系方式与启用状态；可通过「分配角色」快速调整角色。</template>
          <template v-else-if="canAssignRole">可查看用户并为其分配角色；其他信息变更请联系超级管理员。</template>
          <template v-else>按授权仅可查看用户目录。</template>
        </p>
      </div>
      <input v-model="keyword" type="search" class="um-search" placeholder="搜索账号、姓名、邮箱、手机、角色…" />
    </header>

    <p v-if="toast" class="um-toast">{{ toast }}</p>

    <div class="um-table-wrap">
      <table class="adapter-table um-table">
        <thead>
          <tr>
            <th>登录账号</th>
            <th>姓名</th>
            <th>联系方式</th>
            <th>角色</th>
            <th>状态</th>
            <th>创建时间</th>
            <th style="min-width: 260px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in filteredUsers" :key="row.username">
            <td>
              <span class="um-mono">{{ row.username }}</span>
              <span v-if="row.username === currentLogin" class="um-pill">当前登录</span>
            </td>
            <td>{{ row.name }}</td>
            <td class="um-muted um-contact">
              <template v-if="row.email || row.phone">
                <span v-if="row.email">{{ row.email }}</span>
                <span v-if="row.email && row.phone"> · </span>
                <span v-if="row.phone">{{ row.phone }}</span>
              </template>
              <span v-else>—</span>
            </td>
            <td>{{ roleLabel(row.role) }}</td>
            <td>
              <span :class="['um-status', row.enabled ? 'um-status--on' : 'um-status--off']">
                {{ row.enabled ? "启用" : "禁用" }}
              </span>
            </td>
            <td class="um-muted">{{ new Date(row.createdAt).toLocaleString("zh-CN") }}</td>
            <td>
              <div class="um-actions">
                <button
                  v-if="canAssignRole && row.username !== 'admin'"
                  type="button"
                  class="action-btn um-btn-accent"
                  @click="openAssignRole(row)"
                >
                  分配角色
                </button>
                <button v-if="canManageUsers" type="button" class="action-btn" @click="openEdit(row)">编辑</button>
                <button v-if="canManageUsers" type="button" class="action-btn" @click="toggleEnabled(row)">
                  {{ row.enabled ? "禁用" : "启用" }}
                </button>
                <button v-if="canManageUsers" type="button" class="action-btn um-btn-danger" @click="removeUser(row)">
                  删除
                </button>
                <span v-if="!canAssignRole && !canManageUsers" class="um-muted">—</span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="!filteredUsers.length" class="um-empty">暂无用户数据。</p>
    </div>
  </article>

  <article v-else class="panel um-card">
    <p class="um-empty">当前账号未授权查看用户目录。如需权限，请联系超级管理员在「角色维护」中为您授权。</p>
  </article>

  <!-- 角色维护（弹窗） -->
  <Teleport to="body">
    <div
      v-if="roleMaintenanceOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="um-role-maint-title"
      @click.self="closeRoleMaintenance"
    >
      <div class="adapter-modal um-modal um-modal--roles" @click.stop>
        <header class="adapter-modal-head um-modal-head um-role-maint-head">
          <div class="um-role-maint-head-main">
            <div class="um-role-maint-head-text">
              <h4 id="um-role-maint-title">角色维护</h4>
              <p class="um-role-maint-sub">管理系统内角色及其授权能力；超级管理员拥有全部权限且不可删除。</p>
            </div>
            <button type="button" class="modal-close-btn um-role-maint-close" aria-label="关闭" @click="closeRoleMaintenance">
              ×
            </button>
          </div>
          <div class="um-role-maint-toolbar">
            <button type="button" class="action-btn primary" @click="openAddRole">新增角色</button>
          </div>
        </header>
        <div class="adapter-modal-body um-modal-body um-modal-body--roles">
          <div class="um-table-wrap um-table-wrap--roles">
            <table class="adapter-table um-table um-role-table">
              <thead>
                <tr>
                  <th class="um-role-col-code">角色编码</th>
                  <th class="um-role-col-name">角色名称</th>
                  <th class="um-role-col-desc">说明</th>
                  <th class="um-role-col-type">类型</th>
                  <th class="um-role-col-perm">授权项</th>
                  <th class="um-role-col-actions">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in roles" :key="r.key">
                  <td class="um-mono um-role-col-code">{{ r.key }}</td>
                  <td class="um-role-col-name">{{ r.name }}</td>
                  <td class="um-muted um-role-desc um-role-col-desc">{{ r.description || "—" }}</td>
                  <td class="um-role-col-type">{{ r.system ? "系统内置" : "自定义" }}</td>
                  <td class="um-muted um-role-col-perm">
                    <template v-if="isSuperRole(r)">全部（*）</template>
                    <template v-else>{{ (r.permissions || []).length }} 项</template>
                  </td>
                  <td class="um-role-col-actions">
                    <div class="um-actions um-actions--role-row">
                      <button type="button" class="action-btn" @click="openAuthModal(r)">授权</button>
                      <button type="button" class="action-btn" @click="openEditRoleMeta(r)">编辑</button>
                      <button
                        v-if="!r.system"
                        type="button"
                        class="action-btn um-btn-danger"
                        @click="removeRoleRow(r)"
                      >
                        删除
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <footer class="um-modal-foot">
          <button type="button" class="action-btn" @click="closeRoleMaintenance">关闭</button>
        </footer>
      </div>
    </div>
  </Teleport>

  <!-- 用户新增/编辑 -->
  <Teleport to="body">
    <div
      v-if="modalOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="um-modal-title"
      @click.self="closeModal"
    >
      <div class="adapter-modal um-modal" @click.stop>
        <header class="adapter-modal-head um-modal-head">
          <h4 id="um-modal-title">{{ modalMode === "add" ? "新增用户" : "编辑用户" }}</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeModal">×</button>
        </header>
        <div class="adapter-modal-body um-modal-body">
          <p v-if="formError" class="um-form-err">{{ formError }}</p>
          <label class="um-field">
            <span>登录账号</span>
            <input v-model="form.username" type="text" class="um-input" :disabled="modalMode === 'edit'" autocomplete="off" />
          </label>
          <label class="um-field">
            <span>{{ modalMode === "add" ? "初始密码" : "新密码（留空则不修改）" }}</span>
            <input v-model="form.password" type="password" class="um-input" autocomplete="new-password" />
          </label>
          <label class="um-field">
            <span>显示姓名</span>
            <input v-model="form.name" type="text" class="um-input" />
          </label>
          <label class="um-field">
            <span>电子邮箱</span>
            <input v-model="form.email" type="email" class="um-input" placeholder="选填" />
          </label>
          <label class="um-field">
            <span>手机号</span>
            <input v-model="form.phone" type="tel" class="um-input" placeholder="选填" />
          </label>
          <label class="um-field">
            <span>角色</span>
            <select v-model="form.role" class="um-input">
              <option v-for="o in roles" :key="o.key" :value="o.key">{{ o.name }}（{{ o.key }}）</option>
            </select>
          </label>
          <label v-if="modalMode === 'edit'" class="um-check">
            <input v-model="form.enabled" type="checkbox" />
            <span>账号启用</span>
          </label>
        </div>
        <footer class="um-modal-foot">
          <button type="button" class="action-btn" @click="closeModal">取消</button>
          <button type="button" class="action-btn primary" @click="submitModal">保存</button>
        </footer>
      </div>
    </div>
  </Teleport>

  <!-- 分配角色 -->
  <Teleport to="body">
    <div
      v-if="assignOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="um-assign-title"
      @click.self="closeAssign"
    >
      <div class="adapter-modal um-modal" @click.stop>
        <header class="adapter-modal-head um-modal-head">
          <h4 id="um-assign-title">分配角色</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeAssign">×</button>
        </header>
        <div class="adapter-modal-body um-modal-body">
          <p v-if="assignError" class="um-form-err">{{ assignError }}</p>
          <p v-if="assignTarget" class="um-assign-hint">
            用户 <span class="um-mono">{{ assignTarget.username }}</span>（{{ assignTarget.name }}）
          </p>
          <label class="um-field">
            <span>目标角色</span>
            <select v-model="assignRoleKey" class="um-input">
              <option v-for="o in roles" :key="o.key" :value="o.key">{{ o.name }}（{{ o.key }}）</option>
            </select>
          </label>
        </div>
        <footer class="um-modal-foot">
          <button type="button" class="action-btn" @click="closeAssign">取消</button>
          <button type="button" class="action-btn primary" @click="submitAssign">保存</button>
        </footer>
      </div>
    </div>
  </Teleport>

  <!-- 角色新增/编辑 -->
  <Teleport to="body">
    <div
      v-if="roleModalOpen"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="um-role-meta-title"
      @click.self="closeRoleModal"
    >
      <div class="adapter-modal um-modal" @click.stop>
        <header class="adapter-modal-head um-modal-head">
          <h4 id="um-role-meta-title">{{ roleModalMode === "add" ? "新增角色" : "编辑角色" }}</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeRoleModal">×</button>
        </header>
        <div class="adapter-modal-body um-modal-body">
          <p v-if="roleFormError" class="um-form-err">{{ roleFormError }}</p>
          <label v-if="roleModalMode === 'add'" class="um-field">
            <span>角色编码</span>
            <input v-model="roleForm.key" type="text" class="um-input" placeholder="如 dept_leader" autocomplete="off" />
          </label>
          <label v-else class="um-field">
            <span>角色编码</span>
            <input :value="roleForm.key" type="text" class="um-input" disabled />
          </label>
          <label class="um-field">
            <span>角色名称</span>
            <input v-model="roleForm.name" type="text" class="um-input" />
          </label>
          <label class="um-field">
            <span>说明</span>
            <textarea v-model="roleForm.description" class="um-input um-textarea" rows="3" placeholder="选填" />
          </label>
        </div>
        <footer class="um-modal-foot">
          <button type="button" class="action-btn" @click="closeRoleModal">取消</button>
          <button type="button" class="action-btn primary" @click="submitRoleMeta">保存</button>
        </footer>
      </div>
    </div>
  </Teleport>

  <!-- 角色授权 -->
  <Teleport to="body">
    <div
      v-if="authModalOpen && authRole"
      class="adapter-modal-mask"
      role="dialog"
      aria-modal="true"
      aria-labelledby="um-auth-title"
      @click.self="closeAuthModal"
    >
      <div class="adapter-modal um-modal um-modal--wide" @click.stop>
        <header class="adapter-modal-head um-modal-head">
          <h4 id="um-auth-title">角色授权 · {{ authRole.name }}</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="closeAuthModal">×</button>
        </header>
        <div class="adapter-modal-body um-modal-body">
          <p v-if="isSuperRole(authRole)" class="um-auth-super">该角色为超级管理员，已拥有全部能力项（<code>*</code>），无需逐项勾选。</p>
          <template v-else>
            <p class="um-auth-hint">勾选后点击保存，将写入本地角色配置（演示环境）。</p>
            <div v-for="block in permissionGroups" :key="block.group" class="um-auth-block">
              <p class="um-auth-group">{{ block.group }}</p>
              <label v-for="item in block.items" :key="item.key" class="um-auth-row">
                <input
                  type="checkbox"
                  :checked="authSelected.has(item.key)"
                  @change="toggleAuthPerm(item.key)"
                />
                <span class="um-auth-label">{{ item.label }}</span>
                <span class="um-auth-key um-mono">{{ item.key }}</span>
              </label>
            </div>
          </template>
        </div>
        <footer class="um-modal-foot">
          <button type="button" class="action-btn" @click="closeAuthModal">关闭</button>
          <button v-if="!isSuperRole(authRole)" type="button" class="action-btn primary" @click="submitAuth">
            保存授权
          </button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.um-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 0;
}

.um-head-btn {
  flex-shrink: 0;
}

.um-head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.um-modal--roles {
  width: min(1320px, calc(100vw - 32px)) !important;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  max-height: min(92vh, 900px);
}

.um-modal--roles.adapter-modal {
  overflow: hidden;
}

.um-role-maint-head {
  flex-direction: column;
  align-items: stretch !important;
  gap: 0;
  padding-bottom: 12px;
}

.um-role-maint-head-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.um-role-maint-head-text {
  min-width: 0;
  flex: 1;
}

.um-role-maint-close {
  flex-shrink: 0;
  margin-top: 2px;
}

.um-role-maint-toolbar {
  display: flex;
  justify-content: flex-start;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #eef2f7;
}

.um-modal-body--roles {
  flex: 1;
  min-height: 0;
  max-height: min(72vh, 640px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding-top: 12px;
}

.um-table-wrap--roles {
  flex: 1;
  min-height: 0;
  overflow: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
}

.um-modal--roles .um-role-table {
  table-layout: fixed;
  min-width: 1180px;
  width: 100%;
  margin-top: 0;
}

.um-modal--roles .um-role-table th,
.um-modal--roles .um-role-table td {
  white-space: normal;
  word-break: break-word;
  overflow-wrap: break-word;
  vertical-align: top;
  padding: 12px 14px;
  line-height: 1.5;
}

.um-modal--roles .um-role-col-code,
.um-modal--roles .um-role-col-name,
.um-modal--roles .um-role-col-type,
.um-modal--roles .um-role-col-perm,
.um-modal--roles .um-role-col-actions {
  word-break: normal;
  overflow-wrap: normal;
}

.um-modal--roles .um-role-table th {
  white-space: nowrap;
  background: #f8fafc;
  font-size: 13px;
  border-bottom: 1px solid #e2e8f0;
}

.um-modal--roles .um-role-col-code {
  width: 14%;
  min-width: 140px;
  white-space: nowrap;
}

.um-modal--roles .um-role-col-name {
  width: 12%;
  min-width: 110px;
  white-space: nowrap;
}

.um-modal--roles .um-role-col-desc {
  width: 36%;
  min-width: 280px;
  max-width: none;
}

.um-modal--roles .um-role-table td.um-role-col-desc {
  word-break: break-word;
  overflow-wrap: break-word;
  white-space: normal;
}

.um-modal--roles .um-role-desc {
  font-size: 13px;
  line-height: 1.55;
  color: #64748b;
}

.um-modal--roles .um-role-col-type {
  width: 10%;
  min-width: 96px;
  white-space: nowrap;
}

.um-modal--roles .um-role-col-perm {
  width: 10%;
  min-width: 88px;
  white-space: nowrap;
}

.um-modal--roles .um-role-col-actions {
  width: 18%;
  min-width: 200px;
  white-space: nowrap;
}

.um-actions--role-row {
  flex-wrap: nowrap;
}

.um-modal--roles .um-modal-foot {
  flex-shrink: 0;
}

.um-role-maint-head h4,
.um-role-maint-head .um-role-maint-head-text h4 {
  margin: 0;
  font-size: 18px !important;
  font-weight: 600;
  color: #0f172a;
}

.um-role-maint-sub {
  margin: 6px 0 0;
  font-size: 13px;
  font-weight: 400;
  color: #64748b;
  line-height: 1.55;
}

.um-head-sub {
  margin: 0;
  font-size: 13px;
  color: #64748b;
}

.um-card {
  margin-top: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 18px 20px 20px;
  background: #fff;
}

.um-card-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
}

.um-card-title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: #0f172a;
}

.um-card-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #64748b;
}

.um-desc {
  max-width: 280px;
  font-size: 12px;
  line-height: 1.5;
}

.um-search {
  min-width: 200px;
  max-width: 280px;
  border: 1px solid #d7e2ee;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13px;
}

.um-toast {
  margin: 0 0 10px;
  font-size: 13px;
  color: #047857;
  font-weight: 500;
}

.um-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.um-table {
  margin: 0;
  width: 100%;
  font-size: 13px;
}

.um-mono {
  font-family: ui-monospace, monospace;
  font-weight: 500;
}

.um-pill {
  display: inline-block;
  margin-left: 8px;
  padding: 1px 8px;
  font-size: 11px;
  border-radius: 999px;
  background: #dbeafe;
  color: #1d4ed8;
}

.um-muted {
  color: #64748b;
  font-size: 12px;
}

.um-contact {
  max-width: 240px;
  word-break: break-all;
}

.um-status {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
}

.um-status--on {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

.um-status--off {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.um-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.um-btn-danger {
  color: #b91c1c;
  border-color: #fecaca;
}

.um-btn-danger:hover {
  background: #fef2f2;
}

.um-btn-accent {
  border-color: #93c5fd;
  color: #1d4ed8;
}

.um-btn-accent:hover {
  background: #eff6ff;
}

.um-empty {
  margin: 0;
  padding: 24px;
  text-align: center;
  font-size: 13px;
  color: #64748b;
}

.um-modal:not(.um-modal--wide):not(.um-modal--roles) {
  width: min(440px, 100%) !important;
}

.um-modal--wide {
  width: min(560px, 100%) !important;
}

.um-modal-head :deep(h4),
.adapter-modal-head.um-modal-head h4 {
  margin: 0;
  font-size: 17px !important;
  font-weight: 600;
  color: #0f172a;
}

.um-modal-body {
  max-height: min(70vh, 520px);
  overflow-y: auto;
}

.um-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 13px;
  color: #334155;
}

.um-input {
  border: 1px solid #d7e2ee;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 13px;
  color: #0f172a;
}

.um-textarea {
  resize: vertical;
  min-height: 72px;
}

.um-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
}

.um-form-err {
  margin: 0 0 10px;
  font-size: 13px;
  color: #dc2626;
}

.um-modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid #e8edf4;
  background: #fafbfc;
}

.um-assign-hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: #334155;
}

.um-auth-super {
  margin: 0;
  font-size: 13px;
  color: #334155;
  line-height: 1.6;
}

.um-auth-hint {
  margin: 0 0 14px;
  font-size: 12px;
  color: #64748b;
}

.um-auth-block {
  margin-bottom: 16px;
}

.um-auth-group {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
}

.um-auth-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
}

.um-auth-label {
  flex: 1;
}

.um-auth-key {
  font-size: 11px;
  color: #94a3b8;
}
</style>
