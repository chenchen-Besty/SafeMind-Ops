<script setup>
import { computed, ref } from "vue";

const USERS_KEY = "safety-system-users";
const CURRENT_USER_KEY = "safety-system-current-user";

const modules = [
  "生产流程实时监控",
  "安全风险智能预警",
  "设备健康管理",
  "人员安全行为管理",
  "安全生产培训与教育",
  "数据分析与可视化展示",
  "数据服务",
];

const authMode = ref("login");
const loginForm = ref({ username: "", password: "" });
const registerForm = ref({ username: "", password: "", confirmPassword: "" });
const currentUser = ref(getCurrentUser());
const message = ref("");
const messageType = ref("success");

seedDefaultAdmin();

const isLoggedIn = computed(() => Boolean(currentUser.value));

function getUsers() {
  const raw = localStorage.getItem(USERS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function seedDefaultAdmin() {
  const users = getUsers();
  const hasAdmin = users.some((item) => item.username === "admin");
  if (!hasAdmin) {
    users.push({ username: "admin", password: "123456" });
    saveUsers(users);
  }
}

function getCurrentUser() {
  return localStorage.getItem(CURRENT_USER_KEY) || "";
}

function showMessage(text, type = "success") {
  message.value = text;
  messageType.value = type;
}

function resetMessage() {
  message.value = "";
}

function switchMode(mode) {
  authMode.value = mode;
  resetMessage();
}

function handleRegister() {
  resetMessage();
  const username = registerForm.value.username.trim();
  const password = registerForm.value.password.trim();
  const confirmPassword = registerForm.value.confirmPassword.trim();

  if (!username || !password) {
    showMessage("用户名和密码不能为空", "error");
    return;
  }
  if (password.length < 6) {
    showMessage("密码长度不能少于6位", "error");
    return;
  }
  if (password !== confirmPassword) {
    showMessage("两次输入密码不一致", "error");
    return;
  }

  const users = getUsers();
  const exists = users.some((item) => item.username === username);
  if (exists) {
    showMessage("该用户名已存在", "error");
    return;
  }

  users.push({ username, password });
  saveUsers(users);
  registerForm.value = { username: "", password: "", confirmPassword: "" };
  showMessage("注册成功，请登录");
  authMode.value = "login";
}

function handleLogin() {
  resetMessage();
  const username = loginForm.value.username.trim();
  const password = loginForm.value.password.trim();

  if (!username || !password) {
    showMessage("请输入用户名和密码", "error");
    return;
  }

  const users = getUsers();
  const matched = users.find(
    (item) => item.username === username && item.password === password
  );
  if (!matched) {
    showMessage("用户名或密码错误", "error");
    return;
  }

  localStorage.setItem(CURRENT_USER_KEY, matched.username);
  currentUser.value = matched.username;
  loginForm.value = { username: "", password: "" };
}

function handleLogout() {
  localStorage.removeItem(CURRENT_USER_KEY);
  currentUser.value = "";
  authMode.value = "login";
}
</script>

<template>
  <div class="app-container">
    <div v-if="!isLoggedIn" class="auth-card">
      <h1>安全生产前端系统</h1>
      <p class="hint">默认账号：admin / 123456</p>

      <div class="tab-row">
        <button
          :class="['tab-btn', authMode === 'login' ? 'active' : '']"
          @click="switchMode('login')"
        >
          登录
        </button>
        <button
          :class="['tab-btn', authMode === 'register' ? 'active' : '']"
          @click="switchMode('register')"
        >
          注册
        </button>
      </div>

      <form v-if="authMode === 'login'" class="form" @submit.prevent="handleLogin">
        <label>
          用户名
          <input v-model="loginForm.username" type="text" placeholder="请输入用户名" />
        </label>
        <label>
          密码
          <input v-model="loginForm.password" type="password" placeholder="请输入密码" />
        </label>
        <button type="submit" class="submit-btn">立即登录</button>
      </form>

      <form v-else class="form" @submit.prevent="handleRegister">
        <label>
          用户名
          <input
            v-model="registerForm.username"
            type="text"
            placeholder="请输入新用户名"
          />
        </label>
        <label>
          密码
          <input
            v-model="registerForm.password"
            type="password"
            placeholder="请输入密码（至少6位）"
          />
        </label>
        <label>
          确认密码
          <input
            v-model="registerForm.confirmPassword"
            type="password"
            placeholder="请再次输入密码"
          />
        </label>
        <button type="submit" class="submit-btn">注册账号</button>
      </form>

      <p v-if="message" :class="['message', messageType === 'error' ? 'error' : 'ok']">
        {{ message }}
      </p>
    </div>

    <div v-else class="home-page">
      <header class="top-bar">
        <h2>安全生产管理系统首页</h2>
        <div class="user-info">
          <span>当前登录：{{ currentUser }}</span>
          <button class="logout-btn" @click="handleLogout">退出登录</button>
        </div>
      </header>

      <section class="module-grid">
        <article v-for="item in modules" :key="item" class="module-card">
          <h3>{{ item }}</h3>
          <p>点击进入 {{ item }} 模块（示例页面）</p>
        </article>
      </section>
    </div>
  </div>
</template>
