<script setup>
import { useSafeMindApp } from "../../../composables/useSafeMindApp.js";

const sm = useSafeMindApp();
</script>

<template>
  <article class="panel adapter-page-head plt-track-page-head teb-page-head">
    <div class="teb-head-text">
      <h3>题库分类管理</h3>
      <p class="teb-breadcrumb">
        {{ sm.TRAINING_MODULE }} &gt; {{ sm.trainingActiveGroupLabel }} &gt; 题库分类管理
      </p>
    </div>
    <div class="teb-head-actions">
      <button type="button" class="action-btn primary" @click="sm.tebOpenRandomPaperModal">随机组卷</button>
      <button type="button" class="action-btn teb-btn-blue-outline" @click="sm.goToPage('training-exam-papers')">试卷管理</button>
      <button type="button" class="action-btn teb-btn-add" @click="sm.tebOpenAddBank">+ 新增题库</button>
    </div>
  </article>

  <article class="panel teb-combined-panel">
    <div class="teb-combined-filter-block">
      <div class="panel-head">
        <h4>筛选条件</h4>
      </div>
      <div class="teb-filter-row">
        <div class="teb-filter-grid">
          <label class="teb-filter-field">
            <span>题库名称</span>
            <input v-model.trim="sm.tebFilterName" type="search" class="pla-input" placeholder="请输入题库名称" />
          </label>
          <label class="teb-filter-field">
            <span>适用岗位</span>
            <select v-model="sm.tebFilterPosition" class="pla-input">
              <option value="">全部岗位</option>
              <option v-for="p in sm.tebPositionFilterOptions" :key="'teb-f-' + p" :value="p">{{ p }}</option>
            </select>
          </label>
          <label class="teb-filter-field">
            <span>题库状态</span>
            <select v-model="sm.tebFilterStatus" class="pla-input">
              <option value="">全部状态</option>
              <option value="normal">正常</option>
              <option value="frozen">已冻结</option>
            </select>
          </label>
        </div>
        <div class="teb-filter-actions">
          <button type="button" class="action-btn primary" @click="sm.tebSearch">🔍 查询</button>
          <button type="button" class="action-btn teb-btn-blue-outline" @click="sm.tebResetFilters">⟳ 重置</button>
        </div>
      </div>
    </div>

    <div class="teb-table-head teb-combined-table-head">
      <div>
        <h4>题库列表</h4>
        <p class="teb-table-meta">
          共 {{ sm.tebFilteredBanks.length }} 条，每页 {{ sm.tebPageSize }} 条，第 {{ sm.tebPage }}/{{ sm.tebTotalPages }} 页
        </p>
      </div>
    </div>
    <div class="pla-table-scroll">
      <table class="priority-config-table pla-table teb-bank-table">
        <thead>
          <tr>
            <th class="teb-col-idx">序号</th>
            <th>题库名称</th>
            <th>适用培训类型</th>
            <th>适用岗位</th>
            <th>试题总数</th>
            <th>状态</th>
            <th>创建时间</th>
            <th class="teb-col-actions">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in sm.tebPagedBanks" :key="row.id">
            <td>{{ (sm.tebPage - 1) * sm.tebPageSize + idx + 1 }}</td>
            <td class="teb-name-cell">{{ row.name }}</td>
            <td>{{ row.trainingType }}</td>
            <td>{{ row.position }}</td>
            <td>{{ row.questionCount }}道</td>
            <td>
              <span :class="['teb-status-pill', row.status === 'normal' ? 'is-on' : 'is-off']">
                {{ row.status === "normal" ? "正常" : "已冻结" }}
              </span>
            </td>
            <td>{{ row.createdAt }}</td>
            <td class="teb-actions-cell">
              <button type="button" class="action-btn teb-btn-blue-outline teb-cell-btn" @click="sm.tebOpenManage(row)">管理</button>
              <button type="button" class="action-btn primary teb-cell-btn" @click="sm.tebOpenEditBank(row)">编辑</button>
            </td>
          </tr>
          <tr v-if="sm.tebPagedBanks.length === 0">
            <td colspan="8" class="teb-empty-cell">暂无题库，请点击右上角「新增题库」创建</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="sm.tebTotalPages > 1" class="teb-pagination">
      <button type="button" class="action-btn" :disabled="sm.tebPage <= 1" @click="sm.tebChangePage(sm.tebPage - 1)">上一页</button>
      <span class="teb-page-label">{{ sm.tebPage }} / {{ sm.tebTotalPages }}</span>
      <button
        type="button"
        class="action-btn"
        :disabled="sm.tebPage >= sm.tebTotalPages"
        @click="sm.tebChangePage(sm.tebPage + 1)"
      >
        下一页
      </button>
    </div>
  </article>

  <Teleport to="body">
    <div v-if="sm.tebBankModalOpen" class="adapter-modal-mask" @click.self="sm.tebCloseBankModal">
      <article class="adapter-modal teb-bank-modal">
        <header class="adapter-modal-head">
          <h4>{{ sm.tebBankModalMode === "add" ? "新增题库" : "编辑题库" }}</h4>
          <button type="button" class="modal-close-btn" aria-label="关闭" @click="sm.tebCloseBankModal">×</button>
        </header>
        <div class="adapter-modal-body teb-bank-body">
          <p class="teb-modal-lead">
            按<strong>培训类型</strong>、<strong>适用岗位</strong>与<strong>知识点分类</strong>建立专属题库；随后在「管理」中支持手动录入或批量导入试题。
          </p>
          <label class="teb-field">
            <span>题库名称 <em class="teb-req">*</em></span>
            <input v-model.trim="sm.tebBankForm.name" type="text" class="pla-input" placeholder="请输入题库名称" />
          </label>
          <label class="teb-field">
            <span>适用培训类型</span>
            <select v-model="sm.tebBankForm.trainingType" class="pla-input">
              <option v-for="t in sm.tebTrainingTypeOptions" :key="'teb-t-' + t" :value="t">{{ t }}</option>
            </select>
          </label>
          <label class="teb-field">
            <span>适用岗位</span>
            <select v-model="sm.tebBankForm.position" class="pla-input">
              <option v-for="p in sm.tebPositionFilterOptions" :key="'teb-p-' + p" :value="p">{{ p }}</option>
            </select>
          </label>
          <label class="teb-field">
            <span>知识点分类（分号分隔）</span>
            <textarea
              v-model.trim="sm.tebBankForm.knowledgeTags"
              class="pla-input teb-textarea"
              rows="3"
              placeholder="如：法律法规;个体防护;应急处置"
            ></textarea>
          </label>
        </div>
        <footer class="adapter-modal-foot">
          <button type="button" class="action-btn" @click="sm.tebCloseBankModal">取消</button>
          <button type="button" class="action-btn primary" @click="sm.tebSaveBank">保存</button>
        </footer>
      </article>
    </div>
  </Teleport>
</template>
