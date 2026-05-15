<template>
            <div v-if="currentPage === 'home'" class="home-dashboard">
              <section class="stat-grid">
                <article v-for="item in statCards" :key="item.title" class="stat-card">
                  <p class="stat-title">{{ item.title }}</p>
                  <p class="stat-value">{{ item.value }}</p>
                  <p :class="['stat-trend', item.level]">较昨日 {{ item.trend }}</p>
                </article>
              </section>

              <section class="content-grid">
                <article class="panel quick-panel">
                  <div class="panel-head">
                    <h3>快捷入口</h3>
                  </div>
                  <div class="quick-grid">
                    <button
                      v-for="item in modules"
                      :key="item"
                      type="button"
                      class="quick-item"
                      @click="openModule(item)"
                    >
                      {{ item }}
                    </button>
                  </div>
                </article>

                <article class="panel alert-panel">
                  <div class="panel-head">
                    <h3>风险预警</h3>
                    <a href="#" class="panel-link">查看全部</a>
                  </div>
                  <table class="alert-table">
                    <thead>
                      <tr>
                        <th>区域</th>
                        <th>类型</th>
                        <th>等级</th>
                        <th>时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="item in alerts" :key="`${item.area}-${item.time}`">
                        <td>{{ item.area }}</td>
                        <td>{{ item.type }}</td>
                        <td>
                          <span
                            :class="[
                              'badge',
                              item.level === '高' ? 'danger' : item.level === '中' ? 'warn' : 'safe',
                            ]"
                          >
                            {{ item.level }}
                          </span>
                        </td>
                        <td>{{ item.time }}</td>
                      </tr>
                    </tbody>
                  </table>
                </article>

                <article class="panel todo-panel">
                  <div class="panel-head">
                    <h3>今日待办</h3>
                  </div>
                  <ul class="todo-list">
                    <li v-for="todo in todos" :key="todo">{{ todo }}</li>
                  </ul>
                </article>
              </section>
            </div>
</template>
<script setup>
defineProps({
  statCards: { type: Array, required: true },
  modules: { type: Array, required: true },
  alerts: { type: Array, required: true },
  todos: { type: Array, required: true },
});
const emit = defineEmits(["openModule"]);
function openModule(item) {
  emit("openModule", item);
}
</script>
