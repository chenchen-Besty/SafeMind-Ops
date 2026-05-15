<script setup>
import { useSafeMindApp } from "../../../composables/useSafeMindApp.js";

const sm = useSafeMindApp();
</script>

<template>
  <article class="panel adapter-page-head adm-tech-head">
    <div class="adm-tech-head-text">
      <h3>深度数据挖掘技术应用</h3>
      <p class="adm-tech-breadcrumb">
        {{ sm.ANALYTICS_VISUALIZATION_MODULE }} &gt; {{ sm.analyticsActiveGroupLabel }} &gt; 深度数据挖掘技术应用
      </p>
    </div>
    <div class="adm-tech-head-actions">
      <button type="button" class="action-btn primary" @click="sm.goToPage('analytics-deep-mining-workbench')">
        深度数据挖掘
      </button>
    </div>
  </article>

  <article class="panel adm-tech-intro-panel">
    <div class="panel-head">
      <h4>模块说明</h4>
    </div>
    <p class="adm-tech-intro-text">
      基于生产与安全历史数据，支持关联规则挖掘、聚类分析等方法，辅助定位关键风险因素与潜在规律。请点击上方「深度数据挖掘」进入挖掘类型选择与参数配置。
    </p>
  </article>
</template>

<style scoped>
.adm-tech-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.adm-tech-breadcrumb {
  margin: 6px 0 0;
  font-size: 13px;
  color: #64748b;
}

.adm-tech-head-actions {
  display: flex;
  gap: 10px;
  flex-shrink: 0;
}

.adm-tech-intro-panel .panel-head h4 {
  margin: 0;
}

.adm-tech-intro-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.65;
  color: #475569;
}
</style>
