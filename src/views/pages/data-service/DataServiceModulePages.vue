<script setup>
import { computed } from "vue";
import { DATA_SERVICE_MODULE, dataServiceLeafMenus, getDataServicePageIntro } from "./dataServiceMenus.js";
import DataServiceIntegrationPage from "./DataServiceIntegrationPage.vue";
import DataServiceQualityMonitorPage from "./DataServiceQualityMonitorPage.vue";
import DataServiceQualityGovernancePage from "./DataServiceQualityGovernancePage.vue";
import DataServiceStoragePage from "./DataServiceStoragePage.vue";
import DataServiceShareSecurityPage from "./DataServiceShareSecurityPage.vue";

const props = defineProps({
  currentPage: { type: String, required: true },
});

const activeLeaf = computed(() => dataServiceLeafMenus.find((item) => item.page === props.currentPage));

const intro = computed(() => getDataServicePageIntro(props.currentPage));
</script>

<template>
  <DataServiceIntegrationPage v-if="currentPage === 'data-service-integration'" />
  <DataServiceQualityMonitorPage v-else-if="currentPage === 'data-service-quality-monitor'" />
  <DataServiceQualityGovernancePage v-else-if="currentPage === 'data-service-quality-governance'" />
  <DataServiceStoragePage v-else-if="currentPage === 'data-service-storage'" />
  <DataServiceShareSecurityPage v-else-if="currentPage === 'data-service-share-security'" />

  <template v-else>
    <article class="panel adapter-page-head">
      <div>
        <h3>{{ activeLeaf?.label }}</h3>
        <p>{{ DATA_SERVICE_MODULE }} &gt; {{ activeLeaf?.label }}</p>
      </div>
    </article>
    <article class="panel">
      <p class="adapter-lead">{{ intro }}</p>
    </article>
  </template>
</template>
