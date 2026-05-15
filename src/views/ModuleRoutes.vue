<script setup>
import { inject } from "vue";
import { useRoute } from "vue-router";
import { SHELL_KEY } from "../layouts/shellKeys.js";

const route = useRoute();
const shell = inject(SHELL_KEY);
</script>

<template><section class="module-page">
              <template v-if="route.name === 'monitoring-data-adapter'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>设备接口适配</h3>
                    <p>生产监控 &gt; 数据采集 &gt; 设备接口适配</p>
                  </div>
                  <div class="adapter-actions">
                    <div class="filter-input inline-search">
                      <input
                        v-model="shell.adapterFilters.keyword"
                        type="text"
                        placeholder="搜索设备编号/类型"
                        @input="shell.onAdapterFilterChange"
                      />
                    </div>
                    <button type="button" class="action-btn primary" @click="shell.openAddAdapterModal">
                      + 新增设备接入
                    </button>
                  </div>
                </article>

                <article class="panel adapter-list-panel">
                  <div class="panel-head">
                    <h4>已接入设备列表</h4>
                    <div class="adapter-filter-row">
                      <select v-model="shell.adapterFilters.protocol" @change="shell.onAdapterFilterChange">
                        <option value="">全部协议</option>
                        <option>Modbus</option>
                        <option>OPCUA</option>
                        <option>MQTT</option>
                        <option>HTTP</option>
                      </select>
                      <select v-model="shell.adapterFilters.status" @change="shell.onAdapterFilterChange">
                        <option value="">全部状态</option>
                        <option>在线</option>
                        <option>离线</option>
                      </select>
                      <button type="button" class="action-btn" @click="shell.resetAdapterFilters">重置</button>
                    </div>
                  </div>
                  <table class="adapter-table">
                    <thead>
                      <tr>
                        <th>设备编号</th>
                        <th>设备类型</th>
                        <th>通信协议</th>
                        <th>采集频率</th>
                        <th>在线状态</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="device in shell.pagedAdapterDevices"
                        :key="device.code"
                        :class="['device-row', shell.selectedAdapterCode === device.code ? 'active' : '']"
                        @click="shell.selectAdapterDevice(device.code)"
                      >
                        <td>{{ device.code }}</td>
                        <td>{{ device.type }}</td>
                        <td>{{ device.protocol }}</td>
                        <td>{{ device.frequency }}</td>
                        <td>
                          <span :class="['status-pill', device.status === '在线' ? 'online' : 'offline']">
                            {{ device.status }}
                          </span>
                        </td>
                        <td class="op-links">
                          <button type="button" class="op-btn edit" @click="shell.openEditAdapterModal(device.code)">
                            编辑
                          </button>
                          <button type="button" class="op-btn delete" @click="shell.deleteAdapterDevice(device.code)">
                            删除
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <div class="adapter-pagination">
                    <span>
                      共 {{ shell.filteredAdapterDevices.length }} 条，第
                      {{ Math.min(shell.adapterPagination.page, shell.adapterTotalPages) }}/{{ shell.adapterTotalPages }} 页
                    </span>
                    <div class="page-actions">
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.adapterPagination.page <= 1"
                        @click="shell.changeAdapterPage(shell.adapterPagination.page - 1)"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.adapterPagination.page >= shell.adapterTotalPages"
                        @click="shell.changeAdapterPage(shell.adapterPagination.page + 1)"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </article>

                <article class="panel adapter-monitor-panel">
                  <div class="panel-head">
                    <h4>接口状态实时监测（{{ shell.selectedAdapter?.code || "未选中设备" }}）</h4>
                    <label class="inline-check">
                      <input v-model="shell.adapterRealtime" type="checkbox" />
                      开启实时监测
                    </label>
                  </div>
                  <div class="adapter-metric-grid">
                    <div class="metric-item">
                      <p>在线接口数</p>
                      <strong>{{ shell.selectedMonitor.onlineCount }}</strong>
                    </div>
                    <div class="metric-item">
                      <p>异常接口数</p>
                      <strong class="warn">{{ shell.selectedMonitor.abnormalCount }}</strong>
                    </div>
                    <div class="metric-item">
                      <p>今日告警数</p>
                      <strong class="alert">{{ shell.selectedMonitor.todayAlerts }}</strong>
                    </div>
                  </div>
                  <div class="monitor-chart-wrap">
                    <div class="chart-legend">
                      <span><i class="legend-line online"></i>在线接口数</span>
                      <span><i class="legend-line abnormal"></i>异常接口数</span>
                    </div>
                    <div class="monitor-chart-body">
                      <div class="chart-y-axis">
                        <span v-for="tick in shell.chartYTicks" :key="tick">{{ tick }}</span>
                      </div>
                      <svg class="monitor-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                        <line
                          v-for="tick in shell.chartYTicks"
                          :key="`grid-${tick}`"
                          x1="0"
                          x2="100"
                          :y1="shell.chartPointY(tick)"
                          :y2="shell.chartPointY(tick)"
                          class="chart-grid-line"
                        />
                        <line
                          v-for="point in shell.selectedMonitor.trend"
                          :key="`vgrid-${point.time}`"
                          :x1="shell.chartPointX(shell.selectedMonitor.trend.indexOf(point), shell.selectedMonitor.trend.length)"
                          :x2="shell.chartPointX(shell.selectedMonitor.trend.indexOf(point), shell.selectedMonitor.trend.length)"
                          y1="0"
                          y2="100"
                          class="chart-grid-line vline"
                        />
                        <polygon class="online-area" :points="shell.onlineAreaPoints"></polygon>
                        <polyline class="online-line" :points="shell.onlinePolylinePoints"></polyline>
                        <polyline class="abnormal-line" :points="shell.abnormalPolylinePoints"></polyline>
                        <circle
                          v-for="(point, idx) in shell.selectedMonitor.trend"
                          :key="`online-${point.time}`"
                          :cx="shell.chartPointX(idx, shell.selectedMonitor.trend.length)"
                          :cy="shell.chartPointY(point.online)"
                          :r="shell.hoveredTrendIndex === idx ? 1.8 : 1.2"
                          :class="['online-dot', shell.hoveredTrendIndex === idx ? 'active' : '']"
                        />
                        <circle
                          v-for="(point, idx) in shell.selectedMonitor.trend"
                          :key="`abnormal-${point.time}`"
                          :cx="shell.chartPointX(idx, shell.selectedMonitor.trend.length)"
                          :cy="shell.chartPointY(point.abnormal)"
                          :r="shell.hoveredTrendIndex === idx ? 1.8 : 1.2"
                          :class="['abnormal-dot', shell.hoveredTrendIndex === idx ? 'active' : '']"
                        />
                        <rect
                          v-for="(point, idx) in shell.selectedMonitor.trend"
                          :key="`hover-${point.time}`"
                          :x="shell.chartPointX(idx, shell.selectedMonitor.trend.length) - 4"
                          y="0"
                          width="8"
                          height="100"
                          fill="transparent"
                          @mouseenter="shell.handleTrendHover(idx)"
                          @mouseleave="shell.clearTrendHover"
                        />
                      </svg>
                    </div>
                    <div class="chart-axis">
                      <span
                        v-for="(point, idx) in shell.selectedMonitor.trend"
                        :key="point.time"
                        :class="shell.hoveredTrendIndex === idx ? 'active' : ''"
                        @mouseenter="shell.handleTrendHover(idx)"
                        @mouseleave="shell.clearTrendHover"
                      >
                        {{ point.time }}
                      </span>
                    </div>
                    <div v-if="shell.hoveredTrendIndex >= 0" class="chart-tooltip">
                      <strong>{{ shell.selectedMonitor.trend[shell.hoveredTrendIndex].time }}</strong>
                      <span>在线接口数：{{ shell.selectedMonitor.trend[shell.hoveredTrendIndex].online }}</span>
                      <span>异常接口数：{{ shell.selectedMonitor.trend[shell.hoveredTrendIndex].abnormal }}</span>
                    </div>
                  </div>
                </article>

                <div v-if="shell.showAdapterModal" class="adapter-modal-mask" @click.self="shell.closeAdapterModal">
                  <article class="adapter-modal">
                    <header class="adapter-modal-head">
                      <h4>{{ shell.adapterModalMode === "add" ? "新增设备接入配置" : "编辑设备接入配置" }}</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeAdapterModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <p
                        v-if="shell.adapterModalMessage"
                        :class="['shell.message modal-shell.message', shell.adapterModalMessageType === 'error' ? 'error' : 'ok']"
                      >
                        {{ shell.adapterModalMessage }}
                      </p>
                      <div class="adapter-form-grid modal-grid">
                        <label>
                          <span class="field-label">设备类型 <span class="required-star">*</span></span>
                          <select v-model="shell.adapterForm.type" @change="shell.onAdapterTypeChange">
                            <option value="">请选择设备类型</option>
                            <option>工业传感器</option>
                            <option>PLC控制器</option>
                            <option>DCS系统</option>
                            <option>SCADA系统</option>
                            <option>第三方智能监测设备</option>
                            <option>人员智能手环</option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">通信协议 <span class="required-star">*</span></span>
                          <select v-model="shell.adapterForm.protocol">
                            <option value="">请选择通信协议</option>
                            <option v-for="protocol in shell.currentProtocolOptions" :key="protocol">
                              {{ protocol }}
                            </option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">设备IP地址 <span class="required-star">*</span></span>
                          <input v-model="shell.adapterForm.ip" type="text" placeholder="如：192.168.1.100" />
                        </label>
                        <label>
                          <span class="field-label">端口号 <span class="required-star">*</span></span>
                          <input v-model="shell.adapterForm.port" type="text" placeholder="如：502" />
                        </label>
                        <label>
                          <span class="field-label">设备编号 <span class="required-star">*</span></span>
                          <input v-model="shell.adapterForm.code" type="text" placeholder="如：DEV-2025004" />
                        </label>
                        <label>
                          <span class="field-label">采集频率 <span class="required-star">*</span></span>
                          <select v-model="shell.adapterForm.frequency">
                            <option>5秒/次</option>
                            <option>10秒/次</option>
                            <option>30秒/次</option>
                            <option>60秒/次</option>
                          </select>
                        </label>
                        <label class="wide-field">
                          采集点位
                          <textarea
                            v-model="shell.adapterForm.points"
                            rows="3"
                            placeholder="请输入采集点位，多个点位用逗号分隔"
                          ></textarea>
                        </label>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.testAdapterConnection">测试连接</button>
                      <button type="button" class="action-btn primary" @click="shell.submitAdapterConfig">
                        保存配置
                      </button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'monitoring-data-scheduling'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>采集参数配置与调度</h3>
                    <p>生产监控 &gt; 数据采集 &gt; 采集参数配置与调度</p>
                  </div>
                  <div class="scheduling-actions">
                    <button type="button" class="action-btn" @click="shell.saveScheduleConfig">保存配置</button>
                    <button type="button" class="action-btn primary" @click="shell.startSchedule">启动调度</button>
                  </div>
                </article>

                <article class="panel scheduling-groups-panel">
                  <div class="panel-head">
                    <h4>采集分组配置（拖拽排序分组）</h4>
                    <button type="button" class="action-btn" @click="shell.openScheduleGroupModal">
                      + 新增分组
                    </button>
                  </div>
                  <div class="bucket-grid">
                    <article v-for="bucket in shell.scheduleBuckets" :key="bucket.key" class="bucket-card">
                      <h5>{{ bucket.title }}</h5>
                      <ul @dragover.prevent @drop="shell.onGroupListDrop(bucket.key)">
                        <li
                          v-for="entry in bucket.items"
                          :key="entry.id"
                          :class="shell.selectedScheduleGroupId === entry.id ? 'active' : ''"
                          draggable="true"
                          @dragstart="shell.onGroupItemDragStart($event, bucket.key, entry.id)"
                          @dragover.prevent
                          @drop.stop="shell.onGroupItemDrop(bucket.key, entry.id)"
                          @click="shell.selectScheduleGroup(entry.id)"
                        >
                          <span>{{ entry.name }}</span>
                          <em :class="['priority-tag', shell.getPriorityClass(entry.priority)]">{{ entry.priority }}</em>
                        </li>
                      </ul>
                    </article>
                  </div>
                </article>

                <div
                  v-if="shell.showScheduleGroupModal"
                  class="schedule-group-modal-mask"
                  @click.self="shell.closeScheduleGroupModal"
                >
                  <article class="schedule-group-modal">
                    <header>
                      <h4>新增分组</h4>
                      <button type="button" @click="shell.closeScheduleGroupModal">×</button>
                    </header>
                    <div class="schedule-group-modal-body">
                      <label>
                        分组名称
                        <input v-model="shell.scheduleGroupNameInput" type="text" placeholder="请输入分组名称" />
                      </label>
                    </div>
                    <footer>
                      <button type="button" class="action-btn" @click="shell.closeScheduleGroupModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.addScheduleGroup">
                        确认新增
                      </button>
                    </footer>
                  </article>
                </div>

                <article class="panel scheduling-config-panel">
                  <div class="panel-head">
                    <h4>采集频率与范围配置</h4>
                  </div>
                  <div class="scheduling-config-grid">
                    <div class="mode-block">
                      <p class="config-title">采集频率配置</p>
                      <label class="radio-item">
                        <input v-model="shell.selectedScheduleMode" type="radio" value="single" />
                        <span>单级采集（固定参数）</span>
                      </label>
                      <label class="radio-item">
                        <input v-model="shell.selectedScheduleMode" type="radio" value="group" />
                        <span>分组采集（按数据组别）</span>
                      </label>
                      <label class="radio-item">
                        <input v-model="shell.selectedScheduleMode" type="radio" value="dynamic" />
                        <span>分时段采集（运营策略）</span>
                      </label>
                      <p class="mode-tip">
                        当前分组：{{ shell.selectedScheduleGroup?.name }}，生产场景切换时可动态调整频率，无需重启系统，不中断采集
                      </p>
                    </div>

                    <div class="scope-block">
                      <p class="config-title">采集范围筛选</p>
                      <select v-model="shell.selectedScheduleScopeArea">
                        <option>按生产区域筛选</option>
                        <option>熔炼车间</option>
                        <option>冲压车间</option>
                        <option>原料仓</option>
                      </select>
                      <select v-model="shell.selectedScheduleScopeDevice">
                        <option>按设备编号筛选</option>
                        <option>DEV-2025001</option>
                        <option>DEV-2025002</option>
                        <option>DEV-2025003</option>
                      </select>
                      <select v-model="shell.selectedScheduleScopePoint">
                        <option>按采集点位筛选</option>
                        <option>温度/压力点位</option>
                        <option>振动点位</option>
                        <option>人员体征点位</option>
                      </select>
                      <p class="scope-tip">过滤无效采集对象，减少系统资源与带宽占用</p>
                    </div>
                  </div>
                </article>

                <article class="panel scheduling-priority-panel">
                  <div class="panel-head">
                    <h4>采集任务优先级配置</h4>
                    <button type="button" class="action-btn" @click="shell.openAddScheduleTaskModal">
                      + 新增任务
                    </button>
                  </div>
                  <table class="priority-config-table">
                    <thead>
                      <tr>
                        <th>任务名称</th>
                        <th>关联设备</th>
                        <th>设备类型</th>
                        <th>通信协议</th>
                        <th>生产工序</th>
                        <th>生产区域</th>
                        <th>当前优先级</th>
                        <th>调整优先级</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="task in shell.schedulePriorityTasks" :key="task.id">
                        <td>{{ task.taskName }}</td>
                        <td>{{ shell.getTaskDeviceDisplay(task) }}</td>
                        <td>{{ shell.getTaskDeviceType(task.relatedDeviceCode || task.relatedDevice) }}</td>
                        <td>{{ shell.getTaskProtocol(task) }}</td>
                        <td>{{ task.process }}</td>
                        <td>{{ task.area }}</td>
                        <td>
                          <em :class="['priority-tag', shell.getPriorityClass(task.currentPriority)]">
                            {{ task.currentPriority }}
                          </em>
                        </td>
                        <td>
                          <select v-model="task.pendingPriority">
                            <option>高优先级</option>
                            <option>中优先级</option>
                            <option>低优先级</option>
                          </select>
                        </td>
                        <td>
                          <button type="button" class="op-btn edit" @click="shell.applyTaskPriority(task.id)">
                            应用
                          </button>
                          <button type="button" class="op-btn edit" @click="shell.openEditScheduleTaskModal(task.id)">
                            编辑
                          </button>
                          <button type="button" class="op-btn delete" @click="shell.deleteScheduleTask(task.id)">
                            删除
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </article>

                <div
                  v-if="shell.showScheduleTaskModal"
                  class="adapter-modal-mask"
                  @click.self="shell.closeScheduleTaskModal"
                >
                  <article class="adapter-modal schedule-task-modal">
                    <header class="adapter-modal-head">
                      <h4>{{ shell.scheduleTaskModalMode === "add" ? "新增采集任务配置" : "编辑采集任务配置" }}</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeScheduleTaskModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <div class="adapter-form-grid modal-grid schedule-task-grid">
                        <label>
                          <span class="field-label">任务名称 <span class="required-star">*</span></span>
                          <input v-model="shell.scheduleTaskForm.taskName" type="text" placeholder="请输入任务名称" />
                        </label>
                        <label>
                          <span class="field-label">关联设备 <span class="required-star">*</span></span>
                          <select v-model="shell.scheduleTaskForm.relatedDevice" @change="shell.onTaskDeviceChange">
                            <option value="" disabled>请选择系统内已接入设备</option>
                            <option v-for="device in shell.scheduleDeviceOptions" :key="device.code" :value="device.code">
                              {{ device.label }}
                            </option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">关联设备编号 <span class="required-star">*</span></span>
                          <input
                            v-model="shell.scheduleTaskForm.relatedDeviceCode"
                            type="text"
                            placeholder="自动带出"
                            readonly
                          />
                        </label>
                        <label>
                          <span class="field-label">生产工序 <span class="required-star">*</span></span>
                          <select v-model="shell.scheduleTaskForm.process">
                            <option value="" disabled>请选择生产工序</option>
                            <option v-for="process in shell.scheduleProcessOptions" :key="process" :value="process">
                              {{ process }}
                            </option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">生产区域 <span class="required-star">*</span></span>
                          <select v-model="shell.scheduleTaskForm.area">
                            <option value="" disabled>请选择生产区域</option>
                            <option v-for="area in shell.scheduleAreaOptions" :key="area" :value="area">
                              {{ area }}
                            </option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">当前优先级 <span class="required-star">*</span></span>
                          <select v-model="shell.scheduleTaskForm.currentPriority">
                            <option>高优先级</option>
                            <option>中优先级</option>
                            <option>低优先级</option>
                          </select>
                        </label>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeScheduleTaskModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.saveScheduleTask">保存配置</button>
                    </footer>
                  </article>
                </div>

                <article class="panel scheduling-log-panel">
                  <div class="panel-head">
                    <h4>采集日志查询</h4>
                    <div class="scheduling-actions">
                      <button type="button" class="action-btn" @click="shell.searchCollectionLogs">查询</button>
                      <button type="button" class="action-btn primary" @click="shell.exportCollectionLogs">
                        导出日志
                      </button>
                    </div>
                  </div>
                  <div class="log-filter-grid">
                    <input v-model="shell.logFilters.deviceCode" type="text" placeholder="设备编号" />
                    <input v-model="shell.logFilters.executeDate" type="text" placeholder="yyyy-mm-dd" />
                    <select v-model="shell.logFilters.status">
                      <option value="">全部状态</option>
                      <option>采集成功</option>
                      <option>采集失败</option>
                    </select>
                    <input v-model="shell.logFilters.point" type="text" placeholder="采集点位" />
                  </div>
                  <table class="priority-config-table log-table">
                    <thead>
                      <tr>
                        <th>执行时间</th>
                        <th>设备编号</th>
                        <th>采集数据量</th>
                        <th>状态</th>
                        <th>失败原因</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="log in shell.filteredCollectionLogs" :key="log.id">
                        <td>{{ log.executeAt }}</td>
                        <td>{{ log.deviceCode }}</td>
                        <td>{{ log.dataSize }}</td>
                        <td>
                          <em :class="['status-pill', log.status === '采集成功' ? 'online' : 'offline']">
                            {{ log.status }}
                          </em>
                        </td>
                        <td>{{ log.failReason }}</td>
                      </tr>
                      <tr v-if="shell.filteredCollectionLogs.length === 0">
                        <td colspan="5" class="empty-log-tip">当前筛选条件下暂无日志数据</td>
                      </tr>
                    </tbody>
                  </table>
                </article>
              </template>

              <template v-else-if="route.name === 'monitoring-data-cleansing'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>数据清洗与脱敏处理</h3>
                    <p>生产监控 &gt; 数据采集 &gt; 数据清洗与脱敏处理</p>
                    <p class="mode-tip">
                      当前版本：V{{ shell.cleansingVersion }} ·
                      {{ shell.cleansingDraftDirty ? "待发布" : "已生效" }}
                      <span v-if="shell.cleansingPublishedAt">，最近发布时间：{{ shell.cleansingPublishedAt }}</span>
                    </p>
                  </div>
                </article>

                <article class="panel cleansing-panel">
                  <div class="panel-head">
                    <h4>总开关</h4>
                  </div>
                  <div class="cleansing-grid total-switch-grid">
                    <section class="cleansing-card total-switch-card">
                      <div class="total-switch-head">
                        <p class="cleansing-card-title">数据清洗总开关</p>
                        <button type="button" class="op-btn edit" @click="shell.openCleansingConfigModal">配置</button>
                      </div>
                      <p class="switch-desc">开启后可配置噪声过滤、异常处理和缺失补全规则</p>
                      <label class="check-line total-switch-line">
                        <input
                          :checked="shell.cleansingConfig.enabled"
                          type="checkbox"
                          @change="shell.onCleansingEnabledChange"
                        />
                        <span>开启数据清洗</span>
                        <em :class="['switch-state', shell.cleansingConfig.enabled ? 'on' : 'off']">
                          {{ shell.cleansingConfig.enabled ? "已开启" : "未开启" }}
                        </em>
                      </label>
                    </section>
                    <section class="cleansing-card total-switch-card">
                      <div class="total-switch-head">
                        <p class="cleansing-card-title">数据脱敏总开关</p>
                        <button type="button" class="op-btn edit" @click="shell.openMaskingConfigModal">配置</button>
                      </div>
                      <p class="switch-desc">开启后可配置字段选择与脱敏方式，保护敏感数据</p>
                      <label class="check-line total-switch-line">
                        <input :checked="shell.maskingConfig.enabled" type="checkbox" @change="shell.onMaskingEnabledChange" />
                        <span>开启数据脱敏</span>
                        <em :class="['switch-state', shell.maskingConfig.enabled ? 'on' : 'off']">
                          {{ shell.maskingConfig.enabled ? "已开启" : "未开启" }}
                        </em>
                      </label>
                    </section>
                  </div>
                </article>

                <div
                  v-if="shell.showCleansingConfigModal"
                  class="adapter-modal-mask"
                  @click.self="shell.closeCleansingConfigModal"
                >
                  <article class="adapter-modal cleansing-config-modal">
                    <header class="adapter-modal-head">
                      <h4>数据清洗功能配置</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeCleansingConfigModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <div class="cleansing-grid cleansing-grid-3">
                        <section class="cleansing-card">
                          <p class="cleansing-card-title">噪声过滤</p>
                          <label class="check-line">
                            <input v-model="shell.cleansingConfig.noiseEnabled" type="checkbox" />
                            启用噪声过滤
                          </label>
                          <input
                            v-model="shell.cleansingConfig.removeNullThreshold"
                            class="cleansing-input"
                            type="text"
                            placeholder="设置正常数值范围，如：0-100"
                          />
                        </section>
                        <section class="cleansing-card">
                          <p class="cleansing-card-title">异常处理</p>
                          <label class="check-line">
                            <input v-model="shell.cleansingConfig.removeAbnormalRecords" type="checkbox" />
                            启用异常标记（红色）
                          </label>
                          <select v-model="shell.cleansingConfig.abnormalRule" class="cleansing-select">
                            <option>替换为前一时刻有效数据</option>
                            <option>直接丢弃异常值</option>
                            <option>使用均值替换</option>
                          </select>
                          <label class="check-line">
                            <input v-model="shell.cleansingConfig.recollectEnabled" type="checkbox" />
                            触发自动补采机制
                          </label>
                        </section>
                        <section class="cleansing-card">
                          <p class="cleansing-card-title">缺失补全</p>
                          <label class="check-line">
                            <input v-model="shell.cleansingConfig.autoFillMissing" type="checkbox" />
                            启用缺失补全
                          </label>
                          <select v-model="shell.cleansingConfig.fillRule" class="cleansing-select">
                            <option>线性插值算法（默认）</option>
                            <option>均值填充</option>
                            <option>前向填充</option>
                          </select>
                          <label class="cleansing-label">自定义补全规则</label>
                          <textarea
                            v-model="shell.cleansingConfig.customFillRule"
                            class="cleansing-textarea"
                            rows="3"
                            placeholder="可配置特殊场景补全算法"
                          ></textarea>
                        </section>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.resetCleansingConfig">重置配置</button>
                      <button type="button" class="action-btn" @click="shell.saveCleansingConfig">保存配置</button>
                      <button type="button" class="action-btn primary" @click="shell.publishCleansingConfig">
                        发布生效
                      </button>
                      <button type="button" class="action-btn" @click="shell.closeCleansingConfigModal">关闭</button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.showMaskingConfigModal"
                  class="adapter-modal-mask"
                  @click.self="shell.closeMaskingConfigModal"
                >
                  <article class="adapter-modal cleansing-config-modal">
                    <header class="adapter-modal-head">
                      <h4>数据脱敏功能配置</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeMaskingConfigModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <div class="cleansing-grid">
                        <section class="cleansing-card">
                          <p class="cleansing-card-title">字段选择</p>
                          <label class="check-line">
                            <input
                              :checked="shell.maskingConfig.fields.includes('生产线工艺参数')"
                              type="checkbox"
                              @change="shell.toggleMaskField('生产线工艺参数')"
                            />
                            生产线工艺参数
                          </label>
                          <label class="check-line">
                            <input
                              :checked="shell.maskingConfig.fields.includes('人员敏感信息（姓名/工号）')"
                              type="checkbox"
                              @change="shell.toggleMaskField('人员敏感信息（姓名/工号）')"
                            />
                            人员敏感信息（姓名 / 工号）
                          </label>
                          <label class="check-line">
                            <input
                              :checked="shell.maskingConfig.fields.includes('设备IP地址')"
                              type="checkbox"
                              @change="shell.toggleMaskField('设备IP地址')"
                            />
                            设备IP地址
                          </label>
                        </section>
                        <section class="cleansing-card">
                          <p class="cleansing-card-title">脱敏方式</p>
                          <select v-model="shell.maskingConfig.algorithm" class="cleansing-select">
                            <option>字段脱敏</option>
                            <option>格式转换</option>
                            <option>部分隐藏</option>
                          </select>
                          <label class="cleansing-label">格式转换策略</label>
                          <select v-model="shell.maskingConfig.formatMode" class="cleansing-select">
                            <option>保留前后缀格式</option>
                            <option>仅保留统计特征</option>
                            <option>统一标准化格式</option>
                          </select>
                          <label class="cleansing-label">部分隐藏策略</label>
                          <select v-model="shell.maskingConfig.partialMask" class="cleansing-select">
                            <option>保留前4后2</option>
                            <option>保留前3后1</option>
                            <option>仅保留后4位</option>
                          </select>
                          <p class="masking-success-tip">
                            脱敏后数据保留统计分析价值，通过加密通道传输，防止敏感数据泄密
                          </p>
                        </section>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.resetCleansingConfig">重置配置</button>
                      <button type="button" class="action-btn" @click="shell.saveCleansingConfig">保存配置</button>
                      <button type="button" class="action-btn primary" @click="shell.publishCleansingConfig">
                        发布生效
                      </button>
                      <button type="button" class="action-btn" @click="shell.closeMaskingConfigModal">关闭</button>
                    </footer>
                  </article>
                </div>

                <article class="panel cleansing-panel">
                  <div class="panel-head">
                    <h4>数据处理效果实时预览</h4>
                  </div>
                  <table class="priority-config-table cleansing-preview-table">
                    <thead>
                      <tr>
                        <th>采集点位</th>
                        <th>原始数据</th>
                        <th>数据状态</th>
                        <th>处理后数据</th>
                        <th>处理方式</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in shell.cleansingPreviewRows" :key="`${row.source}-${row.rawValue}`">
                        <td>{{ row.source }}</td>
                        <td>{{ row.rawValue }}</td>
                        <td>
                          <em
                            :class="[
                              'preview-status-tag',
                              row.status === '异常数据'
                                ? 'warn'
                                : row.status === '敏感数据'
                                  ? 'danger'
                                  : 'normal',
                            ]"
                          >
                            {{ row.status }}
                          </em>
                        </td>
                        <td>{{ row.processedValue }}</td>
                        <td class="preview-method">{{ row.method }}</td>
                      </tr>
                    </tbody>
                  </table>
                </article>
              </template>

              <template v-else-if="route.name === 'monitoring-data-link'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>实时数据传输与链路保障</h3>
                    <p>生产监控 &gt; 数据采集 &gt; 实时数据传输与链路保障</p>
                  </div>
                  <div class="scheduling-actions">
                    <button type="button" class="action-btn" @click="shell.openLinkAdvancedConfig">高级配置</button>
                    <button type="button" class="action-btn primary" @click="shell.applyLinkConfig">应用生效</button>
                  </div>
                </article>

                <article class="panel link-overview-panel">
                  <div class="panel-head">
                    <h4>链路冗余配置</h4>
                    <label class="inline-check">
                      <input v-model="shell.linkRedundancyConfig.enabled" type="checkbox" />
                      开启链路冗余
                    </label>
                  </div>
                  <div class="link-overview-grid">
                    <section class="link-overview-card primary">
                      <p class="link-overview-title">
                        <span class="link-overview-dot"></span>
                        {{ shell.linkRedundancyConfig.primary.name }}
                        <em class="link-state ok">{{ shell.linkRedundancyConfig.primary.status }}</em>
                      </p>
                      <p>传输协议：{{ shell.linkRedundancyConfig.primary.protocol }}</p>
                      <p>服务器地址：{{ shell.linkRedundancyConfig.primary.host }}</p>
                      <p>端口：{{ shell.linkRedundancyConfig.primary.port }}</p>
                    </section>
                    <section class="link-overview-card backup">
                      <p class="link-overview-title">
                        <span class="link-overview-dot"></span>
                        {{ shell.linkRedundancyConfig.backup.name }}
                        <em class="link-state standby">{{ shell.linkRedundancyConfig.backup.status }}</em>
                      </p>
                      <p>传输协议：{{ shell.linkRedundancyConfig.backup.protocol }}</p>
                      <p>服务器地址：{{ shell.linkRedundancyConfig.backup.host }}</p>
                      <p>端口：{{ shell.linkRedundancyConfig.backup.port }}</p>
                    </section>
                  </div>
                  <p class="link-overview-tip">
                    采用 MQTT + OPCUA 双协议冗余传输，主链路故障可自动无缝切换，切换时间≤1秒，无感知、无数据中断
                  </p>
                </article>

                <article class="panel link-resume-panel">
                  <div class="panel-head">
                    <h4>断点续传配置</h4>
                    <label class="inline-check">
                      <input v-model="shell.resumeTransferConfig.enabled" type="checkbox" />
                      已开启断点续传（必填）
                    </label>
                  </div>
                  <div class="link-warning-box">
                    <strong>重要提示：</strong>
                    链路故障或失联，您可开启缓存中断前后全过程中断点位，恢复后自动补传，确保数据无遗漏无丢失。
                  </div>
                  <div class="link-resume-metrics">
                    <div class="resume-metric-item">
                      <p>待补传数据量</p>
                      <strong>{{ shell.resumeTransferConfig.cacheSize }}</strong>
                    </div>
                    <div class="resume-metric-item">
                      <p>最新中断点</p>
                      <strong>{{ shell.resumeTransferConfig.latestBreakPoint }}</strong>
                    </div>
                    <div class="resume-metric-item">
                      <p>补传成功率</p>
                      <strong class="success">{{ shell.resumeTransferConfig.replaySuccessRate }}</strong>
                    </div>
                  </div>
                </article>

                <article class="panel transmission-monitor-panel">
                  <div class="panel-head">
                    <h4>传输状态实时监控</h4>
                    <span class="transmission-running-dot">运行正常</span>
                  </div>
                  <div class="transmission-kpi-grid">
                    <div v-for="card in transmissionStatusCards" :key="card.title" class="transmission-kpi-card">
                      <p>{{ card.title }}</p>
                      <strong :class="card.type">{{ card.value }}</strong>
                      <span>{{ card.sub }}</span>
                    </div>
                  </div>
                  <div class="transmission-chart-wrap">
                    <div class="chart-legend transmission-legend">
                      <span><i class="legend-line throughput"></i>数据传输速率 (KB/s)</span>
                      <span><i class="legend-line latency"></i>延迟时间 (ms)</span>
                    </div>
                    <div class="transmission-chart-body">
                      <div class="transmission-y-axis left">
                        <span v-for="tick in shell.transmissionThroughputTicks" :key="`left-${tick}`">{{ tick }}</span>
                      </div>
                      <svg class="transmission-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                        <line
                          v-for="tick in shell.transmissionThroughputTicks"
                          :key="`t-h-${tick}`"
                          x1="0"
                          x2="100"
                          :y1="shell.transmissionPointYByThroughput(tick)"
                          :y2="shell.transmissionPointYByThroughput(tick)"
                          class="chart-grid-line"
                        />
                        <line
                          v-for="point in transmissionTrend"
                          :key="`t-v-${point.time}`"
                          :x1="shell.chartPointX(transmissionTrend.indexOf(point), transmissionTrend.length)"
                          :x2="shell.chartPointX(transmissionTrend.indexOf(point), transmissionTrend.length)"
                          y1="0"
                          y2="100"
                          class="chart-grid-line vline"
                        />
                        <polyline class="throughput-line" :points="shell.throughputPolylinePoints"></polyline>
                        <polyline class="latency-line" :points="shell.latencyPolylinePoints"></polyline>
                      </svg>
                      <div class="transmission-y-axis right">
                        <span v-for="tick in shell.transmissionLatencyTicks" :key="`right-${tick}`">{{ tick }}</span>
                      </div>
                    </div>
                    <div class="chart-axis">
                      <span v-for="item in transmissionTrend" :key="item.time">{{ item.time }}</span>
                    </div>
                  </div>
                </article>

                <article class="panel transmission-log-panel">
                  <div class="panel-head">
                    <h4>数据补传记录</h4>
                    <button type="button" class="action-btn">刷新记录</button>
                  </div>
                  <table class="priority-config-table">
                    <thead>
                      <tr>
                        <th>补传时间</th>
                        <th>中断时长</th>
                        <th>补传数据量</th>
                        <th>补传进度</th>
                        <th>补传结果</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="item in shell.retransmissionLogs" :key="item.time">
                        <td>{{ item.time }}</td>
                        <td>{{ item.duration }}</td>
                        <td>{{ item.dataSize }}</td>
                        <td>
                          <div class="transmission-progress">
                            <span :style="{ width: `${item.progress}%` }"></span>
                          </div>
                        </td>
                        <td><em class="transmission-result">{{ item.result }}</em></td>
                      </tr>
                    </tbody>
                  </table>
                </article>

                <div
                  v-if="shell.showLinkAdvancedModal"
                  class="adapter-modal-mask"
                  @click.self="shell.closeLinkAdvancedModal"
                >
                  <article class="adapter-modal link-advanced-modal">
                    <header class="adapter-modal-head">
                      <h4>高级配置</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeLinkAdvancedModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <div class="cleansing-grid link-advanced-grid">
                        <section class="cleansing-card">
                          <p class="cleansing-card-title">主链路配置</p>
                          <div class="link-field-grid">
                            <label>
                              链路名称
                              <input v-model="shell.linkConfigDraft.primary.name" type="text" />
                            </label>
                            <label>
                              传输协议
                              <select v-model="shell.linkConfigDraft.primary.protocol">
                                <option>MQTT</option>
                                <option>OPCUA</option>
                              </select>
                            </label>
                            <label>
                              服务器地址
                              <input v-model="shell.linkConfigDraft.primary.host" type="text" />
                            </label>
                            <label>
                              端口
                              <input v-model="shell.linkConfigDraft.primary.port" type="text" />
                            </label>
                            <label>
                              链路状态
                              <select v-model="shell.linkConfigDraft.primary.status">
                                <option>正常运行</option>
                                <option>告警运行</option>
                                <option>故障</option>
                              </select>
                            </label>
                          </div>
                        </section>

                        <section class="cleansing-card">
                          <p class="cleansing-card-title">备用链路配置</p>
                          <div class="link-field-grid">
                            <label>
                              链路名称
                              <input v-model="shell.linkConfigDraft.backup.name" type="text" />
                            </label>
                            <label>
                              传输协议
                              <select v-model="shell.linkConfigDraft.backup.protocol">
                                <option>MQTT</option>
                                <option>OPCUA</option>
                              </select>
                            </label>
                            <label>
                              服务器地址
                              <input v-model="shell.linkConfigDraft.backup.host" type="text" />
                            </label>
                            <label>
                              端口
                              <input v-model="shell.linkConfigDraft.backup.port" type="text" />
                            </label>
                            <label>
                              链路状态
                              <select v-model="shell.linkConfigDraft.backup.status">
                                <option>待机状态</option>
                                <option>正常运行</option>
                                <option>故障</option>
                              </select>
                            </label>
                          </div>
                        </section>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeLinkAdvancedModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.saveLinkAdvancedConfig">
                        保存配置
                      </button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'monitoring-video'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>生产场景视频实时监控</h3>
                    <p>生产流程实时监控 &gt; 生产场景视频实时监控</p>
                  </div>
                  <div class="scheduling-actions">
                    <button type="button" class="action-btn">告警联动配置</button>
                    <button type="button" class="action-btn primary" @click="shell.showMessage('配置已保存')">
                      保存配置
                    </button>
                  </div>
                </article>
              </template>

              <template v-else-if="route.name === 'monitoring-video-camera-access'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>摄像头接入管理</h3>
                    <p>生产流程实时监控 &gt; 生产场景视频实时监控 &gt; 摄像头接入管理</p>
                  </div>
                  <div class="scheduling-actions">
                    <div class="filter-input inline-search">
                      <input
                        v-model="shell.cameraSearchKeyword"
                        type="text"
                        placeholder="搜索在线设备"
                        @input="shell.onCameraFilterChange"
                      />
                    </div>
                    <button type="button" class="action-btn" @click="shell.openCameraDeviceMonitoringModal">
                      设备状态监测
                    </button>
                    <button type="button" class="action-btn" @click="shell.openCameraGroupManageModal">
                      分组维护
                    </button>
                    <button type="button" class="action-btn primary" @click="shell.addCameraDevice">+ 新增摄像头</button>
                  </div>
                </article>

                <section class="camera-stat-grid">
                  <article class="panel camera-stat-card">
                    <p>总摄像头数</p>
                    <strong>{{ shell.cameraStats.total }}</strong>
                  </article>
                  <article class="panel camera-stat-card">
                    <p>在线设备</p>
                    <strong class="green">{{ shell.cameraStats.online }}</strong>
                  </article>
                  <article class="panel camera-stat-card">
                    <p>离线/异常</p>
                    <strong class="red">{{ shell.cameraStats.offline }}</strong>
                  </article>
                  <article class="panel camera-stat-card">
                    <p>设备分组</p>
                    <strong>{{ shell.cameraStats.groupCount }}</strong>
                  </article>
                </section>

                <article class="panel camera-table-panel">
                  <div class="panel-head">
                    <h4>已接入摄像头列表</h4>
                    <div class="camera-table-tools">
                      <select v-model="shell.cameraGroupFilter" @change="shell.onCameraFilterChange">
                        <option value="">全部分组</option>
                        <option v-for="group in shell.cameraGroups" :key="group" :value="group">
                          {{ group }}
                        </option>
                      </select>
                      <button type="button" class="action-btn" @click="shell.refreshCameraDevices">刷新</button>
                    </div>
                  </div>
                  <table class="priority-config-table">
                    <thead>
                      <tr>
                        <th>设备编号</th>
                        <th>设备名称</th>
                        <th>设备类型</th>
                        <th>IP地址</th>
                        <th>所属分组</th>
                        <th>在线状态</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="item in shell.pagedCameraDevices" :key="item.code">
                        <td>{{ item.code }}</td>
                        <td>{{ item.name }}</td>
                        <td>{{ item.type }}</td>
                        <td>{{ item.ip }}</td>
                        <td>{{ item.group }}</td>
                        <td>
                          <em :class="['status-pill', item.status === '在线' ? 'online' : 'offline']">
                            {{ item.status }}
                          </em>
                        </td>
                        <td class="camera-op-cell">
                          <button type="button" class="op-btn edit" @click="shell.editCameraDevice(item)">编辑</button>
                          <button type="button" class="op-btn edit" @click="shell.configCameraDevice(item)">配置</button>
                          <button type="button" class="op-btn edit" @click="shell.previewCameraDevice(item)">预览</button>
                          <button type="button" class="op-btn delete" @click="shell.deleteCameraDevice(item)">删除</button>
                        </td>
                      </tr>
                      <tr v-if="shell.pagedCameraDevices.length === 0">
                        <td colspan="7" class="empty-log-tip">当前条件下暂无摄像头数据</td>
                      </tr>
                    </tbody>
                  </table>
                  <div class="camera-pagination">
                    <span>
                      共 {{ shell.filteredCameraDevices.length }} 条，第
                      {{ Math.min(shell.cameraPagination.page, shell.cameraTotalPages) }}/{{ shell.cameraTotalPages }} 页
                    </span>
                    <div class="page-actions">
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.cameraPagination.page <= 1"
                        @click="shell.changeCameraPage(shell.cameraPagination.page - 1)"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.cameraPagination.page >= shell.cameraTotalPages"
                        @click="shell.changeCameraPage(shell.cameraPagination.page + 1)"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </article>

                <div
                  v-if="shell.showCameraDeviceMonitoringModal"
                  class="adapter-modal-mask"
                  @click.self="shell.closeCameraDeviceMonitoringModal"
                >
                  <article class="adapter-modal camera-monitoring-modal">
                    <header class="adapter-modal-head">
                      <h4>设备状态监测配置</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeCameraDeviceMonitoringModal">
                        ×
                      </button>
                    </header>
                    <div class="adapter-modal-body">
                      <div class="camera-monitoring-modal-toolbar">
                        <label class="camera-monitoring-master">
                          <input v-model="shell.cameraDeviceMonitoring.enabled" type="checkbox" />
                          <span>开启设备状态监测</span>
                        </label>
                      </div>
                      <p class="camera-monitoring-desc">
                        摄像头离线、网络中断、画质异常、镜头遮挡等情况将按下方规则自动触发告警，便于及时维护。（关闭总开关后不再生成新告警，已保存条件仍会保留。）
                      </p>
                      <div class="camera-monitoring-grid">
                        <section class="camera-monitoring-card">
                          <h5>异常告警触发条件</h5>
                          <ul class="camera-monitoring-checklist">
                            <li>
                              <label>
                                <input v-model="shell.cameraDeviceMonitoring.alarms.offline" type="checkbox" />
                                <span>摄像头离线告警</span>
                              </label>
                            </li>
                            <li>
                              <label>
                                <input v-model="shell.cameraDeviceMonitoring.alarms.networkBreak" type="checkbox" />
                                <span>网络中断告警</span>
                              </label>
                            </li>
                            <li>
                              <label>
                                <input v-model="shell.cameraDeviceMonitoring.alarms.blurQuality" type="checkbox" />
                                <span>画质模糊 / 异常</span>
                              </label>
                            </li>
                            <li>
                              <label>
                                <input v-model="shell.cameraDeviceMonitoring.alarms.occlusion" type="checkbox" />
                                <span>镜头遮挡告警</span>
                              </label>
                            </li>
                            <li>
                              <label>
                                <input v-model="shell.cameraDeviceMonitoring.alarms.hardwareFault" type="checkbox" />
                                <span>硬件故障告警</span>
                              </label>
                            </li>
                          </ul>
                        </section>
                        <section class="camera-monitoring-card">
                          <h5>基础参数配置</h5>
                          <div class="camera-monitoring-params">
                            <label class="camera-monitoring-param-row">
                              <span class="camera-monitoring-param-label">分辨率</span>
                              <select v-model="shell.cameraDeviceMonitoring.defaults.resolution">
                                <option>720P</option>
                                <option>1080P</option>
                                <option>1440P</option>
                                <option>4K</option>
                              </select>
                            </label>
                            <label class="camera-monitoring-param-row">
                              <span class="camera-monitoring-param-label">帧率</span>
                              <select v-model="shell.cameraDeviceMonitoring.defaults.frameRate">
                                <option>15fps</option>
                                <option>20fps</option>
                                <option>25fps</option>
                                <option>30fps</option>
                              </select>
                            </label>
                            <label class="camera-monitoring-param-row">
                              <span class="camera-monitoring-param-label">码率</span>
                              <select v-model="shell.cameraDeviceMonitoring.defaults.bitrate">
                                <option>2Mbps</option>
                                <option>3Mbps</option>
                                <option>4Mbps</option>
                                <option>6Mbps</option>
                                <option>8Mbps</option>
                              </select>
                            </label>
                            <label class="camera-monitoring-param-row">
                              <span class="camera-monitoring-param-label">夜视模式</span>
                              <select v-model="shell.cameraDeviceMonitoring.defaults.nightVision">
                                <option>自动</option>
                                <option>开启</option>
                                <option>关闭</option>
                              </select>
                            </label>
                            <label class="camera-monitoring-param-row">
                              <span class="camera-monitoring-param-label">云台控制</span>
                              <select v-model="shell.cameraDeviceMonitoring.defaults.ptzControl">
                                <option>开启</option>
                                <option>关闭</option>
                              </select>
                            </label>
                          </div>
                        </section>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeCameraDeviceMonitoringModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.saveCameraDeviceMonitoring">
                        保存监测配置
                      </button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.showCameraGroupManageModal"
                  class="adapter-modal-mask"
                  @click.self="shell.closeCameraGroupManageModal"
                >
                  <article class="adapter-modal camera-group-modal">
                    <header class="adapter-modal-head">
                      <h4>摄像头分组维护</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeCameraGroupManageModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <div class="camera-group-add-row">
                        <input
                          v-model="shell.newCameraGroupInput"
                          type="text"
                          class="camera-group-input"
                          placeholder="输入新分组名称"
                          maxlength="40"
                        />
                        <button type="button" class="action-btn primary" @click="shell.submitNewCameraGroup">
                          添加分组
                        </button>
                      </div>
                      <table class="priority-config-table camera-group-table">
                        <thead>
                          <tr>
                            <th>分组名称</th>
                            <th>摄像头数量</th>
                            <th class="camera-group-actions-col">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="g in shell.cameraGroups" :key="g">
                            <td>
                              <input
                                v-if="shell.editingCameraGroup?.original === g"
                                v-model="shell.editingCameraGroup.draft"
                                type="text"
                                class="camera-group-input inline"
                                maxlength="40"
                              />
                              <span v-else>{{ g }}</span>
                            </td>
                            <td>{{ shell.countCamerasInGroup(g) }}</td>
                            <td class="camera-group-actions-cell">
                              <template v-if="shell.editingCameraGroup?.original === g">
                                <button type="button" class="op-btn edit" @click="shell.saveCameraGroupEdit">保存</button>
                                <button type="button" class="op-btn edit" @click="shell.cancelCameraGroupEdit">取消</button>
                              </template>
                              <template v-else>
                                <button type="button" class="op-btn edit" @click="shell.startEditCameraGroup(g)">
                                  编辑
                                </button>
                                <button type="button" class="op-btn delete" @click="shell.deleteCameraGroup(g)">
                                  删除
                                </button>
                              </template>
                            </td>
                          </tr>
                          <tr v-if="shell.cameraGroups.length === 0">
                            <td colspan="3" class="empty-log-tip">暂无分组，请在上方添加</td>
                          </tr>
                        </tbody>
                      </table>
                      <p class="camera-group-tip">
                        重命名将同步更新所有该分组下的摄像头及筛选条件；删除前须确保分组内摄像头数量为 0。
                      </p>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeCameraGroupManageModal">
                        关闭
                      </button>
                    </footer>
                  </article>
                </div>

                <div v-if="shell.showCameraAccessModal" class="adapter-modal-mask" @click.self="shell.closeCameraAccessModal">
                  <article class="adapter-modal camera-access-modal">
                    <header class="adapter-modal-head">
                      <h4>{{ shell.cameraAccessModalMode === "edit" ? "编辑摄像头" : "新增摄像头接入" }}</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeCameraAccessModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <p v-if="shell.cameraAccessModalMode === 'edit'" class="camera-edit-code-hint">
                        设备编号：<strong>{{ shell.editingCameraAccessCode }}</strong>（编号不可修改）
                      </p>
                      <div class="camera-access-form-grid">
                        <label>
                          <span class="field-label">设备类型 <span class="required-star">*</span></span>
                          <select v-model="shell.cameraAccessForm.type">
                            <option>网络摄像头</option>
                            <option>防爆专用摄像头</option>
                            <option>AI智能摄像头</option>
                            <option>热成像摄像头</option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">所属分组 <span class="required-star">*</span></span>
                          <select v-model="shell.cameraAccessForm.group">
                            <option v-for="group in shell.cameraGroups" :key="group" :value="group">
                              {{ group }}
                            </option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">设备名称</span>
                          <input v-model="shell.cameraAccessForm.name" type="text" placeholder="请输入设备名称" />
                        </label>
                        <label>
                          <span class="field-label">IP地址 / 设备编号</span>
                          <input v-model="shell.cameraAccessForm.ipOrCode" type="text" placeholder="192.168.3.xxx" />
                        </label>
                        <label class="wide-field">
                          <span class="field-label">安装位置</span>
                          <input
                            v-model="shell.cameraAccessForm.installLocation"
                            type="text"
                            placeholder="请输入详细安装位置"
                          />
                        </label>
                      </div>
                      <p class="camera-access-tip">
                        网络摄像头支持自动搜索局域网在线设备；模拟摄像头需搭配专用视频编码器接入。
                      </p>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeCameraAccessModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.saveCameraAccess">
                        {{ shell.cameraAccessModalMode === "edit" ? "保存修改" : "保存并接入" }}
                      </button>
                    </footer>
                  </article>
                </div>

                <div v-if="shell.showCameraConfigModal" class="adapter-modal-mask" @click.self="shell.closeCameraConfigModal">
                  <article class="adapter-modal camera-config-modal">
                    <header class="adapter-modal-head">
                      <h4>摄像头参数配置</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeCameraConfigModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <p class="camera-config-device">设备：{{ shell.selectedCameraConfigCode }}</p>
                      <div class="camera-access-form-grid">
                        <label>
                          <span class="field-label">分辨率</span>
                          <select v-model="shell.cameraConfigForm.resolution">
                            <option>1280x720</option>
                            <option>1920x1080</option>
                            <option>2560x1440</option>
                            <option>3840x2160</option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">帧率</span>
                          <select v-model="shell.cameraConfigForm.frameRate">
                            <option>15fps</option>
                            <option>20fps</option>
                            <option>25fps</option>
                            <option>30fps</option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">码率</span>
                          <select v-model="shell.cameraConfigForm.bitrate">
                            <option>2Mbps</option>
                            <option>3Mbps</option>
                            <option>4Mbps</option>
                            <option>6Mbps</option>
                            <option>8Mbps</option>
                          </select>
                        </label>
                        <label>
                          <span class="field-label">夜视模式</span>
                          <select v-model="shell.cameraConfigForm.nightVision">
                            <option>自动</option>
                            <option>开启</option>
                            <option>关闭</option>
                          </select>
                        </label>
                        <label class="wide-field">
                          <span class="field-label">云台控制权限</span>
                          <select v-model="shell.cameraConfigForm.ptzPermission">
                            <option>管理员</option>
                            <option>安全员</option>
                            <option>班组长</option>
                            <option>只读</option>
                          </select>
                        </label>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeCameraConfigModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.saveCameraConfig">保存配置</button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'monitoring-video-multi-preview'">
                <div class="multi-preview-page">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>多画面实时预览与控制</h3>
                    <p>生产流程实时监控 &gt; 生产场景视频实时监控 &gt; 多画面实时预览与控制</p>
                  </div>
                    <div class="scheduling-actions multi-preview-head-actions">
                      <button type="button" class="action-btn primary" @click="shell.saveMultiPreviewLayout">
                        保存布局
                      </button>
                      <button
                        type="button"
                        class="action-btn multi-preview-lock-btn"
                        :class="{ active: shell.multiPreviewToolbarLockActive }"
                        title="请先选中画面；锁定需设置解锁密码，解锁时校验"
                        @click="shell.applyMultiPreviewScreenLock"
                      >
                        <span class="multi-preview-lock-ico" aria-hidden="true">🔒</span>
                        画面锁定
                      </button>
                      <div class="multi-preview-split-modes" role="group" aria-label="分屏模式">
                        <span class="multi-preview-split-label">分屏模式</span>
                        <button
                          type="button"
                          :class="['multi-preview-split-btn', { active: shell.multiPreviewGridCount === 4 }]"
                          @click="shell.setMultiPreviewGrid(4)"
                        >
                          4分屏
                        </button>
                        <button
                          type="button"
                          :class="['multi-preview-split-btn', { active: shell.multiPreviewGridCount === 9 }]"
                          @click="shell.setMultiPreviewGrid(9)"
                        >
                          9分屏
                        </button>
                        <button
                          type="button"
                          :class="['multi-preview-split-btn', { active: shell.multiPreviewGridCount === 16 }]"
                          @click="shell.setMultiPreviewGrid(16)"
                        >
                          16分屏
                        </button>
                      </div>
                      <span class="multi-preview-user-line">当前用户: {{ shell.multiPreviewUserCaption }}</span>
                  </div>
                </article>

                  <div class="multi-preview-body">
                    <aside class="multi-preview-sidebar panel">
                      <div class="multi-preview-sidebar-head">
                        <h4>摄像头分组</h4>
                      </div>
                      <div class="multi-preview-group-list">
                        <div
                          v-for="group in shell.multiPreviewGroupOrder"
                          :key="group"
                          class="multi-preview-group"
                        >
                          <button
                            type="button"
                            class="multi-preview-group-toggle"
                            @click="shell.toggleMultiPreviewGroup(group)"
                          >
                            <span class="multi-preview-caret">{{
                              shell.isMultiPreviewGroupExpanded(group) ? "▼" : "▶"
                            }}</span>
                            {{ group }}
                          </button>
                          <ul v-show="shell.isMultiPreviewGroupExpanded(group)" class="multi-preview-cam-list">
                            <li
                              v-for="cam in shell.multiPreviewGroupedCameras[group]"
                              :key="cam.code"
                              class="multi-preview-cam-item"
                              draggable="true"
                              @dragstart="shell.onMultiPreviewDragStart($event, cam.code)"
                            >
                              <span
                                :class="[
                                  'multi-preview-cam-icon',
                                  cam.status === '在线' ? 'online' : 'offline',
                                ]"
                                aria-hidden="true"
                              >
                                📷
                              </span>
                              <span class="multi-preview-cam-name">{{ cam.name }}</span>
                            </li>
                            <li
                              v-if="shell.multiPreviewGroupedCameras[group].length === 0"
                              class="multi-preview-cam-empty"
                            >
                              该分组下暂无摄像头
                            </li>
                          </ul>
                        </div>
                      </div>
                      <footer class="multi-preview-sidebar-foot">
                        <span aria-hidden="true">⬌</span>
                        拖拽摄像头至画面
                      </footer>
                    </aside>

                    <div class="multi-preview-main">
                      <div v-if="shell.multiPreviewFullscreenIndex !== null" class="multi-preview-fullscreen-layer">
                        <div class="multi-preview-fullscreen-inner" @dblclick="shell.clearMultiPreviewFullscreen">
                          <template v-if="shell.multiPreviewSlots[shell.multiPreviewFullscreenIndex]?.locked">
                            <button
                              type="button"
                              class="multi-preview-lock-layer multi-preview-lock-layer-fs"
                              @click.stop="shell.unlockMultiPreviewSlot(shell.multiPreviewFullscreenIndex)"
                            >
                              <span class="multi-preview-lock-big">🔒</span>
                              <span>已锁定 (需密码解锁)</span>
                            </button>
                          </template>
                          <template
                            v-else-if="
                              shell.multiPreviewSlots[shell.multiPreviewFullscreenIndex]?.cameraCode ===
                              WORKSHOP_SIM_CAMERA_CODE
                            "
                          >
                            <div
                              class="multi-preview-video-placeholder multi-preview-video-fs multi-preview-sim-camera-root"
                              :style="shell.multiPreviewVideoFilterStyle"
                            >
                              <div class="multi-preview-sim-viewport">
                                <div class="multi-preview-sim-world" :style="shell.simulatedWorkshopCameraWorldStyle">
                                  <div class="multi-preview-sim-sky" aria-hidden="true" />
                                  <div class="multi-preview-sim-floor" aria-hidden="true" />
                                  <div class="multi-preview-sim-yellow" aria-hidden="true" />
                                  <div class="multi-preview-sim-equip" aria-hidden="true" />
                                  <span class="multi-preview-sim-badge">车间一号 · 模拟实况</span>
                                </div>
                              </div>
                              <div class="multi-preview-video-scan" aria-hidden="true" />
                              <p class="multi-preview-video-meta">
                                {{
                                  shell.multiPreviewCameraByCode(
                                    shell.multiPreviewSlots[shell.multiPreviewFullscreenIndex].cameraCode
                                  )?.ip
                                }}
                                ·
                                {{
                                  shell.multiPreviewCameraByCode(
                                    shell.multiPreviewSlots[shell.multiPreviewFullscreenIndex].cameraCode
                                  )?.status
                                }}
                                · 云台已联动
                              </p>
                            </div>
                          </template>
                          <template v-else-if="shell.multiPreviewSlots[shell.multiPreviewFullscreenIndex]?.cameraCode">
                            <div
                              class="multi-preview-video-placeholder multi-preview-video-fs"
                              :style="shell.multiPreviewVideoFilterStyle"
                            >
                              <div class="multi-preview-video-scan" aria-hidden="true" />
                              <p class="multi-preview-video-meta">
                                {{
                                  shell.multiPreviewCameraByCode(
                                    shell.multiPreviewSlots[shell.multiPreviewFullscreenIndex].cameraCode
                                  )?.ip
                                }}
                                ·
                                {{
                                  shell.multiPreviewCameraByCode(
                                    shell.multiPreviewSlots[shell.multiPreviewFullscreenIndex].cameraCode
                                  )?.status
                                }}
                              </p>
                            </div>
                          </template>
                          <template v-else>
                            <div class="multi-preview-drop-zone multi-preview-drop-zone-fs">
                              + 拖拽摄像头至此（全屏）
                            </div>
                          </template>
                        </div>
                        <div class="multi-preview-fullscreen-hint">
                          <span>再次双击画面退出全屏 · Esc 退出</span>
                          <button
                            type="button"
                            class="action-btn multi-preview-mini-btn"
                            @click="shell.clearMultiPreviewFullscreen"
                          >
                            退出全屏
                          </button>
                        </div>
                      </div>

                      <div
                        v-show="shell.multiPreviewFullscreenIndex === null"
                        :class="['multi-preview-grid', `grid-${shell.multiPreviewGridCount}`]"
                      >
                        <div
                          v-for="(slot, index) in shell.multiPreviewSlots"
                          :key="index"
                          class="multi-preview-cell"
                          :class="{
                            'is-locked': slot.locked,
                            'is-empty': !slot.cameraCode && !slot.locked,
                            'is-selected': shell.multiPreviewSelectedIndex === index,
                          }"
                          @click="shell.selectMultiPreviewSlot(index)"
                          @dragover.prevent="shell.onMultiPreviewDragOver(index, $event)"
                          @drop.prevent="shell.onMultiPreviewDrop(index, $event)"
                        >
                          <div class="multi-preview-cell-inner" @dblclick.stop="shell.onMultiPreviewCellDblclick(index)">
                            <template v-if="slot.locked">
                              <button
                                type="button"
                                class="multi-preview-lock-layer"
                                @click.stop="shell.unlockMultiPreviewSlot(index)"
                              >
                                <span class="multi-preview-lock-big">🔒</span>
                                <span>已锁定 (需密码解锁)</span>
                              </button>
                            </template>
                            <template v-else-if="slot.cameraCode === WORKSHOP_SIM_CAMERA_CODE">
                              <div
                                class="multi-preview-video-placeholder multi-preview-sim-camera-root"
                                :style="shell.multiPreviewVideoFilterStyle"
                              >
                                <div class="multi-preview-sim-viewport">
                                  <div class="multi-preview-sim-world" :style="shell.simulatedWorkshopCameraWorldStyle">
                                    <div class="multi-preview-sim-sky" aria-hidden="true" />
                                    <div class="multi-preview-sim-floor" aria-hidden="true" />
                                    <div class="multi-preview-sim-yellow" aria-hidden="true" />
                                    <div class="multi-preview-sim-equip" aria-hidden="true" />
                                    <span class="multi-preview-sim-badge">车间一号 · 模拟实况</span>
                                  </div>
                                </div>
                                <div class="multi-preview-video-scan" aria-hidden="true" />
                                <p class="multi-preview-video-meta">
                                  {{ shell.multiPreviewCameraByCode(slot.cameraCode)?.ip }} ·
                                  {{ shell.multiPreviewCameraByCode(slot.cameraCode)?.status }} · 云台已联动
                                </p>
                              </div>
                            </template>
                            <template v-else-if="slot.cameraCode">
                              <div class="multi-preview-video-placeholder" :style="shell.multiPreviewVideoFilterStyle">
                                <div class="multi-preview-video-scan" aria-hidden="true" />
                                <p class="multi-preview-video-meta">
                                  {{ shell.multiPreviewCameraByCode(slot.cameraCode)?.ip }} ·
                                  {{ shell.multiPreviewCameraByCode(slot.cameraCode)?.status }}
                                </p>
                              </div>
                            </template>
                            <template v-else>
                              <div class="multi-preview-drop-zone">+ 拖拽摄像头至此（双击全屏）</div>
                            </template>
                          </div>
                          <div v-if="shell.multiPreviewCellCaption(slot)" class="multi-preview-cell-footer">
                            {{ shell.multiPreviewCellCaption(slot) }}
                          </div>
                        </div>
                      </div>

                      <footer class="multi-preview-bottombar">
                        <div class="multi-preview-control-row">
                          <div class="multi-preview-ptz">
                            <span class="multi-preview-bar-label">云台</span>
                            <div class="multi-preview-ptz-pad" aria-label="云台方向">
                              <button
                                type="button"
                                class="multi-preview-ptz-btn"
                                title="左上"
                                @click="shell.multiPreviewPtzHint('左上')"
                              >
                                ◤
                              </button>
                              <button
                                type="button"
                                class="multi-preview-ptz-btn"
                                title="上"
                                @click="shell.multiPreviewPtzHint('上')"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                class="multi-preview-ptz-btn"
                                title="右上"
                                @click="shell.multiPreviewPtzHint('右上')"
                              >
                                ◥
                              </button>
                              <button
                                type="button"
                                class="multi-preview-ptz-btn"
                                title="左"
                                @click="shell.multiPreviewPtzHint('左')"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                class="multi-preview-ptz-btn center"
                                title="停止"
                                @click="shell.multiPreviewPtzHint('停止')"
                              >
                                ●
                              </button>
                              <button
                                type="button"
                                class="multi-preview-ptz-btn"
                                title="右"
                                @click="shell.multiPreviewPtzHint('右')"
                              >
                                →
                              </button>
                              <button
                                type="button"
                                class="multi-preview-ptz-btn"
                                title="左下"
                                @click="shell.multiPreviewPtzHint('左下')"
                              >
                                ◣
                              </button>
                              <button
                                type="button"
                                class="multi-preview-ptz-btn"
                                title="下"
                                @click="shell.multiPreviewPtzHint('下')"
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                class="multi-preview-ptz-btn"
                                title="右下"
                                @click="shell.multiPreviewPtzHint('右下')"
                              >
                                ◢
                              </button>
                            </div>
                          </div>
                          <div class="multi-preview-zoom-block">
                            <span class="multi-preview-bar-label">镜头变焦</span>
                            <div class="multi-preview-zoom-btns">
                              <button
                                type="button"
                                class="multi-preview-zoom-btn"
                                title="变焦缩小"
                                @click="shell.multiPreviewPtzHint('变焦缩小')"
                              >
                                −
                              </button>
                              <button
                                type="button"
                                class="multi-preview-zoom-btn"
                                title="变焦放大"
                                @click="shell.multiPreviewPtzHint('变焦放大')"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <div class="multi-preview-aux-btns">
                            <button type="button" class="multi-preview-config-btn" @click="shell.openMultiPreviewPresetModal">
                              预置位设置
                            </button>
                            <button type="button" class="multi-preview-config-btn" @click="shell.openMultiPreviewCruiseModal">
                              巡航路径配置
                            </button>
                          </div>
                        </div>
                        <div class="multi-preview-sliders-row">
                          <span class="multi-preview-bar-label">画面调节</span>
                          <label class="multi-preview-slider-item">
                            <span>亮度</span>
                            <input
                              v-model.number="shell.multiPreviewPictureAdjust.brightness"
                              type="range"
                              min="50"
                              max="150"
                            />
                            <output>{{ shell.multiPreviewPictureAdjust.brightness }}%</output>
                          </label>
                          <label class="multi-preview-slider-item">
                            <span>对比度</span>
                            <input
                              v-model.number="shell.multiPreviewPictureAdjust.contrast"
                              type="range"
                              min="50"
                              max="150"
                            />
                            <output>{{ shell.multiPreviewPictureAdjust.contrast }}%</output>
                          </label>
                          <label class="multi-preview-slider-item">
                            <span>饱和度</span>
                            <input
                              v-model.number="shell.multiPreviewPictureAdjust.saturate"
                              type="range"
                              min="50"
                              max="150"
                            />
                            <output>{{ shell.multiPreviewPictureAdjust.saturate }}%</output>
                          </label>
                          <label class="multi-preview-slider-item">
                            <span>锐度</span>
                            <input
                              v-model.number="shell.multiPreviewPictureAdjust.sharpness"
                              type="range"
                              min="40"
                              max="160"
                            />
                            <output>{{ shell.multiPreviewPictureAdjust.sharpness }}%</output>
                          </label>
                        </div>
                        <div class="multi-preview-status-msg">
                          多用户并发预览中，当前在线用户: {{ shell.multiPreviewOnlineUsers }} 人 · 双击画面全屏查看
                        </div>
                      </footer>
                    </div>

                    <div
                      v-if="shell.showMultiPreviewPresetModal"
                      class="adapter-modal-mask"
                      @click.self="shell.closeMultiPreviewPresetModal"
                    >
                      <article class="adapter-modal camera-preset-modal">
                        <header class="adapter-modal-head">
                          <h4>预置位设置</h4>
                          <button type="button" class="modal-close-btn" @click="shell.closeMultiPreviewPresetModal">×</button>
                        </header>
                        <div class="adapter-modal-body">
                          <p class="multi-preview-modal-tip">
                            将当前云台姿态保存为预置位，便于一键调用。
                          </p>
                          <div class="multi-preview-preset-add">
                            <input
                              v-model="shell.newMultiPreviewPresetName"
                              type="text"
                              placeholder="新预置位名称"
                              maxlength="32"
                            />
                            <button type="button" class="action-btn primary" @click="shell.addMultiPreviewPreset">
                              保存当前为预置位
                            </button>
                          </div>
                          <table class="priority-config-table multi-preview-preset-table">
                            <thead>
                              <tr>
                                <th>名称</th>
                                <th>备注</th>
                                <th>操作</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-for="p in shell.multiPreviewPresetList" :key="p.id">
                                <td>{{ p.name }}</td>
                                <td>{{ p.note }}</td>
                                <td>
                                  <button type="button" class="op-btn edit" @click="shell.callMultiPreviewPreset(p)">
                                    调用
                                  </button>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                        <footer class="adapter-modal-foot">
                          <button type="button" class="action-btn primary" @click="shell.closeMultiPreviewPresetModal">
                            关闭
                          </button>
                        </footer>
                      </article>
                    </div>

                    <div
                      v-if="shell.showMultiPreviewCruiseModal"
                      class="adapter-modal-mask"
                      @click.self="shell.closeMultiPreviewCruiseModal"
                    >
                      <article class="adapter-modal camera-cruise-modal">
                        <header class="adapter-modal-head">
                          <h4>巡航路径配置</h4>
                          <button type="button" class="modal-close-btn" @click="shell.closeMultiPreviewCruiseModal">×</button>
                        </header>
                        <div class="adapter-modal-body">
                          <div class="camera-access-form-grid">
                            <label class="wide-field">
                              <span class="field-label">巡航名称</span>
                              <input v-model="shell.multiPreviewCruiseForm.name" type="text" maxlength="40" />
                            </label>
                            <label class="wide-field">
                              <span class="field-label">路径顺序（预置位名称，用 → 分隔）</span>
                              <textarea
                                v-model="shell.multiPreviewCruiseForm.sequence"
                                rows="3"
                                placeholder="例如：正门全景 → 装卸区低位 → 正门全景"
                              ></textarea>
                            </label>
                            <label>
                              <span class="field-label">单点停留（秒）</span>
                              <input
                                v-model.number="shell.multiPreviewCruiseForm.dwellSec"
                                type="number"
                                min="5"
                                max="600"
                              />
                            </label>
                          </div>
                          <p class="multi-preview-modal-tip">
                            保存后设备将按路径依次巡航（配置仅保存在本地）。
                          </p>
                        </div>
                        <footer class="adapter-modal-foot">
                          <button type="button" class="action-btn" @click="shell.closeMultiPreviewCruiseModal">取消</button>
                          <button type="button" class="action-btn primary" @click="shell.saveMultiPreviewCruise">
                            保存配置
                          </button>
                        </footer>
                      </article>
                    </div>
                  </div>
                </div>
              </template>

              <template v-else-if="route.name === 'monitoring-video-search-playback'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>视频检索与回放</h3>
                    <p>生产流程实时监控 &gt; 生产场景视频实时监控 &gt; 视频检索与回放</p>
                  </div>
                  <div class="scheduling-actions">
                    <button type="button" class="action-btn" @click="shell.exportPlaybackSegmentDemo">导出片段</button>
                    <button type="button" class="action-btn primary" @click="shell.savePlaybackSearchPreset">
                      保存检索条件
                    </button>
                  </div>
                </article>

                <article class="panel playback-filters-panel">
                  <div class="panel-head">
                    <h4>多维度检索</h4>
                    <span class="playback-filters-tip">支持精确到秒的时间段、区域、摄像头、事件与告警关键词组合</span>
                  </div>
                  <div class="playback-quick-range">
                    <span class="playback-quick-label">快捷时段</span>
                    <button
                      type="button"
                      class="playback-chip"
                      :class="{ active: shell.playbackQuickRange === 'today' }"
                      @click="shell.applyPlaybackQuickRange('today')"
                    >
                      今日
                    </button>
                    <button
                      type="button"
                      class="playback-chip"
                      :class="{ active: shell.playbackQuickRange === 'yesterday' }"
                      @click="shell.applyPlaybackQuickRange('yesterday')"
                    >
                      昨日
                    </button>
                    <button
                      type="button"
                      class="playback-chip"
                      :class="{ active: shell.playbackQuickRange === 'd7' }"
                      @click="shell.applyPlaybackQuickRange('d7')"
                    >
                      近7天
                    </button>
                    <button
                      type="button"
                      class="playback-chip"
                      :class="{ active: shell.playbackQuickRange === 'd30' }"
                      @click="shell.applyPlaybackQuickRange('d30')"
                    >
                      近30天
                    </button>
                  </div>
                  <div class="playback-filter-rows">
                    <div class="playback-filter-row playback-filter-row-main">
                      <label class="playback-field">
                        <span>开始时间</span>
                        <input v-model="shell.playbackFilters.startLocal" type="datetime-local" step="1" />
                      </label>
                      <label class="playback-field">
                        <span>结束时间</span>
                        <input v-model="shell.playbackFilters.endLocal" type="datetime-local" step="1" />
                      </label>
                      <label class="playback-field">
                        <span>生产区域</span>
                        <select v-model="shell.playbackFilters.area">
                          <option value="">全部区域</option>
                          <option v-for="g in shell.playbackAreaOptions.filter(Boolean)" :key="g" :value="g">
                            {{ g }}
                          </option>
                        </select>
                      </label>
                      <label class="playback-field">
                        <span>摄像头编号</span>
                        <select v-model="shell.playbackFilters.cameraCode">
                          <option value="">全部摄像头</option>
                          <option v-for="c in shell.cameraDevices" :key="c.code" :value="c.code">
                            {{ c.code }}（{{ c.name }}）
                          </option>
                        </select>
                      </label>
                      <label class="playback-field">
                        <span>事件类型</span>
                        <select v-model="shell.playbackFilters.eventType">
                          <option value="">全部类型</option>
                          <option>安全预警</option>
                          <option>设备故障</option>
                          <option>生产异常</option>
                        </select>
                      </label>
                    </div>
                    <div class="playback-filter-row playback-filter-row-keyword">
                      <label class="playback-field playback-field-keyword">
                        <span>告警 / 事件关键词</span>
                        <input v-model="shell.playbackFilters.alarmKeyword" type="text" placeholder="事件编号、描述关键词" />
                      </label>
                    </div>
                  </div>
                  <div class="playback-filter-actions">
                    <button type="button" class="action-btn primary" @click="shell.searchPlaybackVideos">查询录像</button>
                    <button type="button" class="action-btn" @click="shell.resetPlaybackFilters">重置条件</button>
                    <span v-if="shell.playbackSearchHitCount > 0" class="playback-hit-count">
                      当前条件匹配关联事件 {{ shell.playbackSearchHitCount }} 条
                    </span>
                  </div>
                </article>

                <article
                  class="panel playback-player-panel"
                  :class="{ 'is-playback-fs': shell.playbackFullscreen }"
                >
                  <div class="playback-video-shell">
                    <div class="playback-video-viewport">
                      <div class="playback-sim-world" :style="shell.playbackPreviewWorldStyle">
                        <div class="playback-sim-sky" aria-hidden="true" />
                        <div class="playback-sim-floor" aria-hidden="true" />
                        <div class="playback-sim-yellow" aria-hidden="true" />
                        <div class="playback-sim-equip" aria-hidden="true" />
                        <span class="playback-sim-badge">历史录像 · 模拟画面</span>
                      </div>
                      <div class="playback-video-scan" aria-hidden="true" />
                    </div>
                    <div class="playback-progress-row">
                      <span class="playback-time">{{ shell.formatPlaybackClock(shell.playbackCurrentSec) }}</span>
                      <div class="playback-progress">
                        <input
                          type="range"
                          class="playback-range"
                          min="0"
                          :max="playbackDurationSec"
                          step="1"
                          :value="shell.playbackCurrentSec"
                          @input="shell.seekPlaybackRatio(Number($event.target.value) / playbackDurationSec)"
                        />
                      </div>
                      <span class="playback-time">{{ shell.formatPlaybackClock(playbackDurationSec) }}</span>
                    </div>
                    <div class="playback-toolbar">
                      <div class="playback-toolbar-left">
                        <button type="button" class="playback-icon-btn" title="上一关键帧" @click="shell.skipPlaybackScene(-5)">
                          ◀
                        </button>
                        <button type="button" class="playback-play-btn" @click="shell.togglePlaybackPlay">
                          {{ shell.playbackPlaying ? "暂停" : "播放" }}
                        </button>
                        <button type="button" class="playback-icon-btn" title="下一关键帧" @click="shell.skipPlaybackScene(5)">
                          ▶
                        </button>
                        <div class="playback-rates">
                          <button
                            v-for="r in playbackSpeedOptions"
                            :key="r"
                            type="button"
                            class="playback-rate-btn"
                            :class="{ active: shell.playbackSpeed === r }"
                            @click="shell.setPlaybackRate(r)"
                          >
                            {{ r }}x
                          </button>
                        </div>
                      </div>
                      <div class="playback-toolbar-right">
                        <button type="button" class="playback-icon-btn" title="抓拍" @click="shell.playbackSnapshot">📷</button>
                        <button type="button" class="playback-icon-btn" title="剪辑片段" @click="shell.playbackClip">✂</button>
                        <button type="button" class="playback-icon-btn" title="全屏" @click="shell.togglePlaybackFullscreen">
                          ⛶
                        </button>
                        <button type="button" class="action-btn primary" @click="shell.downloadPlaybackVideoDemo">
                          下载视频
                        </button>
                      </div>
                    </div>
                  </div>
                </article>

                <article class="panel playback-events-panel">
                  <div class="panel-head">
                    <h4>事件关联智能回放</h4>
                    <span class="playback-filters-tip">点击「回放前后30分钟」自动载入该事件发生时段录像区间</span>
                  </div>
                  <table class="priority-config-table playback-table">
                    <thead>
                      <tr>
                        <th>事件ID</th>
                        <th>事件类型</th>
                        <th>发生时间</th>
                        <th>关联摄像头</th>
                        <th>事件描述</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="ev in shell.filteredPlaybackEvents()" :key="ev.id">
                        <td>{{ ev.id }}</td>
                        <td>
                          <em
                            class="playback-type-tag"
                            :class="{
                              'is-fault': ev.typeKey === 'fault',
                              'is-safety': ev.typeKey === 'safety',
                              'is-prod': ev.typeKey === 'production',
                            }"
                          >
                            {{ ev.type }}
                          </em>
                        </td>
                        <td>{{ ev.time }}</td>
                        <td>{{ ev.cameraCode }}（{{ ev.cameraName }}）</td>
                        <td class="playback-desc">{{ ev.desc }}</td>
                        <td>
                          <button type="button" class="playback-link-btn" @click="shell.jumpPlaybackEventWindow(ev)">
                            回放前后30分钟
                          </button>
                        </td>
                      </tr>
                      <tr v-if="shell.filteredPlaybackEvents().length === 0">
                        <td colspan="6" class="empty-log-tip">当前筛选下暂无关联事件</td>
                      </tr>
                    </tbody>
                  </table>
                </article>

                <article class="panel playback-log-panel">
                  <div class="panel-head playback-log-head">
                    <h4>回放日志（近7天）</h4>
                    <label class="playback-log-toggle">
                      <input v-model="shell.playbackLogEnabled" type="checkbox" />
                      开启日志记录
                    </label>
                  </div>
                  <p class="playback-log-hint">
                    开启后自动记录回放、抓拍、剪辑等操作，支持筛选与 CSV 导出，满足安全审计与追溯要求。
                  </p>
                  <div class="playback-log-query">
                    <input v-model="shell.playbackLogQuery.operator" type="text" placeholder="操作人" />
                    <input v-model="shell.playbackLogQuery.cameraCode" type="text" placeholder="摄像头编号" />
                    <button type="button" class="action-btn" @click="shell.exportPlaybackLogsCsv">导出日志</button>
                  </div>
                  <table class="priority-config-table playback-table">
                    <thead>
                      <tr>
                        <th>操作人</th>
                        <th>操作时间</th>
                        <th>摄像头编号</th>
                        <th>回放时间段</th>
                        <th>回放时长</th>
                        <th>操作终端</th>
                        <th>操作类型</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(row, idx) in shell.filteredPlaybackLogsTable" :key="idx + row.opAt">
                        <td>{{ row.operator }}</td>
                        <td>{{ row.opAt }}</td>
                        <td>{{ row.cameraCode }}</td>
                        <td>{{ row.rangeLabel }}</td>
                        <td>{{ shell.formatPlaybackDurationCn(row.durationSec) }}</td>
                        <td>{{ row.terminal }}</td>
                        <td>
                          <em
                            class="playback-op-tag"
                            :class="{
                              'is-play': row.opType === '回放',
                              'is-cap': row.opType === '抓拍',
                              'is-clip': row.opType === '剪辑',
                            }"
                          >
                            {{ row.opType }}
                          </em>
                        </td>
                      </tr>
                      <tr v-if="shell.filteredPlaybackLogsTable.length === 0">
                        <td colspan="7" class="empty-log-tip">暂无日志记录</td>
                      </tr>
                    </tbody>
                  </table>
                </article>
              </template>

              <template v-else-if="route.name === 'monitoring-video-mobile-alert'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>移动侦测与告警联动</h3>
                    <p>生产流程实时监控 &gt; 生产场景视频实时监控 &gt; 移动侦测与告警联动</p>
                  </div>
                  <div class="scheduling-actions">
                    <button type="button" class="action-btn" @click="shell.openMotionHistoryModal">告警历史</button>
                    <button type="button" class="action-btn primary" @click="shell.saveMotionAlertConfig">保存配置</button>
                  </div>
                </article>

                <div class="motion-alert-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="shell.motionAlertTab === 'detect'"
                    :class="['motion-alert-tab', shell.motionAlertTab === 'detect' ? 'is-active' : '']"
                    @click="shell.motionAlertTab = 'detect'"
                  >
                    侦测配置
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="shell.motionAlertTab === 'linkage'"
                    :class="['motion-alert-tab', shell.motionAlertTab === 'linkage' ? 'is-active' : '']"
                    @click="shell.motionAlertTab = 'linkage'"
                  >
                    告警联动
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="shell.motionAlertTab === 'stats'"
                    :class="['motion-alert-tab', shell.motionAlertTab === 'stats' ? 'is-active' : '']"
                    @click="shell.motionAlertTab = 'stats'"
                  >
                    告警统计分析
                  </button>
                </div>

                <div v-show="shell.motionAlertTab === 'detect'" class="motion-alert-body">
                  <aside class="panel motion-alert-sidebar">
                    <h4 class="motion-sidebar-title">选择设防摄像头</h4>
                    <ul class="motion-cam-list">
                      <li v-for="cam in shell.cameraDevices" :key="cam.code">
                        <label class="motion-cam-item" :class="{ 'is-offline': cam.status !== '在线' }">
                          <input v-model="shell.motionAlertSelectedCamera" type="radio" :value="cam.code" />
                          <div class="motion-cam-meta">
                            <strong>{{ cam.name }}</strong>
                            <span>{{ cam.ip }} · {{ cam.status }}</span>
                          </div>
                        </label>
                      </li>
                    </ul>
                  </aside>

                  <article class="panel motion-alert-main">
                    <div class="motion-main-head">
                      <h4>侦测区域配置</h4>
                      <label class="motion-enable-toggle">
                        <input v-model="shell.motionAlertEnabled" type="checkbox" />
                        开启移动侦测
                      </label>
                    </div>
                    <div class="motion-preview-stage">
                      <img class="motion-preview-img" :src="motionForestPreviewUrl" alt="预览画面" />
                      <div class="motion-zones-layer" aria-hidden="true">
                        <div
                          v-for="z in shell.motionAlertZones"
                          :key="z.id"
                          class="motion-zone"
                          :class="{ 'is-selected': shell.motionSelectedZoneId === z.id }"
                          :style="shell.motionZoneStyle(z)"
                        />
                        <div
                          v-if="shell.motionDraftRect"
                          class="motion-zone motion-zone-draft"
                          :style="shell.motionDraftStyle()"
                        />
                      </div>
                      <div
                        class="motion-interaction-layer"
                        :class="{ 'is-disabled': !shell.motionAlertEnabled }"
                        @pointerdown="shell.motionOverlayPointerDown"
                      />
                      <p class="motion-hint">鼠标框选/拖拽调整侦测区域，避开无效干扰区</p>
                    </div>
                    <div class="motion-sliders">
                      <div class="motion-slider-block">
                        <div class="motion-slider-labels">
                          <span>侦测灵敏度</span>
                          <span class="motion-slider-value">{{ shell.motionAlertSensitivity }}</span>
                        </div>
                        <input
                          v-model.number="shell.motionAlertSensitivity"
                          type="range"
                          min="1"
                          max="10"
                          step="1"
                          :disabled="!shell.motionAlertEnabled"
                        />
                        <div class="motion-slider-ticks">
                          <span>低（减少误报）</span>
                          <span>中</span>
                          <span>高（减少漏报）</span>
                        </div>
                      </div>
                      <div class="motion-slider-block">
                        <div class="motion-slider-labels">
                          <span>触发延时（秒）</span>
                          <span class="motion-slider-value">{{ shell.motionAlertTriggerDelay }}</span>
                        </div>
                        <input
                          v-model.number="shell.motionAlertTriggerDelay"
                          type="range"
                          min="0"
                          max="10"
                          step="1"
                          :disabled="!shell.motionAlertEnabled"
                        />
                        <div class="motion-slider-ticks">
                          <span>立即触发</span>
                          <span>5</span>
                          <span>10</span>
                        </div>
                      </div>
                    </div>
                    <div class="motion-toolbar">
                      <button type="button" class="action-btn" :disabled="!shell.motionSelectedZoneId" @click="shell.deleteMotionSelectedZone">
                        删除选中区域
                      </button>
                      <button type="button" class="action-btn" @click="shell.clearMotionZones">清空全部区域</button>
                    </div>
                  </article>
                </div>

                <article v-show="shell.motionAlertTab === 'linkage'" class="panel motion-linkage-panel motion-linkage-full">
                  <div class="motion-linkage-page-head">
                    <div>
                      <h4 class="motion-linkage-page-title">多级联动告警配置</h4>
                      <p class="motion-linkage-page-desc">
                        侦测区域内出现符合规则的目标时，同步推送企业微信、短信与系统弹窗至责任人；自动录制侦测前后视频存档；联动现场声光装置并控制摄像头聚焦至侦测区域。
                      </p>
                    </div>
                    <span class="playback-filters-tip">与左侧所选设防摄像头绑定，请点击右上角「保存配置」落库</span>
                  </div>

                  <div class="motion-linkage-grid-top">
                    <article
                      class="motion-linkage-card"
                      :class="{ 'is-focused': shell.motionLinkageFocusedCard === 'wechat' }"
                      @click="shell.motionLinkageFocusedCard = 'wechat'"
                    >
                      <div class="motion-linkage-card-head">
                        <span class="motion-linkage-icon motion-linkage-icon-wechat" aria-hidden="true">企</span>
                        <span class="motion-linkage-card-title">企业微信告警</span>
                      </div>
                      <label class="motion-linkage-enable">
                        <input v-model="shell.motionLinkageWechatEnabled" type="checkbox" />
                        启用
                      </label>
                      <input
                        v-model="shell.motionLinkageWechatIds"
                        class="motion-linkage-input"
                        type="text"
                        placeholder="责任人微信ID/群聊ID"
                        :disabled="!shell.motionLinkageWechatEnabled"
                      />
                      <label class="motion-linkage-subcheck">
                        <input v-model="shell.motionLinkageDesktopPopup" type="checkbox" />
                        同步推送系统桌面弹窗至责任人客户端
                      </label>
                    </article>

                    <article
                      class="motion-linkage-card"
                      :class="{ 'is-focused': shell.motionLinkageFocusedCard === 'sms' }"
                      @click="shell.motionLinkageFocusedCard = 'sms'"
                    >
                      <div class="motion-linkage-card-head">
                        <span class="motion-linkage-icon motion-linkage-icon-sms" aria-hidden="true">✉</span>
                        <span class="motion-linkage-card-title">短信告警</span>
                      </div>
                      <label class="motion-linkage-enable">
                        <input v-model="shell.motionLinkageSms" type="checkbox" />
                        启用
                      </label>
                      <input
                        v-model="shell.motionLinkageSmsPhones"
                        class="motion-linkage-input"
                        type="text"
                        placeholder="责任人手机号，多个用逗号分隔"
                        :disabled="!shell.motionLinkageSms"
                      />
                    </article>

                    <article
                      class="motion-linkage-card"
                      :class="{ 'is-focused': shell.motionLinkageFocusedCard === 'sound' }"
                      @click="shell.motionLinkageFocusedCard = 'sound'"
                    >
                      <div class="motion-linkage-card-head">
                        <span class="motion-linkage-icon motion-linkage-icon-sound" aria-hidden="true">🔊</span>
                        <span class="motion-linkage-card-title">声光告警联动</span>
                      </div>
                      <label class="motion-linkage-enable">
                        <input v-model="shell.motionLinkageVoice" type="checkbox" />
                        启用
                      </label>
                      <select v-model="shell.motionLinkageSoundDevice" class="motion-linkage-select" :disabled="!shell.motionLinkageVoice">
                        <option v-for="opt in motionSoundDeviceOptions" :key="opt.value" :value="opt.value">
                          {{ opt.label }}
                        </option>
                      </select>
                    </article>

                    <article
                      class="motion-linkage-card"
                      :class="{ 'is-focused': shell.motionLinkageFocusedCard === 'focus' }"
                      @click="shell.motionLinkageFocusedCard = 'focus'"
                    >
                      <div class="motion-linkage-card-head">
                        <span class="motion-linkage-icon motion-linkage-icon-cam" aria-hidden="true">📹</span>
                        <span class="motion-linkage-card-title">摄像头自动聚焦</span>
                      </div>
                      <label class="motion-linkage-enable">
                        <input v-model="shell.motionLinkageCameraFocusEnabled" type="checkbox" />
                        启用
                      </label>
                      <p class="motion-linkage-help">触发后自动聚焦至侦测区域，便于实时查看现场</p>
                    </article>
                  </div>

                  <article
                    class="motion-linkage-card motion-linkage-card-wide"
                    :class="{ 'is-focused': shell.motionLinkageFocusedCard === 'video' }"
                    @click="shell.motionLinkageFocusedCard = 'video'"
                  >
                    <div class="motion-linkage-card-wide-inner">
                      <div class="motion-linkage-card-head">
                        <span class="motion-linkage-icon motion-linkage-icon-vod" aria-hidden="true">🎬</span>
                        <span class="motion-linkage-card-title">告警视频存档</span>
                      </div>
                      <div class="motion-linkage-video-row">
                        <label class="motion-linkage-enable tight">
                          <input v-model="shell.motionLinkageRecord" type="checkbox" />
                          自动录制侦测视频
                        </label>
                        <div class="motion-linkage-duration">
                          <span class="motion-linkage-duration-label">录制时长：</span>
                          <select
                            v-model="shell.motionLinkageVideoDuration"
                            class="motion-linkage-select"
                            :disabled="!shell.motionLinkageRecord"
                          >
                            <option v-for="opt in motionVideoDurationOptions" :key="opt.value" :value="opt.value">
                              {{ opt.label }}
                            </option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </article>

                  <div class="motion-linkage-platform-row">
                    <label class="motion-linkage-enable">
                      <input v-model="shell.motionLinkagePush" type="checkbox" />
                      平台侧消息中心 / 工单联动（与站内消息、处置流程打通）
                    </label>
                  </div>
                </article>

                <article v-show="shell.motionAlertTab === 'stats'" class="panel motion-stats-dashboard">
                  <div class="motion-stats-dash-head">
                    <div>
                      <h4 class="motion-stats-dash-title">
                        告警数据统计（{{ shell.motionStatsRange === "d7" ? "近7天" : "近30天" }}）
                      </h4>
                    </div>
                    <div class="motion-stats-range-switch" role="group" aria-label="统计周期">
                      <button
                        type="button"
                        :class="['motion-stats-range-btn', shell.motionStatsRange === 'd7' ? 'is-active' : '']"
                        @click="shell.motionStatsRange = 'd7'"
                      >
                        近7天
                      </button>
                      <button
                        type="button"
                        :class="['motion-stats-range-btn', shell.motionStatsRange === 'd30' ? 'is-active' : '']"
                        @click="shell.motionStatsRange = 'd30'"
                      >
                        近30天
                      </button>
                    </div>
                  </div>

                  <div class="motion-stats-kpi-row">
                    <div class="motion-stats-kpi-card kpi-blue">
                      <span class="motion-stats-kpi-label">总告警次数</span>
                      <strong class="motion-stats-kpi-val">{{ shell.motionStatsKpis.total }}</strong>
                    </div>
                    <div class="motion-stats-kpi-card kpi-green">
                      <span class="motion-stats-kpi-label">有效告警</span>
                      <strong class="motion-stats-kpi-val">{{ shell.motionStatsKpis.valid }}</strong>
                    </div>
                    <div class="motion-stats-kpi-card kpi-orange">
                      <span class="motion-stats-kpi-label">误报次数</span>
                      <strong class="motion-stats-kpi-val">{{ shell.motionStatsKpis.falsePositive }}</strong>
                    </div>
                    <div class="motion-stats-kpi-card kpi-red">
                      <span class="motion-stats-kpi-label">误报率</span>
                      <strong class="motion-stats-kpi-val">{{ shell.motionStatsKpis.falseRate }}%</strong>
                    </div>
                  </div>

                  <div class="motion-stats-chart-card">
                    <div class="motion-stats-chart-head">
                      <h5>
                        近{{ shell.motionStatsRange === "d7" ? "7" : "30" }}天告警趋势
                      </h5>
                      <div class="motion-stats-legend">
                        <span class="motion-stats-legend-item"><i class="dot dot-blue" />总告警</span>
                        <span class="motion-stats-legend-item"><i class="dot dot-orange" />误报次数</span>
                      </div>
                    </div>
                    <div v-if="shell.motionStatsSvgModel" class="motion-stats-svg-wrap">
                      <svg
                        class="motion-stats-svg"
                        :viewBox="`0 0 ${shell.motionStatsSvgModel.W} ${shell.motionStatsSvgModel.H}`"
                        preserveAspectRatio="xMidYMid meet"
                      >
                        <defs>
                          <linearGradient id="motionStatsGradBlue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="rgba(37, 99, 235, 0.35)" />
                            <stop offset="100%" stop-color="rgba(37, 99, 235, 0.02)" />
                          </linearGradient>
                          <linearGradient id="motionStatsGradOrange" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="rgba(234, 88, 12, 0.35)" />
                            <stop offset="100%" stop-color="rgba(234, 88, 12, 0.02)" />
                          </linearGradient>
                        </defs>
                        <g class="motion-stats-chart-grid">
                          <line
                            v-for="gl in shell.motionStatsSvgModel.gridLines"
                            :key="'h' + gl.v"
                            :x1="shell.motionStatsSvgModel.L - 6"
                            :y1="gl.y"
                            :x2="shell.motionStatsSvgModel.W - shell.motionStatsSvgModel.R"
                            :y2="gl.y"
                            stroke="#e2e8f0"
                            stroke-width="1"
                          />
                          <text
                            v-for="gl in shell.motionStatsSvgModel.gridLines"
                            :key="'y' + gl.v"
                            :x="shell.motionStatsSvgModel.L - 10"
                            :y="gl.y + 4"
                            text-anchor="end"
                            fill="#94a3b8"
                            font-size="11"
                          >
                            {{ gl.v }}
                          </text>
                        </g>
                        <path
                          :d="shell.motionStatsSvgModel.areaTotal"
                          fill="url(#motionStatsGradBlue)"
                          stroke="none"
                        />
                        <path
                          :d="shell.motionStatsSvgModel.areaFalse"
                          fill="url(#motionStatsGradOrange)"
                          stroke="none"
                        />
                        <polyline
                          :points="shell.motionStatsSvgModel.lineTotal"
                          fill="none"
                          stroke="#2563eb"
                          stroke-width="2.5"
                          stroke-linejoin="round"
                          stroke-linecap="round"
                        />
                        <polyline
                          :points="shell.motionStatsSvgModel.lineFalse"
                          fill="none"
                          stroke="#ea580c"
                          stroke-width="2.5"
                          stroke-linejoin="round"
                          stroke-linecap="round"
                        />
                        <text
                          v-for="xl in shell.motionStatsSvgModel.xLabels"
                          :key="'x' + xl.x"
                          :x="xl.x"
                          :y="shell.motionStatsSvgModel.H - 18"
                          text-anchor="middle"
                          fill="#64748b"
                          font-size="11"
                        >
                          {{ xl.text }}
                        </text>
                      </svg>
                    </div>
                    <p v-else class="motion-stats-empty">暂无趋势数据</p>
                  </div>

                  <div class="motion-stats-top3-card">
                    <h5>高频告警区域 TOP3</h5>
                    <table class="priority-config-table playback-table motion-stats-top-table">
                      <thead>
                        <tr>
                          <th>排名</th>
                          <th>区域/摄像头</th>
                          <th>告警次数</th>
                          <th>优化建议</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in shell.motionStatsTopCameras" :key="row.cameraCode">
                          <td>{{ row.rank }}</td>
                          <td>
                            <span class="motion-stats-cam-name">{{ row.cameraName }}</span>
                            <span class="motion-stats-cam-meta">{{ row.cameraCode }} · {{ row.region }}</span>
                          </td>
                          <td>{{ row.count }}</td>
                          <td>
                            <button type="button" class="motion-stats-suggest-link" @click="shell.applyMotionStatsSuggestion(row)">
                              {{ row.suggestion }}
                            </button>
                          </td>
                        </tr>
                        <tr v-if="shell.motionStatsTopCameras.length === 0">
                          <td colspan="4" class="empty-log-tip">当前周期内暂无告警分布数据</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </article>

                <div
                  v-if="shell.showMotionHistoryModal"
                  class="adapter-modal-mask"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="motion-history-title"
                  @click.self="shell.closeMotionHistoryModal"
                >
                  <article class="adapter-modal motion-history-modal">
                    <header class="adapter-modal-head motion-history-modal-head">
                      <div>
                        <h4 id="motion-history-title">告警历史</h4>
                        <p class="motion-history-sub">
                          数据源与「告警统计分析」一致：同一批告警明细可按条件筛选；保存侦测配置后写入的新告警会同时体现在下方统计与导出明细中。
                        </p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeMotionHistoryModal">×</button>
                    </header>
                    <div class="motion-history-modal-tabs">
                      <button
                        type="button"
                        :class="['motion-history-tab', shell.motionHistoryModalTab === 'stats' ? 'is-active' : '']"
                        @click="shell.motionHistoryModalTab = 'stats'"
                      >
                        统计与分析
                      </button>
                      <button
                        type="button"
                        :class="['motion-history-tab', shell.motionHistoryModalTab === 'config' ? 'is-active' : '']"
                        @click="shell.motionHistoryModalTab = 'config'"
                      >
                        配置保存记录
                      </button>
                    </div>
                    <div class="adapter-modal-body motion-history-modal-body">
                      <template v-if="shell.motionHistoryModalTab === 'stats'">
                        <div class="motion-hist-filters">
                          <div class="motion-hist-quick">
                            <span class="motion-hist-quick-label">快捷</span>
                            <button
                              type="button"
                              class="playback-chip"
                              :class="{ active: shell.motionHistoryQuickRange === 'today' }"
                              @click="shell.applyMotionHistoryQuickRange('today')"
                            >
                              今日
                            </button>
                            <button
                              type="button"
                              class="playback-chip"
                              :class="{ active: shell.motionHistoryQuickRange === 'd7' }"
                              @click="shell.applyMotionHistoryQuickRange('d7')"
                            >
                              近7天
                            </button>
                            <button
                              type="button"
                              class="playback-chip"
                              :class="{ active: shell.motionHistoryQuickRange === 'd14' }"
                              @click="shell.applyMotionHistoryQuickRange('d14')"
                            >
                              近14天
                            </button>
                          </div>
                          <div class="motion-hist-filter-grid">
                            <label class="playback-field">
                              <span>开始时间</span>
                              <input v-model="shell.motionHistoryModalFilters.startLocal" type="datetime-local" step="1" />
                            </label>
                            <label class="playback-field">
                              <span>结束时间</span>
                              <input v-model="shell.motionHistoryModalFilters.endLocal" type="datetime-local" step="1" />
                            </label>
                            <label class="playback-field">
                              <span>生产区域</span>
                              <select v-model="shell.motionHistoryModalFilters.area">
                                <option value="">全部区域</option>
                                <option v-for="g in shell.motionHistoryRegionOptions" :key="g" :value="g">{{ g }}</option>
                              </select>
                            </label>
                            <label class="playback-field">
                              <span>摄像头</span>
                              <select v-model="shell.motionHistoryModalFilters.cameraCode">
                                <option value="">全部摄像头</option>
                                <option v-for="c in shell.cameraDevices" :key="c.code" :value="c.code">{{ c.code }}</option>
                              </select>
                            </label>
                          </div>
                          <div class="motion-hist-filter-actions">
                            <button type="button" class="action-btn" @click="shell.resetMotionHistoryModalFilters">重置</button>
                            <button type="button" class="action-btn" @click="shell.exportMotionAlarmEventsCsv">导出明细</button>
                            <button type="button" class="action-btn primary" @click="shell.onMotionHistoryOpenDetectTab">
                              前往侦测配置
                            </button>
                          </div>
                        </div>

                        <div class="motion-hist-kpis">
                          <div class="motion-hist-kpi">
                            <span>告警次数</span>
                            <strong>{{ shell.motionAlarmOverview.total }}</strong>
                          </div>
                          <div class="motion-hist-kpi">
                            <span>确认有效</span>
                            <strong>{{ shell.motionAlarmOverview.valid }}</strong>
                          </div>
                          <div class="motion-hist-kpi">
                            <span>误报次数</span>
                            <strong>{{ shell.motionAlarmOverview.falsePositive }}</strong>
                          </div>
                          <div class="motion-hist-kpi accent">
                            <span>误报率</span>
                            <strong>{{ shell.motionAlarmOverview.falseRate }}%</strong>
                          </div>
                        </div>

                        <div class="motion-hist-section">
                          <h5>按摄像头统计</h5>
                          <table class="priority-config-table playback-table motion-hist-table">
                            <thead>
                              <tr>
                                <th>摄像头</th>
                                <th>区域</th>
                                <th>告警次数</th>
                                <th>误报</th>
                                <th>误报率</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-for="row in shell.motionAlarmByCamera" :key="row.cameraCode">
                                <td>{{ row.cameraCode }}（{{ row.cameraName }}）</td>
                                <td>{{ row.region }}</td>
                                <td>{{ row.count }}</td>
                                <td>{{ row.falsePositive }}</td>
                                <td>{{ row.falseRate }}%</td>
                              </tr>
                              <tr v-if="shell.motionAlarmByCamera.length === 0">
                                <td colspan="5" class="empty-log-tip">无数据</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div class="motion-hist-section">
                          <h5>按区域统计</h5>
                          <table class="priority-config-table playback-table motion-hist-table">
                            <thead>
                              <tr>
                                <th>区域</th>
                                <th>告警次数</th>
                                <th>误报</th>
                                <th>误报率</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-for="row in shell.motionAlarmByRegion" :key="row.region">
                                <td>{{ row.region }}</td>
                                <td>{{ row.count }}</td>
                                <td>{{ row.falsePositive }}</td>
                                <td>{{ row.falseRate }}%</td>
                              </tr>
                              <tr v-if="shell.motionAlarmByRegion.length === 0">
                                <td colspan="4" class="empty-log-tip">无数据</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div class="motion-hist-section">
                          <h5>时段分布（0–23 时）</h5>
                          <p class="motion-hist-chart-hint">柱高表示该小时段内告警条数，用于发现高频时段。</p>
                          <div class="motion-hist-hour-chart">
                            <div
                              v-for="b in shell.motionAlarmHourBuckets.buckets"
                              :key="b.hour"
                              class="motion-hist-hour-col"
                              :title="`${b.hour} 时：${b.count} 次`"
                            >
                              <div
                                class="motion-hist-hour-bar"
                                :style="{ height: `${(b.count / shell.motionAlarmHourBuckets.max) * 100}%` }"
                              />
                              <span class="motion-hist-hour-label">{{ b.hour }}</span>
                            </div>
                          </div>
                        </div>

                        <div class="motion-hist-section motion-hist-hot">
                          <h5>高频摘要</h5>
                          <ul class="motion-hist-hot-list">
                            <li>
                              <strong>区域 TOP3</strong>
                              <span v-if="shell.motionAlarmHotRegions.length">{{ shell.motionAlarmHotRegions.map((r) => `${r.region}(${r.count})`).join(" · ") }}</span>
                              <span v-else>—</span>
                            </li>
                            <li>
                              <strong>时段 TOP3</strong>
                              <span v-if="shell.motionAlarmHotHours.length">
                                {{ shell.motionAlarmHotHours.map((x) => `${String(x.hour).padStart(2, '0')}:00(${x.count})`).join(" · ") }}
                              </span>
                              <span v-else>—</span>
                            </li>
                          </ul>
                        </div>

                        <div class="motion-hist-section motion-hist-hints">
                          <h5>优化建议</h5>
                          <ul>
                            <li v-for="(hint, hi) in shell.motionAlarmOptimizeHints" :key="hi">{{ hint }}</li>
                          </ul>
                        </div>
                      </template>

                      <template v-else>
                        <p class="motion-hist-config-intro">以下为「保存配置」操作留痕，可与上方告警统计对照分析。</p>
                        <table class="priority-config-table playback-table motion-hist-table">
                          <thead>
                            <tr>
                              <th>时间</th>
                              <th>摄像头</th>
                              <th>摘要</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="(h, i) in shell.motionHistoryList" :key="i + h.at">
                              <td>{{ h.at }}</td>
                              <td>{{ h.cameraCode }}</td>
                              <td>{{ h.summary }}</td>
                            </tr>
                            <tr v-if="shell.motionHistoryList.length === 0">
                              <td colspan="3" class="empty-log-tip">暂无保存记录</td>
                            </tr>
                          </tbody>
                        </table>
                      </template>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeMotionHistoryModal">关闭</button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'risk-dynamic-history-mining'">
                <article class="panel adapter-page-head risk-history-head">
                  <div>
                    <h3>历史数据挖掘与分析</h3>
                    <p>{{ RISK_MODULE }} &gt; 动态安全风险评估 &gt; 历史数据挖掘与分析</p>
                  </div>
                  <div class="risk-history-head-tabs">
                    <button
                      type="button"
                      :class="['risk-history-tab', shell.riskHistoryEntryModalOpen ? 'is-active' : '']"
                      @click="shell.openRiskHistoryEntryModal"
                    >
                      数据录入
                    </button>
                    <button
                      type="button"
                      :class="['risk-history-tab', shell.riskHistoryMainTab === 'analysis' ? 'is-active' : '']"
                      @click="
                        shell.riskHistoryMainTab = 'analysis';
                        shell.closeRiskHistoryEntryModal();
                      "
                    >
                      挖掘分析
                    </button>
                    <button
                      type="button"
                      :class="['risk-history-tab', shell.riskHistoryMainTab === 'list' ? 'is-active' : '']"
                      @click="
                        shell.riskHistoryMainTab = 'list';
                        shell.closeRiskHistoryEntryModal();
                      "
                    >
                      全部记录（{{ shell.riskHistoryRecords.length }}）
                    </button>
                  </div>
                </article>

                <div
                  v-if="shell.riskHistoryEntryModalOpen"
                  class="adapter-modal-mask risk-history-entry-mask"
                  @click.self="shell.closeRiskHistoryEntryModal"
                >
                  <article class="adapter-modal risk-history-entry-modal">
                    <header class="adapter-modal-head">
                      <h4>历史数据录入</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeRiskHistoryEntryModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-history-entry-modal-body">
                      <div class="risk-history-layout">
                  <aside class="panel risk-history-sidebar">
                    <h4 class="risk-history-side-title">数据类型选择</h4>
                    <label class="risk-history-radio">
                      <input v-model="shell.riskHistoryDataType" type="radio" value="accident" />
                      <span><strong>安全事故数据</strong><small>时间、地点、原因、损失等</small></span>
                    </label>
                    <label class="risk-history-radio">
                      <input v-model="shell.riskHistoryDataType" type="radio" value="equipment" />
                      <span><strong>设备故障记录</strong><small>故障代码、频次、维修成本等</small></span>
                    </label>
                    <label class="risk-history-radio">
                      <input v-model="shell.riskHistoryDataType" type="radio" value="violation" />
                      <span><strong>人员违规记录</strong><small>违规类型、频次、整改状态</small></span>
                    </label>
                    <label class="risk-history-radio">
                      <input v-model="shell.riskHistoryDataType" type="radio" value="environment" />
                      <span><strong>环境监测数据</strong><small>温湿度、粉尘、气体浓度</small></span>
                    </label>

                    <div class="risk-history-import-block">
                      <h4>批量数据导入</h4>
                      <div
                        class="risk-history-dropzone"
                        :class="{ 'is-drag': shell.riskHistoryImportDragging }"
                        @dragenter.prevent="shell.riskHistoryImportDragging = true"
                        @dragleave.prevent="shell.riskHistoryImportDragging = false"
                        @dragover.prevent
                        @drop.prevent="shell.onRiskHistoryDrop($event)"
                      >
                        <p>点击选择 Excel / CSV，或拖拽至此处</p>
                        <p class="risk-history-drop-hint">支持 .xlsx、.xls、.csv · 单次最大 50MB</p>
                        <label class="action-btn risk-history-file-label">
                          选择文件
                          <input
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            class="risk-history-file-input"
                            @change="shell.onRiskHistoryFilePick($event)"
                          />
                        </label>
                        <p v-if="shell.riskHistoryImportFileName" class="risk-history-file-name">
                          已选：{{ shell.riskHistoryImportFileName }}
                        </p>
                      </div>
                      <div class="risk-history-import-actions">
                        <button type="button" class="action-btn template-btn" @click="shell.downloadRiskHistoryTemplate">
                          下载模板
                        </button>
                        <button type="button" class="action-btn primary" @click="shell.startRiskHistoryImport">开始导入</button>
                      </div>
                    </div>
                  </aside>

                  <div class="risk-history-main">
                    <article v-show="shell.riskHistoryDataType === 'accident'" class="panel risk-history-form-card">
                      <h4 class="risk-history-form-title">安全事故数据录入</h4>
                      <div class="risk-history-form-grid">
                        <label class="risk-history-field">
                          <span>事故发生时间</span>
                          <input v-model="shell.riskAccidentForm.accidentTime" type="datetime-local" step="1" />
                        </label>
                        <label class="risk-history-field">
                          <span>事故发生地点</span>
                          <input v-model="shell.riskAccidentForm.location" type="text" placeholder="如：一号车间立柱作业区" />
                        </label>
                        <label class="risk-history-field">
                          <span>事故类型</span>
                          <select v-model="shell.riskAccidentForm.accidentType">
                            <option>机械伤害</option>
                            <option>触电</option>
                            <option>高处坠落</option>
                            <option>火灾</option>
                            <option>中毒窒息</option>
                            <option>其他</option>
                          </select>
                        </label>
                        <label class="risk-history-field">
                          <span>风险等级</span>
                          <select v-model="shell.riskAccidentForm.riskLevel">
                            <option>一级（重大风险）</option>
                            <option>二级（较大风险）</option>
                            <option>三级（一般风险）</option>
                            <option>四级（低风险）</option>
                          </select>
                        </label>
                        <label class="risk-history-field">
                          <span>直接经济损失（元）</span>
                          <input v-model="shell.riskAccidentForm.lossYuan" type="number" min="0" step="0.01" placeholder="0.00" />
                        </label>
                        <label class="risk-history-field">
                          <span>人员伤亡情况</span>
                          <select v-model="shell.riskAccidentForm.casualty">
                            <option>无伤亡</option>
                            <option>轻伤</option>
                            <option>重伤</option>
                            <option>死亡</option>
                          </select>
                        </label>
                        <label class="risk-history-field wide">
                          <span>事故直接原因</span>
                          <textarea v-model="shell.riskAccidentForm.directCause" rows="3" placeholder="详细描述事故直接原因…"></textarea>
                        </label>
                        <label class="risk-history-field wide">
                          <span>事故间接原因</span>
                          <textarea v-model="shell.riskAccidentForm.indirectCause" rows="3" placeholder="详细描述事故间接原因…"></textarea>
                        </label>
                        <label class="risk-history-field wide">
                          <span>应急处置措施</span>
                          <textarea v-model="shell.riskAccidentForm.emergency" rows="3" placeholder="详细描述应急处置措施…"></textarea>
                        </label>
                      </div>
                    </article>

                    <article v-show="shell.riskHistoryDataType === 'equipment'" class="panel risk-history-form-card">
                      <h4 class="risk-history-form-title">设备历史故障记录录入</h4>
                      <div class="risk-history-form-grid">
                        <label class="risk-history-field">
                          <span>故障代码</span>
                          <input v-model="shell.riskEquipmentForm.faultCode" type="text" placeholder="如 FLT-HYD-009" />
                        </label>
                        <label class="risk-history-field">
                          <span>故障频次</span>
                          <input v-model="shell.riskEquipmentForm.faultFrequency" type="text" placeholder="如 3次/月" />
                        </label>
                        <label class="risk-history-field">
                          <span>维修时长（小时）</span>
                          <input v-model="shell.riskEquipmentForm.repairDurationHours" type="number" min="0" step="0.1" />
                        </label>
                        <label class="risk-history-field">
                          <span>维修成本（元）</span>
                          <input v-model="shell.riskEquipmentForm.repairCostYuan" type="number" min="0" step="0.01" />
                        </label>
                        <label class="risk-history-field wide">
                          <span>故障原因</span>
                          <textarea v-model="shell.riskEquipmentForm.faultCause" rows="4" placeholder="故障机理与处置说明…"></textarea>
                        </label>
                      </div>
                    </article>

                    <article v-show="shell.riskHistoryDataType === 'violation'" class="panel risk-history-form-card">
                      <h4 class="risk-history-form-title">人员违规记录录入</h4>
                      <div class="risk-history-form-grid">
                        <label class="risk-history-field">
                          <span>违规类型</span>
                          <input v-model="shell.riskViolationForm.violationType" type="text" placeholder="如：未戴安全帽" />
                        </label>
                        <label class="risk-history-field">
                          <span>发生频次</span>
                          <input v-model="shell.riskViolationForm.frequency" type="text" placeholder="如：本月第 2 次" />
                        </label>
                        <label class="risk-history-field">
                          <span>整改状态</span>
                          <select v-model="shell.riskViolationForm.rectification">
                            <option value="">请选择</option>
                            <option>待整改</option>
                            <option>整改中</option>
                            <option>已闭环</option>
                          </select>
                        </label>
                        <label class="risk-history-field wide">
                          <span>备注</span>
                          <textarea v-model="shell.riskViolationForm.remark" rows="3"></textarea>
                        </label>
                      </div>
                    </article>

                    <article v-show="shell.riskHistoryDataType === 'environment'" class="panel risk-history-form-card">
                      <h4 class="risk-history-form-title">环境监测数据录入</h4>
                      <div class="risk-history-form-grid">
                        <label class="risk-history-field">
                          <span>温度（℃）</span>
                          <input v-model="shell.riskEnvironmentForm.temperature" type="text" />
                        </label>
                        <label class="risk-history-field">
                          <span>湿度（%）</span>
                          <input v-model="shell.riskEnvironmentForm.humidity" type="text" />
                        </label>
                        <label class="risk-history-field">
                          <span>粉尘</span>
                          <input v-model="shell.riskEnvironmentForm.dust" type="text" placeholder="浓度或等级" />
                        </label>
                        <label class="risk-history-field">
                          <span>气体浓度</span>
                          <input v-model="shell.riskEnvironmentForm.gas" type="text" placeholder="如有毒有害气体监测值" />
                        </label>
                        <label class="risk-history-field wide">
                          <span>备注</span>
                          <textarea v-model="shell.riskEnvironmentForm.remark" rows="2"></textarea>
                        </label>
                      </div>
                    </article>

                    <div class="risk-history-form-actions">
                      <button type="button" class="action-btn" @click="shell.addRiskHistoryDraftRow">+ 新增记录</button>
                      <button type="button" class="action-btn primary" @click="shell.submitRiskHistoryManual">提交数据</button>
                    </div>
                  </div>
                </div>
                    </div>
                  </article>
                </div>

                <div v-show="shell.riskHistoryMainTab === 'analysis'" class="risk-mining-dashboard">
                  <div class="risk-mining-toolbar panel">
                    <div class="risk-mining-toolbar-text">
                      <h4 class="risk-mining-toolbar-title">历史数据挖掘分析</h4>
                    </div>
                    <button type="button" class="action-btn primary risk-mining-reanalyze" @click="shell.runRiskHistoryMiningReanalyze">
                      <span class="risk-mining-reanalyze-icon" aria-hidden="true">↻</span>
                      重新分析
                    </button>
                  </div>

                  <div class="risk-mining-kpi-row">
                    <article class="panel risk-mining-kpi risk-mining-kpi--accident">
                      <span class="risk-mining-kpi-label">事故高发月份</span>
                      <p class="risk-mining-kpi-value">{{ shell.riskHistoryMiningAnalysis.highMonthsText }}</p>
                      <p class="risk-mining-kpi-sub">{{ shell.riskHistoryMiningAnalysis.envMonthHint }}</p>
                    </article>
                    <article class="panel risk-mining-kpi risk-mining-kpi--location">
                      <span class="risk-mining-kpi-label">高频风险点位</span>
                      <p class="risk-mining-kpi-value">{{ shell.riskHistoryMiningAnalysis.topLocText }}</p>
                      <p class="risk-mining-kpi-sub">占总事故约 {{ shell.riskHistoryMiningAnalysis.topLocPct }}%</p>
                    </article>
                    <article class="panel risk-mining-kpi risk-mining-kpi--fault">
                      <span class="risk-mining-kpi-label">主要故障类型</span>
                      <p class="risk-mining-kpi-value">{{ shell.riskHistoryMiningAnalysis.mainFaultText }}</p>
                      <p class="risk-mining-kpi-sub">占总故障约 {{ shell.riskHistoryMiningAnalysis.mainFaultPct }}%</p>
                    </article>
                    <article class="panel risk-mining-kpi risk-mining-kpi--repair">
                      <span class="risk-mining-kpi-label">平均维修时长</span>
                      <p class="risk-mining-kpi-value">{{ shell.riskHistoryMiningAnalysis.avgRepairText }}</p>
                      <p class="risk-mining-kpi-sub">{{ shell.riskHistoryMiningAnalysis.repairTrendText }}</p>
                    </article>
                  </div>

                  <div class="risk-mining-charts-row">
                    <article class="panel risk-mining-chart-card">
                      <div class="risk-mining-chart-head">
                        <h4>近12个月事故趋势分析</h4>
                        <span class="risk-mining-chart-note">{{ shell.riskHistoryMiningAnalysis.analysisYear }} 年 · 事故次数</span>
                      </div>
                      <div class="risk-mining-chart-body">
                        <svg
                          class="risk-mining-line-svg"
                          :viewBox="`0 0 ${shell.riskHistoryMiningAnalysis.lineChart.W} ${shell.riskHistoryMiningAnalysis.lineChart.H}`"
                          preserveAspectRatio="xMidYMid meet"
                        >
                          <defs>
                            <linearGradient id="riskMiningLineFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stop-color="#fecaca" stop-opacity="0.95" />
                              <stop offset="100%" stop-color="#fecaca" stop-opacity="0.06" />
                            </linearGradient>
                          </defs>
                          <line
                            v-for="ti in 5"
                            :key="'yt' + ti"
                            class="risk-mining-grid-h"
                            x1="42"
                            :y1="
                              16 +
                              ((ti - 1) / 4) * (shell.riskHistoryMiningAnalysis.lineChart.H - 16 - 34)
                            "
                            :x2="shell.riskHistoryMiningAnalysis.lineChart.W - 14"
                            :y2="
                              16 +
                              ((ti - 1) / 4) * (shell.riskHistoryMiningAnalysis.lineChart.H - 16 - 34)
                            "
                          />
                          <path
                            v-if="shell.riskHistoryMiningAnalysis.lineChart.areaPathD"
                            :d="shell.riskHistoryMiningAnalysis.lineChart.areaPathD"
                            fill="url(#riskMiningLineFill)"
                          />
                          <path
                            v-if="shell.riskHistoryMiningAnalysis.lineChart.linePathD"
                            :d="shell.riskHistoryMiningAnalysis.lineChart.linePathD"
                            fill="none"
                            stroke="#ef4444"
                            stroke-width="2.5"
                            stroke-linejoin="round"
                            stroke-linecap="round"
                          />
                          <circle
                            v-for="(p, pi) in shell.riskHistoryMiningAnalysis.lineChart.pts"
                            :key="'pt'+pi"
                            :cx="p.x"
                            :cy="p.y"
                            r="4"
                            fill="#fff"
                            stroke="#dc2626"
                            stroke-width="2"
                          />
                          <text
                            v-for="(p, pi) in shell.riskHistoryMiningAnalysis.lineChart.pts"
                            :key="'lb'+pi"
                            :x="p.x"
                            :y="shell.riskHistoryMiningAnalysis.lineChart.H - 10"
                            text-anchor="middle"
                            class="risk-mining-x-label"
                          >
                            {{ pi + 1 }}月
                          </text>
                        </svg>
                      </div>
                    </article>

                    <article class="panel risk-mining-chart-card">
                      <div class="risk-mining-chart-head">
                        <h4>设备故障类型占比分析</h4>
                        <span class="risk-mining-chart-note">基于故障原因/代码关键词归类</span>
                      </div>
                      <div class="risk-mining-donut-wrap">
                        <svg viewBox="0 0 200 200" class="risk-mining-donut-svg">
                          <template v-if="shell.riskHistoryMiningAnalysis.donutPaths.length">
                            <path
                              v-for="(seg, ix) in shell.riskHistoryMiningAnalysis.donutPaths"
                              :key="'dn'+ix"
                              :d="seg.d"
                              :fill="seg.color"
                              stroke="#fff"
                              stroke-width="1.5"
                            />
                          </template>
                          <circle v-else cx="100" cy="100" r="76" fill="#f1f5f9" stroke="#e2e8f0" stroke-width="2" />
                          <circle v-if="!shell.riskHistoryMiningAnalysis.donutPaths.length" cx="100" cy="100" r="46" fill="#fff" />
                          <text
                            v-if="!shell.riskHistoryMiningAnalysis.donutPaths.length"
                            x="100"
                            y="104"
                            text-anchor="middle"
                            class="risk-mining-donut-empty"
                          >
                            暂无样本
                          </text>
                        </svg>
                        <ul class="risk-mining-donut-legend">
                          <li v-for="(seg, ix) in shell.riskHistoryMiningAnalysis.donutPaths" :key="'lg'+ix">
                            <span class="risk-mining-dot" :style="{ background: seg.color }" />
                            <span>{{ seg.label }}</span>
                            <span class="risk-mining-pct">{{ seg.pct }}%</span>
                          </li>
                          <li v-if="!shell.riskHistoryMiningAnalysis.donutPaths.length" class="risk-mining-legend-empty">
                            录入设备故障记录后展示占比环图
                          </li>
                        </ul>
                      </div>
                    </article>
                  </div>

                  <article class="panel risk-mining-report-section">
                    <div class="risk-mining-report-head">
                      <span class="risk-mining-report-icon" aria-hidden="true">📄</span>
                      <h4>数据分析报告生成</h4>
                    </div>
                    <div class="risk-mining-report-grid">
                      <div class="risk-mining-report-card">
                        <div class="risk-mining-report-card-head">
                          <span class="risk-mining-file-icon risk-mining-file-icon--pdf">PDF</span>
                          <div>
                            <strong>故障趋势分析报告</strong>
                            <p class="risk-mining-file-meta">
                              PDF 格式 · 约 {{ (2.2 + shell.riskHistoryRecords.length * 0.05).toFixed(1) }} MB
                            </p>
                          </div>
                        </div>
                        <button type="button" class="playback-link-btn risk-mining-export-link" @click="shell.exportRiskHistoryMiningFaultTrendPdf">
                          导出
                        </button>
                      </div>
                      <div class="risk-mining-report-card">
                        <div class="risk-mining-report-card-head">
                          <span class="risk-mining-file-icon risk-mining-file-icon--excel">XLS</span>
                          <div>
                            <strong>安全隐患分析报表</strong>
                            <p class="risk-mining-file-meta">
                              Excel 可用 CSV · 约 {{ (1.6 + shell.riskHistoryRecords.length * 0.04).toFixed(1) }} MB
                            </p>
                          </div>
                        </div>
                        <button type="button" class="playback-link-btn risk-mining-export-link" @click="shell.exportRiskHistoryMiningHazardExcel">
                          导出
                        </button>
                      </div>
                      <div class="risk-mining-report-card">
                        <div class="risk-mining-report-card-head">
                          <span class="risk-mining-file-icon risk-mining-file-icon--word">DOC</span>
                          <div>
                            <strong>风险评估总报告</strong>
                            <p class="risk-mining-file-meta">
                              Word 兼容 · 约 {{ (3.0 + shell.riskHistoryRecords.length * 0.06).toFixed(1) }} MB ·
                              <span class="risk-mining-inline-link" role="button" tabindex="0" @click="shell.exportRiskHistoryMiningRiskPdf">另存PDF</span>
                            </p>
                          </div>
                        </div>
                        <button type="button" class="playback-link-btn risk-mining-export-link" @click="shell.exportRiskHistoryMiningRiskWord">
                          导出
                        </button>
                      </div>
                    </div>
                  </article>
                </div>

                <article class="panel risk-equipment-predict-panel">
                  <p class="risk-equipment-predict-lead">
                    开启<strong>设备故障预测</strong>辅助功能，系统基于历史故障数据和运行规律，提前预判同类设备潜在故障类型、可能发生时间，主动推送提前维护提醒，从源头降低故障引发的安全风险。
                  </p>
                  <div class="risk-equipment-predict-toolbar">
                    <h4 class="risk-equipment-predict-title">设备故障预测</h4>
                    <label class="risk-equipment-predict-toggle">
                      <input v-model="shell.riskEquipmentPredictEnabled" type="checkbox" />
                      <span>开启故障预测功能</span>
                    </label>
                  </div>
                  <template v-if="shell.riskEquipmentPredictEnabled">
                    <table class="priority-config-table playback-table risk-equipment-predict-table">
                      <thead>
                        <tr>
                          <th>设备名称</th>
                          <th>设备编号</th>
                          <th>预测故障类型</th>
                          <th>预计发生时间</th>
                          <th>风险概率</th>
                          <th>维护建议</th>
                          <th>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in riskEquipmentPredictRows" :key="row.id">
                          <td>{{ row.equipmentName }}</td>
                          <td>{{ row.equipmentCode }}</td>
                          <td>{{ row.faultType }}</td>
                          <td>{{ row.timeRange }}</td>
                          <td>
                            <span class="risk-predict-pct" :class="'risk-predict-pct--' + row.riskTone">{{ row.riskPct }}%</span>
                          </td>
                          <td class="risk-predict-suggestion">{{ row.suggestion }}</td>
                          <td>
                            <button type="button" class="risk-predict-push-btn" @click="shell.pushRiskEquipmentPredictReminder(row)">
                              <span class="risk-predict-bell" aria-hidden="true">🔔</span>
                              推送提醒
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <p class="risk-equipment-predict-footnote">
                      <span class="risk-equipment-predict-info-icon" aria-hidden="true">ⓘ</span>
                      故障预测基于设备近12个月运行数据和历史故障记录，通过机器学习算法分析得出，预测准确率约为85%。系统会提前7天推送维护提醒至设备管理人员。
                    </p>
                  </template>
                  <p v-else class="risk-equipment-predict-disabled-tip">已关闭故障预测。开启后可查看预判结果并推送维护提醒。</p>
                </article>

                <article v-show="shell.riskHistoryMainTab === 'list'" class="panel risk-history-list-panel">
                  <div class="panel-head risk-history-list-head">
                    <div>
                      <h4>全部历史数据</h4>
                      <span class="playback-filters-tip">含手动录入与批量导入记录，本地持久化存储</span>
                    </div>
                    <span class="risk-history-list-count"
                      >库内共 {{ shell.riskHistoryRecords.length }} 条 · 当前筛选 {{ shell.riskHistoryFilteredRecords.length }} 条</span
                    >
                  </div>

                  <div class="risk-history-list-filters">
                    <label class="risk-history-filter-field">
                      <span>数据类型</span>
                      <select v-model="shell.riskHistoryListFilterCategory">
                        <option value="">全部类型</option>
                        <option value="accident">安全事故数据</option>
                        <option value="equipment">设备故障记录</option>
                        <option value="violation">人员违规记录</option>
                        <option value="environment">环境监测数据</option>
                      </select>
                    </label>
                    <label class="risk-history-filter-field">
                      <span>录入日期从</span>
                      <input v-model="shell.riskHistoryListDateFrom" type="date" />
                    </label>
                    <label class="risk-history-filter-field">
                      <span>至</span>
                      <input v-model="shell.riskHistoryListDateTo" type="date" />
                    </label>
                    <label class="risk-history-filter-field risk-history-filter-keyword">
                      <span>关键词</span>
                      <input
                        v-model="shell.riskHistoryListKeyword"
                        type="search"
                        placeholder="摘要、地点、故障代码、原因等"
                        autocomplete="off"
                      />
                    </label>
                    <div class="risk-history-filter-actions">
                      <button type="button" class="action-btn" @click="shell.resetRiskHistoryListFilters">重置条件</button>
                    </div>
                  </div>

                  <table class="priority-config-table playback-table risk-history-table">
                    <thead>
                      <tr>
                        <th>数据类型</th>
                        <th>关键信息摘要</th>
                        <th>录入时间</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in shell.riskHistoryPaginatedRecords" :key="row.id">
                        <td>{{ shell.riskHistoryCategoryLabel(row.category) }}</td>
                        <td class="risk-history-summary">{{ shell.riskHistoryRowSummary(row) }}</td>
                        <td>{{ row.createdAt }}</td>
                        <td>
                          <button type="button" class="playback-link-btn" @click="shell.deleteRiskHistoryRecord(row.id)">
                            删除
                          </button>
                        </td>
                      </tr>
                      <tr v-if="shell.riskHistoryRecords.length === 0">
                        <td colspan="4" class="empty-log-tip">暂无数据，请在「数据录入」中提交或导入</td>
                      </tr>
                      <tr v-else-if="shell.riskHistoryFilteredRecords.length === 0">
                        <td colspan="4" class="empty-log-tip">无符合当前筛选条件的记录，请调整条件或点击「重置条件」</td>
                      </tr>
                    </tbody>
                  </table>

                  <div
                    v-if="shell.riskHistoryRecords.length > 0 && shell.riskHistoryFilteredRecords.length > 0"
                    class="risk-history-pagination"
                  >
                    <span class="risk-history-page-info"
                      >第 {{ Math.min(shell.riskHistoryListPage, shell.riskHistoryListTotalPages) }} /
                      {{ shell.riskHistoryListTotalPages }} 页 · 每页</span
                    >
                    <select v-model.number="shell.riskHistoryListPageSize" class="risk-history-page-size">
                      <option :value="10">10</option>
                      <option :value="20">20</option>
                      <option :value="50">50</option>
                    </select>
                    <span class="risk-history-page-info">条</span>
                    <div class="risk-history-page-btns">
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.riskHistoryListPage <= 1"
                        @click="shell.riskHistoryListPage = Math.max(1, shell.riskHistoryListPage - 1)"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.riskHistoryListPage >= shell.riskHistoryListTotalPages"
                        @click="shell.riskHistoryListPage = Math.min(shell.riskHistoryListTotalPages, shell.riskHistoryListPage + 1)"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </article>
              </template>

              <template v-else-if="route.name === 'risk-dynamic-data-ingest'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>多维度评估数据接入</h3>
                    <p>
                      {{ RISK_MODULE }} &gt; {{ shell.riskActiveGroupLabel }} &gt; 多维度评估数据接入
                    </p>
                  </div>
                </article>

                <div class="risk-ingest-overview-row">
                  <article
                    v-for="card in riskIngestOverviewCards"
                    :key="card.title"
                    class="risk-ingest-overview-card"
                  >
                    <div class="risk-ingest-overview-head">
                      <span class="risk-ingest-overview-title">{{ card.title }}</span>
                      <span class="risk-ingest-tag" :class="'risk-ingest-tag--' + card.tagTone">{{ card.tag }}</span>
                    </div>
                    <p class="risk-ingest-overview-value" :class="'risk-ingest-overview-value--' + card.tagTone">
                      {{ card.value }}
                    </p>
                    <p class="risk-ingest-overview-sub">{{ card.sub }}</p>
                    <p class="risk-ingest-overview-footer">
                      <span
                        class="risk-ingest-footer-dot"
                        :class="'risk-ingest-footer-dot--' + card.footerDot"
                        aria-hidden="true"
                      />
                      <span class="risk-ingest-footer-text">{{ card.footer }}</span>
                    </p>
                  </article>
                </div>

                <article class="panel risk-ingest-monitor-panel">
                  <div class="panel-head risk-ingest-monitor-head">
                    <h4>数据接入状态监控</h4>
                    <div class="risk-ingest-monitor-actions">
                      <button type="button" class="action-btn risk-ingest-icon-btn" @click="shell.riskIngestFilterOpen = !shell.riskIngestFilterOpen">
                        <span class="risk-ingest-btn-icon" aria-hidden="true">▽</span>
                        筛选
                      </button>
                      <button type="button" class="action-btn primary risk-ingest-icon-btn" @click="shell.exportRiskIngestStatusCsv">
                        <span class="risk-ingest-btn-icon" aria-hidden="true">⭳</span>
                        导出状态
                      </button>
                    </div>
                  </div>
                  <div v-show="shell.riskIngestFilterOpen" class="risk-ingest-filter-bar">
                    <input
                      v-model="shell.riskIngestFilterKeyword"
                      type="search"
                      class="risk-ingest-filter-input"
                      placeholder="按数据模块、数据类型、数据源名称筛选"
                      autocomplete="off"
                    />
                  </div>
                  <div class="risk-ingest-table-wrap">
                    <table class="priority-config-table playback-table risk-ingest-table">
                      <thead>
                        <tr>
                          <th>数据模块</th>
                          <th>数据类型</th>
                          <th>数据源名称</th>
                          <th>在线状态</th>
                          <th>更新频率</th>
                          <th>数据完整性</th>
                          <th>数据级别</th>
                          <th>处理状态</th>
                          <th>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in shell.riskIngestPaginatedRows" :key="row.id">
                          <td>{{ row.module }}</td>
                          <td>{{ row.dataType }}</td>
                          <td>{{ row.sourceName }}</td>
                          <td>
                            <span class="risk-ingest-online" :class="row.online ? 'is-on' : 'is-off'">
                              <i class="risk-ingest-dot" />
                              {{ row.online ? "在线" : "离线" }}
                            </span>
                          </td>
                          <td>{{ row.updateFreq }}</td>
                          <td>{{ row.integrity }}%</td>
                          <td>
                            <span class="risk-ingest-level-tag" :class="'risk-ingest-level--' + row.levelTone">{{
                              row.level
                            }}</span>
                          </td>
                          <td>
                            <span class="risk-ingest-proc-tag" :class="'risk-ingest-proc--' + row.processTone">{{
                              row.processLabel
                            }}</span>
                          </td>
                          <td>
                            <button
                              v-if="row.op === 'detail'"
                              type="button"
                              class="risk-ingest-op-link"
                              @click="shell.openRiskIngestRowDetail(row)"
                            >
                              <span class="risk-ingest-op-ic" aria-hidden="true">◎</span>
                              详情
                            </button>
                            <button
                              v-else
                              type="button"
                              class="risk-ingest-op-link risk-ingest-op-link--warn"
                              @click="shell.handleRiskIngestRowAlarm(row)"
                            >
                              <span class="risk-ingest-op-ic" aria-hidden="true">🔔</span>
                              处理告警
                            </button>
                          </td>
                        </tr>
                        <tr v-if="shell.riskIngestFilteredRows.length === 0">
                          <td colspan="9" class="empty-log-tip">无符合筛选条件的记录</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div
                    v-if="shell.riskIngestFilteredRows.length > 0"
                    class="risk-ingest-pagination"
                  >
                    <span class="risk-ingest-page-info"
                      >第 {{ Math.min(shell.riskIngestListPage, shell.riskIngestTotalPages) }} /
                      {{ shell.riskIngestTotalPages }} 页 · 每页 {{ RISK_INGEST_PAGE_SIZE }} 条 · 共
                      {{ shell.riskIngestFilteredRows.length }} 条</span
                    >
                    <div class="risk-ingest-page-btns">
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.riskIngestListPage <= 1"
                        @click="shell.riskIngestListPage = Math.max(1, shell.riskIngestListPage - 1)"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.riskIngestListPage >= shell.riskIngestTotalPages"
                        @click="shell.riskIngestListPage = Math.min(shell.riskIngestTotalPages, shell.riskIngestListPage + 1)"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </article>

                <div class="risk-ingest-bottom-row">
                  <article class="panel risk-ingest-mode-panel">
                    <h4 class="risk-ingest-section-title">数据更新模式配置</h4>
                    <div class="risk-ingest-mode-options">
                      <label class="risk-ingest-mode-card" :class="{ 'is-checked': shell.riskIngestUpdateMode === 'realtime' }">
                        <div class="risk-ingest-mode-radio-row">
                          <input v-model="shell.riskIngestUpdateMode" type="radio" value="realtime" />
                          <span class="risk-ingest-mode-name">实时更新模式</span>
                          <span v-if="shell.riskIngestUpdateMode === 'realtime'" class="risk-ingest-mode-pill">当前启用</span>
                        </div>
                        <p class="risk-ingest-mode-desc">数据接入后立即刷新风险评估库，适用于高风险生产场景。</p>
                      </label>
                      <label class="risk-ingest-mode-card" :class="{ 'is-checked': shell.riskIngestUpdateMode === 'scheduled' }">
                        <div class="risk-ingest-mode-radio-row">
                          <input v-model="shell.riskIngestUpdateMode" type="radio" value="scheduled" />
                          <span class="risk-ingest-mode-name">定时更新模式</span>
                        </div>
                        <p class="risk-ingest-mode-desc">按预设周期批量更新，降低系统资源占用。</p>
                        <div v-show="shell.riskIngestUpdateMode === 'scheduled'" class="risk-ingest-schedule-row">
                          <span>定时间隔</span>
                          <select v-model="shell.riskIngestScheduleInterval" class="risk-ingest-schedule-select">
                            <option value="5">5 分钟</option>
                            <option value="15">15 分钟</option>
                            <option value="30">30 分钟</option>
                            <option value="60">1 小时</option>
                          </select>
                          <span>/ 次</span>
                        </div>
                      </label>
                    </div>
                    <div class="risk-ingest-mode-foot">
                      <button
                        type="button"
                        class="action-btn primary risk-ingest-save-btn"
                        @click="shell.saveRiskIngestUpdateMode"
                      >
                        保存配置
                      </button>
                    </div>
                  </article>

                  <article class="panel risk-ingest-pool-panel">
                    <h4 class="risk-ingest-section-title">风险评估数据池状态</h4>
                    <div class="risk-ingest-pool-inner">
                      <div class="risk-ingest-pool-metrics">
                        <div class="risk-ingest-pool-metric">
                          <span class="risk-ingest-pool-label">数据池总容量</span>
                          <strong class="risk-ingest-pool-num">{{ riskIngestPool.totalGb }} GB</strong>
                          <span class="risk-ingest-pool-sub">已使用 {{ riskIngestPool.usedPct }}%</span>
                        </div>
                        <div class="risk-ingest-pool-metric">
                          <span class="risk-ingest-pool-label">今日接入数据量</span>
                          <strong class="risk-ingest-pool-num">{{ riskIngestPool.todayGb }} GB</strong>
                          <span class="risk-ingest-pool-sub">较昨日 {{ riskIngestPool.todayTrend }}</span>
                        </div>
                      </div>
                      <div class="risk-ingest-donut-wrap">
                        <svg viewBox="0 0 120 120" class="risk-ingest-donut-svg">
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#e2e8f0"
                            stroke-width="14"
                          />
                          <circle
                            cx="60"
                            cy="60"
                            r="46"
                            fill="none"
                            stroke="#2563eb"
                            stroke-width="14"
                            stroke-linecap="round"
                            :stroke-dasharray="riskIngestDonutCircumference"
                            :stroke-dashoffset="riskIngestDonutCircumference * (1 - riskIngestPool.usedPct / 100)"
                            transform="rotate(-90 60 60)"
                          />
                        </svg>
                        <ul class="risk-ingest-donut-legend">
                          <li><span class="risk-ingest-lg-dot risk-ingest-lg-dot--used" />已使用</li>
                          <li><span class="risk-ingest-lg-dot risk-ingest-lg-dot--free" />剩余空间</li>
                        </ul>
                      </div>
                    </div>
                    <p class="risk-ingest-pool-note">
                      数据按数据类型自动分类存储，关键数据保留 1 年，非关键数据保留 6 个月，支持自动清理过期数据。
                    </p>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'risk-dynamic-realtime'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>实时风险计算与等级判定</h3>
                    <p>
                      {{ RISK_MODULE }} &gt; {{ shell.riskActiveGroupLabel }} &gt; 实时风险计算与等级判定
                    </p>
                  </div>
                  <div class="adapter-actions">
                    <button type="button" class="action-btn primary" @click="shell.openRiskReportNavModal">风险评估报告</button>
                  </div>
                </article>

                <div class="risk-rt-kpi-row">
                  <article v-for="card in riskRealtimeKpiCards" :key="card.title" class="risk-rt-kpi-card">
                    <div class="risk-rt-kpi-head">
                      <span class="risk-rt-kpi-title">{{ card.title }}</span>
                      <span class="risk-rt-kpi-tag" :class="'risk-rt-kpi-tag--' + card.tagTone">{{ card.tag }}</span>
                    </div>
                    <p class="risk-rt-kpi-value" :class="'risk-rt-kpi-value--' + card.tagTone">{{ card.value }}</p>
                    <p class="risk-rt-kpi-sub">{{ card.sub }}</p>
                    <p class="risk-rt-kpi-footer">
                      <span class="risk-rt-kpi-dot" :class="'risk-rt-kpi-dot--' + card.footerTone" aria-hidden="true" />
                      <span>{{ card.footer }}</span>
                    </p>
                  </article>
                </div>

                <article class="panel risk-rt-map-panel">
                  <div class="panel-head risk-rt-map-head">
                    <h4>生产区域风险电子地图</h4>
                    <div class="risk-rt-map-legend" aria-label="风险等级图例">
                      <span><i class="risk-rt-leg-dot risk-rt-leg-dot--critical" />极高风险</span>
                      <span><i class="risk-rt-leg-dot risk-rt-leg-dot--high" />高风险</span>
                      <span><i class="risk-rt-leg-dot risk-rt-leg-dot--medium" />中风险</span>
                      <span><i class="risk-rt-leg-dot risk-rt-leg-dot--low" />低风险</span>
                    </div>
                  </div>
                  <div class="risk-rt-map-canvas">
                    <p class="risk-rt-map-hint">生产区域电子地图（模拟）· 点击风险点位查看详情</p>
                    <button
                      v-for="pt in riskRealtimeMapPoints"
                      :key="pt.id"
                      type="button"
                      class="risk-rt-map-pin"
                      :class="'risk-rt-map-pin--' + pt.level"
                      :style="{ left: pt.left + '%', top: pt.top + '%' }"
                      :title="pt.label"
                      @click="shell.openRiskRealtimeFromMap(pt)"
                    >
                      <span class="risk-rt-map-pin-dot" />
                      <span class="risk-rt-map-pin-label">{{ pt.label }}</span>
                    </button>
                  </div>
                </article>
              </template>

              <template v-else-if="route.name === 'risk-dynamic-report'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>风险评估报告生成与推送</h3>
                    <p>
                      {{ RISK_MODULE }} &gt; {{ shell.riskActiveGroupLabel }} &gt; 风险评估报告生成与推送
                    </p>
                  </div>
                  <div class="adapter-actions">
                    <button type="button" class="action-btn" @click="shell.openRiskReportHistoryModal">最近生成的报告</button>
                    <button type="button" class="action-btn primary" @click="shell.openRiskReportExportModal">导出与推送</button>
                  </div>
                </article>

                <div class="risk-rpt-gen-row">
                  <article class="panel risk-rpt-card">
                    <div class="risk-rpt-card-head">
                      <span class="risk-rpt-card-icon" aria-hidden="true">🕐</span>
                      <h4>定时自动生成</h4>
                      <label class="risk-rpt-switch">
                        <input v-model="shell.riskReportScheduleEnabled" type="checkbox" />
                        <span>启用</span>
                      </label>
                    </div>
                    <div class="risk-rpt-field">
                      <span class="risk-rpt-label">生成周期</span>
                      <div class="risk-rpt-segments">
                        <button
                          type="button"
                          :class="['risk-rpt-seg', shell.riskReportScheduleCycle === 'daily' ? 'is-active' : '']"
                          @click="shell.riskReportScheduleCycle = 'daily'"
                        >
                          按日
                        </button>
                        <button
                          type="button"
                          :class="['risk-rpt-seg', shell.riskReportScheduleCycle === 'weekly' ? 'is-active' : '']"
                          @click="shell.riskReportScheduleCycle = 'weekly'"
                        >
                          按周
                        </button>
                        <button
                          type="button"
                          :class="['risk-rpt-seg', shell.riskReportScheduleCycle === 'monthly' ? 'is-active' : '']"
                          @click="shell.riskReportScheduleCycle = 'monthly'"
                        >
                          按月
                        </button>
                        <button
                          type="button"
                          :class="['risk-rpt-seg', shell.riskReportScheduleCycle === 'quarterly' ? 'is-active' : '']"
                          @click="shell.riskReportScheduleCycle = 'quarterly'"
                        >
                          按季度
                        </button>
                      </div>
                    </div>
                    <div class="risk-rpt-field risk-rpt-field-row">
                      <div class="risk-rpt-time-col">
                        <span class="risk-rpt-label">生成时间</span>
                        <input v-model="shell.riskReportScheduleTime" type="time" class="risk-rpt-input-time" />
                        <p class="risk-rpt-hint">每日定时触发时刻（按日/周/月/季度均使用该时间点）</p>
                      </div>
                      <div v-show="shell.riskReportScheduleCycle !== 'daily'" class="risk-rpt-anchor-col">
                        <span class="risk-rpt-label">对齐规则</span>
                        <select v-model="shell.riskReportScheduleExtra" class="risk-rpt-select">
                          <option v-for="opt in shell.riskReportScheduleExtraOptions" :key="opt.value" :value="opt.value">
                            {{ opt.label }}
                          </option>
                        </select>
                        <p class="risk-rpt-hint">按周/按月/按季度生效：指定周内工作日、月内日期或季度对齐方式</p>
                      </div>
                    </div>
                    <div class="risk-rpt-field">
                      <span class="risk-rpt-label">生成范围</span>
                      <div class="risk-rpt-check-grid">
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportScheduleScope.wholePlant" type="checkbox" /> 全厂区</label
                        >
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportScheduleScope.prod1" type="checkbox" /> 生产一区</label
                        >
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportScheduleScope.prod2" type="checkbox" /> 生产二区</label
                        >
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportScheduleScope.storage" type="checkbox" /> 仓储区</label
                        >
                      </div>
                    </div>
                    <button type="button" class="action-btn primary risk-rpt-save" @click="shell.saveRiskReportSchedule">
                      保存定时设置
                    </button>
                  </article>

                  <article class="panel risk-rpt-card">
                    <div class="risk-rpt-card-head">
                      <span class="risk-rpt-card-icon" aria-hidden="true">👆</span>
                      <h4>手动触发生成</h4>
                      <button type="button" class="risk-rpt-link-btn" @click="shell.hintRiskReportSpecial">按需生成专项报告</button>
                    </div>
                    <label class="risk-rpt-field-block">
                      <span class="risk-rpt-label">报告类型</span>
                      <select v-model="shell.riskReportManualType" class="risk-rpt-select full">
                        <option v-for="t in riskReportManualTypeOptions" :key="t" :value="t">{{ t }}</option>
                      </select>
                    </label>
                    <label class="risk-rpt-field-block">
                      <span class="risk-rpt-label">评估对象</span>
                      <select v-model="shell.riskReportManualObject" class="risk-rpt-select full">
                        <option v-for="o in riskReportManualObjectOptions" :key="o" :value="o">{{ o }}</option>
                      </select>
                    </label>
                    <div class="risk-rpt-field-block risk-rpt-dates">
                      <span class="risk-rpt-label">报告时间范围</span>
                      <div class="risk-rpt-date-row">
                        <input v-model="shell.riskReportManualStart" type="date" class="risk-rpt-input-date" />
                        <span class="risk-rpt-date-sep">至</span>
                        <input v-model="shell.riskReportManualEnd" type="date" class="risk-rpt-input-date" />
                      </div>
                    </div>
                    <div class="risk-rpt-field">
                      <span class="risk-rpt-label">报告内容选项</span>
                      <div class="risk-rpt-check-grid risk-rpt-check-grid--twocol">
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportManualContent.basic" type="checkbox" /> 基础信息</label
                        >
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportManualContent.dataSource" type="checkbox" /> 数据来源</label
                        >
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportManualContent.process" type="checkbox" /> 计算过程</label
                        >
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportManualContent.mainRisks" type="checkbox" /> 主要风险源</label
                        >
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportManualContent.trend" type="checkbox" /> 趋势分析</label
                        >
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportManualContent.suggest" type="checkbox" /> 管控建议</label
                        >
                      </div>
                    </div>
                    <button type="button" class="action-btn primary risk-rpt-save" @click="shell.generateManualRiskReport">
                      立即生成报告
                    </button>
                  </article>
                </div>

                <article class="panel risk-rpt-archive-banner">
                  <p>
                    <strong>版本管理与长期归档：</strong
                    >所有报告按「YYYYMMDD_评估对象_报告类型_版本号」统一命名，自动归档至系统服务器。支持历史检索、在线查看与重复导出；留存期限<strong
                      >不少于 3 年</strong
                    >，满足监管与安全审计要求。
                  </p>
                </article>

                <div
                  v-if="shell.riskReportHistoryModalOpen"
                  class="adapter-modal-mask risk-rpt-history-mask"
                  @click.self="shell.closeRiskReportHistoryModal"
                >
                  <article class="adapter-modal risk-rpt-history-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>最近生成的报告</h4>
                        <p class="risk-rt-report-sub">搜索、筛选与分页检索历史归档</p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeRiskReportHistoryModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-rpt-history-modal-body">
                      <div class="risk-rpt-history-toolbar risk-rpt-history-toolbar--modal">
                        <div class="risk-rpt-search-wrap">
                          <span class="risk-rpt-search-ic" aria-hidden="true">🔍</span>
                          <input
                            v-model="shell.riskReportHistoryKeyword"
                            type="search"
                            class="risk-rpt-search-input"
                            placeholder="搜索报告名称/评估对象"
                            autocomplete="off"
                          />
                        </div>
                        <button
                          type="button"
                          class="action-btn risk-rpt-filter-btn"
                          @click="shell.riskReportHistoryFilterOpen = !shell.riskReportHistoryFilterOpen"
                        >
                          <span aria-hidden="true">▽</span>
                          筛选
                        </button>
                      </div>
                      <div v-show="shell.riskReportHistoryFilterOpen" class="risk-rpt-history-filter-bar">
                        <label class="risk-rpt-filter-inline">
                          报告类型
                          <select v-model="shell.riskReportHistoryTypeFilter" class="risk-rpt-select">
                            <option value="">全部类型</option>
                            <option value="全厂区综合评估报告">全厂区综合评估报告</option>
                            <option value="设备专项评估报告">设备专项评估报告</option>
                            <option value="区域专项评估报告">区域专项评估报告</option>
                          </select>
                        </label>
                      </div>
                      <div class="risk-rpt-table-wrap">
                        <table class="priority-config-table playback-table risk-rpt-table">
                          <thead>
                            <tr>
                              <th>报告名称</th>
                              <th>报告类型</th>
                              <th>生成时间</th>
                              <th>生成方式</th>
                              <th>版本号</th>
                              <th>推送状态</th>
                              <th>操作</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="row in shell.riskReportHistoryPaged" :key="row.id">
                              <td class="risk-rpt-cell-name">{{ row.name }}</td>
                              <td>{{ row.type }}</td>
                              <td>{{ row.generatedAt }}</td>
                              <td>
                                <span
                                  class="risk-rpt-gen-tag"
                                  :class="row.method === 'scheduled' ? 'risk-rpt-gen-tag--sch' : 'risk-rpt-gen-tag--man'"
                                  >{{ row.method === "scheduled" ? "定时生成" : "手动生成" }}</span
                                >
                              </td>
                              <td>{{ row.version }}</td>
                              <td>
                                <span
                                  class="risk-rpt-push-tag"
                                  :class="
                                    row.pushStatus === 'full'
                                      ? 'risk-rpt-push-tag--ok'
                                      : row.pushStatus === 'partial'
                                        ? 'risk-rpt-push-tag--partial'
                                        : 'risk-rpt-push-tag--wait'
                                  "
                                  >{{
                                    row.pushStatus === "full"
                                      ? "已推送"
                                      : row.pushStatus === "partial"
                                        ? "部分推送"
                                        : "待推送"
                                  }}</span
                                >
                              </td>
                              <td class="risk-rpt-op-cell">
                                <button type="button" class="risk-rpt-op-link" @click="shell.openRiskReportHistoryView(row)">
                                  <span aria-hidden="true">👁</span>
                                  查看
                                </button>
                                <button type="button" class="risk-rpt-op-link" @click="shell.exportRiskReportHistoryRow(row)">
                                  <span aria-hidden="true">⭳</span>
                                  导出
                                </button>
                                <button type="button" class="risk-rpt-op-link" @click="shell.resendRiskReportHistoryRow(row)">
                                  <span aria-hidden="true">↻</span>
                                  重发
                                </button>
                              </td>
                            </tr>
                            <tr v-if="shell.riskReportHistoryPaged.length === 0">
                              <td colspan="7" class="empty-log-tip">暂无匹配报告</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div v-if="shell.riskReportHistoryFiltered.length > 0" class="risk-rpt-pagination risk-rpt-pagination--modal">
                        <span class="risk-rpt-page-info"
                          >第 {{ Math.min(shell.riskReportHistoryPage, shell.riskReportHistoryTotalPages) }} / {{ shell.riskReportHistoryTotalPages }} 页 · 每页
                          {{ RISK_REPORT_HISTORY_PAGE_SIZE }} 条 · 共 {{ shell.riskReportHistoryFiltered.length }} 条</span
                        >
                        <div class="risk-rpt-page-btns">
                          <button
                            type="button"
                            class="action-btn"
                            :disabled="shell.riskReportHistoryPage <= 1"
                            @click="shell.riskReportHistoryPage = Math.max(1, shell.riskReportHistoryPage - 1)"
                          >
                            上一页
                          </button>
                          <button
                            type="button"
                            class="action-btn"
                            :disabled="shell.riskReportHistoryPage >= shell.riskReportHistoryTotalPages"
                            @click="shell.riskReportHistoryPage = Math.min(shell.riskReportHistoryTotalPages, shell.riskReportHistoryPage + 1)"
                          >
                            下一页
                          </button>
                        </div>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot risk-rpt-history-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeRiskReportHistoryModal">关闭</button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.riskReportExportModalOpen"
                  class="adapter-modal-mask risk-rpt-export-mask"
                  @click.self="shell.closeRiskReportExportModal"
                >
                  <article class="adapter-modal risk-rpt-export-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>报告导出与推送配置</h4>
                        <p class="risk-rt-report-sub">可选导出格式与多渠道推送</p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeRiskReportExportModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-rpt-export-modal-body">
                      <div class="risk-rpt-export-grid">
                        <div class="risk-rpt-export-col">
                          <span class="risk-rpt-label">导出格式（可多选）</span>
                          <div class="risk-rpt-format-btns">
                            <button
                              type="button"
                              :class="['risk-rpt-format-btn', shell.riskReportFormats.word ? 'is-on' : '']"
                              @click="shell.toggleRiskReportFormat('word')"
                            >
                              📄 Word
                            </button>
                            <button
                              type="button"
                              :class="['risk-rpt-format-btn', shell.riskReportFormats.pdf ? 'is-on' : '']"
                              @click="shell.toggleRiskReportFormat('pdf')"
                            >
                              📕 PDF
                            </button>
                            <button
                              type="button"
                              :class="['risk-rpt-format-btn', shell.riskReportFormats.excel ? 'is-on' : '']"
                              @click="shell.toggleRiskReportFormat('excel')"
                            >
                              📊 Excel
                            </button>
                          </div>
                          <p class="risk-rpt-hint">系统默认生成 PDF；可按需叠加 Word / Excel 便于汇报与二次加工</p>
                        </div>
                        <div class="risk-rpt-export-col">
                          <span class="risk-rpt-label">推送渠道（可多选）</span>
                          <div class="risk-rpt-push-row">
                            <label class="risk-rpt-check"
                              ><input v-model="shell.riskReportPush.internal" type="checkbox" /> 系统内部消息</label
                            >
                            <label class="risk-rpt-check"
                              ><input v-model="shell.riskReportPush.wechat" type="checkbox" /> 企业微信</label
                            >
                            <label class="risk-rpt-check"
                              ><input v-model="shell.riskReportPush.email" type="checkbox" /> 工作邮件</label
                            >
                          </div>
                          <button type="button" class="risk-rpt-link-inline" @click="shell.configureRiskReportRecipients">
                            📍 配置接收人/群组
                          </button>
                        </div>
                      </div>
                      <div class="risk-rpt-push-summary risk-rpt-push-summary--modal">
                        <label class="risk-rpt-check"
                          ><input v-model="shell.riskReportPushSummary" type="checkbox" /> 推送时附带报告核心摘要（风险等级、主要风险源、关键建议）</label
                        >
                      </div>
                    </div>
                    <footer class="adapter-modal-foot risk-rpt-export-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeRiskReportExportModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.saveRiskReportExportPush">保存</button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.riskReportViewOpen && shell.riskReportViewRow"
                  class="adapter-modal-mask"
                  @click.self="shell.closeRiskReportHistoryView"
                >
                  <article class="adapter-modal risk-rpt-view-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>报告预览</h4>
                        <p class="risk-rt-report-sub">{{ shell.riskReportViewRow.name }}</p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeRiskReportHistoryView">×</button>
                    </header>
                    <div class="adapter-modal-body risk-rpt-view-body">
                      <p><strong>类型：</strong>{{ shell.riskReportViewRow.type }}</p>
                      <p><strong>生成时间：</strong>{{ shell.riskReportViewRow.generatedAt }}</p>
                      <p><strong>版本：</strong>{{ shell.riskReportViewRow.version }}</p>
                      <p class="risk-rpt-view-lead">
                        本报告包含评估基础信息、数据来源、计算过程、主要风险源、风险趋势分析及针对性管控建议；以下为报告摘要。
                      </p>
                      <ul class="risk-rpt-view-list">
                        <li>核心风险等级分布与同比/环比趋势摘要</li>
                        <li>主要风险源清单及关联监测数据口径</li>
                        <li>建议整改项与责任分工（示例条目）</li>
                      </ul>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeRiskReportHistoryView">关闭</button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'risk-alert-threshold'">
                <article class="panel adapter-page-head alert-rule-page-head">
                  <div>
                    <h3>预警阈值与规则配置</h3>
                    <p>预警管理 &gt; 规则配置 &gt; 阈值与规则设置</p>
                  </div>
                  <div class="adapter-actions">
                    <button type="button" class="action-btn" @click="shell.importRiskAlertRules">
                      <span class="alert-rule-btn-ic" aria-hidden="true">⭳</span>
                      导入规则
                    </button>
                    <button type="button" class="action-btn primary" @click="shell.saveRiskAlertThresholdPage">
                      <span class="alert-rule-btn-ic" aria-hidden="true">💾</span>
                      保存配置
                    </button>
                  </div>
                </article>

                <article class="panel alert-rule-filter-panel">
                  <div class="alert-rule-filter-grid">
                    <label class="alert-rule-filter-field">
                      <span class="alert-rule-filter-lab">监测指标</span>
                      <select v-model="shell.riskAlertFilters.indicator" class="alert-rule-select">
                        <option v-for="o in riskAlertIndicatorOptions" :key="o" :value="o === '全部指标' ? '' : o">{{ o }}</option>
                      </select>
                    </label>
                    <label class="alert-rule-filter-field">
                      <span class="alert-rule-filter-lab">设备类型</span>
                      <select v-model="shell.riskAlertFilters.deviceType" class="alert-rule-select">
                        <option v-for="o in riskAlertDeviceOptions" :key="o" :value="o === '全部设备' ? '' : o">{{ o }}</option>
                      </select>
                    </label>
                    <label class="alert-rule-filter-field">
                      <span class="alert-rule-filter-lab">生产场景</span>
                      <select v-model="shell.riskAlertFilters.scenario" class="alert-rule-select">
                        <option v-for="o in riskAlertScenarioOptions" :key="o" :value="o === '全部场景' ? '' : o">{{ o }}</option>
                      </select>
                    </label>
                    <label class="alert-rule-filter-field">
                      <span class="alert-rule-filter-lab">风险等级</span>
                      <select v-model="shell.riskAlertFilters.riskLevel" class="alert-rule-select">
                        <option v-for="o in riskAlertLevelOptions" :key="o" :value="o === '全部等级' ? '' : o">{{ o }}</option>
                      </select>
                    </label>
                  </div>
                  <div class="alert-rule-filter-actions">
                    <button type="button" class="alert-rule-reset-btn" @click="shell.resetRiskAlertFilters">重置筛选</button>
                    <button type="button" class="action-btn primary" @click="shell.queryRiskAlertFilters">查询更新</button>
                  </div>
                </article>

                <div class="alert-rule-tab-bar" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    :class="['alert-rule-tab', shell.riskAlertThresholdTab === 'threshold' ? 'is-active' : '']"
                    @click="shell.riskAlertThresholdTab = 'threshold'"
                  >
                    阈值配置
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :class="['alert-rule-tab', shell.riskAlertThresholdTab === 'effective' ? 'is-active' : '']"
                    @click="shell.riskAlertThresholdTab = 'effective'"
                  >
                    规则生效配置
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :class="['alert-rule-tab', shell.riskAlertThresholdTab === 'copy' ? 'is-active' : '']"
                    @click="shell.riskAlertThresholdTab = 'copy'"
                  >
                    规则复制导入
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :class="['alert-rule-tab', shell.riskAlertThresholdTab === 'sim' ? 'is-active' : '']"
                    @click="shell.riskAlertThresholdTab = 'sim'"
                  >
                    模拟测试
                  </button>
                </div>

                <article v-show="shell.riskAlertThresholdTab === 'threshold'" class="panel alert-rule-panel">
                  <h4 class="alert-rule-block-title">参数预警阈值配置</h4>
                  <div class="alert-rule-mode-row">
                    <label class="alert-rule-radio">
                      <input v-model="shell.riskAlertThresholdMode" type="radio" value="static" />
                      <span>静态阈值模式</span>
                    </label>
                    <label class="alert-rule-radio">
                      <input v-model="shell.riskAlertThresholdMode" type="radio" value="dynamic" />
                      <span>动态阈值模式</span>
                      <span class="alert-rule-mode-hint">（系统基于历史数据自动计算）</span>
                    </label>
                  </div>
                  <div class="alert-rule-param-grid">
                    <label class="alert-rule-field">
                      <span class="alert-rule-field-lab">指标名称</span>
                      <input
                        v-model="shell.riskAlertIndicatorName"
                        type="text"
                        class="alert-rule-input"
                        :disabled="shell.riskAlertThresholdMode === 'dynamic'"
                      />
                    </label>
                    <label class="alert-rule-field">
                      <span class="alert-rule-field-lab">单位</span>
                      <input
                        v-model="shell.riskAlertIndicatorUnit"
                        type="text"
                        class="alert-rule-input"
                        :disabled="shell.riskAlertThresholdMode === 'dynamic'"
                      />
                    </label>
                    <label class="alert-rule-field alert-rule-field--wide">
                      <span class="alert-rule-field-lab">适用设备/区域</span>
                      <select v-model="shell.riskAlertApplicableArea" class="alert-rule-select full">
                        <option v-for="a in riskAlertApplicableAreaOptions" :key="a" :value="a">{{ a }}</option>
                      </select>
                    </label>
                  </div>
                  <div class="alert-rule-threshold-grid">
                    <label class="alert-rule-field">
                      <span class="alert-rule-field-lab">低风险阈值上限</span>
                      <input v-model.number="shell.riskAlertThrLow" type="number" min="0" class="alert-rule-input" />
                    </label>
                    <label class="alert-rule-field">
                      <span class="alert-rule-field-lab">中风险阈值上限</span>
                      <input v-model.number="shell.riskAlertThrMid" type="number" min="0" class="alert-rule-input" />
                    </label>
                    <label class="alert-rule-field">
                      <span class="alert-rule-field-lab">高风险阈值上限</span>
                      <input v-model.number="shell.riskAlertThrHigh" type="number" min="0" class="alert-rule-input" />
                    </label>
                    <label class="alert-rule-field">
                      <span class="alert-rule-field-lab">极高风险阈值上限</span>
                      <input v-model.number="shell.riskAlertThrCrit" type="number" min="0" class="alert-rule-input" />
                    </label>
                  </div>

                  <div class="alert-rule-chart-card">
                    <h4 class="alert-rule-chart-card-title">阈值与历史数据趋势对比</h4>
                    <div class="alert-rule-chart-wrap">
                      <div class="alert-rule-chart-plot">
                        <span class="alert-rule-y-label">浓度 (ppm)</span>
                        <div class="alert-rule-chart-main">
                        <svg
                          class="alert-rule-chart-svg"
                          :viewBox="'0 0 ' + shell.riskAlertChartLayout.W + ' ' + shell.riskAlertChartLayout.H"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <defs>
                            <linearGradient id="alertChartAreaGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stop-color="#1677ff" stop-opacity="0.18" />
                              <stop offset="55%" stop-color="#1677ff" stop-opacity="0.06" />
                              <stop offset="100%" stop-color="#1677ff" stop-opacity="0" />
                            </linearGradient>
                          </defs>
                          <rect
                            v-if="shell.riskAlertChartLayout.lineHighY > shell.riskAlertChartLayout.padT"
                            :x="shell.riskAlertChartLayout.padL"
                            :y="shell.riskAlertChartLayout.padT"
                            :width="shell.riskAlertChartLayout.axisRight - shell.riskAlertChartLayout.padL"
                            :height="shell.riskAlertChartLayout.lineHighY - shell.riskAlertChartLayout.padT"
                            fill="rgba(212, 107, 8, 0.06)"
                            rx="2"
                          />
                          <g v-for="(tick, ti) in shell.riskAlertChartLayout.yTicks" :key="'ytick-' + ti">
                            <line
                              v-if="tick > 0"
                              :x1="shell.riskAlertChartLayout.padL"
                              :y1="
                                shell.riskAlertChartLayout.padT +
                                shell.riskAlertChartLayout.plotH -
                                (tick / shell.riskAlertChartLayout.yMax) * shell.riskAlertChartLayout.plotH
                              "
                              :x2="shell.riskAlertChartLayout.axisRight"
                              :y2="
                                shell.riskAlertChartLayout.padT +
                                shell.riskAlertChartLayout.plotH -
                                (tick / shell.riskAlertChartLayout.yMax) * shell.riskAlertChartLayout.plotH
                              "
                              class="alert-rule-chart-grid-line"
                            />
                            <text
                              :x="shell.riskAlertChartLayout.padL - 10"
                              :y="
                                shell.riskAlertChartLayout.padT +
                                shell.riskAlertChartLayout.plotH -
                                (tick / shell.riskAlertChartLayout.yMax) * shell.riskAlertChartLayout.plotH +
                                4
                              "
                              class="alert-rule-chart-tick-svg"
                              text-anchor="end"
                            >
                              {{ tick }}
                            </text>
                          </g>
                          <line
                            :x1="shell.riskAlertChartLayout.padL"
                            :y1="shell.riskAlertChartLayout.padT + shell.riskAlertChartLayout.plotH"
                            :x2="shell.riskAlertChartLayout.axisRight"
                            :y2="shell.riskAlertChartLayout.padT + shell.riskAlertChartLayout.plotH"
                            class="alert-rule-chart-axis-x"
                          />
                          <line
                            :x1="shell.riskAlertChartLayout.padL"
                            :y1="shell.riskAlertChartLayout.padT"
                            :x2="shell.riskAlertChartLayout.padL"
                            :y2="shell.riskAlertChartLayout.padT + shell.riskAlertChartLayout.plotH"
                            class="alert-rule-chart-axis-y"
                          />
                          <path
                            v-if="shell.riskAlertChartLayout.areaPath"
                            :d="shell.riskAlertChartLayout.areaPath"
                            fill="url(#alertChartAreaGrad)"
                            class="alert-rule-chart-area"
                          />
                          <line
                            :x1="shell.riskAlertChartLayout.padL"
                            :x2="shell.riskAlertChartLayout.axisRight"
                            :y1="shell.riskAlertChartLayout.lineMidY"
                            :y2="shell.riskAlertChartLayout.lineMidY"
                            class="alert-rule-chart-thresh alert-rule-chart-thresh--mid"
                          />
                          <line
                            :x1="shell.riskAlertChartLayout.padL"
                            :x2="shell.riskAlertChartLayout.axisRight"
                            :y1="shell.riskAlertChartLayout.lineHighY"
                            :y2="shell.riskAlertChartLayout.lineHighY"
                            class="alert-rule-chart-thresh alert-rule-chart-thresh--high"
                          />
                          <path
                            v-if="shell.riskAlertChartLayout.smoothPath"
                            :d="shell.riskAlertChartLayout.smoothPath"
                            fill="none"
                            class="alert-rule-chart-line"
                          />
                          <circle
                            v-for="(d, di) in shell.riskAlertChartLayout.dots"
                            :key="'dot-' + di"
                            :cx="d.cx"
                            :cy="d.cy"
                            r="4.5"
                            class="alert-rule-chart-dot"
                          />
                          <text
                            v-for="(lb, xi) in RISK_ALERT_CHART_X_LABELS"
                            :key="'xlab-' + xi"
                            :x="shell.riskAlertChartLayout.dots[xi].cx"
                            :y="shell.riskAlertChartLayout.xAxisTickY"
                            class="alert-rule-chart-x-svg"
                            text-anchor="middle"
                          >
                            {{ lb }}
                          </text>
                        </svg>
                        </div>
                      </div>
                      <div class="alert-rule-chart-legend">
                        <span><i class="alert-rule-leg-line alert-rule-leg-line--hist" />历史数据趋势</span>
                        <span><i class="alert-rule-leg-dash alert-rule-leg-dash--mid" />中风险阈值</span>
                        <span><i class="alert-rule-leg-dash alert-rule-leg-dash--high" />高风险阈值</span>
                      </div>
                    </div>
                  </div>
                </article>

                <article v-show="shell.riskAlertThresholdTab === 'effective'" class="panel alert-rule-panel alert-rule-effective-article">
                  <h4 class="alert-rule-block-title">规则生效配置</h4>
                  <div class="alert-rule-effective-top">
                    <div class="alert-rule-effective-col">
                      <div class="alert-rule-effective-label">生效时间段</div>
                      <div class="alert-rule-time-row">
                        <input
                          v-model="shell.riskRuleEffectiveTimeStart"
                          type="time"
                          class="alert-rule-input-time"
                          :disabled="shell.riskRuleEffectiveAllDay"
                          step="60"
                        />
                        <span class="alert-rule-time-sep">—</span>
                        <input
                          v-model="shell.riskRuleEffectiveTimeEnd"
                          type="time"
                          class="alert-rule-input-time"
                          :disabled="shell.riskRuleEffectiveAllDay"
                          step="60"
                        />
                      </div>
                      <label class="alert-rule-effective-all-day">
                        <input v-model="shell.riskRuleEffectiveAllDay" type="checkbox" />
                        <span>全天生效</span>
                      </label>
                    </div>
                    <div class="alert-rule-effective-col">
                      <div class="alert-rule-effective-label">重复周期</div>
                      <div class="alert-rule-weekday-row">
                        <label v-for="(d, wi) in shell.riskRuleWeekdays" :key="'wd-' + wi" class="alert-rule-weekday-item">
                          <input v-model="d.on" type="checkbox" />
                          <span>{{ d.label }}</span>
                        </label>
                      </div>
                    </div>
                  </div>
                  <div class="alert-rule-effective-bottom">
                    <div class="alert-rule-effective-label">重复预警设置</div>
                    <div class="alert-rule-repeat-block">
                      <label class="alert-rule-repeat-enable">
                        <input v-model="shell.riskRuleRepeatAlertEnabled" type="checkbox" />
                        <span>启用重复预警</span>
                      </label>
                      <div class="alert-rule-repeat-fields">
                        <label class="alert-rule-repeat-field">
                          <span>重复间隔:</span>
                          <input
                            v-model.number="shell.riskRuleRepeatIntervalMin"
                            type="number"
                            min="1"
                            class="alert-rule-input alert-rule-input--narrow"
                            :disabled="!shell.riskRuleRepeatAlertEnabled"
                          />
                          <span class="alert-rule-repeat-unit">分钟</span>
                        </label>
                        <label class="alert-rule-repeat-field">
                          <span>最大重复次数:</span>
                          <input
                            v-model.number="shell.riskRuleRepeatMaxTimes"
                            type="number"
                            min="1"
                            class="alert-rule-input alert-rule-input--narrow"
                            :disabled="!shell.riskRuleRepeatAlertEnabled"
                          />
                          <span class="alert-rule-repeat-unit">次</span>
                        </label>
                      </div>
                    </div>
                  </div>
                  <div class="alert-rule-effective-actions">
                    <button type="button" class="action-btn primary" @click="shell.saveRiskRuleEffectiveConfig">保存生效配置</button>
                  </div>
                </article>

                <article v-show="shell.riskAlertThresholdTab === 'copy'" class="panel alert-rule-panel alert-rule-copy-panel">
                  <div class="alert-rule-op-head">
                    <h4 class="alert-rule-op-title">规则操作</h4>
                    <div class="alert-rule-op-toolbar">
                      <button type="button" class="action-btn alert-rule-toolbar-btn" @click="shell.bulkCopyRiskRulesFromToolbar">
                        <svg class="alert-rule-toolbar-svg" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="currentColor"
                            d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"
                          />
                        </svg>
                        复制规则
                      </button>
                      <button type="button" class="action-btn alert-rule-toolbar-btn" @click="shell.bulkSimRiskRulesFromToolbar">
                        <svg class="alert-rule-toolbar-svg" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="currentColor"
                            d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l7 4.5-7 4.5z"
                          />
                        </svg>
                        模拟测试
                      </button>
                      <button
                        type="button"
                        class="action-btn alert-rule-toolbar-btn alert-rule-toolbar-enable"
                        @click="shell.bulkEnableRiskRulesFromToolbar"
                      >
                        <svg class="alert-rule-toolbar-svg" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="currentColor"
                            d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
                          />
                        </svg>
                        启用规则
                      </button>
                    </div>
                  </div>
                  <div class="alert-rule-op-table-wrap">
                    <table class="adapter-table alert-rule-op-table">
                      <thead>
                        <tr>
                          <th>规则名称</th>
                          <th>监测指标</th>
                          <th>阈值模式</th>
                          <th>生效状态</th>
                          <th>最后测试时间</th>
                          <th>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in shell.riskRuleOperationRows" :key="row.id">
                          <td>{{ row.name }}</td>
                          <td>{{ row.indicator }}</td>
                          <td>{{ shell.riskRuleThresholdModeLabel(row.thresholdMode) }}</td>
                          <td>
                            <span
                              :class="[
                                'alert-rule-status-tag',
                                row.enabled ? 'alert-rule-status-tag--on' : 'alert-rule-status-tag--off',
                              ]"
                            >
                              {{ row.enabled ? "已启用" : "未启用" }}
                            </span>
                          </td>
                          <td>{{ row.lastTestAt }}</td>
                          <td class="op-links alert-rule-op-links">
                            <button type="button" class="op-btn edit" @click="shell.editRiskRuleOperationRow(row)">编辑</button>
                            <button type="button" class="op-btn copy" @click="shell.copyRiskRuleOperationRow(row)">复制</button>
                            <button type="button" class="op-btn delete" @click="shell.deleteRiskRuleOperationRow(row)">
                              删除
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p class="alert-rule-copy-footnote">
                    批量导入规则包请使用页头「导入规则」，与本页复制、启用操作互为补充。
                    <button type="button" class="alert-rule-copy-import-link" @click="shell.importRiskAlertRules">选择规则包</button>
                  </p>
                </article>

                <article v-show="shell.riskAlertThresholdTab === 'sim'" class="panel alert-rule-placeholder-panel">
                  <h4 class="alert-rule-block-title">模拟测试</h4>
                  <p class="alert-rule-placeholder-text">
                    基于当前阈值与历史样本回放告警触发路径，评估误报率与风暴风险。
                  </p>
                  <button type="button" class="action-btn primary" @click="shell.showMessage('已启动一轮模拟回放')">
                    运行模拟
                  </button>
                </article>
              </template>

              <template v-else-if="route.name === 'risk-alert-template'">
                <article class="panel adapter-page-head risk-nt-page-head">
                  <div>
                    <h3>预警通知模板管理</h3>
                    <p>风险预警与实时监控 &gt; 预警通知模板管理</p>
                  </div>
                  <div class="adapter-actions">
                    <button type="button" class="action-btn primary" @click="shell.openRiskNotifyModalAdd">+ 添加模板</button>
                  </div>
                </article>

                <article class="panel risk-nt-card risk-nt-card--list-block">
                  <div class="risk-nt-filter-block">
                    <div class="risk-nt-filter-row">
                      <div class="risk-nt-filter-grid">
                        <label class="risk-nt-filter-field">
                          <span class="risk-nt-filter-lab">模板名称</span>
                          <input
                            v-model="shell.riskNotifyListFilters.keyword"
                            type="text"
                            class="alert-rule-input risk-nt-input-full"
                            placeholder="关键词筛选"
                          />
                        </label>
                        <label class="risk-nt-filter-field">
                          <span class="risk-nt-filter-lab">适用预警等级</span>
                          <select v-model="shell.riskNotifyListFilters.levelKey" class="alert-rule-select risk-nt-input-full">
                            <option v-for="o in riskNotifyLevelFilterOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                          </select>
                        </label>
                        <label class="risk-nt-filter-field">
                          <span class="risk-nt-filter-lab">适用场景</span>
                          <select v-model="shell.riskNotifyListFilters.scenario" class="alert-rule-select risk-nt-input-full">
                            <option value="">全部场景</option>
                            <option v-for="s in riskNotifyScenarioOptions" :key="s" :value="s">{{ s }}</option>
                          </select>
                        </label>
                        <label class="risk-nt-filter-field">
                          <span class="risk-nt-filter-lab">状态</span>
                          <select v-model="shell.riskNotifyListFilters.status" class="alert-rule-select risk-nt-input-full">
                            <option v-for="o in riskNotifyStatusFilterOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                          </select>
                        </label>
                      </div>
                      <div class="risk-nt-filter-actions">
                        <button type="button" class="alert-rule-reset-btn" @click="shell.resetRiskNotifyListFilters">重置</button>
                        <button type="button" class="action-btn primary" @click="shell.queryRiskNotifyList">查询</button>
                      </div>
                    </div>
                  </div>
                  <h4 class="risk-nt-card-title risk-nt-list-section-title">已保存模板列表</h4>
                  <div class="risk-nt-table-wrap">
                    <table class="adapter-table risk-nt-table">
                      <thead>
                        <tr>
                          <th>模板名称</th>
                          <th>模板类型</th>
                          <th>适用预警等级</th>
                          <th>适用场景</th>
                          <th>创建时间</th>
                          <th>状态</th>
                          <th>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in shell.riskNotifyPagedRows" :key="row.id">
                          <td>{{ row.name }}</td>
                          <td>{{ row.types }}</td>
                          <td>
                            <span :class="['risk-nt-level-tag', 'risk-nt-level-tag--' + row.levelKey]">{{
                              shell.riskNotifyLevelLabel(row.levelKey)
                            }}</span>
                          </td>
                          <td>{{ row.scenario }}</td>
                          <td>{{ row.createdAt }}</td>
                          <td>
                            <span
                              :class="['risk-nt-status-tag', row.enabled ? 'risk-nt-status-tag--on' : 'risk-nt-status-tag--off']"
                            >
                              {{ row.enabled ? "已启用" : "未启用" }}
                            </span>
                          </td>
                          <td class="op-links risk-nt-op-links">
                            <button type="button" class="op-btn edit" @click="shell.openRiskNotifyModalEdit(row)">编辑</button>
                            <button type="button" class="op-btn copy" @click="shell.copyRiskNotifySavedRow(row)">复制</button>
                            <button type="button" class="op-btn delete" @click="shell.deleteRiskNotifySavedRow(row)">删除</button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div class="risk-nt-pagination adapter-pagination">
                    <span>
                      共 {{ shell.riskNotifyFilteredTotal }} 条，第
                      {{ Math.min(shell.riskNotifyPagination.page, shell.riskNotifyTotalPages) }}/{{ shell.riskNotifyTotalPages }} 页
                    </span>
                    <div class="page-actions">
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.riskNotifyPagination.page <= 1"
                        @click="shell.changeRiskNotifyPage(shell.riskNotifyPagination.page - 1)"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.riskNotifyPagination.page >= shell.riskNotifyTotalPages"
                        @click="shell.changeRiskNotifyPage(shell.riskNotifyPagination.page + 1)"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </article>

                <div
                  v-if="shell.riskNotifyModalOpen"
                  class="adapter-modal-mask risk-nt-modal-mask"
                  @click.self="shell.closeRiskNotifyModal"
                >
                  <article class="adapter-modal risk-nt-modal">
                    <header class="adapter-modal-head">
                      <h4>{{ shell.riskNotifyEditingId ? "编辑通知模板" : "添加通知模板" }}</h4>
                      <button type="button" class="modal-close-btn" aria-label="关闭" @click="shell.closeRiskNotifyModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-nt-modal-body">
                      <div class="risk-nt-modal-section">
                        <h5 class="risk-nt-modal-section-title">模板基础信息</h5>
                        <div class="risk-nt-basic-grid">
                          <label class="risk-nt-field">
                            <span class="risk-nt-field-lab">模板名称</span>
                            <input v-model="shell.riskNotifyTemplateForm.name" type="text" class="alert-rule-input risk-nt-input-full" />
                          </label>
                          <label class="risk-nt-field">
                            <span class="risk-nt-field-lab">适用预警等级</span>
                            <select v-model="shell.riskNotifyTemplateForm.level" class="alert-rule-select risk-nt-input-full">
                              <option v-for="o in riskNotifyLevelOptions" :key="o" :value="o">{{ o }}</option>
                            </select>
                          </label>
                          <label class="risk-nt-field">
                            <span class="risk-nt-field-lab">适用预警场景</span>
                            <select v-model="shell.riskNotifyTemplateForm.scenario" class="alert-rule-select risk-nt-input-full">
                              <option v-for="o in riskNotifyScenarioOptions" :key="o" :value="o">{{ o }}</option>
                            </select>
                          </label>
                        </div>
                      </div>
                      <div class="risk-nt-modal-section">
                        <div class="risk-nt-tab-bar" role="tablist">
                          <button
                            type="button"
                            role="tab"
                            :class="['risk-nt-tab', shell.riskNotifyTemplateTab === 'text' ? 'is-active' : '']"
                            @click="shell.riskNotifyTemplateTab = 'text'"
                          >
                            文本模板
                          </button>
                          <button
                            type="button"
                            role="tab"
                            :class="['risk-nt-tab', shell.riskNotifyTemplateTab === 'voice' ? 'is-active' : '']"
                            @click="shell.riskNotifyTemplateTab = 'voice'"
                          >
                            语音模板
                          </button>
                          <button
                            type="button"
                            role="tab"
                            :class="['risk-nt-tab', shell.riskNotifyTemplateTab === 'image' ? 'is-active' : '']"
                            @click="shell.riskNotifyTemplateTab = 'image'"
                          >
                            图片模板
                          </button>
                        </div>
                        <div class="risk-nt-dynamic-block">
                          <span class="risk-nt-dynamic-label">动态字段（点击插入）</span>
                          <div class="risk-nt-pills">
                            <button
                              v-for="tok in riskNotifyDynamicFields"
                              :key="tok"
                              type="button"
                              class="risk-nt-pill"
                              @click="shell.insertRiskNotifyField(tok)"
                            >
                              {{ tok }}
                            </button>
                          </div>
                        </div>
                        <div v-show="shell.riskNotifyTemplateTab === 'text'" class="risk-nt-editor-block">
                          <label class="risk-nt-field risk-nt-field--stack">
                            <span class="risk-nt-field-lab">文本内容编辑</span>
                            <textarea
                              v-model="shell.riskNotifyTemplateForm.textBody"
                              class="risk-nt-textarea risk-nt-textarea--modal"
                              rows="8"
                              spellcheck="false"
                            />
                          </label>
                        </div>
                        <div v-show="shell.riskNotifyTemplateTab === 'voice'" class="risk-nt-editor-block">
                          <label class="risk-nt-field risk-nt-field--stack">
                            <span class="risk-nt-field-lab">语音脚本编辑</span>
                            <textarea v-model="shell.riskNotifyTemplateForm.voiceScript" class="risk-nt-textarea risk-nt-textarea--modal" rows="6" />
                          </label>
                        </div>
                        <div v-show="shell.riskNotifyTemplateTab === 'image'" class="risk-nt-editor-block">
                          <label class="risk-nt-field risk-nt-field--stack">
                            <span class="risk-nt-field-lab">图片模板说明</span>
                            <textarea v-model="shell.riskNotifyTemplateForm.imageHint" class="risk-nt-textarea risk-nt-textarea--modal" rows="4" />
                          </label>
                        </div>
                        <p class="risk-nt-tip risk-nt-tip--modal">
                          <span class="risk-nt-tip-ic" aria-hidden="true">ⓘ</span>
                          提示：极高/高风险建议添加紧急标识和明确的处置时限，提升警示效果
                        </p>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot risk-nt-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeRiskNotifyModal">取消</button>
                      <button type="button" class="action-btn" @click="shell.previewRiskNotifyTemplateFromModal">
                        <span class="risk-nt-btn-ic" aria-hidden="true">👁</span>
                        测试预览
                      </button>
                      <button type="button" class="action-btn primary" @click="shell.saveRiskNotifyModal">
                        <span class="alert-rule-btn-ic" aria-hidden="true">💾</span>
                        保存模板
                      </button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.riskNotifyPreviewModalOpen"
                  class="adapter-modal-mask risk-nt-preview-mask"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="risk-nt-preview-title"
                  @click.self="shell.closeRiskNotifyPreviewModal"
                >
                  <article class="adapter-modal risk-nt-preview-modal">
                    <header class="adapter-modal-head">
                      <h4 id="risk-nt-preview-title">样例通知预览</h4>
                      <button type="button" class="modal-close-btn" aria-label="关闭" @click="shell.closeRiskNotifyPreviewModal">
                        ×
                      </button>
                    </header>
                    <div class="adapter-modal-body risk-nt-preview-inner">
                      <p class="risk-nt-preview-lead">
                        以下为动态字段替换后的预览效果；实际下发仍以真实告警为准。
                      </p>
                      <div class="risk-nt-preview-meta">
                        <span><strong>模板</strong>：{{ shell.riskNotifyPreviewSnapshot.name }}</span>
                        <span><strong>等级</strong>：{{ shell.riskNotifyPreviewSnapshot.level }}</span>
                        <span><strong>场景</strong>：{{ shell.riskNotifyPreviewSnapshot.scenario }}</span>
                      </div>
                      <section class="risk-nt-preview-section">
                        <h5 class="risk-nt-preview-block-title">文本通知</h5>
                        <div class="risk-nt-preview-sample">{{ shell.riskNotifyPreviewSnapshot.textRendered }}</div>
                      </section>
                      <section class="risk-nt-preview-section">
                        <h5 class="risk-nt-preview-block-title">语音脚本</h5>
                        <div class="risk-nt-preview-sample">{{ shell.riskNotifyPreviewSnapshot.voiceRendered }}</div>
                      </section>
                      <section class="risk-nt-preview-section">
                        <h5 class="risk-nt-preview-block-title">图片说明</h5>
                        <div class="risk-nt-preview-sample">{{ shell.riskNotifyPreviewSnapshot.imageRendered }}</div>
                      </section>
                    </div>
                    <footer class="adapter-modal-foot risk-nt-preview-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeRiskNotifyPreviewModal">知道了</button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'risk-alert-closed-loop'">
                <article class="panel adapter-page-head risk-cl-page-head">
                  <div>
                    <h3>预警信息闭环管理</h3>
                    <p>{{ RISK_MODULE }} &gt; {{ shell.riskActiveGroupLabel }} &gt; 预警信息闭环管理</p>
                  </div>
                </article>

                <section class="risk-cl-kpi-grid" aria-label="预警闭环概览">
                  <article
                    v-for="card in shell.riskClosedLoopSummaryCards"
                    :key="card.key"
                    class="risk-cl-kpi-card"
                  >
                    <div class="risk-cl-kpi-card-head">
                      <span class="risk-cl-kpi-title">{{ card.title }}</span>
                      <span class="risk-cl-kpi-tag" :class="`risk-cl-kpi-tag--${card.tagTone}`">{{ card.tag }}</span>
                    </div>
                    <p class="risk-cl-kpi-value" :class="`risk-cl-kpi-value--${card.valueTone}`">{{ card.value }}</p>
                    <div class="risk-cl-kpi-foot">
                      <span class="risk-cl-kpi-dot" :class="`risk-cl-kpi-dot--${card.footTone}`" aria-hidden="true" />
                      <span>{{ card.foot }}</span>
                    </div>
                  </article>
                </section>

                <article class="panel risk-cl-table-panel">
                  <div class="risk-cl-table-head">
                    <h4 class="risk-cl-table-title">预警信息列表（按时间倒序）</h4>
                    <div class="risk-cl-toolbar">
                      <label class="risk-cl-search">
                        <span class="risk-cl-search-ic" aria-hidden="true">🔍</span>
                        <input
                          v-model="shell.riskClosedLoopFilters.keyword"
                          type="search"
                          placeholder="搜索预警对象/编号"
                          class="risk-cl-search-input"
                          @keydown.enter.prevent="shell.queryRiskClosedLoopList"
                        />
                      </label>
                      <select v-model="shell.riskClosedLoopFilters.datePreset" class="risk-cl-select">
                        <option value="7d">近7天</option>
                        <option value="30d">近30天</option>
                        <option value="90d">近90天</option>
                      </select>
                      <button type="button" class="action-btn primary risk-cl-query-btn" @click="shell.queryRiskClosedLoopList">
                        查询
                      </button>
                      <button type="button" class="action-btn risk-cl-reset-btn" @click="shell.resetRiskClosedLoopFilters">
                        重置
                      </button>
                    </div>
                  </div>

                  <div class="risk-cl-table-scroll">
                    <table class="risk-cl-table">
                      <thead>
                        <tr>
                          <th>预警编号</th>
                          <th>预警对象</th>
                          <th>风险等级</th>
                          <th>预警时间</th>
                          <th>责任人</th>
                          <th>预警状态</th>
                          <th>剩余确认时间</th>
                          <th>闭环进度</th>
                          <th class="risk-cl-th-actions">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in shell.riskClosedLoopDisplayedRows" :key="row.id">
                          <td class="risk-cl-td-mono">{{ row.code }}</td>
                          <td>{{ row.target }}</td>
                          <td>
                            <span class="risk-cl-level-tag" :class="shell.riskClosedLoopLevelClass(row.levelKey)">
                              {{ row.levelLabel }}
                            </span>
                          </td>
                          <td class="risk-cl-td-muted">{{ row.time }}</td>
                          <td>{{ row.owner }}（{{ row.phoneMask }}）</td>
                          <td>
                            <span class="risk-cl-status-tag" :class="shell.riskClosedLoopStatusClass(row.statusKey)">
                              {{ row.statusLabel }}
                            </span>
                          </td>
                          <td :class="['risk-cl-remain', row.remainDanger ? 'is-danger' : '']">{{ row.remainLabel }}</td>
                          <td>
                            <div class="risk-cl-progress" role="img" :aria-label="'闭环进度' + row.code">
                              <template v-for="(st, idx) in row.steps" :key="idx">
                                <div class="risk-cl-progress-step">
                                  <span
                                    class="risk-cl-progress-dot"
                                    :class="{
                                      'is-done': st.done && !st.overdue,
                                      'is-pending': !st.done && !st.overdue,
                                      'is-overdue': st.overdue,
                                    }"
                                  />
                                  <span class="risk-cl-progress-label">{{ st.label }}</span>
                                </div>
                                <span
                                  v-if="idx < row.steps.length - 1"
                                  class="risk-cl-progress-bar"
                                  :class="{ 'is-active': row.steps[idx].done }"
                                  aria-hidden="true"
                                />
                              </template>
                            </div>
                          </td>
                          <td class="risk-cl-td-actions">
                            <button
                              v-if="row.primaryKind"
                              type="button"
                              class="risk-cl-action-primary"
                              :class="shell.riskClosedLoopPrimaryClass(row.primaryKind)"
                              @click="shell.handleRiskClosedLoopPrimary(row)"
                            >
                              {{ shell.riskClosedLoopPrimaryLabel(row.primaryKind) }}
                            </button>
                            <div class="risk-cl-action-links">
                              <button type="button" class="risk-cl-link-btn" @click="shell.handleRiskClosedLoopDetail(row)">
                                <span aria-hidden="true">👁</span> 详情
                              </button>
                              <button type="button" class="risk-cl-link-btn" @click="shell.handleRiskClosedLoopReport(row)">
                                <span aria-hidden="true">📄</span> 查看报告
                              </button>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div class="risk-nt-pagination adapter-pagination">
                    <span>
                      共 {{ shell.riskClosedLoopFilteredTotal }} 条，第
                      {{ Math.min(shell.riskClosedLoopPagination.page, shell.riskClosedLoopTotalPages) }}/{{ shell.riskClosedLoopTotalPages }} 页
                    </span>
                    <div class="page-actions">
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.riskClosedLoopPagination.page <= 1"
                        @click="shell.changeRiskClosedLoopPage(shell.riskClosedLoopPagination.page - 1)"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.riskClosedLoopPagination.page >= shell.riskClosedLoopTotalPages"
                        @click="shell.changeRiskClosedLoopPage(shell.riskClosedLoopPagination.page + 1)"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </article>

                <div
                  v-if="shell.riskClosedLoopDetailModalOpen && shell.riskClosedLoopModalRow"
                  class="adapter-modal-mask"
                  @click.self="shell.closeRiskClosedLoopDetailModal"
                >
                  <article class="adapter-modal risk-cl-detail-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>预警详情</h4>
                        <p class="risk-cl-modal-sub">{{ shell.riskClosedLoopModalRow.code }}</p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeRiskClosedLoopDetailModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body">
                      <dl class="risk-cl-detail-grid">
                        <dt>预警编号</dt>
                        <dd>{{ shell.riskClosedLoopModalRow.code }}</dd>
                        <dt>预警对象</dt>
                        <dd>{{ shell.riskClosedLoopModalRow.target }}</dd>
                        <dt>风险等级</dt>
                        <dd>{{ shell.riskClosedLoopModalRow.levelLabel }}</dd>
                        <dt>预警时间</dt>
                        <dd>{{ shell.riskClosedLoopModalRow.time }}</dd>
                        <dt>责任人</dt>
                        <dd>{{ shell.riskClosedLoopModalRow.owner }}（{{ shell.riskClosedLoopModalRow.phoneMask }}）</dd>
                        <dt>预警状态</dt>
                        <dd>{{ shell.riskClosedLoopModalRow.statusLabel }}</dd>
                        <dt>剩余确认时间</dt>
                        <dd>{{ shell.riskClosedLoopModalRow.remainLabel }}</dd>
                      </dl>
                      <p class="risk-cl-detail-steps-title">闭环进度节点</p>
                      <ol class="risk-cl-detail-steps">
                        <li
                          v-for="(st, idx) in shell.riskClosedLoopModalRow.steps"
                          :key="idx"
                          :class="{
                            'risk-cl-detail-step--done': st.done && !st.overdue,
                            'risk-cl-detail-step--pending': !st.done && !st.overdue,
                            'risk-cl-detail-step--overdue': st.overdue,
                          }"
                        >
                          {{ st.label }}
                        </li>
                      </ol>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeRiskClosedLoopDetailModal">
                        关闭
                      </button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.riskClosedLoopReportModalOpen && shell.riskClosedLoopModalRow"
                  class="adapter-modal-mask"
                  @click.self="shell.closeRiskClosedLoopReportModal"
                >
                  <article class="adapter-modal risk-cl-report-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>闭环处置报告</h4>
                        <p class="risk-cl-modal-sub">{{ shell.riskClosedLoopModalRow.code }}</p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeRiskClosedLoopReportModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body risk-cl-report-body">
                      <p class="risk-cl-report-meta">
                        <span>报告编号：{{ shell.riskClosedLoopModalRow.code }}-CL-RPT</span>
                        <span>关联预警时间：{{ shell.riskClosedLoopModalRow.time }}</span>
                      </p>
                      <h5 class="risk-cl-report-h">一、预警概要</h5>
                      <p>
                        监测对象「{{ shell.riskClosedLoopModalRow.target }}」于 {{ shell.riskClosedLoopModalRow.time }} 触发{{ shell.riskClosedLoopModalRow.levelLabel }}预警；责任人
                        {{ shell.riskClosedLoopModalRow.owner }}（{{ shell.riskClosedLoopModalRow.phoneMask }}）。
                      </p>
                      <h5 class="risk-cl-report-h">二、处置与闭环校验</h5>
                      <p>
                        平台已记录预警触发、确认接收、现场处置与归档等节点。当前流程状态为「{{ shell.riskClosedLoopModalRow.statusLabel }}」。
                        <template v-if="shell.riskClosedLoopModalRow.statusKey === 'done'">本预警已完成闭环，相关材料已归档备查。</template>
                        <template v-else>请按规定时限完成确认、处置与反馈，超时将升级上报。</template>
                      </p>
                      <h5 class="risk-cl-report-h">三、附件与签章</h5>
                      <p class="risk-cl-report-muted">
                        可关联现场照片、检修工单号与电子签章。
                      </p>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeRiskClosedLoopReportModal">
                        关闭
                      </button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'equipment-awareness-ledger'">
                <article class="panel adapter-page-head risk-cl-page-head eq-ledger-page-head">
                  <div>
                    <h3>设备健康台账管理</h3>
                    <p>
                      {{ EQUIPMENT_HEALTH_MODULE }} &gt; {{ shell.equipmentActiveGroupLabel }} &gt; 设备健康台账管理
                    </p>
                  </div>
                  <div class="adapter-actions eq-ledger-head-actions">
                    <button type="button" class="action-btn primary" @click="shell.handleEquipmentLedgerAdd">新增设备</button>
                    <button type="button" class="action-btn" @click="shell.handleEquipmentLedgerBatchImport">批量导入</button>
                    <button type="button" class="action-btn" @click="shell.handleEquipmentLedgerBatchExport">批量导出</button>
                  </div>
                </article>

                <section class="risk-cl-kpi-grid" aria-label="设备台账概览">
                  <article
                    v-for="card in shell.equipmentLedgerSummaryCards"
                    :key="card.key"
                    class="risk-cl-kpi-card"
                  >
                    <div class="risk-cl-kpi-card-head">
                      <span class="risk-cl-kpi-title">{{ card.title }}</span>
                      <span class="risk-cl-kpi-tag" :class="`risk-cl-kpi-tag--${card.tagTone}`">{{ card.tag }}</span>
                    </div>
                    <p class="risk-cl-kpi-value" :class="`risk-cl-kpi-value--${card.valueTone}`">{{ card.value }}</p>
                    <div class="risk-cl-kpi-foot">
                      <span class="risk-cl-kpi-dot" :class="`risk-cl-kpi-dot--${card.footTone}`" aria-hidden="true" />
                      <span>{{ card.foot }}</span>
                    </div>
                  </article>
                </section>

                <section class="eq-ledger-linkage-trigger-wrap" aria-label="多模块数据联动入口">
                  <article class="panel eq-ledger-linkage-trigger">
                    <div class="eq-ledger-linkage-trigger-text">
                      <h4 class="eq-ledger-link-h">多模块数据联动与实时同步</h4>
                      <p class="eq-ledger-linkage-trigger-lead">
                        查看生产监控、风险预警接入状态与<strong>健康趋势 / 性能衰减 / 风险分布</strong>图表（与当前列表筛选联动）。
                      </p>
                    </div>
                    <button type="button" class="action-btn primary eq-ledger-linkage-open-btn" @click="shell.openEquipmentLedgerLinkageModal">
                      查看数据联动详情
                    </button>
                  </article>
                </section>

                <div
                  v-if="shell.equipmentLedgerLinkageModalOpen"
                  class="adapter-modal-mask"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="eq-ledger-linkage-modal-title"
                  @click.self="shell.closeEquipmentLedgerLinkageModal"
                >
                  <article class="adapter-modal eq-ledger-linkage-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4 id="eq-ledger-linkage-modal-title">多模块数据联动与实时同步</h4>
                        <p class="risk-cl-modal-sub">与下方台账列表筛选条件一致</p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeEquipmentLedgerLinkageModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body eq-ledger-linkage-modal-body">
                      <section class="eq-ledger-viz-wrap eq-ledger-viz-wrap--in-modal" aria-label="设备健康态势与跨模块联动">
                        <article class="panel eq-ledger-link-banner">
                          <div class="eq-ledger-link-banner-main">
                            <h4 class="eq-ledger-link-h eq-ledger-link-h--in-banner">数据联动说明</h4>
                            <p class="eq-ledger-link-lead">
                              设备健康台账与「<strong>{{ MONITORING_MODULE }}</strong>」采集的<strong>运行参数</strong>、与「<strong>{{
                                RISK_MODULE
                              }}</strong>」判定的<strong>风险等级</strong>自动关联；健康评分、工况与风险标签按策略实时刷新，支持本页趋势与分布的可视化查询；结合<strong>全生命周期档案</strong>与分类标签，实现<strong>一台一档、全程可溯</strong>，便于统筹设备管控。
                            </p>
                          </div>
                          <ul class="eq-ledger-link-meta" role="list">
                            <li>
                              <span class="eq-ledger-link-k">生产监控</span>
                              <span class="eq-ledger-pill eq-ledger-pill--ok">已接入</span>
                              <span class="eq-ledger-link-d">振动·温度·负载等秒级上送</span>
                            </li>
                            <li>
                              <span class="eq-ledger-link-k">风险预警</span>
                              <span class="eq-ledger-pill eq-ledger-pill--ok">已接入</span>
                              <span class="eq-ledger-link-d">阈值/模型与台账健康度同步</span>
                            </li>
                            <li>
                              <span class="eq-ledger-link-k">同步策略</span>
                              <span class="eq-ledger-pill">约 30 秒 / 次</span>
                              <span class="eq-ledger-link-d"
                                >最近同步 {{ shell.formatEqLedgerTime(EQ_LEDGER_ANCHOR_MS) }}</span
                              >
                            </li>
                          </ul>
                        </article>

                        <div class="eq-ledger-charts-row">
                          <article class="panel eq-ledger-chart-card">
                            <div class="eq-ledger-chart-head">
                              <h4>设备健康综合趋势</h4>
                              <span class="eq-ledger-chart-hint">与当前列表筛选联动 · 近 10 个采样点</span>
                            </div>
                            <div class="eq-ledger-chart-canvas">
                              <svg
                                class="eq-ledger-chart-svg"
                                viewBox="0 0 100 48"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                              >
                                <line x1="0" y1="38" x2="100" y2="38" class="eq-ledger-chart-baseline" />
                                <polyline
                                  v-if="shell.equipmentLedgerHealthLinePoints"
                                  :points="shell.equipmentLedgerHealthLinePoints + ' 100,48 0,48'"
                                  class="eq-ledger-chart-area eq-ledger-chart-area--health"
                                />
                                <polyline
                                  v-if="shell.equipmentLedgerHealthLinePoints"
                                  :points="shell.equipmentLedgerHealthLinePoints"
                                  fill="none"
                                  class="eq-ledger-chart-line eq-ledger-chart-line--health"
                                />
                              </svg>
                            </div>
                            <p class="eq-ledger-chart-foot">
                              筛选范围内设备<strong>健康均分 {{ shell.equipmentLedgerVizPack.avg }}</strong>；曲线随筛选与工况推演更新。
                            </p>
                          </article>

                          <article class="panel eq-ledger-chart-card">
                            <div class="eq-ledger-chart-head">
                              <h4>性能衰减趋势</h4>
                              <span class="eq-ledger-chart-hint">综合效率指数 · 监控侧推算</span>
                            </div>
                            <div class="eq-ledger-chart-canvas">
                              <svg
                                class="eq-ledger-chart-svg"
                                viewBox="0 0 100 48"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                              >
                                <line x1="0" y1="38" x2="100" y2="38" class="eq-ledger-chart-baseline" />
                                <polyline
                                  v-if="shell.equipmentLedgerPerfLinePoints"
                                  :points="shell.equipmentLedgerPerfLinePoints + ' 100,48 0,48'"
                                  class="eq-ledger-chart-area eq-ledger-chart-area--perf"
                                />
                                <polyline
                                  v-if="shell.equipmentLedgerPerfLinePoints"
                                  :points="shell.equipmentLedgerPerfLinePoints"
                                  fill="none"
                                  class="eq-ledger-chart-line eq-ledger-chart-line--perf"
                                />
                              </svg>
                            </div>
                            <p class="eq-ledger-chart-foot">
                              指数下行提示关注润滑、磨损与能效；可与维保计划联动派单。
                            </p>
                          </article>

                          <article class="panel eq-ledger-chart-card eq-ledger-risk-card">
                            <div class="eq-ledger-chart-head">
                              <h4>联动风险分布</h4>
                              <span class="eq-ledger-chart-hint">按健康评分映射风险 · 与预警分级对齐</span>
                            </div>
                            <div v-if="shell.equipmentLedgerVizPack.total" class="eq-ledger-risk-bars">
                              <div v-for="seg in shell.equipmentLedgerRiskSegments" :key="seg.key" class="eq-ledger-risk-row">
                                <span class="eq-ledger-risk-label">{{ seg.label }}</span>
                                <div class="eq-ledger-risk-bar">
                                  <span
                                    class="eq-ledger-risk-bar__fill"
                                    :class="seg.barClass"
                                    :style="{ width: seg.pct + '%' }"
                                  />
                                </div>
                                <span class="eq-ledger-risk-num">{{ seg.count }} 台（{{ seg.pct }}%）</span>
                              </div>
                            </div>
                            <p v-else class="eq-ledger-chart-foot eq-ledger-chart-foot--muted">当前筛选下暂无设备，请调整查询条件。</p>
                          </article>
                        </div>
                      </section>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeEquipmentLedgerLinkageModal">关闭</button>
                    </footer>
                  </article>
                </div>

                <article class="panel risk-cl-table-panel">
                  <div class="risk-cl-table-head">
                    <h4 class="risk-cl-table-title">设备台账列表（最近检验倒序 · 工艺/联动/台账节点见详情）</h4>
                    <div class="risk-cl-toolbar">
                      <label class="risk-cl-search">
                        <span class="risk-cl-search-ic" aria-hidden="true">🔍</span>
                        <input
                          v-model="shell.equipmentLedgerFilters.keyword"
                          type="search"
                          placeholder="搜索编号、名称、区域、型号、厂家、参数等"
                          class="risk-cl-search-input"
                          @keydown.enter.prevent="shell.queryEquipmentLedgerList"
                        />
                      </label>
                      <select v-model="shell.equipmentLedgerFilters.datePreset" class="risk-cl-select">
                        <option value="7d">近7天</option>
                        <option value="30d">近30天</option>
                        <option value="90d">近90天</option>
                      </select>
                      <select v-model="shell.equipmentLedgerFilters.ledgerKind" class="risk-cl-select eq-ledger-filter-narrow">
                        <option value="">全部分类</option>
                        <option v-for="o in EQ_LEDGER_KIND_OPTIONS" :key="o.key" :value="o.key">{{ o.label }}</option>
                      </select>
                      <select v-model="shell.equipmentLedgerFilters.importance" class="risk-cl-select eq-ledger-filter-narrow">
                        <option value="">全部重要度</option>
                        <option v-for="o in EQ_LEDGER_IMPORTANCE_OPTIONS" :key="o.key" :value="o.key">{{ o.label }}</option>
                      </select>
                      <select v-model="shell.equipmentLedgerFilters.useState" class="risk-cl-select eq-ledger-filter-narrow">
                        <option value="">全部状态</option>
                        <option v-for="o in EQ_LEDGER_USE_STATE_OPTIONS" :key="o.key" :value="o.key">{{ o.label }}</option>
                      </select>
                      <button type="button" class="action-btn primary risk-cl-query-btn" @click="shell.queryEquipmentLedgerList">
                        查询
                      </button>
                      <button type="button" class="action-btn risk-cl-reset-btn" @click="shell.resetEquipmentLedgerFilters">
                        重置
                      </button>
                    </div>
                  </div>

                  <div class="risk-cl-table-scroll">
                    <table class="risk-cl-table eq-ledger-table">
                      <thead>
                        <tr>
                          <th>设备编号</th>
                          <th>设备名称</th>
                          <th>设备分类</th>
                          <th>重要程度</th>
                          <th>使用状态</th>
                          <th>安装区域</th>
                          <th>健康评分</th>
                          <th>运行状态</th>
                          <th>上次检验</th>
                          <th>维保余量</th>
                          <th>责任人</th>
                          <th class="risk-cl-th-actions">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in shell.equipmentLedgerDisplayedRows" :key="row.id">
                          <td class="risk-cl-td-mono">{{ row.code }}</td>
                          <td>{{ row.name }}</td>
                          <td>
                            <span class="eq-ledger-pill eq-ledger-pill--kind">{{ row.ledgerKindLabel }}</span>
                          </td>
                          <td>
                            <span class="eq-ledger-pill eq-ledger-pill--imp">{{ row.importanceLabel }}</span>
                          </td>
                          <td>
                            <span class="eq-ledger-pill eq-ledger-pill--use">{{ row.useStateLabel }}</span>
                          </td>
                          <td>{{ row.area }}</td>
                          <td>
                            <span class="risk-cl-level-tag" :class="shell.equipmentLedgerScoreClass(row.healthKey)">
                              {{ row.score }} · {{ row.healthLabel }}
                            </span>
                          </td>
                          <td>
                            <span class="risk-cl-status-tag" :class="shell.equipmentLedgerRunStatusClass(row.statusKey)">
                              {{ row.statusLabel }}
                            </span>
                          </td>
                          <td class="risk-cl-td-muted">{{ row.inspectTime }}</td>
                          <td :class="['risk-cl-remain', row.remainDanger ? 'is-danger' : '']">
                            {{ row.remainMaintainLabel }}
                          </td>
                          <td>{{ row.owner }}（{{ row.phoneMask }}）</td>
                          <td class="risk-cl-td-actions">
                            <button
                              v-if="row.primaryKind"
                              type="button"
                              class="risk-cl-action-primary"
                              :class="shell.equipmentLedgerPrimaryClass(row.primaryKind)"
                              @click="shell.handleEquipmentLedgerPrimary(row)"
                            >
                              {{ shell.equipmentLedgerPrimaryLabel(row.primaryKind) }}
                            </button>
                            <div class="risk-cl-action-links">
                              <button type="button" class="risk-cl-link-btn" @click="shell.handleEquipmentLedgerDetail(row)">
                                <span aria-hidden="true">👁</span> 详情
                              </button>
                              <button type="button" class="risk-cl-link-btn" @click="shell.openEquipmentLedgerEditModal(row)">
                                编辑
                              </button>
                              <button type="button" class="risk-cl-link-btn risk-cl-link-btn--danger" @click="shell.deleteEquipmentLedgerRow(row)">
                                删除
                              </button>
                              <button type="button" class="risk-cl-link-btn" @click="shell.handleEquipmentLedgerMaintainLog(row)">
                                <span aria-hidden="true">📋</span> 检修记录
                              </button>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div class="risk-nt-pagination adapter-pagination">
                    <span>
                      共 {{ shell.equipmentLedgerFilteredTotal }} 条，第
                      {{
                        Math.min(shell.equipmentLedgerPagination.page, shell.equipmentLedgerTotalPages)
                      }}/{{ shell.equipmentLedgerTotalPages }} 页
                    </span>
                    <div class="page-actions">
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.equipmentLedgerPagination.page <= 1"
                        @click="shell.changeEquipmentLedgerPage(shell.equipmentLedgerPagination.page - 1)"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.equipmentLedgerPagination.page >= shell.equipmentLedgerTotalPages"
                        @click="shell.changeEquipmentLedgerPage(shell.equipmentLedgerPagination.page + 1)"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </article>

                <div
                  v-if="shell.equipmentLedgerDetailModalOpen && shell.equipmentLedgerModalRow"
                  class="adapter-modal-mask"
                  @click.self="shell.closeEquipmentLedgerDetailModal"
                >
                  <article class="adapter-modal risk-cl-detail-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>设备台账详情</h4>
                        <p class="risk-cl-modal-sub">{{ shell.equipmentLedgerModalRow.code }}</p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeEquipmentLedgerDetailModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body">
                      <dl class="risk-cl-detail-grid">
                        <dt>设备编号</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.code }}</dd>
                        <dt>设备名称</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.name }}</dd>
                        <dt>设备分类</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.ledgerKindLabel }}</dd>
                        <dt>重要程度</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.importanceLabel }}</dd>
                        <dt>使用状态</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.useStateLabel }}</dd>
                        <dt>安装区域</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.area }}</dd>
                        <dt>工艺类型</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.type }}</dd>
                        <dt>型号规格</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.modelSpec || "—" }}</dd>
                        <dt>生产厂家</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.manufacturer || "—" }}</dd>
                        <dt>采购日期</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.purchaseDateLabel || "—" }}</dd>
                        <dt>投产日期</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.productionDateLabel || "—" }}</dd>
                        <dt>技术参数</dt>
                        <dd class="eq-ledger-dd-pre">{{ shell.equipmentLedgerModalRow.techParams || "—" }}</dd>
                        <dt>额定运行指标</dt>
                        <dd class="eq-ledger-dd-pre">{{ shell.equipmentLedgerModalRow.ratedMetrics || "—" }}</dd>
                        <dt>维保周期</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.maintainCycleLabel || "—" }}</dd>
                        <dt>健康评分</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.score }}（{{ shell.equipmentLedgerModalRow.healthLabel }}）</dd>
                        <dt>运行状态</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.statusLabel }}</dd>
                        <dt>工况联动</dt>
                        <dd class="eq-ledger-dd-compact">{{ shell.equipmentLedgerLinkParamHint(shell.equipmentLedgerModalRow) }}（生产监控侧参数摘要）</dd>
                        <dt>风险联动</dt>
                        <dd>
                          <span
                            class="risk-cl-level-tag"
                            :class="shell.equipmentLedgerLinkRiskLevelClass(shell.equipmentLedgerModalRow)"
                            >{{ shell.equipmentLedgerLinkRiskLabel(shell.equipmentLedgerModalRow) }}</span
                          >
                          （与{{ RISK_MODULE }}等级口径对齐）
                        </dd>
                        <dt>上次检验</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.inspectTime }}</dd>
                        <dt>计划维保</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.nextMaintainLabel }}</dd>
                        <dt>维保余量</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.remainMaintainLabel }}</dd>
                        <dt>责任人</dt>
                        <dd>{{ shell.equipmentLedgerModalRow.owner }}（{{ shell.equipmentLedgerModalRow.phoneMask }}）</dd>
                      </dl>
                      <p class="risk-cl-detail-steps-title">台账节点</p>
                      <ol class="risk-cl-detail-steps">
                        <li
                          v-for="(st, idx) in shell.equipmentLedgerModalRow.steps"
                          :key="idx"
                          :class="{
                            'risk-cl-detail-step--done': st.done && !st.overdue,
                            'risk-cl-detail-step--pending': !st.done && !st.overdue,
                            'risk-cl-detail-step--overdue': st.overdue,
                          }"
                        >
                          {{ st.label }}
                        </li>
                      </ol>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeEquipmentLedgerDetailModal">
                        关闭
                      </button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.equipmentLedgerAddModalOpen"
                  class="adapter-modal-mask"
                  role="dialog"
                  aria-modal="true"
                  @click.self="shell.closeEquipmentLedgerAddModal"
                >
                  <article class="adapter-modal eq-ledger-form-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>{{ shell.equipmentLedgerEditingId ? "编辑设备台账" : "新增设备台账" }}</h4>
                        <p class="risk-cl-modal-sub">
                          完整录入全生命周期基础信息，形成<strong>一台一档</strong>；数据保存在当前会话。
                        </p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeEquipmentLedgerAddModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body eq-ledger-form-body">
                      <section class="eq-ledger-form-section">
                        <h5 class="eq-ledger-form-section-title">分类与状态</h5>
                        <div class="eq-ledger-form-grid">
                          <label class="eq-ledger-field">
                            <span>设备分类</span>
                            <select v-model="shell.equipmentLedgerAddForm.ledgerKindKey">
                              <option v-for="o in EQ_LEDGER_KIND_OPTIONS" :key="o.key" :value="o.key">{{ o.label }}</option>
                            </select>
                          </label>
                          <label class="eq-ledger-field">
                            <span>重要程度</span>
                            <select v-model="shell.equipmentLedgerAddForm.importanceKey">
                              <option v-for="o in EQ_LEDGER_IMPORTANCE_OPTIONS" :key="o.key" :value="o.key">{{ o.label }}</option>
                            </select>
                          </label>
                          <label class="eq-ledger-field">
                            <span>使用状态</span>
                            <select v-model="shell.equipmentLedgerAddForm.useStateKey">
                              <option v-for="o in EQ_LEDGER_USE_STATE_OPTIONS" :key="o.key" :value="o.key">{{ o.label }}</option>
                            </select>
                          </label>
                        </div>
                      </section>
                      <section class="eq-ledger-form-section">
                        <h5 class="eq-ledger-form-section-title">标识与安装</h5>
                        <div class="eq-ledger-form-grid">
                          <label class="eq-ledger-field">
                            <span>设备编号 <em class="req">*</em></span>
                            <input
                              v-model="shell.equipmentLedgerAddForm.code"
                              type="text"
                              placeholder="如 SB2026-90001"
                              :disabled="Boolean(shell.equipmentLedgerEditingId)"
                            />
                          </label>
                          <label class="eq-ledger-field">
                            <span>设备名称 <em class="req">*</em></span>
                            <input v-model="shell.equipmentLedgerAddForm.name" type="text" placeholder="设备名称" />
                          </label>
                          <label class="eq-ledger-field">
                            <span>安装区域</span>
                            <select v-model="shell.equipmentLedgerAddForm.area">
                              <option v-for="a in equipmentLedgerAreaOptions" :key="a" :value="a">{{ a }}</option>
                            </select>
                          </label>
                          <label class="eq-ledger-field">
                            <span>工艺类型</span>
                            <select v-model="shell.equipmentLedgerAddForm.type">
                              <option v-for="t in equipmentLedgerTypeOptions" :key="t" :value="t">{{ t }}</option>
                            </select>
                          </label>
                        </div>
                      </section>
                      <section class="eq-ledger-form-section">
                        <h5 class="eq-ledger-form-section-title">资产与规格</h5>
                        <div class="eq-ledger-form-grid">
                          <label class="eq-ledger-field">
                            <span>型号规格</span>
                            <input v-model="shell.equipmentLedgerAddForm.modelSpec" type="text" placeholder="型号 / 规格" />
                          </label>
                          <label class="eq-ledger-field">
                            <span>生产厂家</span>
                            <input v-model="shell.equipmentLedgerAddForm.manufacturer" type="text" placeholder="厂家名称" />
                          </label>
                          <label class="eq-ledger-field">
                            <span>采购日期</span>
                            <input v-model="shell.equipmentLedgerAddForm.purchaseLocal" type="date" />
                          </label>
                          <label class="eq-ledger-field">
                            <span>投产日期</span>
                            <input v-model="shell.equipmentLedgerAddForm.productionLocal" type="date" />
                          </label>
                        </div>
                      </section>
                      <section class="eq-ledger-form-section">
                        <h5 class="eq-ledger-form-section-title">技术参数与维保</h5>
                        <div class="eq-ledger-form-grid">
                          <label class="eq-ledger-field eq-ledger-field--wide">
                            <span>技术参数</span>
                            <textarea v-model="shell.equipmentLedgerAddForm.techParams" rows="2" placeholder="主要技术参数、控制系统等"></textarea>
                          </label>
                          <label class="eq-ledger-field eq-ledger-field--wide">
                            <span>额定运行指标</span>
                            <textarea v-model="shell.equipmentLedgerAddForm.ratedMetrics" rows="2" placeholder="振动、噪声、防爆等级等"></textarea>
                          </label>
                          <label class="eq-ledger-field">
                            <span>维保周期（天）</span>
                            <input v-model.number="shell.equipmentLedgerAddForm.maintainCycleDays" type="number" min="1" max="3650" step="1" />
                          </label>
                          <label class="eq-ledger-field">
                            <span>健康评分</span>
                            <input v-model.number="shell.equipmentLedgerAddForm.score" type="number" min="0" max="100" step="1" />
                          </label>
                          <label class="eq-ledger-field eq-ledger-field--wide">
                            <span>上次检验时间</span>
                            <input v-model="shell.equipmentLedgerAddForm.inspectLocal" type="datetime-local" />
                          </label>
                        </div>
                      </section>
                      <section class="eq-ledger-form-section">
                        <h5 class="eq-ledger-form-section-title">责任人</h5>
                        <div class="eq-ledger-form-grid">
                          <label class="eq-ledger-field">
                            <span>责任人 <em class="req">*</em></span>
                            <input v-model="shell.equipmentLedgerAddForm.owner" type="text" placeholder="姓名" />
                          </label>
                          <label class="eq-ledger-field">
                            <span>联系电话（后四位）</span>
                            <input v-model="shell.equipmentLedgerAddForm.phoneSuffix" type="text" maxlength="4" placeholder="5620" />
                          </label>
                        </div>
                      </section>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeEquipmentLedgerAddModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.submitEquipmentLedgerForm">保存</button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.equipmentLedgerImportModalOpen"
                  class="adapter-modal-mask"
                  role="dialog"
                  aria-modal="true"
                  @click.self="shell.closeEquipmentLedgerImportModal"
                >
                  <article class="adapter-modal eq-ledger-import-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>批量导入</h4>
                        <p class="risk-cl-modal-sub">
                          支持 UTF-8 CSV；表头需含「设备编号」「设备名称」，建议与导出模板一致（含设备分类、重要程度、使用状态、工艺类型、型号规格、厂家、日期、技术参数等）。
                        </p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeEquipmentLedgerImportModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body">
                      <div class="eq-ledger-import-upload">
                        <input
                          id="eq-ledger-import-input"
                          type="file"
                          accept=".csv,text/csv"
                          class="eq-ledger-file-input"
                          @change="shell.onEquipmentLedgerImportFileChange"
                        />
                        <label for="eq-ledger-import-input" class="action-btn eq-ledger-file-label">选择 CSV 文件</label>
                        <span v-if="shell.equipmentLedgerImportFileName" class="eq-ledger-file-name">{{ shell.equipmentLedgerImportFileName }}</span>
                      </div>
                      <p v-if="shell.equipmentLedgerImportError" class="eq-ledger-import-error">{{ shell.equipmentLedgerImportError }}</p>
                      <div v-if="shell.equipmentLedgerImportPreview.length" class="eq-ledger-import-preview-wrap">
                        <p class="eq-ledger-import-preview-title">预览（{{ shell.equipmentLedgerImportPreview.filter((p) => !p.skip).length }} 条将导入）</p>
                        <div class="eq-ledger-import-table-scroll">
                          <table class="priority-config-table playback-table eq-ledger-import-table">
                            <thead>
                              <tr>
                                <th>设备编号</th>
                                <th>设备名称</th>
                                <th>分类</th>
                                <th>重要度</th>
                                <th>状态</th>
                                <th>区域</th>
                                <th>工艺类型</th>
                                <th>型号</th>
                                <th>厂家</th>
                                <th>评分</th>
                                <th>上次检验</th>
                                <th>责任人</th>
                                <th>导入</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-for="(pr, pi) in shell.equipmentLedgerImportPreview" :key="pi">
                                <td>{{ pr.code }}</td>
                                <td>{{ pr.name }}</td>
                                <td>{{ pr.ledgerKindLabel || "—" }}</td>
                                <td>{{ pr.importanceLabel || "—" }}</td>
                                <td>{{ pr.useStateLabel || "—" }}</td>
                                <td>{{ pr.area || "—" }}</td>
                                <td>{{ pr.type || "—" }}</td>
                                <td>{{ pr.modelSpec || "—" }}</td>
                                <td>{{ pr.manufacturer || "—" }}</td>
                                <td>{{ pr.score ?? "—" }}</td>
                                <td>{{ pr.inspectTime || "—" }}</td>
                                <td>{{ pr.owner || "—" }}</td>
                                <td>
                                  <span v-if="pr.skip" class="eq-ledger-import-skip">{{ pr.error }}</span>
                                  <span v-else class="eq-ledger-import-ok">将导入</span>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeEquipmentLedgerImportModal">取消</button>
                      <button
                        type="button"
                        class="action-btn primary"
                        :disabled="!shell.equipmentLedgerImportPreview.filter((p) => !p.skip).length"
                        @click="shell.confirmEquipmentLedgerImport"
                      >
                        确认导入
                      </button>
                    </footer>
                  </article>
                </div>

                <div
                  v-if="shell.equipmentLedgerExportModalOpen"
                  class="adapter-modal-mask"
                  role="dialog"
                  aria-modal="true"
                  @click.self="shell.closeEquipmentLedgerExportModal"
                >
                  <article class="adapter-modal eq-ledger-export-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4>批量导出</h4>
                        <p class="risk-cl-modal-sub">导出为 CSV，可用 Excel 打开</p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeEquipmentLedgerExportModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body">
                      <fieldset class="eq-ledger-export-scope">
                        <legend class="eq-ledger-export-legend">导出范围</legend>
                        <label class="eq-ledger-radio">
                          <input v-model="shell.equipmentLedgerExportScope" type="radio" value="filtered" />
                          当前查询结果（{{ shell.equipmentLedgerFilteredTotal }} 条）
                        </label>
                        <label class="eq-ledger-radio">
                          <input v-model="shell.equipmentLedgerExportScope" type="radio" value="all" />
                          全部台账（{{ shell.equipmentLedgerAllRows.length }} 条）
                        </label>
                      </fieldset>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeEquipmentLedgerExportModal">取消</button>
                      <button type="button" class="action-btn primary" @click="shell.confirmEquipmentLedgerExport">下载 CSV</button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'equipment-awareness-operation'">
                <article class="panel adapter-page-head eq-op-page-head">
                  <div>
                    <h3>设备运行工况分析</h3>
                    <p>
                      {{ EQUIPMENT_HEALTH_MODULE }} &gt; {{ shell.equipmentActiveGroupLabel }} &gt; 设备运行工况分析
                    </p>
                  </div>
                  <div class="eq-op-head-filters">
                    <select v-model="shell.equipmentOperationDeviceId" class="risk-cl-select eq-op-device-select">
                      <option v-for="d in equipmentOperationDevices" :key="d.id" :value="d.id">{{ d.label }}</option>
                    </select>
                    <select v-model="shell.equipmentOperationTimePreset" class="risk-cl-select">
                      <option v-for="o in EQUIPMENT_OPERATION_TIME_OPTIONS" :key="o.key" :value="o.key">{{ o.label }}</option>
                    </select>
                    <button type="button" class="action-btn eq-op-refresh-btn" @click="shell.refreshEquipmentOperationData">
                      <span class="eq-op-refresh-ic" aria-hidden="true">↻</span>
                      刷新数据
                    </button>
                  </div>
                </article>

                <section class="eq-op-overview" aria-label="设备状态概览">
                  <div class="eq-op-overview-head">
                    <p class="eq-op-stat-badges">
                      <span class="eq-op-stat-dot eq-op-stat-dot--bad">异常指标：{{ shell.equipmentOperationSnapshot.abnormalMetricCount }} 项</span>
                      <span class="eq-op-stat-dot eq-op-stat-dot--warn">预警指标：{{ shell.equipmentOperationSnapshot.warningMetricCount }} 项</span>
                    </p>
                  </div>
                  <div class="eq-op-kpi-grid">
                    <article
                      v-for="k in shell.equipmentOperationSnapshot.kpis"
                      :key="k.key"
                      class="eq-op-kpi-card"
                      :class="`eq-op-kpi-card--${k.tone}`"
                    >
                      <div class="eq-op-kpi-name">{{ k.name }}（{{ k.unit }}）</div>
                      <div class="eq-op-kpi-mid">
                        <span class="eq-op-kpi-value" :class="shell.equipmentOperationKpiValueClass(k.tone)">{{ k.value }}</span>
                        <span class="eq-op-kpi-range">标准 {{ k.range }}</span>
                      </div>
                      <div class="eq-op-kpi-foot">
                        <template v-if="k.normalText">{{ k.normalText }}</template>
                        <template v-else>偏移 {{ k.offsetPct >= 0 ? "+" : "" }}{{ k.offsetPct }}%</template>
                      </div>
                    </article>
                  </div>
                  <div class="eq-op-score-panel">
                    <p class="eq-op-score-title">设备性能模型综合评分</p>
                    <div class="eq-op-score-visual">
                      <div class="eq-op-score-rail-stack">
                        <p
                          class="eq-op-score-caption eq-op-score-caption--above"
                          :style="{ left: shell.equipmentOperationScoreMarkerPct(shell.equipmentOperationSnapshot.score) + '%' }"
                        >
                          当前 <strong>{{ shell.equipmentOperationSnapshot.score }}</strong> 分（{{ shell.equipmentOperationSnapshot.scoreLabel }}）
                        </p>
                        <div class="eq-op-score-rail" aria-hidden="true">
                          <div class="eq-op-score-rail-bg" />
                          <div
                            class="eq-op-score-rail-fill"
                            :class="shell.equipmentOperationScoreBarClass(shell.equipmentOperationSnapshot.scoreTone)"
                            :style="{ width: shell.equipmentOperationScoreMarkerPct(shell.equipmentOperationSnapshot.score) + '%' }"
                          />
                          <div
                            class="eq-op-score-pin"
                            :style="{ left: shell.equipmentOperationScoreMarkerPct(shell.equipmentOperationSnapshot.score) + '%' }"
                          />
                        </div>
                        <div class="eq-op-score-tick-row">
                          <span>0 <small>故障</small></span>
                          <span>50 <small>预警</small></span>
                          <span>80 <small>正常</small></span>
                          <span>100 <small>优秀</small></span>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <article class="panel eq-op-alert-panel">
                  <div class="panel-head">
                    <h4>设备健康异常预警</h4>
                    <span class="eq-op-alert-hint">已推送相关运维人员</span>
                  </div>
                  <div v-if="shell.equipmentOperationSnapshot.alerts.length" class="eq-op-alert-list">
                    <div
                      v-for="al in shell.equipmentOperationSnapshot.alerts"
                      :key="al.id"
                      class="eq-op-alert-row"
                      :class="al.level === 'critical' ? 'eq-op-alert-row--critical' : 'eq-op-alert-row--warn'"
                    >
                      <div class="eq-op-alert-ic" aria-hidden="true">{{ al.level === "critical" ? "!" : "⚠" }}</div>
                      <div class="eq-op-alert-main">
                        <div class="eq-op-alert-title">{{ al.title }}</div>
                        <p class="eq-op-alert-meta">
                          检测时间 {{ al.time }} · {{ al.detail }} · 已推送 {{ al.owner }}（{{ al.phone }}）
                        </p>
                      </div>
                      <button
                        type="button"
                        class="action-btn"
                        :class="al.action === 'handle' ? 'eq-op-alert-btn--handle' : 'eq-op-alert-btn--view'"
                        @click="shell.openEquipmentOperationAnalysisModal(al)"
                      >
                        {{ al.action === "handle" ? "处理" : "查看" }}
                      </button>
                    </div>
                  </div>
                  <p v-else class="eq-op-alert-empty">当前设备暂无未闭环预警。</p>
                </article>

                <div
                  v-if="shell.equipmentOperationAnalysisModalOpen"
                  class="adapter-modal-mask"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="eq-op-analysis-modal-title"
                  @click.self="shell.closeEquipmentOperationAnalysisModal"
                >
                  <article class="adapter-modal eq-op-analysis-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4 id="eq-op-analysis-modal-title">工况数据对比分析</h4>
                        <p class="risk-cl-modal-sub">
                          {{ equipmentOperationDevices.find((d) => d.id === shell.equipmentOperationDeviceId)?.label }}
                          <template v-if="shell.equipmentOperationAnalysisContext"> · {{ shell.equipmentOperationAnalysisContext.title }}</template>
                        </p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="shell.closeEquipmentOperationAnalysisModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body eq-op-analysis-body">
                      <div class="eq-op-chart-row">
                        <article class="eq-op-chart-card">
                          <div class="eq-op-chart-head">
                            <h5>温度 &amp; 压力趋势分析</h5>
                            <span class="eq-op-chart-hint">近 {{ shell.equipmentOperationTimePreset === "24h" ? "24 小时" : "7 天" }} · 双轴</span>
                          </div>
                          <div class="eq-op-chart-plot eq-op-chart-plot--dual-y">
                            <div class="eq-op-y-axis eq-op-y-axis--left" aria-hidden="true">
                              <span
                                v-for="(tk, ti) in shell.equipmentOperationChartPack.axisTicks.temp"
                                :key="'tpl' + ti"
                                class="eq-op-y-tick"
                                :style="{ top: (tk.y / 52) * 100 + '%' }"
                                >{{ tk.value.toFixed(0) }}</span
                              >
                            </div>
                            <div class="eq-op-chart-svg-inner">
                              <svg class="eq-op-chart-svg" viewBox="0 0 100 52" preserveAspectRatio="none">
                                <line
                                  v-for="(tk, gi) in shell.equipmentOperationChartPack.axisTicks.temp"
                                  :key="'tg' + gi"
                                  x1="0"
                                  :y1="tk.y"
                                  x2="100"
                                  :y2="tk.y"
                                  class="eq-op-chart-grid"
                                />
                                <line x1="0" y1="46" x2="100" y2="46" class="eq-op-chart-axis" />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.tempThresholdY"
                                  :points="shell.equipmentOperationChartPack.tempThresholdY"
                                  class="eq-op-line-threshold"
                                />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.pressPoints"
                                  :points="shell.equipmentOperationChartPack.pressPoints + ' 100,52 0,52'"
                                  class="eq-op-area eq-op-area--press"
                                />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.pressPoints"
                                  :points="shell.equipmentOperationChartPack.pressPoints"
                                  class="eq-op-line eq-op-line--press"
                                />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.tempPoints"
                                  :points="shell.equipmentOperationChartPack.tempPoints + ' 100,52 0,52'"
                                  class="eq-op-area eq-op-area--temp"
                                />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.tempPoints"
                                  :points="shell.equipmentOperationChartPack.tempPoints"
                                  class="eq-op-line eq-op-line--temp"
                                />
                              </svg>
                            </div>
                            <div class="eq-op-y-axis eq-op-y-axis--right" aria-hidden="true">
                              <span
                                v-for="(tk, pi) in shell.equipmentOperationChartPack.axisTicks.press"
                                :key="'tpr' + pi"
                                class="eq-op-y-tick"
                                :style="{ top: (tk.y / 52) * 100 + '%' }"
                                >{{ tk.value.toFixed(1) }}</span
                              >
                            </div>
                          </div>
                          <div class="eq-op-chart-legend">
                            <span><i class="eq-op-leg eq-op-leg--temp" />温度 ℃</span>
                            <span><i class="eq-op-leg eq-op-leg--press" />压力 MPa</span>
                            <span class="eq-op-chart-scale-hint"
                              >左轴 {{ shell.equipmentOperationChartPack.scales.temp.min.toFixed(0) }}–{{
                                shell.equipmentOperationChartPack.scales.temp.max.toFixed(0)
                              }}
                              · 右轴 {{ shell.equipmentOperationChartPack.scales.press.min.toFixed(1) }}–{{
                                shell.equipmentOperationChartPack.scales.press.max.toFixed(1)
                              }}</span
                            >
                          </div>
                          <div class="eq-op-chart-xlabels">
                            <span v-for="(lb, xi) in shell.equipmentOperationSnapshot.chartLabels" :key="xi">{{ lb }}</span>
                          </div>
                        </article>
                        <article class="eq-op-chart-card">
                          <div class="eq-op-chart-head">
                            <h5>振动 &amp; 转速趋势分析</h5>
                            <span class="eq-op-chart-hint">近 {{ shell.equipmentOperationTimePreset === "24h" ? "24 小时" : "7 天" }} · 双轴</span>
                          </div>
                          <div class="eq-op-chart-plot eq-op-chart-plot--dual-y">
                            <div class="eq-op-y-axis eq-op-y-axis--left" aria-hidden="true">
                              <span
                                v-for="(tk, vi) in shell.equipmentOperationChartPack.axisTicks.vib"
                                :key="'vpl' + vi"
                                class="eq-op-y-tick"
                                :style="{ top: (tk.y / 52) * 100 + '%' }"
                                >{{ tk.value.toFixed(1) }}</span
                              >
                            </div>
                            <div class="eq-op-chart-svg-inner">
                              <svg class="eq-op-chart-svg" viewBox="0 0 100 52" preserveAspectRatio="none">
                                <line
                                  v-for="(tk, wi) in shell.equipmentOperationChartPack.axisTicks.vib"
                                  :key="'vg' + wi"
                                  x1="0"
                                  :y1="tk.y"
                                  x2="100"
                                  :y2="tk.y"
                                  class="eq-op-chart-grid"
                                />
                                <line x1="0" y1="46" x2="100" y2="46" class="eq-op-chart-axis" />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.vibPoints"
                                  :points="shell.equipmentOperationChartPack.vibPoints + ' 100,52 0,52'"
                                  class="eq-op-area eq-op-area--vib"
                                />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.vibPoints"
                                  :points="shell.equipmentOperationChartPack.vibPoints"
                                  class="eq-op-line eq-op-line--vib"
                                />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.rpmPoints"
                                  :points="shell.equipmentOperationChartPack.rpmPoints + ' 100,52 0,52'"
                                  class="eq-op-area eq-op-area--rpm"
                                />
                                <polyline
                                  v-if="shell.equipmentOperationChartPack.rpmPoints"
                                  :points="shell.equipmentOperationChartPack.rpmPoints"
                                  class="eq-op-line eq-op-line--rpm"
                                />
                              </svg>
                            </div>
                            <div class="eq-op-y-axis eq-op-y-axis--right" aria-hidden="true">
                              <span
                                v-for="(tk, ri) in shell.equipmentOperationChartPack.axisTicks.rpm"
                                :key="'vpr' + ri"
                                class="eq-op-y-tick"
                                :style="{ top: (tk.y / 52) * 100 + '%' }"
                                >{{ tk.value.toFixed(0) }}</span
                              >
                            </div>
                          </div>
                          <div class="eq-op-chart-legend">
                            <span><i class="eq-op-leg eq-op-leg--vib" />振动 mm/s</span>
                            <span><i class="eq-op-leg eq-op-leg--rpm" />转速 r/min</span>
                            <span class="eq-op-chart-scale-hint"
                              >左轴 {{ shell.equipmentOperationChartPack.scales.vib.min.toFixed(1) }}–{{
                                shell.equipmentOperationChartPack.scales.vib.max.toFixed(1)
                              }}
                              · 右轴 {{ shell.equipmentOperationChartPack.scales.rpm.min.toFixed(0) }}–{{
                                shell.equipmentOperationChartPack.scales.rpm.max.toFixed(0)
                              }}</span
                            >
                          </div>
                          <div class="eq-op-chart-xlabels">
                            <span v-for="(lb, xi) in shell.equipmentOperationSnapshot.chartLabels" :key="'b' + xi">{{ lb }}</span>
                          </div>
                        </article>
                      </div>

                      <div class="eq-op-table-toolbar">
                        <span class="eq-op-table-toolbar-label">对比视角</span>
                        <div class="eq-op-toggle-group" role="group">
                          <button
                            type="button"
                            class="eq-op-toggle"
                            :class="{ 'is-active': shell.equipmentOperationCompareMode === 'current' }"
                            @click="shell.equipmentOperationCompareMode = 'current'"
                          >
                            当前生产负荷
                          </button>
                          <button
                            type="button"
                            class="eq-op-toggle"
                            :class="{ 'is-active': shell.equipmentOperationCompareMode === 'history' }"
                            @click="shell.equipmentOperationCompareMode = 'history'"
                          >
                            历史平均负荷
                          </button>
                          <button
                            type="button"
                            class="eq-op-toggle"
                            :class="{ 'is-active': shell.equipmentOperationCompareMode === 'standard' }"
                            @click="shell.equipmentOperationCompareMode = 'standard'"
                          >
                            标准运行参数
                          </button>
                        </div>
                      </div>

                      <div class="eq-op-table-scroll">
                        <table class="priority-config-table eq-op-cmp-table">
                          <thead>
                            <tr>
                              <th>时段</th>
                              <th>温度（℃）</th>
                              <th>压力（MPa）</th>
                              <th>转速（r/min）</th>
                              <th>振动（mm/s）</th>
                              <th>电流（A）</th>
                              <th>电压（V）</th>
                              <th>运行效率（%）</th>
                              <th>性能评分</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr
                              v-for="(row, ri) in shell.equipmentOperationComparisonView.rows"
                              :key="shell.equipmentOperationCompareMode + '-' + ri"
                            >
                              <td>{{ row.period }}</td>
                              <td>
                                {{ row.temp.v }}
                                <small class="eq-op-status" :class="`eq-op-status--${row.temp.s}`">{{
                                  shell.equipmentOperationCellStatusLabel(row.temp)
                                }}</small>
                              </td>
                              <td>
                                {{ row.press.v }}
                                <small class="eq-op-status" :class="`eq-op-status--${row.press.s}`">{{
                                  shell.equipmentOperationCellStatusLabel(row.press)
                                }}</small>
                              </td>
                              <td>
                                {{ row.rpm.v }}
                                <small class="eq-op-status" :class="`eq-op-status--${row.rpm.s}`">{{
                                  shell.equipmentOperationCellStatusLabel(row.rpm)
                                }}</small>
                              </td>
                              <td>
                                {{ row.vib.v }}
                                <small class="eq-op-status" :class="`eq-op-status--${row.vib.s}`">{{
                                  shell.equipmentOperationCellStatusLabel(row.vib)
                                }}</small>
                              </td>
                              <td>
                                {{ row.amp.v }}
                                <small class="eq-op-status" :class="`eq-op-status--${row.amp.s}`">{{
                                  shell.equipmentOperationCellStatusLabel(row.amp)
                                }}</small>
                              </td>
                              <td>
                                {{ row.volt.v }}
                                <small class="eq-op-status" :class="`eq-op-status--${row.volt.s}`">{{
                                  shell.equipmentOperationCellStatusLabel(row.volt)
                                }}</small>
                              </td>
                              <td>{{ row.efficiency }}</td>
                              <td :class="`eq-op-cell-score--${row.scoreTone}`">{{ row.score }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      <div class="eq-op-conclusion">
                        <span class="eq-op-conclusion-ic" aria-hidden="true">i</span>
                        <p>{{ shell.equipmentOperationComparisonView.conclusion }}</p>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn primary" @click="shell.closeEquipmentOperationAnalysisModal">关闭</button>
                    </footer>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'equipment-awareness-feature'">
                <article class="panel adapter-page-head eq-ft-page-head">
                  <div>
                    <h3>设备故障特征提取与智能分析</h3>
                    <p>{{ EQUIPMENT_HEALTH_MODULE }} &gt; {{ shell.equipmentActiveGroupLabel }} &gt; 设备故障特征提取</p>
                  </div>
                  <div class="eq-ft-head-actions">
                    <select v-model="shell.equipmentFaultFeatureDeviceId" class="risk-cl-select eq-ft-device-select">
                      <option v-for="d in equipmentOperationDevices" :key="d.id" :value="d.id">{{ d.label }}</option>
                    </select>
                    <select v-model="shell.equipmentFaultFeatureTimePreset" class="risk-cl-select">
                      <option v-for="o in equipmentFaultFeatureTimeOptions" :key="o.key" :value="o.key">{{ o.label }}</option>
                    </select>
                    <button type="button" class="action-btn eq-ft-analyze-btn" @click="shell.runEquipmentFaultFeatureAnalysis">
                      <span class="eq-ft-analyze-ic" aria-hidden="true">▦</span>
                      特征提取分析
                    </button>
                    <button type="button" class="action-btn primary" @click="shell.openFaultAnalysisShellModal">故障分析</button>
                  </div>
                </article>

                <section class="eq-ft-diagnosis" aria-label="实时故障诊断结果">
                  <div class="eq-ft-diagnosis-head">
                    <h4 class="eq-ft-section-title">实时故障诊断结果</h4>
                    <div class="eq-ft-severity-counts">
                      <span class="eq-ft-sev eq-ft-sev--severe">严重故障：{{ shell.equipmentFaultFeatureSnapshot.severeCount }}</span>
                      <span class="eq-ft-sev eq-ft-sev--major">较大故障：{{ shell.equipmentFaultFeatureSnapshot.majorCount }}</span>
                      <span class="eq-ft-sev eq-ft-sev--minor">轻微故障：{{ shell.equipmentFaultFeatureSnapshot.minorCount }}</span>
                    </div>
                  </div>

                  <div class="eq-ft-risk-panel">
                    <div class="eq-ft-risk-head">
                      <span class="eq-ft-risk-label">故障风险综合评分</span>
                      <span class="eq-ft-risk-value" :class="`eq-ft-risk-num--${shell.equipmentFaultFeatureSnapshot.riskTone}`">
                        {{ shell.equipmentFaultFeatureSnapshot.riskScore }}
                      </span>
                    </div>
                    <div class="eq-ft-risk-rail-wrap">
                      <div class="eq-ft-risk-bar-track">
                        <div class="eq-ft-risk-rail-bg" aria-hidden="true">
                          <span class="eq-ft-risk-zone eq-ft-risk-zone--z0" />
                          <span class="eq-ft-risk-zone eq-ft-risk-zone--z1" />
                          <span class="eq-ft-risk-zone eq-ft-risk-zone--z2" />
                          <span class="eq-ft-risk-zone eq-ft-risk-zone--z3" />
                        </div>
                        <div
                          class="eq-ft-risk-marker"
                          :style="{ left: Math.min(100, Math.max(0, shell.equipmentFaultFeatureSnapshot.riskScore)) + '%' }"
                        />
                      </div>
                      <div class="eq-ft-risk-tick-row">
                        <span>0 <small>无风险</small></span>
                        <span>25 <small>低风险</small></span>
                        <span>50 <small>中风险</small></span>
                        <span>75 <small>高风险</small></span>
                        <span>100 <small>极高</small></span>
                      </div>
                    </div>
                  </div>

                  <div class="eq-ft-fault-cards">
                    <article
                      v-for="fc in shell.equipmentFaultFeatureSnapshot.faults"
                      :key="fc.id"
                      class="eq-ft-fault-card"
                      :class="`eq-ft-fault-card--${fc.level}`"
                    >
                      <div class="eq-ft-fault-card-head">
                        <span class="eq-ft-fault-loc">{{ fc.location }}</span>
                        <span class="eq-ft-fault-badge" :class="`eq-ft-fault-badge--${fc.level}`">{{ fc.levelLabel }}</span>
                      </div>
                      <p class="eq-ft-fault-type">故障类型：{{ fc.typeLabel }}</p>
                      <ul class="eq-ft-fault-lines">
                        <li v-for="(ln, li) in fc.lines" :key="li">{{ ln }}</li>
                      </ul>
                      <button type="button" class="eq-ft-fault-more" @click="shell.equipmentFaultFeatureDetailHint(fc)">
                        查看详情 &gt;
                      </button>
                    </article>
                  </div>
                </section>

                <div class="eq-ft-bottom-grid">
                  <article class="panel eq-ft-panel">
                    <div class="eq-ft-panel-head">
                      <h4>振动信号频谱分析</h4>
                    </div>
                    <p class="eq-ft-panel-insight eq-ft-panel-insight--spectrum">
                      <span class="eq-ft-insight-ic" aria-hidden="true" />
                      {{ shell.equipmentFaultFeatureSnapshot.spectrumInsight }}
                    </p>
                    <div class="eq-ft-spectrum-wrap">
                      <div class="eq-ft-spectrum-legend" aria-hidden="true">
                        <span class="eq-ft-spectrum-legend-item">
                          <i class="eq-ft-spectrum-legend-swatch eq-ft-spectrum-legend-swatch--bar" />振动幅值 (mm/s)
                        </span>
                        <span class="eq-ft-spectrum-legend-item">
                          <i class="eq-ft-spectrum-legend-swatch eq-ft-spectrum-legend-swatch--thr" />标准阈值 (mm/s)
                        </span>
                      </div>
                      <svg
                        class="eq-ft-spectrum-svg"
                        :viewBox="`0 0 ${shell.equipmentFaultFeatureSpectrumPack.W} ${shell.equipmentFaultFeatureSpectrumPack.H}`"
                        preserveAspectRatio="xMidYMid meet"
                        role="img"
                        aria-label="振动信号频谱分析，纵轴振动幅值 0 至 10 毫米每秒，横轴频率赫兹"
                      >
                        <line
                          v-for="(tk, gi) in shell.equipmentFaultFeatureSpectrumPack.yTicks"
                          :key="'hg' + gi"
                          :x1="shell.equipmentFaultFeatureSpectrumPack.axisX0"
                          :y1="tk.y"
                          :x2="shell.equipmentFaultFeatureSpectrumPack.plotRight"
                          :y2="tk.y"
                          class="eq-ft-spectrum-grid"
                        />
                        <line
                          class="eq-ft-spectrum-axis-line eq-ft-spectrum-axis-line--y"
                          :x1="shell.equipmentFaultFeatureSpectrumPack.axisX0"
                          :y1="shell.equipmentFaultFeatureSpectrumPack.padT"
                          :x2="shell.equipmentFaultFeatureSpectrumPack.axisX0"
                          :y2="shell.equipmentFaultFeatureSpectrumPack.baseY"
                        />
                        <line
                          class="eq-ft-spectrum-axis-line eq-ft-spectrum-axis-line--x"
                          :x1="shell.equipmentFaultFeatureSpectrumPack.axisX0"
                          :y1="shell.equipmentFaultFeatureSpectrumPack.baseY"
                          :x2="shell.equipmentFaultFeatureSpectrumPack.plotRight"
                          :y2="shell.equipmentFaultFeatureSpectrumPack.baseY"
                        />
                        <line
                          class="eq-ft-spectrum-threshold"
                          :x1="shell.equipmentFaultFeatureSpectrumPack.axisX0"
                          :y1="shell.equipmentFaultFeatureSpectrumPack.thrY"
                          :x2="shell.equipmentFaultFeatureSpectrumPack.plotRight"
                          :y2="shell.equipmentFaultFeatureSpectrumPack.thrY"
                        />
                        <text
                          :x="shell.equipmentFaultFeatureSpectrumPack.plotRight"
                          :y="shell.equipmentFaultFeatureSpectrumPack.thrY - 3"
                          class="eq-ft-spectrum-thr-label"
                          text-anchor="end"
                        >
                          阈值 {{ shell.equipmentFaultFeatureSnapshot.spectrumThreshold }}
                        </text>
                        <rect
                          v-for="(b, bi) in shell.equipmentFaultFeatureSpectrumPack.bars"
                          :key="bi"
                          :x="b.x"
                          :y="b.y"
                          :width="b.w"
                          :height="Math.max(b.h, 0.5)"
                          :class="b.peak ? 'eq-ft-spectrum-bar eq-ft-spectrum-bar--peak' : 'eq-ft-spectrum-bar'"
                        />
                        <text
                          v-for="(tk, yi) in shell.equipmentFaultFeatureSpectrumPack.yTicks"
                          :key="'yv' + yi"
                          :x="shell.equipmentFaultFeatureSpectrumPack.axisX0 - 4"
                          :y="tk.y + 2.6"
                          class="eq-ft-spectrum-ytick"
                          text-anchor="end"
                        >
                          {{ tk.v }}
                        </text>
                        <text
                          :x="14"
                          :y="shell.equipmentFaultFeatureSpectrumPack.yMid"
                          class="eq-ft-spectrum-ytitle"
                          text-anchor="middle"
                          dominant-baseline="middle"
                          :transform="`rotate(-90, 14, ${shell.equipmentFaultFeatureSpectrumPack.yMid})`"
                        >
                          振动幅值 (mm/s)
                        </text>
                        <text
                          v-for="(b, bi) in shell.equipmentFaultFeatureSpectrumPack.bars"
                          :key="'t' + bi"
                          :x="b.x + b.w / 2"
                          :y="shell.equipmentFaultFeatureSpectrumPack.freqLabelY"
                          class="eq-ft-spectrum-xlabel"
                          text-anchor="middle"
                        >
                          {{ b.freq }}
                        </text>
                        <text
                          :x="shell.equipmentFaultFeatureSpectrumPack.padL + shell.equipmentFaultFeatureSpectrumPack.plotW / 2"
                          :y="shell.equipmentFaultFeatureSpectrumPack.xTitleY"
                          class="eq-ft-spectrum-xtitle"
                          text-anchor="middle"
                        >
                          频率 (Hz)
                        </text>
                      </svg>
                    </div>
                  </article>

                  <article class="panel eq-ft-panel eq-ft-panel--fusion">
                    <div class="eq-ft-panel-head">
                      <h4>多维度故障特征融合分析</h4>
                    </div>
                    <p class="eq-ft-panel-insight">{{ shell.equipmentFaultFeatureSnapshot.fusionInsight }}</p>
                    <div class="eq-ft-radar-wrap">
                      <div class="eq-ft-radar-chart-area">
                        <svg
                          class="eq-ft-radar-svg"
                          viewBox="0 0 200 200"
                          preserveAspectRatio="xMidYMid meet"
                          aria-hidden="true"
                        >
                        <polygon
                          v-for="(gp, ri) in shell.equipmentFaultFeatureRadarPack.gridRingPolygons"
                          :key="'g' + ri"
                          :points="gp"
                          class="eq-ft-radar-grid"
                        />
                        <line
                          v-for="(ax, ai) in shell.equipmentFaultFeatureRadarPack.axes"
                          :key="'a' + ai"
                          :x1="shell.equipmentFaultFeatureRadarPack.cx"
                          :y1="shell.equipmentFaultFeatureRadarPack.cy"
                          :x2="ax.x2"
                          :y2="ax.y2"
                          class="eq-ft-radar-axis"
                        />
                        <polyline :points="shell.equipmentFaultFeatureRadarPack.polyNormal" class="eq-ft-radar-normal" />
                        <polygon :points="shell.equipmentFaultFeatureRadarPack.polyCurrent" class="eq-ft-radar-current" />
                        <text
                          v-for="(ax, ai) in shell.equipmentFaultFeatureRadarPack.axes"
                          :key="'l' + ai"
                          :x="ax.lx"
                          :y="ax.ly"
                          class="eq-ft-radar-label"
                          text-anchor="middle"
                          dominant-baseline="middle"
                        >
                          {{ ax.label }}
                        </text>
                        </svg>
                      </div>
                      <div class="eq-ft-radar-legend">
                        <span><i class="eq-ft-leg eq-ft-leg--norm" />正常阈值带</span>
                        <span><i class="eq-ft-leg eq-ft-leg--cur" />当前特征</span>
                      </div>
                    </div>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'equipment-predictive-model'">
                <div class="epm-page">
                  <article class="panel adapter-page-head epm-head">
                    <div class="epm-head-text">
                      <h3>故障预测模型应用</h3>
                      <p class="epm-crumb">
                        {{ EQUIPMENT_HEALTH_MODULE }} &gt; {{ shell.equipmentActiveGroupLabel }} &gt; 故障预测模型应用
                      </p>
                    </div>
                    <div class="epm-head-actions">
                      <select v-model="shell.equipmentOperationDeviceId" class="risk-cl-select epm-device-select">
                        <option v-for="d in equipmentOperationDevices" :key="d.id" :value="d.id">{{ d.label }}</option>
                      </select>
                      <button
                        type="button"
                        class="action-btn epm-btn-ghost"
                        :disabled="shell.equipmentPredictiveUpdating"
                        @click="shell.openEquipmentPredictiveUpdateDialog"
                      >
                        <span class="epm-btn-ic" aria-hidden="true">↻</span>
                        更新预测模型
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.equipmentPredictiveUpdating"
                        @click="shell.openEquipmentPredictivePlanListModal"
                      >
                        <span class="epm-btn-ic" aria-hidden="true">☰</span>
                        智能维护计划
                      </button>
                      <button
                        type="button"
                        class="action-btn primary epm-btn-primary"
                        :disabled="shell.equipmentPredictiveUpdating"
                        @click="shell.openEquipmentPredictiveGenPlanModal()"
                      >
                        <span class="epm-btn-ic" aria-hidden="true">▣</span>
                        生成维护计划
                      </button>
                    </div>
                  </article>


                  <article class="panel epm-card">
                    <div class="epm-card-head">
                      <h4 class="epm-card-title">故障预测模型状态</h4>
                      <div class="epm-model-meta">
                        <span>模型版本：{{ shell.equipmentPredictiveModelState.version }}</span>
                        <span class="epm-model-status">
                          模型状态：<i class="epm-dot epm-dot--ok" aria-hidden="true" />{{ shell.equipmentPredictiveModelState.statusLabel }}
                        </span>
                      </div>
                    </div>
                    <div class="epm-kpi-grid">
                      <article
                        v-for="k in equipmentPredictiveKpis"
                        :key="k.key"
                        class="epm-kpi"
                        :class="'epm-kpi--' + k.tone"
                      >
                        <p class="epm-kpi-title">{{ k.title }}</p>
                        <p class="epm-kpi-value">{{ k.value }}</p>
                        <p class="epm-kpi-foot">
                          <span>{{ k.footLeft }}</span>
                          <template v-if="k.footRight">
                            <span class="epm-kpi-sep">|</span>
                            <span :class="k.footRightClass">{{ k.footRight }}</span>
                          </template>
                        </p>
                      </article>
                    </div>
                    <div class="epm-train-block">
                      <div class="epm-train-head">
                        <span>模型实时训练进度</span>
                        <span class="epm-train-pct">{{ shell.equipmentPredictiveModelState.trainingPct }}% 已完成</span>
                      </div>
                      <div class="epm-train-rail" aria-hidden="true">
                        <div class="epm-train-fill" :style="{ width: shell.equipmentPredictiveModelState.trainingPct + '%' }" />
                      </div>
                      <div class="epm-train-milestones">
                        <span v-for="m in equipmentPredictiveTrainMilestones" :key="m.pct" class="epm-ms">
                          <span class="epm-ms-p">{{ m.pct }}%</span>
                          <span class="epm-ms-l">{{ m.label }}</span>
                        </span>
                      </div>
                    </div>
                  </article>

                  <article class="panel epm-card">
                    <div class="epm-card-head epm-card-head--simple">
                      <h4 class="epm-card-title">设备故障预测结果</h4>
                    </div>
                    <div class="epm-strip-list">
                      <div
                        v-for="row in equipmentPredictiveAlerts"
                        :key="row.id"
                        class="epm-strip"
                        :class="row.tone === 'purple' ? 'epm-strip--purple' : 'epm-strip--orange'"
                      >
                        <div class="epm-strip-ic" aria-hidden="true">{{ row.tone === "purple" ? "💡" : "⚠" }}</div>
                        <div class="epm-strip-body">
                          <div class="epm-strip-title">{{ row.title }}</div>
                          <p class="epm-strip-meta">{{ row.meta }}</p>
                        </div>
                        <button
                          type="button"
                          class="action-btn"
                          :class="row.tone === 'purple' ? 'epm-strip-btn--purple' : 'epm-strip-btn--orange'"
                          @click="shell.equipmentPredictiveStripClick(row)"
                        >
                          {{ row.btnLabel }}
                        </button>
                      </div>
                    </div>
                  </article>

                  <div class="epm-chart-grid">
                    <article class="panel epm-card epm-chart-card">
                      <div class="epm-chart-head">
                        <h4 class="epm-chart-title">故障概率趋势分析（未来7天）</h4>
                        <div class="epm-chart-legend epm-chart-legend--plain">
                          <span><i class="epm-leg epm-leg--lub" />润滑系统故障概率(%)</span>
                          <span><i class="epm-leg epm-leg--cool" />冷却系统故障概率(%)</span>
                          <span><i class="epm-leg epm-leg--bear" />轴承故障概率(%)</span>
                        </div>
                      </div>
                      <div class="epm-chart-svg-wrap">
                        <svg
                          class="epm-chart-svg"
                          :viewBox="'0 0 ' + shell.equipmentPredictiveProbChartPack.W + ' ' + shell.equipmentPredictiveProbChartPack.H"
                          role="img"
                          aria-label="故障概率趋势"
                        >
                          <g class="epm-chart-gridlines">
                            <line
                              v-for="(yt, yi) in shell.equipmentPredictiveProbChartPack.yTicks"
                              :key="'g'+yi"
                              :x1="shell.equipmentPredictiveProbChartPack.padL"
                              :x2="shell.equipmentPredictiveProbChartPack.W - 24"
                              :y1="shell.equipmentPredictiveProbChartPack.tickYs[yi]"
                              :y2="shell.equipmentPredictiveProbChartPack.tickYs[yi]"
                            />
                          </g>
                          <path :d="shell.equipmentPredictiveProbChartPack.areaLub" class="epm-area epm-area--lub" />
                          <path :d="shell.equipmentPredictiveProbChartPack.areaCool" class="epm-area epm-area--cool" />
                          <path :d="shell.equipmentPredictiveProbChartPack.areaBear" class="epm-area epm-area--bear" />
                          <path :d="shell.equipmentPredictiveProbChartPack.lineLub" class="epm-line epm-line--lub" fill="none" />
                          <path :d="shell.equipmentPredictiveProbChartPack.lineCool" class="epm-line epm-line--cool" fill="none" />
                          <path :d="shell.equipmentPredictiveProbChartPack.lineBear" class="epm-line epm-line--bear" fill="none" />
                          <text
                            v-for="(yt, yi) in shell.equipmentPredictiveProbChartPack.yTicks"
                            :key="'yl'+yi"
                            class="epm-axis-y"
                            :x="shell.equipmentPredictiveProbChartPack.padL - 10"
                            :y="shell.equipmentPredictiveProbChartPack.tickYs[yi] + 4"
                            text-anchor="end"
                          >
                            {{ yt }}
                          </text>
                          <text
                            v-for="(lb, li) in shell.equipmentPredictiveProbChartPack.labels"
                            :key="'xl'+li"
                            class="epm-axis-x"
                            :x="shell.equipmentPredictiveProbChartPack.xLabelPos[li]"
                            :y="shell.equipmentPredictiveProbChartPack.H - 18"
                            text-anchor="middle"
                          >
                            {{ lb }}
                          </text>
                          <text
                            class="epm-axis-ylabel"
                            :x="18"
                            :y="shell.equipmentPredictiveProbChartPack.padT + 50"
                            transform="rotate(-90 18 120)"
                          >
                            故障概率 (%)
                          </text>
                        </svg>
                      </div>
                    </article>

                    <article class="panel epm-card epm-chart-card">
                      <div class="epm-chart-head">
                        <h4 class="epm-chart-title">设备性能衰减趋势分析</h4>
                        <div class="epm-chart-legend epm-chart-legend--plain">
                          <span><i class="epm-leg epm-leg--score" />设备综合性能评分</span>
                          <span><i class="epm-leg epm-leg--deg" />性能衰减速率(分/天)</span>
                        </div>
                      </div>
                      <div class="epm-chart-svg-wrap">
                        <svg
                          class="epm-chart-svg"
                          :viewBox="'0 0 ' + shell.equipmentPredictivePerfChartPack.W + ' ' + shell.equipmentPredictivePerfChartPack.H"
                          role="img"
                          aria-label="性能衰减趋势"
                        >
                          <g class="epm-chart-gridlines">
                            <line
                              v-for="(sty, si) in shell.equipmentPredictivePerfChartPack.scoreTickYs"
                              :key="'sg'+si"
                              :x1="shell.equipmentPredictivePerfChartPack.padL"
                              :x2="shell.equipmentPredictivePerfChartPack.W - shell.equipmentPredictivePerfChartPack.padR"
                              :y1="sty"
                              :y2="sty"
                            />
                          </g>
                          <line
                            class="epm-threshold"
                            :x1="shell.equipmentPredictivePerfChartPack.padL"
                            :x2="shell.equipmentPredictivePerfChartPack.W - shell.equipmentPredictivePerfChartPack.padR"
                            :y1="shell.equipmentPredictivePerfChartPack.thresholdY"
                            :y2="shell.equipmentPredictivePerfChartPack.thresholdY"
                          />
                          <rect
                            v-for="(b, bi) in shell.equipmentPredictivePerfChartPack.bars"
                            :key="'bar'+bi"
                            class="epm-bar-deg"
                            :x="b.x"
                            :y="b.y"
                            :width="b.w"
                            :height="b.h"
                            rx="2"
                          />
                          <path :d="shell.equipmentPredictivePerfChartPack.lineScore" class="epm-line epm-line--score" fill="none" />
                          <circle
                            v-for="(dot, di) in shell.equipmentPredictivePerfChartPack.scoreDots"
                            :key="'sd'+di"
                            class="epm-score-dot"
                            :cx="dot.cx"
                            :cy="dot.cy"
                            r="4"
                          />
                          <text
                            v-for="(st, si) in shell.equipmentPredictivePerfChartPack.scoreTicks"
                            :key="'syt'+si"
                            class="epm-axis-y"
                            :x="shell.equipmentPredictivePerfChartPack.padL - 10"
                            :y="shell.equipmentPredictivePerfChartPack.scoreTickYs[si] + 4"
                            text-anchor="end"
                          >
                            {{ st }}
                          </text>
                          <text
                            v-for="(rt, ri) in shell.equipmentPredictivePerfChartPack.rightTicks"
                            :key="'ryt'+ri"
                            class="epm-axis-y epm-axis-y--right"
                            :x="shell.equipmentPredictivePerfChartPack.W - shell.equipmentPredictivePerfChartPack.padR + 8"
                            :y="shell.equipmentPredictivePerfChartPack.rightTickYs[ri] + 4"
                            text-anchor="start"
                          >
                            {{ rt }}
                          </text>
                          <text
                            v-for="(lb, li) in shell.equipmentPredictivePerfChartPack.labels"
                            :key="'pxl'+li"
                            class="epm-axis-x"
                            :x="shell.equipmentPredictivePerfChartPack.xLabelPos[li]"
                            :y="shell.equipmentPredictivePerfChartPack.H - 18"
                            text-anchor="middle"
                          >
                            {{ lb }}
                          </text>
                          <text class="epm-axis-ylabel" :x="16" :y="160" transform="rotate(-90 16 160)">性能评分</text>
                          <text
                            class="epm-axis-ylabel epm-axis-ylabel--right"
                            :x="shell.equipmentPredictivePerfChartPack.W - 16"
                            :y="160"
                            text-anchor="middle"
                            transform="rotate(90 624 160)"
                          >
                            衰减速率 (分/天)
                          </text>
                        </svg>
                      </div>
                    </article>
                  </div>

                  <div
                    v-if="shell.equipmentPredictiveUpdateModalOpen"
                    class="adapter-modal-mask epm-io-mask"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epm-update-modal-title"
                    @click.self="shell.onEquipmentPredictiveUpdateBackdrop"
                  >
                    <article class="adapter-modal epm-io-modal">
                      <template v-if="shell.equipmentPredictiveUpdateModalStep === 'confirm'">
                        <header class="adapter-modal-head">
                          <div>
                            <h4 id="epm-update-modal-title">更新预测模型</h4>
                            <p class="risk-cl-modal-sub">基于所选设备的最新数据重新训练 GBDT + LSTM 融合模型</p>
                          </div>
                          <button type="button" class="modal-close-btn" @click="shell.closeEquipmentPredictiveUpdateDialog">
                            ×
                          </button>
                        </header>
                        <div class="adapter-modal-body epm-io-modal-body">
                          <p class="epm-io-lead">
                            将对<strong>{{ shell.equipmentPredictiveGenPlanDeviceLabel }}</strong
                            >接入的近实时工况与历史样本执行增量训练，预计耗时约 3～5 分钟。训练过程中仍可查看既有预测结果；新版本生效后将自动刷新曲线与置信度。
                          </p>
                          <ul class="epm-io-bullets">
                            <li>训练队列优先级：当前设备为高优先级批次</li>
                            <li>更新完成后模型版本号将自动递增</li>
                          </ul>
                        </div>
                        <footer class="adapter-modal-foot">
                          <button type="button" class="action-btn" @click="shell.closeEquipmentPredictiveUpdateDialog">
                            取消
                          </button>
                          <button type="button" class="action-btn primary" @click="shell.beginEquipmentPredictiveModelUpdate">
                            开始更新
                          </button>
                        </footer>
                      </template>
                      <template v-else>
                        <header class="adapter-modal-head">
                          <div>
                            <h4 id="epm-update-progress-title">模型更新进行中</h4>
                            <p class="risk-cl-modal-sub">{{ shell.equipmentPredictiveGenPlanDeviceLabel }}</p>
                          </div>
                        </header>
                        <div class="adapter-modal-body epm-io-modal-body">
                          <div class="epm-io-progress-head">
                            <span>训练进度</span>
                            <strong>{{ shell.equipmentPredictiveModelState.trainingPct }}%</strong>
                          </div>
                          <div class="epm-train-rail epm-io-progress-rail" aria-hidden="true">
                            <div class="epm-train-fill" :style="{ width: shell.equipmentPredictiveModelState.trainingPct + '%' }" />
                          </div>
                          <p class="risk-cl-modal-sub epm-io-wait">请稍候，完成后本窗口将自动关闭并提示结果。</p>
                        </div>
                      </template>
                    </article>
                  </div>

                  <div
                    v-if="shell.equipmentPredictiveGenPlanModalOpen"
                    class="adapter-modal-mask epm-io-mask epm-io-mask--plan"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epm-genplan-modal-title"
                    @click.self="shell.closeEquipmentPredictiveGenPlanModal"
                  >
                    <article class="adapter-modal epm-genplan-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="epm-genplan-modal-title">生成维护计划</h4>
                          <p class="risk-cl-modal-sub">设备：{{ shell.equipmentPredictiveGenPlanDeviceLabel }}</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closeEquipmentPredictiveGenPlanModal">×</button>
                      </header>
                      <div class="adapter-modal-body epm-genplan-body">
                        <p class="epm-genplan-lead">勾选由当前预测结果生成的维护草案，将一次性写入「待执行」计划表。</p>
                        <ul class="epm-genplan-list">
                          <li v-for="d in equipmentPredictiveGenPlanDrafts" :key="d.alertId" class="epm-genplan-item">
                            <label class="epm-genplan-label">
                              <input v-model="shell.equipmentPredictiveGenPlanPick" type="checkbox" :value="d.alertId" />
                              <div class="epm-genplan-item-body">
                                <span class="epm-genplan-sum">{{ d.summary }}</span>
                                <span class="epm-genplan-time">计划时间 {{ d.planTime }} · 预计 {{ d.duration }}</span>
                                <p class="epm-genplan-content">{{ d.content }}</p>
                                <span class="epm-genplan-owner">负责人 {{ d.owner }}</span>
                              </div>
                            </label>
                          </li>
                        </ul>
                      </div>
                      <footer class="adapter-modal-foot epm-genplan-foot">
                        <button type="button" class="action-btn" @click="shell.closeEquipmentPredictiveGenPlanModal">取消</button>
                        <button type="button" class="action-btn primary" @click="shell.confirmEquipmentPredictiveGenPlan">
                          确认生成
                        </button>
                      </footer>
                    </article>
                  </div>

                  <div
                    v-if="shell.equipmentPredictiveAlertDetailOpen && shell.equipmentPredictiveAlertDetailPayload"
                    class="adapter-modal-mask epm-io-mask epm-io-mask--alert-detail"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epm-alert-detail-title"
                    @click.self="shell.closeEquipmentPredictiveAlertDetail"
                  >
                    <article class="adapter-modal epm-alert-detail-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="epm-alert-detail-title">{{ shell.equipmentPredictiveAlertDetailPayload.title }}</h4>
                          <p class="risk-cl-modal-sub">{{ shell.equipmentPredictiveAlertDetailPayload.tagLine }}</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closeEquipmentPredictiveAlertDetail">
                          ×
                        </button>
                      </header>
                      <div class="adapter-modal-body epm-alert-detail-body">
                        <dl class="epm-alert-detail-kv">
                          <template v-for="(pair, pi) in shell.equipmentPredictiveAlertDetailPayload.kv" :key="'kv-' + pi">
                            <dt>{{ pair[0] }}</dt>
                            <dd>{{ pair[1] }}</dd>
                          </template>
                        </dl>
                        <section class="epm-alert-detail-block">
                          <h5 class="epm-alert-detail-h5">关联工况与信号特征</h5>
                          <ul class="epm-alert-detail-signals">
                            <li v-for="(sig, si) in shell.equipmentPredictiveAlertDetailPayload.signals" :key="'sig-' + si">
                              {{ sig }}
                            </li>
                          </ul>
                        </section>
                        <section class="epm-alert-detail-block">
                          <h5 class="epm-alert-detail-h5">处置建议</h5>
                          <p class="epm-alert-detail-advice">{{ shell.equipmentPredictiveAlertDetailPayload.advice }}</p>
                        </section>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn primary" @click="shell.closeEquipmentPredictiveAlertDetail">
                          关闭
                        </button>
                      </footer>
                    </article>
                  </div>

                  <div
                    v-if="shell.equipmentPredictivePlanListModalOpen"
                    class="adapter-modal-mask epm-io-mask epm-io-mask--planlist"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epm-planlist-modal-title"
                    @click.self="shell.closeEquipmentPredictivePlanListModal"
                  >
                    <article class="adapter-modal epm-planlist-modal">
                      <header class="adapter-modal-head epm-planlist-modal-head">
                        <div class="epm-planlist-head-row">
                          <div>
                            <h4 id="epm-planlist-modal-title">智能维护计划</h4>
                            <p class="risk-cl-modal-sub">当前设备：{{ shell.equipmentPredictiveGenPlanDeviceLabel }}</p>
                          </div>
                          <button type="button" class="modal-close-btn" @click="shell.closeEquipmentPredictivePlanListModal">×</button>
                        </div>
                        <div class="epm-plan-tabs epm-plan-tabs--modal" role="tablist">
                          <button
                            type="button"
                            role="tab"
                            class="epm-plan-tab"
                            :class="{ 'is-on': shell.equipmentPredictivePlanTab === 'pending' }"
                            @click="shell.equipmentPredictivePlanTab = 'pending'"
                          >
                            待执行
                          </button>
                          <button
                            type="button"
                            role="tab"
                            class="epm-plan-tab"
                            :class="{ 'is-on': shell.equipmentPredictivePlanTab === 'completed' }"
                            @click="shell.equipmentPredictivePlanTab = 'completed'"
                          >
                            已完成
                          </button>
                          <button
                            type="button"
                            role="tab"
                            class="epm-plan-tab"
                            :class="{ 'is-on': shell.equipmentPredictivePlanTab === 'canceled' }"
                            @click="shell.equipmentPredictivePlanTab = 'canceled'"
                          >
                            已取消
                          </button>
                        </div>
                      </header>
                      <div class="adapter-modal-body epm-planlist-body">
                        <div class="epm-table-scroll epm-planlist-table-wrap">
                          <table class="priority-config-table epm-table">
                            <thead>
                              <tr>
                                <th>维护ID</th>
                                <th>维护类型</th>
                                <th>计划维护时间</th>
                                <th>维护内容</th>
                                <th>负责人员</th>
                                <th>故障风险等级</th>
                                <th>预计耗时</th>
                                <th>操作</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-if="!shell.equipmentPredictivePlansFiltered.length">
                                <td colspan="8" class="epm-table-empty">暂无记录</td>
                              </tr>
                              <tr v-for="pr in shell.equipmentPredictivePlansFiltered" :key="pr.id">
                                <td>{{ pr.id }}</td>
                                <td><span class="epm-tag-plan">{{ pr.planType }}</span></td>
                                <td>{{ pr.planTime }}</td>
                                <td>{{ pr.content }}</td>
                                <td>{{ pr.owner }}</td>
                                <td>
                                  <span class="epm-risk" :class="pr.risk === 'high' ? 'epm-risk--high' : 'epm-risk--mid'">{{
                                    pr.risk === "high" ? "高风险" : "中风险"
                                  }}</span>
                                </td>
                                <td>{{ pr.duration }}</td>
                                <td class="epm-ops">
                                  <template v-if="pr.status === 'pending'">
                                    <button type="button" class="epm-op-link" @click="shell.openEquipmentPredictivePlanEdit(pr)">
                                      ✎ 编辑
                                    </button>
                                    <button
                                      type="button"
                                      class="epm-op-link epm-op-link--ok"
                                      @click="shell.completeEquipmentPredictivePlan(pr)"
                                    >
                                      ✓ 完成
                                    </button>
                                  </template>
                                  <span v-else class="epm-ops-placeholder">—</span>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                        <p class="epm-plan-tip epm-plan-tip--modal">
                          <span class="epm-plan-tip-ic" aria-hidden="true">ⓘ</span>
                          {{ equipmentPredictivePlanOptimizeTip }}
                        </p>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn primary" @click="shell.closeEquipmentPredictivePlanListModal">
                          关闭
                        </button>
                      </footer>
                    </article>
                  </div>

                  <div
                    v-if="shell.equipmentPredictivePlanEditModalOpen"
                    class="adapter-modal-mask epm-io-mask epm-io-mask--plan-edit"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epm-plan-edit-title"
                    @click.self="shell.closeEquipmentPredictivePlanEdit"
                  >
                    <article class="adapter-modal epm-plan-edit-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="epm-plan-edit-title">编辑维护计划</h4>
                          <p class="risk-cl-modal-sub">{{ shell.equipmentPredictivePlanEditForm.id }} · {{ shell.equipmentPredictiveGenPlanDeviceLabel }}</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closeEquipmentPredictivePlanEdit">×</button>
                      </header>
                      <div class="adapter-modal-body epm-plan-edit-body">
                        <div class="epm-plan-edit-grid">
                          <label class="epm-plan-field">
                            <span>维护ID</span>
                            <input type="text" :value="shell.equipmentPredictivePlanEditForm.id" class="epm-plan-edit-input" readonly />
                          </label>
                          <label class="epm-plan-field">
                            <span>维护类型</span>
                            <input type="text" :value="shell.equipmentPredictivePlanEditForm.planType" class="epm-plan-edit-input" readonly />
                          </label>
                          <label class="epm-plan-field epm-plan-field--wide">
                            <span>计划维护时间</span>
                            <input v-model="shell.equipmentPredictivePlanEditForm.planTimeInput" type="datetime-local" class="epm-plan-edit-input" />
                          </label>
                          <label class="epm-plan-field epm-plan-field--wide">
                            <span>维护内容</span>
                            <textarea v-model="shell.equipmentPredictivePlanEditForm.content" class="epm-plan-edit-input epm-plan-textarea" rows="3" />
                          </label>
                          <label class="epm-plan-field">
                            <span>负责人员</span>
                            <input v-model="shell.equipmentPredictivePlanEditForm.owner" type="text" class="epm-plan-edit-input" />
                          </label>
                          <label class="epm-plan-field">
                            <span>故障风险等级</span>
                            <select v-model="shell.equipmentPredictivePlanEditForm.risk" class="epm-plan-edit-select">
                              <option value="high">高风险</option>
                              <option value="medium">中风险</option>
                            </select>
                          </label>
                          <label class="epm-plan-field">
                            <span>预计耗时</span>
                            <input v-model="shell.equipmentPredictivePlanEditForm.duration" type="text" class="epm-plan-edit-input" placeholder="如 2小时" />
                          </label>
                        </div>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn" @click="shell.closeEquipmentPredictivePlanEdit">取消</button>
                        <button type="button" class="action-btn primary" @click="shell.saveEquipmentPredictivePlanEdit">保存</button>
                      </footer>
                    </article>
                  </div>
                </div>
              </template>

              <template v-else-if="route.name === 'equipment-predictive-plan-opt'">
                <div class="epo-page">
                  <article class="panel adapter-page-head epo-head">
                    <div>
                      <h3>维护计划智能优化</h3>
                      <p class="epo-crumb">
                        {{ EQUIPMENT_HEALTH_MODULE }} &gt; {{ shell.equipmentActiveGroupLabel }} &gt; 维护计划智能优化
                      </p>
                    </div>
                  </article>

                  <div class="epo-kpi-grid">
                    <article v-for="k in epmOptKpiCards" :key="k.key" class="epo-kpi-card">
                      <p class="epo-kpi-title">{{ k.title }}</p>
                      <p class="epo-kpi-value">{{ k.value }}</p>
                      <p
                        class="epo-kpi-trend"
                        :class="{
                          'epo-kpi-trend--down': k.trendDir === 'down',
                          'epo-kpi-trend--up': k.trendDir === 'up',
                          'epo-kpi-trend--loop': k.trendDir === 'loop',
                        }"
                      >
                        <span v-if="k.trendDir === 'down'" class="epo-kpi-arrow" aria-hidden="true">↓</span>
                        <span v-else-if="k.trendDir === 'up'" class="epo-kpi-arrow" aria-hidden="true">↑</span>
                        <span v-else class="epo-kpi-loop" aria-hidden="true">↻</span>
                        {{ k.trend }}
                      </p>
                    </article>
                  </div>

                  <article class="panel epo-dim-panel">
                    <header class="epo-dim-panel-head">
                      <h4 class="epo-dim-panel-title">智能优化核心维度</h4>
                    </header>
                    <div class="epo-dim-row">
                      <div v-for="d in epmOptDimensions" :key="d.key" class="epo-dim-item">
                        <div class="epo-dim-ic" :class="'epo-dim-ic--' + d.tone">{{ d.glyph }}</div>
                        <p class="epo-dim-title">{{ d.title }}</p>
                        <p class="epo-dim-sub">{{ d.sub }}</p>
                      </div>
                    </div>
                  </article>

                  <article class="panel epo-task-panel">
                    <div class="epo-task-head">
                      <h4 class="epo-task-title">智能优化后的维护任务</h4>
                    </div>
                    <div class="epo-task-toolbar">
                      <input
                        v-model="shell.epmOptFilterKeyword"
                        class="epo-filter-input"
                        type="search"
                        placeholder="任务编号、设备、内容、依据"
                        @keydown.enter="shell.epmOptApplyFilter"
                      />
                      <select v-model="shell.epmOptFilterStatus" class="epo-filter-select">
                        <option value="all">全部状态</option>
                        <option value="pending">待执行</option>
                        <option value="confirm">待确认</option>
                        <option value="highrisk">高危</option>
                        <option value="done">已完成</option>
                      </select>
                      <button type="button" class="action-btn primary" @click="shell.epmOptApplyFilter">查询</button>
                      <button type="button" class="action-btn" @click="shell.epmOptResetFilter">重置</button>
                    </div>
                    <div class="epo-table-scroll">
                      <table class="priority-config-table epo-table">
                        <thead>
                          <tr>
                            <th>任务编号</th>
                            <th>设备名称</th>
                            <th>维护内容</th>
                            <th>优化后时间</th>
                            <th>优化依据</th>
                            <th>状态</th>
                            <th>操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="row in shell.epmOptTasksPaged" :key="row.id">
                            <td>{{ row.id }}</td>
                            <td>{{ row.deviceName }}</td>
                            <td>{{ row.content }}</td>
                            <td>{{ row.optTime }}</td>
                            <td>{{ row.basis }}</td>
                            <td>
                              <span :class="shell.epmOptStatusTagClass(row.status)">{{ shell.epmOptStatusLabel(row.status) }}</span>
                            </td>
                            <td class="epo-ops">
                              <button type="button" class="epo-link" @click="shell.openEpmOptDetail(row)">查看</button>
                              <template v-if="row.status === 'pending'">
                                <button type="button" class="epo-link epo-link--edit" @click="shell.openEpmOptEdit(row)">
                                  编辑
                                </button>
                                <button type="button" class="epo-link epo-link--done" @click="shell.completeEpmOptTask(row)">
                                  完成
                                </button>
                              </template>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div class="epo-task-pager">
                      <span class="epo-task-pager-info"
                        >共 {{ shell.epmOptTotalFiltered }} 条，第 {{ shell.epmOptPage }} / {{ shell.epmOptTotalPages }} 页</span
                      >
                      <button type="button" class="action-btn" :disabled="shell.epmOptPage <= 1" @click="shell.epmOptPrevPage">
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.epmOptPage >= shell.epmOptTotalPages"
                        @click="shell.epmOptNextPage"
                      >
                        下一页
                      </button>
                    </div>
                  </article>

                  <div
                    v-if="shell.epmOptDetailModalOpen && shell.epmOptDetailRow"
                    class="adapter-modal-mask epo-modal-mask"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epo-detail-title"
                    @click.self="shell.closeEpmOptDetail"
                  >
                    <article class="adapter-modal epo-detail-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="epo-detail-title">任务详情</h4>
                          <p class="risk-cl-modal-sub">{{ shell.epmOptDetailRow.id }}</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closeEpmOptDetail">×</button>
                      </header>
                      <div class="adapter-modal-body epo-detail-body">
                        <dl class="epo-detail-dl">
                          <dt>设备名称</dt>
                          <dd>{{ shell.epmOptDetailRow.deviceName }}</dd>
                          <dt>维护内容</dt>
                          <dd>{{ shell.epmOptDetailRow.content }}</dd>
                          <dt>优化后时间</dt>
                          <dd>{{ shell.epmOptDetailRow.optTime }}</dd>
                          <dt>优化依据</dt>
                          <dd>{{ shell.epmOptDetailRow.basis }}</dd>
                          <dt>状态</dt>
                          <dd>
                            <span :class="shell.epmOptStatusTagClass(shell.epmOptDetailRow.status)">{{
                              shell.epmOptStatusLabel(shell.epmOptDetailRow.status)
                            }}</span>
                          </dd>
                        </dl>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn primary" @click="shell.closeEpmOptDetail">关闭</button>
                      </footer>
                    </article>
                  </div>

                  <div
                    v-if="shell.epmOptEditModalOpen"
                    class="adapter-modal-mask epo-modal-mask epo-modal-mask--edit"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epo-edit-title"
                    @click.self="shell.closeEpmOptEdit"
                  >
                    <article class="adapter-modal epo-edit-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="epo-edit-title">编辑优化任务</h4>
                          <p class="risk-cl-modal-sub">{{ shell.epmOptEditForm.id }}</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closeEpmOptEdit">×</button>
                      </header>
                      <div class="adapter-modal-body">
                        <div class="epo-edit-grid">
                          <label class="epo-field">
                            <span>设备名称</span>
                            <input v-model="shell.epmOptEditForm.deviceName" type="text" class="epo-input" />
                          </label>
                          <label class="epo-field epo-field--wide">
                            <span>维护内容</span>
                            <textarea v-model="shell.epmOptEditForm.content" class="epo-input epo-textarea" rows="3" />
                          </label>
                          <label class="epo-field">
                            <span>优化后时间</span>
                            <input v-model="shell.epmOptEditForm.optTimeInput" type="datetime-local" class="epo-input" />
                          </label>
                          <label class="epo-field epo-field--wide">
                            <span>优化依据</span>
                            <input v-model="shell.epmOptEditForm.basis" type="text" class="epo-input" />
                          </label>
                        </div>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn" @click="shell.closeEpmOptEdit">取消</button>
                        <button type="button" class="action-btn primary" @click="shell.saveEpmOptEdit">保存</button>
                      </footer>
                    </article>
                  </div>
                </div>
              </template>

              <template v-else-if="route.name === 'equipment-predictive-plan-exec'">
                <div class="epex-page">
                  <article class="panel adapter-page-head epex-head">
                    <div class="epex-head-text">
                      <h3>维护计划生成与执行</h3>
                      <p class="epex-crumb">
                        {{ EQUIPMENT_HEALTH_MODULE }} &gt; {{ shell.equipmentActiveGroupLabel }} &gt; 维护计划生成与执行
                      </p>
                    </div>
                    <div class="epex-head-actions">
                      <button type="button" class="action-btn" @click="shell.openEpexOmStatsModal">运维统计</button>
                      <button type="button" class="action-btn primary epex-gen-btn" @click="shell.openEpexAutoGenModal">
                        <span class="epex-gen-ic" aria-hidden="true">✦</span>
                        自动生成维护计划
                      </button>
                    </div>
                  </article>

                  <div class="epex-kpi-grid">
                    <article v-for="k in epexKpiCards" :key="k.key" class="epex-kpi-card">
                      <p class="epex-kpi-title">{{ k.title }}</p>
                      <p class="epex-kpi-value">{{ k.value }}</p>
                      <template v-if="k.kind === 'progress'">
                        <div class="epex-kpi-progress" aria-hidden="true">
                          <div class="epex-kpi-progress-fill" :style="{ width: k.progress + '%' }" />
                        </div>
                      </template>
                      <template v-else-if="k.sub">
                        <p
                          class="epex-kpi-sub"
                          :class="{
                            'epex-kpi-sub--good': k.trendTone === 'good',
                            'epex-kpi-sub--bad': k.trendTone === 'bad',
                          }"
                        >
                          <span v-if="k.trendDir === 'up'" class="epex-kpi-arrow">↑</span>
                          <span v-else-if="k.trendDir === 'down'" class="epex-kpi-arrow">↓</span>
                          {{ k.sub }}
                        </p>
                      </template>
                    </article>
                  </div>

                  <article class="panel epex-list-panel">
                    <h4 class="epex-list-title">维护计划列表</h4>
                    <div class="epex-list-toolbar">
                      <input
                        v-model="shell.epexFilterKeyword"
                        class="epex-filter-input"
                        type="search"
                        placeholder="计划编号、设备、内容、责任人"
                        @keydown.enter="shell.epexApplyFilter"
                      />
                      <select v-model="shell.epexFilterPriority" class="epex-filter-select">
                        <option value="all">全部优先级</option>
                        <option value="high">高级</option>
                        <option value="medium">中级</option>
                        <option value="low">低级</option>
                      </select>
                      <select v-model="shell.epexFilterExecStatus" class="epex-filter-select">
                        <option value="all">全部状态</option>
                        <option value="completed">已完成</option>
                        <option value="running">执行中</option>
                        <option value="pending">待执行</option>
                        <option value="pendingAccept">待验收</option>
                        <option value="failed">验收不合格</option>
                      </select>
                      <label class="epex-filter-date">
                        <span>计划从</span>
                        <input v-model="shell.epexFilterDateStart" type="date" class="epex-filter-date-input" />
                      </label>
                      <label class="epex-filter-date">
                        <span>至</span>
                        <input v-model="shell.epexFilterDateEnd" type="date" class="epex-filter-date-input" />
                      </label>
                      <button type="button" class="action-btn primary" @click="shell.epexApplyFilter">查询</button>
                      <button type="button" class="action-btn" @click="shell.epexResetFilter">重置</button>
                    </div>
                    <div class="epex-table-scroll">
                      <table class="priority-config-table epex-table">
                        <thead>
                          <tr>
                            <th>计划编号</th>
                            <th>设备信息</th>
                            <th>维护内容</th>
                            <th>优先级</th>
                            <th>计划时间</th>
                            <th>责任人</th>
                            <th>推送渠道</th>
                            <th>执行状态</th>
                            <th>操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="row in shell.epexPlansPaged" :key="row.id">
                            <td>{{ row.id }}</td>
                            <td>{{ row.equipment }}</td>
                            <td>{{ row.content }}</td>
                            <td>
                              <span class="epex-pri-cell">
                                <i :class="shell.epexPriorityDotClass(row.priority)" aria-hidden="true" />
                                {{ shell.epexPriorityLabel(row.priority) }}
                              </span>
                            </td>
                            <td>{{ row.planTime }}</td>
                            <td>{{ row.owner }}</td>
                            <td>
                              <div class="epex-ch-wrap">
                                <span v-for="ch in row.channels" :key="ch" class="epex-ch">{{ epexChannelLabels[ch] }}</span>
                              </div>
                            </td>
                            <td>
                              <span :class="shell.epexExecStatusClass(row.execStatus)">{{ shell.epexExecStatusLabel(row.execStatus) }}</span>
                            </td>
                            <td class="epex-ops">
                              <button type="button" class="epex-view" @click="shell.openEpexDetail(row)">查看</button>
                              <button
                                v-if="shell.epexSecondaryBtn(row)"
                                type="button"
                                :class="shell.epexSecondaryBtn(row).cls"
                                @click="shell.epexSecondaryClick(row)"
                              >
                                {{ shell.epexSecondaryBtn(row).label }}
                              </button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div class="epex-list-pager">
                      <span class="epex-list-pager-info"
                        >共 {{ shell.epexTotalFiltered }} 条，第 {{ shell.epexPage }} / {{ shell.epexTotalPages }} 页</span
                      >
                      <button type="button" class="action-btn" :disabled="shell.epexPage <= 1" @click="shell.epexPrevPage">
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.epexPage >= shell.epexTotalPages"
                        @click="shell.epexNextPage"
                      >
                        下一页
                      </button>
                    </div>
                  </article>

                  <div
                    v-if="shell.epexAutoGenModalOpen"
                    class="adapter-modal-mask epex-mask"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epex-auto-title"
                    @click.self="shell.closeEpexAutoGenModal"
                  >
                    <article class="adapter-modal epex-auto-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="epex-auto-title">自动生成维护计划</h4>
                          <p class="risk-cl-modal-sub">基于预测结果、优化窗口与资源约束批量生成</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closeEpexAutoGenModal">×</button>
                      </header>
                      <div class="adapter-modal-body epex-auto-body">
                        <p class="epex-auto-lead">
                          系统将汇总待下发任务，写入计划编号并推送至所选渠道。生成后可在下方列表中跟踪执行与验收。
                        </p>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn" @click="shell.closeEpexAutoGenModal">取消</button>
                        <button type="button" class="action-btn primary" @click="shell.confirmEpexAutoGen">开始生成</button>
                      </footer>
                    </article>
                  </div>

                  <div
                    v-if="shell.epexDetailModalOpen && shell.epexDetailRow"
                    class="adapter-modal-mask epex-mask epex-mask--detail"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epex-detail-title"
                    @click.self="shell.closeEpexDetail"
                  >
                    <article class="adapter-modal epex-detail-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="epex-detail-title">计划详情</h4>
                          <p class="risk-cl-modal-sub">{{ shell.epexDetailRow.id }}</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closeEpexDetail">×</button>
                      </header>
                      <div class="adapter-modal-body">
                        <dl class="epex-detail-dl">
                          <dt>设备信息</dt>
                          <dd>{{ shell.epexDetailRow.equipment }}</dd>
                          <dt>维护内容</dt>
                          <dd>{{ shell.epexDetailRow.content }}</dd>
                          <dt>优先级</dt>
                          <dd>
                            <span class="epex-pri-cell">
                              <i :class="shell.epexPriorityDotClass(shell.epexDetailRow.priority)" aria-hidden="true" />
                              {{ shell.epexPriorityLabel(shell.epexDetailRow.priority) }}
                            </span>
                          </dd>
                          <dt>计划时间</dt>
                          <dd>{{ shell.epexDetailRow.planTime }}</dd>
                          <dt>责任人</dt>
                          <dd>{{ shell.epexDetailRow.owner }}</dd>
                          <dt>推送渠道</dt>
                          <dd>
                            <div class="epex-ch-wrap">
                              <span v-for="ch in shell.epexDetailRow.channels" :key="ch" class="epex-ch">{{ epexChannelLabels[ch] }}</span>
                            </div>
                          </dd>
                          <dt>执行状态</dt>
                          <dd>
                            <span :class="shell.epexExecStatusClass(shell.epexDetailRow.execStatus)">{{
                              shell.epexExecStatusLabel(shell.epexDetailRow.execStatus)
                            }}</span>
                          </dd>
                        </dl>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn primary" @click="shell.closeEpexDetail">关闭</button>
                      </footer>
                    </article>
                  </div>

                  <div
                    v-if="shell.epexOmStatsModalOpen"
                    class="adapter-modal-mask epex-mask epex-mask--om-stats"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="epex-om-stats-title"
                    @click.self="shell.closeEpexOmStatsModal"
                  >
                    <article class="adapter-modal epex-om-stats-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="epex-om-stats-title">运维统计</h4>
                          <p class="risk-cl-modal-sub">维护流程说明与人员绩效考核</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closeEpexOmStatsModal">×</button>
                      </header>
                      <div class="adapter-modal-body epex-om-stats-body">
                        <section class="epex-om-section">
                          <h5 class="epex-om-section-title">维护计划执行与验收流程</h5>
                          <div class="epex-om-table-wrap">
                            <table class="priority-config-table epex-om-table">
                              <thead>
                                <tr>
                                  <th>执行环节</th>
                                  <th>操作内容</th>
                                  <th>功能说明</th>
                                  <th>数据留痕</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr v-for="(r, idx) in epexOmStatsFlowRows" :key="'flow-' + idx">
                                  <td>{{ r.phase }}</td>
                                  <td>{{ r.opContent }}</td>
                                  <td>{{ r.funcDesc }}</td>
                                  <td>{{ r.dataTrace }}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </section>
                        <section class="epex-om-section">
                          <h5 class="epex-om-section-title">运维人员绩效考核统计</h5>
                          <div class="epex-om-table-wrap">
                            <table class="priority-config-table epex-om-table epex-om-table--perf">
                              <thead>
                                <tr>
                                  <th>责任人</th>
                                  <th>计划总数</th>
                                  <th>完成数量</th>
                                  <th>完成率</th>
                                  <th>延误次数</th>
                                  <th>延误率</th>
                                  <th>合格次数</th>
                                  <th>合格率</th>
                                  <th>考核等级</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr v-for="(r, idx) in epexOmStatsPerfRows" :key="'perf-' + idx">
                                  <td>{{ r.owner }}</td>
                                  <td>{{ r.totalPlans }}</td>
                                  <td>{{ r.completed }}</td>
                                  <td>{{ r.completionRate }}</td>
                                  <td>{{ r.delays }}</td>
                                  <td>{{ r.delayRate }}</td>
                                  <td>{{ r.qualifiedCnt }}</td>
                                  <td>{{ r.qualRate }}</td>
                                  <td>
                                    <span :class="shell.epexOmStatsGradeClass(r.grade)">{{
                                      shell.epexOmStatsGradeLabel(r.grade)
                                    }}</span>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </section>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn primary" @click="shell.closeEpexOmStatsModal">关闭</button>
                      </footer>
                    </article>
                  </div>
                </div>
              </template>

              <template v-else-if="shell.isEquipmentHealthLeafPage">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>{{ shell.equipmentActiveLeafMeta?.label }}</h3>
                    <p>
                      {{ EQUIPMENT_HEALTH_MODULE }} &gt; {{ shell.equipmentActiveGroupLabel }} &gt; {{ shell.equipmentActiveLeafMeta?.label }}
                    </p>
                  </div>
                </article>
              </template>

              <template v-else-if="route.name === 'personnel-location-access'">
                <div class="pla-page">
                  <article class="panel adapter-page-head pla-head">
                    <div class="pla-head-text">
                      <h3>人员信息与权限管理</h3>
                      <p class="pla-crumb">
                        {{ PERSONNEL_SAFETY_MODULE }} &gt; {{ shell.personnelActiveGroupLabel }} &gt; 人员信息与权限管理
                      </p>
                    </div>
                    <div class="pla-head-actions">
                      <button
                        type="button"
                        class="action-btn primary pla-head-add-btn"
                        @click="shell.openPersonnelAccessHrModal('add')"
                      >
                        新增人员
                      </button>
                    </div>
                  </article>

                  <div class="pla-kpi-grid">
                    <article v-for="k in shell.personnelAccessKpiCardsLive" :key="k.key" class="pla-kpi-card">
                      <p class="pla-kpi-title">{{ k.title }}</p>
                      <p class="pla-kpi-value">{{ k.value }}</p>
                    </article>
                  </div>

                  <article class="panel pla-filter-panel">
                    <h4 class="pla-filter-title">人员搜索与筛选</h4>
                    <div class="pla-filter-row">
                      <label class="pla-field">
                        <span>姓名 / 工号</span>
                        <input
                          v-model="shell.personnelAccessFilters.keyword"
                          type="text"
                          class="pla-input"
                          placeholder="请输入姓名或工号"
                          @keydown.enter="shell.personnelAccessSearch"
                        />
                      </label>
                      <label class="pla-field">
                        <span>所属部门</span>
                        <select v-model="shell.personnelAccessFilters.dept" class="pla-select">
                          <option value="">全部部门</option>
                          <option value="设备部">设备部</option>
                          <option value="生产一车间">生产一车间</option>
                          <option value="生产二车间">生产二车间</option>
                          <option value="仓储部">仓储部</option>
                          <option value="外协班组">外协班组</option>
                        </select>
                      </label>
                      <label class="pla-field">
                        <span>岗位类型</span>
                        <select v-model="shell.personnelAccessFilters.positionType" class="pla-select">
                          <option value="">全部岗位</option>
                          <option value="安全主管">安全主管</option>
                          <option value="班组长">班组长</option>
                          <option value="运维工程师">运维工程师</option>
                          <option value="叉车工">叉车工</option>
                          <option value="检修工">检修工</option>
                          <option value="操作工">操作工</option>
                        </select>
                      </label>
                      <label class="pla-field">
                        <span>绑定状态</span>
                        <select v-model="shell.personnelAccessFilters.bindStatus" class="pla-select">
                          <option value="">全部状态</option>
                          <option value="bound">已绑定</option>
                          <option value="unbound">未绑定</option>
                        </select>
                      </label>
                      <button type="button" class="action-btn primary pla-search-btn" @click="shell.personnelAccessSearch">
                        <span class="pla-search-ic" aria-hidden="true">🔍</span>
                        搜索查询
                      </button>
                      <button type="button" class="action-btn pla-batch-perm-btn" @click="shell.openPersonnelAccessPermModalBatch">
                        批量定位权限
                      </button>
                    </div>
                  </article>

                  <article class="panel pla-table-panel">
                    <h4 class="pla-table-title">人员信息列表</h4>
                    <div class="pla-table-scroll">
                      <table class="priority-config-table pla-table">
                        <thead>
                          <tr>
                            <th>人员工号</th>
                            <th>姓名</th>
                            <th>部门 / 岗位</th>
                            <th>联系方式</th>
                            <th>作业区域</th>
                            <th>资质类型</th>
                            <th>绑定终端</th>
                            <th>定位权限</th>
                            <th>权限状态</th>
                            <th>操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="row in shell.personnelAccessPagedRows" :key="row.id">
                            <td>{{ row.id }}</td>
                            <td>{{ row.name }}</td>
                            <td>{{ row.deptPos }}</td>
                            <td>{{ row.phone }}</td>
                            <td>{{ row.workArea }}</td>
                            <td>
                              <span :class="shell.personnelAccessQualClass(row.qual)">{{
                                shell.personnelAccessQualLabel(row.qual)
                              }}</span>
                            </td>
                            <td>
                              <template v-if="row.terminalBound && row.terminalId">
                                <div class="pla-terminal-stack">
                                  <span v-if="row.terminalType" class="pla-terminal-kind">{{
                                    shell.personnelAccessTerminalTypeShort(row.terminalType)
                                  }}</span>
                                  <span class="pla-terminal">
                                    <span class="pla-terminal-ic" aria-hidden="true">⌖</span>
                                    {{ row.terminalId }}
                                  </span>
                                </div>
                              </template>
                              <span v-else class="pla-terminal-unbound">未绑定</span>
                            </td>
                            <td>
                              <div class="pla-loc-cell">
                                <span :class="shell.personnelAccessLocPermClass(row)">{{
                                  shell.personnelAccessLocPermLabel(row)
                                }}</span>
                                <span v-if="row.locTempFlag" class="pla-loc-temp-pill">临时</span>
                              </div>
                              <p v-if="row.locTempUntil" class="pla-loc-exp">截止 {{ row.locTempUntil }}</p>
                              <p class="pla-loc-exp pla-loc-exp--sub">
                                回收时限 {{ row.locAutoReclaimH ?? shell.plaPermPolicy.defaultAutoReclaimHours }}h
                              </p>
                            </td>
                            <td>
                              <span :class="shell.personnelAccessPermClass(row.perm)">{{
                                shell.personnelAccessPermLabel(row.perm)
                              }}</span>
                            </td>
                            <td class="pla-ops">
                              <button type="button" class="pla-btn pla-btn--edit" @click="shell.personnelAccessEdit(row)">
                                编辑
                              </button>
                              <button
                                type="button"
                                class="pla-btn pla-btn--perm"
                                @click="shell.personnelAccessPermissions(row)"
                              >
                                权限
                              </button>
                              <button
                                type="button"
                                :class="[
                                  'pla-btn',
                                  row.terminalBound ? 'pla-btn--recycle' : 'pla-btn--bind',
                                ]"
                                @click="shell.personnelAccessToggleBind(row)"
                              >
                                {{ row.terminalBound ? "回收" : "绑定" }}
                              </button>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div class="pla-list-pager">
                      <span class="pla-list-pager-info"
                        >共 {{ shell.personnelAccessTotalFiltered }} 条，第 {{ shell.personnelAccessPage }} /
                        {{ shell.personnelAccessTotalPages }} 页</span
                      >
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.personnelAccessPage <= 1"
                        @click="shell.personnelAccessPrevPage"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.personnelAccessPage >= shell.personnelAccessTotalPages"
                        @click="shell.personnelAccessNextPage"
                      >
                        下一页
                      </button>
                    </div>
                  </article>

                  <div
                    v-if="shell.plaBindModalOpen"
                    class="adapter-modal-mask pla-bind-mask"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="pla-bind-title"
                    @click.self="shell.closePersonnelAccessBindModal"
                  >
                    <article class="adapter-modal pla-bind-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="pla-bind-title">人员与定位终端绑定</h4>
                          <p class="risk-cl-modal-sub">
                            支持 UWB 定位标签、北斗定位终端、智能手环与人员一对一绑定；测试通过后再入库，实现一人一终端、定位可追溯
                          </p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closePersonnelAccessBindModal">×</button>
                      </header>
                      <div class="adapter-modal-body pla-bind-body">
                        <p class="pla-bind-target">
                          人员：<strong>{{ shell.plaBindTargetName }}</strong>
                        </p>
                        <p class="pla-bind-lead">
                          选择终端类型并录入设备编号，先进行<strong>定位信号连通性</strong>检测，再确认绑定。绑定后系统自动关联该人员的实时位置与轨迹数据。
                        </p>
                        <div class="pla-bind-grid">
                          <label class="pla-hr-field pla-hr-field--wide">
                            <span>终端类型</span>
                            <select v-model="shell.plaBindForm.terminalType" class="pla-select">
                              <option value="uwb">UWB 高精度定位标签</option>
                              <option value="beidou">北斗 / GNSS 定位终端</option>
                              <option value="band">智能手环（融合定位）</option>
                            </select>
                          </label>
                          <label class="pla-hr-field pla-hr-field--wide">
                            <span>终端编号 <i class="pla-hr-req">*</i></span>
                            <input
                              v-model="shell.plaBindForm.terminalId"
                              type="text"
                              class="pla-input"
                              placeholder="如 UWB-101 / BD-G208 / BAND-A886"
                              @input="shell.plaBindForm.signalTestOk = false"
                            />
                          </label>
                          <div class="pla-bind-test-row">
                            <button
                              type="button"
                              class="action-btn"
                              :disabled="shell.plaBindTesting"
                              @click="shell.testPlaBindSignal"
                            >
                              {{ shell.plaBindTesting ? "测试中…" : "测试定位信号连通性" }}
                            </button>
                            <span v-if="shell.plaBindForm.signalTestOk" class="pla-bind-test-ok">已通过连通性检测</span>
                            <span v-else class="pla-bind-test-warn">未检测或未通过</span>
                          </div>
                        </div>
                      </div>
                      <footer class="adapter-modal-foot">
                        <button type="button" class="action-btn" @click="shell.closePersonnelAccessBindModal">取消</button>
                        <button type="button" class="action-btn primary" @click="shell.submitPlaBindConfirm">
                          确认绑定（一人一终端）
                        </button>
                      </footer>
                    </article>
                  </div>

                  <div
                    v-if="shell.plaPermModalOpen"
                    class="adapter-modal-mask pla-perm-mask"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="pla-perm-title"
                    @click.self="shell.closePersonnelAccessPermModal"
                  >
                    <article class="adapter-modal pla-perm-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="pla-perm-title">定位权限配置</h4>
                          <p class="risk-cl-modal-sub">
                            最小权限原则：按部门/岗位批量下发；临时作业单独限时；超时自动回收，支持一键整改防滥用
                          </p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closePersonnelAccessPermModal">×</button>
                      </header>
                      <div class="pla-hr-tabs pla-perm-tabs" role="tablist">
                        <button
                          type="button"
                          class="pla-hr-tab"
                          :class="{ 'is-on': shell.plaPermModalTab === 'single' }"
                          @click="shell.plaPermModalTab = 'single'"
                        >
                          单人授权
                        </button>
                        <button
                          type="button"
                          class="pla-hr-tab"
                          :class="{ 'is-on': shell.plaPermModalTab === 'batch' }"
                          @click="shell.plaPermModalTab = 'batch'"
                        >
                          批量（部门/岗位）
                        </button>
                        <button
                          type="button"
                          class="pla-hr-tab"
                          :class="{ 'is-on': shell.plaPermModalTab === 'policy' }"
                          @click="shell.plaPermModalTab = 'policy'"
                        >
                          全局策略
                        </button>
                      </div>
                      <div class="adapter-modal-body pla-perm-body">
                        <template v-if="shell.plaPermModalTab === 'single'">
                          <p v-if="!shell.plaPermSingleTargetLabel" class="pla-perm-hint">
                            请先在下方列表中点击某一行的「权限」，或通过搜索定位人员后再打开本窗口。
                          </p>
                          <template v-else>
                            <p class="pla-perm-target">
                              当前人员：<strong>{{ shell.plaPermSingleTargetLabel }}</strong>
                            </p>
                            <div class="pla-hr-grid pla-perm-grid">
                              <label class="pla-hr-field pla-hr-field--wide">
                                <span>定位数据权限（最小授权）</span>
                                <select v-model="shell.plaPermSingleForm.locLevel" class="pla-select">
                                  <option value="none">无（不可查看定位）</option>
                                  <option value="view">仅查看实时位置与轨迹</option>
                                  <option value="manage">查看 + 轨迹管理 / 围栏策略</option>
                                </select>
                              </label>
                              <label class="pla-hr-field pla-hr-field--full pla-perm-check">
                                <input v-model="shell.plaPermSingleForm.isTemp" type="checkbox" />
                                <span>临时作业人员专用授权（限时查看定位）</span>
                              </label>
                              <label class="pla-hr-field pla-hr-field--wide">
                                <span>临时授权截止时间</span>
                                <input
                                  v-model="shell.plaPermSingleForm.tempUntilInput"
                                  type="datetime-local"
                                  class="pla-input"
                                  :disabled="!shell.plaPermSingleForm.isTemp"
                                />
                              </label>
                              <label class="pla-hr-field pla-hr-field--wide">
                                <span>权限自动回收时限（小时）</span>
                                <input
                                  v-model.number="shell.plaPermSingleForm.reclaimHours"
                                  type="number"
                                  min="1"
                                  max="8760"
                                  class="pla-input"
                                />
                              </label>
                              <p class="pla-perm-micro">
                                到期后系统将回收定位查看权限；可与全局默认时限叠加审计。
                              </p>
                            </div>
                          </template>
                        </template>
                        <template v-else-if="shell.plaPermModalTab === 'batch'">
                          <p class="pla-perm-lead">
                            对同时匹配 <strong>部门</strong> 与 <strong>岗位关键字</strong> 的在职人员批量赋权；勾选「仅临时作业人员」时仅对资质为临时资质者生效，用于短期外协。
                          </p>
                          <div class="pla-hr-grid">
                            <label class="pla-hr-field">
                              <span>部门</span>
                              <select v-model="shell.plaPermBatchForm.dept" class="pla-select">
                                <option value="">全部部门（不限制）</option>
                                <option value="设备部">设备部</option>
                                <option value="生产一车间">生产一车间</option>
                                <option value="生产二车间">生产二车间</option>
                                <option value="仓储部">仓储部</option>
                                <option value="外协班组">外协班组</option>
                              </select>
                            </label>
                            <label class="pla-hr-field">
                              <span>岗位关键字</span>
                              <input
                                v-model="shell.plaPermBatchForm.positionKw"
                                type="text"
                                class="pla-input"
                                placeholder="如 班组长、操作工，留空则不过滤"
                              />
                            </label>
                            <label class="pla-hr-field pla-hr-field--wide">
                              <span>批量赋权等级</span>
                              <select v-model="shell.plaPermBatchForm.locLevel" class="pla-select">
                                <option value="view">仅查看</option>
                                <option value="manage">查看+管理</option>
                                <option value="none">全部回收为无</option>
                              </select>
                            </label>
                            <label class="pla-hr-field pla-hr-field--full pla-perm-check">
                              <input v-model="shell.plaPermBatchForm.onlyTempWorker" type="checkbox" />
                              <span>仅临时作业人员（qual=临时资质）</span>
                            </label>
                          </div>
                        </template>
                        <template v-else>
                          <p class="pla-perm-lead">
                            默认自动回收时限应用于<strong>新授权</strong>及<strong>批量下发未单独填写时限</strong>的人员；开启岗位联动后，调岗将自动把定位权限降为「仅查看」以免权限漂移。
                          </p>
                          <div class="pla-hr-grid">
                            <label class="pla-hr-field">
                              <span>默认自动回收时限（小时）</span>
                              <input
                                v-model.number="shell.plaPermPolicy.defaultAutoReclaimHours"
                                type="number"
                                min="1"
                                max="8760"
                                class="pla-input"
                              />
                            </label>
                            <label class="pla-hr-field pla-hr-field--full pla-perm-check">
                              <input v-model="shell.plaPermPolicy.syncPermOnJobChange" type="checkbox" />
                              <span>岗位变动时自动同步权限（重置为仅查看+清空临时授权）</span>
                            </label>
                          </div>
                        </template>
                      </div>
                      <footer class="adapter-modal-foot pla-perm-foot">
                        <button type="button" class="action-btn" @click="shell.closePersonnelAccessPermModal">取消</button>
                        <template v-if="shell.plaPermModalTab === 'single'">
                          <button
                            type="button"
                            class="action-btn pla-perm-danger"
                            :disabled="!shell.plaPermSingleTargetLabel"
                            @click="shell.submitPlaPermReclaimCurrent"
                          >
                            立即回收定位权限
                          </button>
                          <button type="button" class="action-btn primary" @click="shell.submitPlaPermSingleSave">
                            保存单人权限
                          </button>
                        </template>
                        <template v-else-if="shell.plaPermModalTab === 'batch'">
                          <button type="button" class="action-btn primary" @click="shell.submitPlaPermBatch">
                            执行批量下发
                          </button>
                        </template>
                        <template v-else>
                          <button type="button" class="action-btn primary" @click="shell.submitPlaPermPolicySave">
                            保存全局策略
                          </button>
                        </template>
                      </footer>
                    </article>
                  </div>

                  <div
                    v-if="shell.plaHrModalOpen"
                    class="adapter-modal-mask pla-hr-mask"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="pla-hr-title"
                    @click.self="shell.closePersonnelAccessHrModal"
                  >
                    <article class="adapter-modal pla-hr-modal">
                      <header class="adapter-modal-head">
                        <div>
                          <h4 id="pla-hr-title">人员信息维护</h4>
                          <p class="risk-cl-modal-sub">新增、离职、调岗统一入口，保障人员主数据与权限同步</p>
                        </div>
                        <button type="button" class="modal-close-btn" @click="shell.closePersonnelAccessHrModal">×</button>
                      </header>
                      <div class="pla-hr-tabs" role="tablist">
                        <button
                          type="button"
                          role="tab"
                          class="pla-hr-tab"
                          :class="{ 'is-on': shell.plaHrTab === 'add' }"
                          @click="shell.plaHrTab = 'add'"
                        >
                          新增人员
                        </button>
                        <button
                          type="button"
                          role="tab"
                          class="pla-hr-tab"
                          :class="{ 'is-on': shell.plaHrTab === 'leave' }"
                          @click="shell.plaHrTab = 'leave'"
                        >
                          办理离职
                        </button>
                        <button
                          type="button"
                          role="tab"
                          class="pla-hr-tab"
                          :class="{ 'is-on': shell.plaHrTab === 'transfer' }"
                          @click="shell.plaHrTab = 'transfer'"
                        >
                          调岗信息
                        </button>
                      </div>
                      <div class="adapter-modal-body pla-hr-body">
                        <template v-if="shell.plaHrTab === 'add'">
                          <div class="pla-hr-grid">
                            <label class="pla-hr-field">
                              <span>姓名 <i class="pla-hr-req">*</i></span>
                              <input v-model="shell.plaHrAddForm.name" type="text" class="pla-input" placeholder="请输入姓名" />
                            </label>
                            <label class="pla-hr-field">
                              <span>工号</span>
                              <input
                                v-model="shell.plaHrAddForm.empId"
                                type="text"
                                class="pla-input"
                                placeholder="留空则系统自动生成"
                              />
                            </label>
                            <label class="pla-hr-field">
                              <span>部门 <i class="pla-hr-req">*</i></span>
                              <select v-model="shell.plaHrAddForm.dept" class="pla-select">
                                <option value="">请选择</option>
                                <option value="设备部">设备部</option>
                                <option value="生产一车间">生产一车间</option>
                                <option value="生产二车间">生产二车间</option>
                                <option value="仓储部">仓储部</option>
                                <option value="外协班组">外协班组</option>
                              </select>
                            </label>
                            <label class="pla-hr-field">
                              <span>岗位 <i class="pla-hr-req">*</i></span>
                              <input v-model="shell.plaHrAddForm.position" type="text" class="pla-input" placeholder="如 安全主管 / 操作工" />
                            </label>
                            <label class="pla-hr-field">
                              <span>联系方式</span>
                              <input v-model="shell.plaHrAddForm.phone" type="text" class="pla-input" placeholder="手机或内线" />
                            </label>
                            <label class="pla-hr-field">
                              <span>作业区域</span>
                              <input v-model="shell.plaHrAddForm.workArea" type="text" class="pla-input" placeholder="如 生产一车间A区" />
                            </label>
                            <label class="pla-hr-field pla-hr-field--wide">
                              <span>资质 / 证书类型</span>
                              <select v-model="shell.plaHrAddForm.qual" class="pla-select">
                                <option value="safety">安全管理证</option>
                                <option value="equip">设备运维证</option>
                                <option value="special">特种操作证</option>
                                <option value="temp">临时资质</option>
                              </select>
                            </label>
                            <label class="pla-hr-field pla-hr-field--full">
                              <span>特种作业资质说明</span>
                              <textarea
                                v-model="shell.plaHrAddForm.specQualNote"
                                class="pla-hr-textarea"
                                rows="3"
                                placeholder="电工、焊接、高处作业等特种作业资质编号或有效期说明（可归档备查）"
                              />
                            </label>
                          </div>
                        </template>
                        <template v-else-if="shell.plaHrTab === 'leave'">
                          <p class="pla-hr-lead">选择待离职人员，确认后将从在岗名单中移除并回收默认权限。</p>
                          <label class="pla-hr-field pla-hr-field--full">
                            <span>离职人员</span>
                            <select v-model="shell.plaHrLeaveEmpId" class="pla-select">
                              <option v-for="r in shell.personnelAccessAllRows" :key="r.id" :value="r.id">
                                {{ r.id }} · {{ r.name }} · {{ r.deptPos }}
                              </option>
                            </select>
                          </label>
                        </template>
                        <template v-else>
                          <p class="pla-hr-lead">更新部门、岗位与作业区域，档案与列表即时同步。</p>
                          <div class="pla-hr-grid">
                            <label class="pla-hr-field pla-hr-field--full">
                              <span>调岗人员</span>
                              <select v-model="shell.plaHrTransferForm.empId" class="pla-select">
                                <option v-for="r in shell.personnelAccessAllRows" :key="r.id" :value="r.id">
                                  {{ r.id }} · {{ r.name }}
                                </option>
                              </select>
                            </label>
                            <label class="pla-hr-field">
                              <span>新部门 <i class="pla-hr-req">*</i></span>
                              <select v-model="shell.plaHrTransferForm.newDept" class="pla-select">
                                <option value="">请选择</option>
                                <option value="设备部">设备部</option>
                                <option value="生产一车间">生产一车间</option>
                                <option value="生产二车间">生产二车间</option>
                                <option value="仓储部">仓储部</option>
                                <option value="外协班组">外协班组</option>
                              </select>
                            </label>
                            <label class="pla-hr-field">
                              <span>新岗位 <i class="pla-hr-req">*</i></span>
                              <input v-model="shell.plaHrTransferForm.newPosition" type="text" class="pla-input" placeholder="新岗位名称" />
                            </label>
                            <label class="pla-hr-field pla-hr-field--full">
                              <span>新作业区域</span>
                              <input v-model="shell.plaHrTransferForm.newWorkArea" type="text" class="pla-input" placeholder="可选，不填则保留原作业区域" />
                            </label>
                          </div>
                        </template>
                      </div>
                      <footer class="adapter-modal-foot pla-hr-foot">
                        <button type="button" class="action-btn" @click="shell.closePersonnelAccessHrModal">取消</button>
                        <button
                          v-if="shell.plaHrTab === 'add'"
                          type="button"
                          class="action-btn primary"
                          @click="shell.submitPlaHrAdd"
                        >
                          保存并入库
                        </button>
                        <button
                          v-else-if="shell.plaHrTab === 'leave'"
                          type="button"
                          class="action-btn primary"
                          @click="shell.submitPlaHrLeave"
                        >
                          确认离职
                        </button>
                        <button
                          v-else
                          type="button"
                          class="action-btn primary"
                          @click="shell.submitPlaHrTransfer"
                        >
                          保存调岗
                        </button>
                      </footer>
                    </article>
                  </div>
                </div>
              </template>

              <template v-else-if="route.name === 'personnel-location-realtime'">
                <article class="panel adapter-page-head plr-page-head">
                  <div>
                    <h3>厂区人员实时定位</h3>
                    <p>
                      {{ PERSONNEL_SAFETY_MODULE }} &gt; {{ shell.personnelActiveGroupLabel }} &gt; 厂区人员实时定位
                    </p>
                  </div>
                  <div class="plr-head-meta">
                    <div class="plr-head-actions">
                      <button type="button" class="action-btn primary" @click="shell.plrAlertModalOpen = true">
                        实时告警通知
                      </button>
                      <button type="button" class="action-btn primary" @click="shell.plrFenceConfigModalOpen = true">
                        电子围栏配置
                      </button>
                    </div>
                    <span class="plr-head-lock">🔒 数据加密传输中</span>
                    <span class="plr-head-sync">多终端同步 · 上次校准 {{ shell.plrLastSyncAt }}</span>
                  </div>
                </article>

                <section class="plr-kpi-row">
                  <article v-for="k in shell.plrKpiCards" :key="k.key" class="panel plr-kpi-card">
                    <p class="plr-kpi-title">{{ k.title }}</p>
                    <p :class="['plr-kpi-value', k.isText ? 'plr-kpi-value--text' : '']">{{ k.value }}</p>
                  </article>
                </section>

                <div class="plr-view-tabs" role="tablist" aria-label="展示模式">
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="shell.plrViewMode === 'map'"
                    :class="['plr-view-tab', shell.plrViewMode === 'map' ? 'is-active' : '']"
                    @click="shell.plrViewMode = 'map'"
                  >
                    <span class="plr-view-tab-ic" aria-hidden="true">▣</span>
                    地图视图
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="shell.plrViewMode === 'list'"
                    :class="['plr-view-tab', shell.plrViewMode === 'list' ? 'is-active' : '']"
                    @click="shell.plrViewMode = 'list'"
                  >
                    <span class="plr-view-tab-ic" aria-hidden="true">☰</span>
                    人员列表
                  </button>
                  <button
                    type="button"
                    role="tab"
                    :aria-selected="shell.plrViewMode === 'stats'"
                    :class="['plr-view-tab', shell.plrViewMode === 'stats' ? 'is-active' : '']"
                    @click="shell.plrViewMode = 'stats'"
                  >
                    <span class="plr-view-tab-ic" aria-hidden="true">◔</span>
                    区域统计
                  </button>
                </div>

                <article v-show="shell.plrViewMode === 'map'" class="panel plr-map-panel">
                  <div class="plr-map-panel-head">
                    <h4>厂区地图 · 实时位置与电子围栏</h4>
                    <span class="plr-map-legend">
                      <span><i class="plr-legend-dot plr-legend-dot--alarm"></i>人员告警</span>
                      <span><i class="plr-legend-dot plr-legend-dot--ok"></i>正常</span>
                      <span><i class="plr-legend-dot plr-legend-dot--warn"></i>预警</span>
                      <span class="plr-map-legend-gap"><i class="plr-fence-legend-swatch plr-fence-legend--forbidden"></i>禁入</span>
                      <span><i class="plr-fence-legend-swatch plr-fence-legend--danger"></i>高危</span>
                      <span><i class="plr-fence-legend-swatch plr-fence-legend--confined"></i>受限空间</span>
                    </span>
                  </div>
                  <div class="plr-map-fence-toolbar">
                    <span class="plr-map-fence-label">地图工具</span>
                    <button
                      type="button"
                      :class="['action-btn', shell.plrFenceMapMode === 'view' ? 'primary' : '']"
                      @click="shell.plrFenceMapMode = 'view'"
                    >
                      浏览定位
                    </button>
                    <button
                      type="button"
                      :class="['action-btn', shell.plrFenceMapMode === 'rect' ? 'primary' : '']"
                      @click="shell.plrFenceMapMode = 'rect'"
                    >
                      框选围栏
                    </button>
                    <template v-if="shell.plrFenceMapMode === 'rect'">
                      <select v-model="shell.plrFenceRectKind" class="pla-input plr-fence-kind-select">
                        <option value="forbidden">禁入区域</option>
                        <option value="danger">高危区域</option>
                        <option value="confined">受限空间</option>
                      </select>
                      <span class="plr-map-fence-hint">在画布上按住拖拽绘制矩形，松开保存</span>
                    </template>
                  </div>
                  <div
                    ref="shell.plrMapCanvasRef"
                    class="plr-map-canvas"
                    :class="{ 'plr-map-canvas--draw': shell.plrFenceMapMode === 'rect' }"
                    aria-label="厂区示意图"
                  >
                    <div class="plr-map-grid"></div>
                    <div
                      v-for="z in shell.plrFenceZones"
                      :key="z.id"
                      :class="shell.plrFenceZoneClass(z.kind)"
                      :style="shell.plrFenceZoneStyle(z)"
                      aria-hidden="true"
                    >
                      <span class="plr-fence-zone-tag">{{ z.name }}</span>
                    </div>
                    <div v-if="shell.plrFencePreviewBox" class="plr-draw-preview" :style="shell.plrFencePreviewBox"></div>
                    <div
                      v-if="shell.plrFenceMapMode === 'rect'"
                      class="plr-map-draw-layer"
                      @pointerdown="shell.plrFencePointerDown"
                    ></div>
                    <button
                      v-for="row in shell.plrPersonnel"
                      :key="row.id"
                      type="button"
                      :class="shell.plrPinClass(row)"
                      :style="{ left: row.mapX + '%', top: row.mapY + '%' }"
                      :title="`${row.name} ${row.statusLabel} 电量${row.battery}%`"
                    >
                      <span class="plr-pin-dot"></span>
                      <span class="plr-pin-label"
                        >{{ row.name }} · {{ row.statusLabel }} · 电量 {{ row.battery }}%</span
                      >
                    </button>
                  </div>
                </article>

                <article v-show="shell.plrViewMode === 'list'" class="panel plr-list-panel">
                  <div class="plr-list-toolbar">
                    <input
                      v-model="shell.plrListFilters.keyword"
                      type="search"
                      class="pla-input plr-list-input"
                      placeholder="姓名 / 工号 / 终端编号"
                    />
                    <select v-model="shell.plrListFilters.areaKey" class="pla-input plr-list-select">
                      <option value="">全部区域</option>
                      <option v-for="a in plrAreas" :key="a.key" :value="a.key">{{ a.label }}</option>
                    </select>
                    <select v-model="shell.plrListFilters.statusLevel" class="pla-input plr-list-select">
                      <option value="">全部状态</option>
                      <option value="alarm">越界/告警</option>
                      <option value="warn">低电量等预警</option>
                      <option value="normal">正常在岗</option>
                    </select>
                    <button type="button" class="action-btn primary" @click="shell.plrListSearch">查询</button>
                    <button type="button" class="action-btn" @click="shell.plrListReset">重置</button>
                  </div>
                  <div class="pla-table-scroll">
                    <table class="priority-config-table pla-table plr-list-table">
                      <thead>
                        <tr>
                          <th>姓名</th>
                          <th>工号</th>
                          <th>区域</th>
                          <th>坐标</th>
                          <th>在岗</th>
                          <th>终端电量</th>
                          <th>终端编号</th>
                          <th>链路</th>
                          <th>更新时间</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in shell.plrListPaged" :key="row.id">
                          <td>{{ row.name }}</td>
                          <td>{{ row.id }}</td>
                          <td>{{ shell.plrAreaLabel(row.areaKey) }}</td>
                          <td>{{ row.mapX }}%, {{ row.mapY }}%</td>
                          <td>{{ row.duty }}</td>
                          <td>
                            <span :class="row.battery < 25 ? 'plr-batt plr-batt--low' : 'plr-batt'">{{ row.battery }}%</span>
                          </td>
                          <td>{{ row.terminalId }}</td>
                          <td>
                            <span :class="row.linkStatus === 'online' ? 'plr-link-ok' : 'plr-link-off'">{{
                              row.linkStatus === "online" ? "在线" : "离线"
                            }}</span>
                            <template v-if="row.terminalAlarm === 'offline'">
                              <span class="plr-term-alarm">终端告警</span>
                            </template>
                          </td>
                          <td>{{ row.updatedAt }}</td>
                        </tr>
                        <tr v-if="shell.plrListPaged.length === 0">
                          <td colspan="9" class="empty-log-tip">当前筛选条件下暂无人员</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div class="pla-list-pager plr-list-pager">
                    <span class="pla-list-pager-info"
                      >共 {{ shell.plrListFiltered.length }} 条，第 {{ shell.plrListPage }} / {{ shell.plrListTotalPages }} 页</span
                    >
                    <button type="button" class="action-btn" :disabled="shell.plrListPage <= 1" @click="shell.plrListPrevPage">
                      上一页
                    </button>
                    <button
                      type="button"
                      class="action-btn"
                      :disabled="shell.plrListPage >= shell.plrListTotalPages"
                      @click="shell.plrListNextPage"
                    >
                      下一页
                    </button>
                  </div>
                </article>

                <article v-show="shell.plrViewMode === 'stats'" class="panel plr-stats-panel">
                  <div class="panel-head">
                    <h4>各区域人员数量与分布密度</h4>
                    <span class="plr-stats-sub">密度按「人 / 千㎡」折算</span>
                  </div>
                  <div class="plr-stats-grid">
                    <div v-for="s in shell.plrStatsByArea" :key="s.key" class="plr-stats-card">
                      <div class="plr-stats-card-head">
                        <span class="plr-stats-name">{{ s.label }}</span>
                        <span class="plr-stats-count">{{ s.count }} 人</span>
                      </div>
                      <p class="plr-stats-meta">区域面积约 {{ s.areaM2 }} ㎡ · 分布密度 {{ s.density }} 人/千㎡</p>
                      <div class="plr-stats-bar-wrap">
                        <div
                          class="plr-stats-bar"
                          :style="{ width: Math.min(100, (s.count / shell.plrStatsMaxCount) * 100) + '%' }"
                        ></div>
                      </div>
                    </div>
                  </div>
                </article>

                <div
                  v-if="shell.plrAlertModalOpen"
                  class="adapter-modal-mask plr-modal-mask"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="plr-alert-modal-title"
                  @click.self="shell.plrAlertModalOpen = false"
                >
                  <article class="adapter-modal plr-modal-alert" @click.stop>
                    <header class="adapter-modal-head">
                      <div>
                        <h4 id="plr-alert-modal-title">实时告警通知</h4>
                        <p class="risk-cl-modal-sub">未授权进入 / 超时停留 / 终端异常将即时推送</p>
                      </div>
                      <button type="button" class="modal-close-btn" aria-label="关闭" @click="shell.plrAlertModalOpen = false">
                        ×
                      </button>
                    </header>
                    <div class="adapter-modal-body plr-modal-body--scroll">
                      <div class="plr-alert-stack">
                        <div v-for="a in shell.plrFenceAlerts" :key="a.id" class="plr-alert-item">
                          <div class="plr-alert-item-inner">
                            <span class="plr-alert-ic" aria-hidden="true">!</span>
                            <div>
                              <p class="plr-alert-title">{{ a.title }}</p>
                              <p class="plr-alert-body">{{ a.body }}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                </div>

                <div
                  v-if="shell.plrFenceConfigModalOpen"
                  class="adapter-modal-mask plr-modal-mask"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="plr-fence-modal-title"
                  @click.self="shell.plrFenceConfigModalOpen = false"
                >
                  <article class="adapter-modal plr-modal-fence" @click.stop>
                    <header class="adapter-modal-head">
                      <div>
                        <h4 id="plr-fence-modal-title">危险区域电子围栏配置</h4>
                        <p class="risk-cl-modal-sub">框选禁入 / 高危 / 受限空间，并设定告警规则与推送对象</p>
                      </div>
                      <button
                        type="button"
                        class="modal-close-btn"
                        aria-label="关闭"
                        @click="shell.plrFenceConfigModalOpen = false"
                      >
                        ×
                      </button>
                    </header>
                    <div class="adapter-modal-body plr-modal-body--scroll">
                      <div class="plr-fence-config-grid plr-fence-config-grid--modal">
                        <div class="plr-fence-rules">
                          <h5 class="plr-fence-h5">围栏告警规则</h5>
                          <p class="plr-fence-lead">
                            人员未经授权进入围栏、或在受限空间内停留超过阈值时，系统立即触发告警，并同步推送至安全管理员与现场终端。
                          </p>
                          <label class="plr-fence-check">
                            <input v-model="shell.plrFenceRules.entryWithoutAuth" type="checkbox" />
                            未授权进入立即告警
                          </label>
                          <label class="plr-fence-check">
                            <input v-model="shell.plrFenceRules.overstayEnabled" type="checkbox" />
                            超时停留告警
                          </label>
                          <label class="plr-fence-inline">
                            <span>停留阈值（分钟）</span>
                            <input
                              v-model.number="shell.plrFenceRules.overstayMinutes"
                              type="number"
                              min="1"
                              max="480"
                              class="pla-input plr-fence-num"
                            />
                          </label>
                          <p class="plr-fence-push-title">推送对象与渠道</p>
                          <label class="plr-fence-check">
                            <input v-model="shell.plrFenceRules.pushSafetyAdmin" type="checkbox" /> 安全管理员（工作台 / 企业微信）
                          </label>
                          <label class="plr-fence-check">
                            <input v-model="shell.plrFenceRules.pushOnsite" type="checkbox" /> 现场人员（手环震动 / App 推送）
                          </label>
                          <label class="plr-fence-check">
                            <input v-model="shell.plrFenceRules.voiceBroadcast" type="checkbox" /> 区域语音广播联动
                          </label>
                          <label class="plr-fence-check">
                            <input v-model="shell.plrFenceRules.pushSms" type="checkbox" /> 短信备份通道
                          </label>
                          <button type="button" class="action-btn primary" @click="shell.savePlrFenceRules">保存规则</button>
                        </div>
                        <div class="plr-fence-zone-table-wrap">
                          <h5 class="plr-fence-h5">已配置围栏列表</h5>
                          <p class="plr-fence-table-hint">坐标与范围为地图画布百分比，与「地图视图」内电子围栏叠加一致。</p>
                          <div class="pla-table-scroll">
                            <table class="priority-config-table pla-table plr-fence-table">
                              <thead>
                                <tr>
                                  <th>名称</th>
                                  <th>类型</th>
                                  <th>位置与范围（L/T/W×H）</th>
                                  <th>操作</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr v-for="z in shell.plrFenceZones" :key="z.id">
                                  <td>{{ z.name }}</td>
                                  <td>{{ shell.plrFenceKindLabel(z.kind) }}</td>
                                  <td class="plr-fence-coords">
                                    {{ z.left.toFixed(1) }}% , {{ z.top.toFixed(1) }}% · {{ z.width.toFixed(1) }}% ×
                                    {{ z.height.toFixed(1) }}%
                                  </td>
                                  <td>
                                    <button type="button" class="pla-btn pla-btn--edit" @click="shell.plrFenceRemoveZone(z.id)">
                                      删除
                                    </button>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              </template>

              <template v-else-if="route.name === 'personnel-location-track'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>人员轨迹分析与管理</h3>
                    <p>
                      {{ PERSONNEL_SAFETY_MODULE }} &gt; {{ shell.personnelActiveGroupLabel }} &gt; 人员轨迹分析与管理
                    </p>
                  </div>
                </article>

                <section class="plt-kpi-row">
                  <article v-for="k in pltKpiCards" :key="k.key" class="panel plt-kpi-card">
                    <p class="plt-kpi-title">{{ k.title }}</p>
                    <p :class="['plt-kpi-value', k.isText ? 'plt-kpi-value--text' : '']">{{ k.value }}</p>
                  </article>
                </section>

                <article class="panel plt-search-panel">
                  <div class="panel-head">
                    <h4>轨迹精准检索</h4>
                  </div>
                  <div class="plt-search-row">
                    <label class="plt-field">
                      <span>人员姓名 / 工号</span>
                      <input v-model="shell.pltFilters.keyword" type="text" class="pla-input" placeholder="姓名或 EMP 工号" />
                    </label>
                    <label class="plt-field">
                      <span>开始时间</span>
                      <input v-model="shell.pltFilters.start" type="datetime-local" class="pla-input plt-datetime" />
                    </label>
                    <label class="plt-field">
                      <span>结束时间</span>
                      <input v-model="shell.pltFilters.end" type="datetime-local" class="pla-input plt-datetime" />
                    </label>
                    <label class="plt-field">
                      <span>作业区域</span>
                      <select v-model="shell.pltFilters.area" class="pla-input">
                        <option v-for="w in pltWorkAreaOptions" :key="w" :value="w">{{ w }}</option>
                      </select>
                    </label>
                    <div class="plt-search-actions">
                      <button type="button" class="action-btn primary" @click="shell.pltSearchTrajectory">查询轨迹</button>
                      <button type="button" class="action-btn" @click="shell.pltResetFilters">重置</button>
                    </div>
                  </div>
                </article>

                <article class="panel plt-playback-panel">
                  <div class="plt-playback-head">
                    <h4>人员轨迹回放</h4>
                    <span class="plt-ia-badge">智能分析已开启</span>
                  </div>
                  <div class="plt-map-wrap" aria-label="轨迹地图">
                    <div class="plt-map-grid"></div>
                    <svg
                      class="plt-map-svg"
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <polyline
                        v-if="shell.pltPolylinePoints"
                        class="plt-path-line"
                        :points="shell.pltPolylinePoints"
                        fill="none"
                      />
                      <circle class="plt-path-head" :cx="shell.pltCurrentPos.mapX" :cy="shell.pltCurrentPos.mapY" r="1.35" />
                    </svg>
                    <div
                      v-for="(m, idx) in shell.pltKeyMarkers"
                      :key="'plt-mp-' + idx"
                      class="plt-mp"
                      :style="{ left: m.mapX + '%', top: m.mapY + '%' }"
                    >
                      <span :class="shell.pltMarkerDotClass(m.kind)"></span>
                      <span class="plt-mp-label">{{ shell.pltMarkerCaption(m) }}</span>
                    </div>
                  </div>
                  <div class="plt-controls">
                    <button
                      type="button"
                      class="action-btn plt-play-btn primary"
                      :aria-label="shell.pltPlaying ? '暂停' : '播放'"
                      @click="shell.pltTogglePlayback"
                    >
                      {{ shell.pltPlaying ? "⏸ 暂停" : "▶ 播放" }}
                    </button>
                    <div class="plt-speed-group">
                      <button
                        type="button"
                        :class="['plt-speed-btn', shell.pltSpeed === 1 ? 'is-active' : '']"
                        @click="shell.pltSetPlaybackSpeed(1)"
                      >
                        1.0x
                      </button>
                      <button
                        type="button"
                        :class="['plt-speed-btn', shell.pltSpeed === 1.5 ? 'is-active' : '']"
                        @click="shell.pltSetPlaybackSpeed(1.5)"
                      >
                        1.5x
                      </button>
                      <button
                        type="button"
                        :class="['plt-speed-btn', shell.pltSpeed === 2 ? 'is-active' : '']"
                        @click="shell.pltSetPlaybackSpeed(2)"
                      >
                        2.0x
                      </button>
                    </div>
                    <div class="plt-scrub">
                      <input
                        v-model.number="shell.pltProgress"
                        type="range"
                        min="0"
                        max="1"
                        step="0.001"
                        class="plt-scrub-input"
                        @pointerdown="shell.pltPauseForScrub"
                      />
                    </div>
                    <span class="plt-time-readout">{{ shell.pltCurrentClock }} / {{ shell.pltEndClock }}</span>
                  </div>
                </article>
              </template>

              <template v-else-if="shell.isPersonnelSafetyLeafPage">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>{{ shell.personnelActiveLeafMeta?.label }}</h3>
                    <p>
                      {{ PERSONNEL_SAFETY_MODULE }} &gt; {{ shell.personnelActiveGroupLabel }} &gt;
                      {{ shell.personnelActiveLeafMeta?.label }}
                    </p>
                  </div>
                </article>
              </template>

              <template v-else-if="shell.isRiskLeafPlaceholderPage">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>{{ shell.riskActiveLeafMeta?.label }}</h3>
                    <p>
                      {{ RISK_MODULE }} &gt; {{ shell.riskActiveGroupLabel }} &gt; {{ shell.riskActiveLeafMeta?.label }}
                    </p>
                  </div>
                </article>
              </template>

              <template v-else-if="route.name === 'monitoring-data-life-sign'">
                <article class="panel adapter-page-head">
                  <div>
                    <h3>人员生命体征与通信安全</h3>
                    <p>人员安全行为管理 &gt; 生命体征监测 &gt; 通信安全保障</p>
                  </div>
                  <div class="scheduling-actions">
                    <button type="button" class="action-btn" @click="shell.openCommunicationModal">通信安全</button>
                    <button type="button" class="action-btn" @click="shell.openFatigueModal">作业疲劳检测</button>
                    <button type="button" class="action-btn primary" @click="shell.addLifeBandBinding">
                      新增手环绑定
                    </button>
                  </div>
                </article>

                <article class="panel life-sign-panel">
                  <div class="panel-head">
                    <h4>智能手环接入与绑定</h4>
                    <span class="life-bound-total">已绑定设备：126 台</span>
                  </div>
                  <div class="life-filter-row">
                    <input v-model="shell.lifeSignFilters.bandCode" type="text" placeholder="手环编号" />
                    <input v-model="shell.lifeSignFilters.userName" type="text" placeholder="人员姓名" />
                    <select v-model="shell.lifeSignFilters.area">
                      <option value="">全部区域</option>
                      <option>核心生产区</option>
                      <option>高危作业区</option>
                      <option>仓储作业区</option>
                      <option>巡检通道</option>
                    </select>
                    <select v-model="shell.lifeSignFilters.status">
                      <option value="">全部状态</option>
                      <option>已绑定</option>
                      <option>待绑定</option>
                    </select>
                    <button type="button" class="action-btn" @click="shell.searchLifeSignBindings">查询</button>
                    <button type="button" class="action-btn" @click="shell.resetLifeSignFilters">重置</button>
                  </div>
                  <table class="priority-config-table life-sign-table">
                    <thead>
                      <tr>
                        <th>手环编号</th>
                        <th>人员姓名</th>
                        <th>工号</th>
                        <th>负责区域</th>
                        <th>绑定状态</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="item in shell.pagedLifeSignBindings"
                        :key="item.bandCode"
                        :class="['life-row', shell.selectedLifeBandCode === item.bandCode ? 'active' : '']"
                        @click="shell.selectLifeBand(item)"
                      >
                        <td>{{ item.bandCode }}</td>
                        <td>{{ item.userName }}</td>
                        <td>{{ item.userCode }}</td>
                        <td>{{ item.area }}</td>
                        <td><em class="life-bind-tag">{{ item.status }}</em></td>
                        <td class="life-action-cell">
                          <button type="button" class="op-btn edit" @click="shell.viewLifeBandData(item)">
                            查看数据
                          </button>
                          <button type="button" class="op-btn delete" @click="shell.unbindLifeBand(item)">
                            解绑绑定
                          </button>
                        </td>
                      </tr>
                      <tr v-if="shell.pagedLifeSignBindings.length === 0">
                        <td colspan="6" class="empty-log-tip">当前筛选条件下暂无绑定数据</td>
                      </tr>
                    </tbody>
                  </table>
                  <div class="life-pagination">
                    <span>
                      共 {{ shell.filteredLifeSignBindings.length }} 条，第
                      {{ Math.min(shell.lifeSignPagination.page, shell.lifeSignTotalPages) }}/{{ shell.lifeSignTotalPages }} 页
                    </span>
                    <div class="page-actions">
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.lifeSignPagination.page <= 1"
                        @click="shell.changeLifeSignPage(shell.lifeSignPagination.page - 1)"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        class="action-btn"
                        :disabled="shell.lifeSignPagination.page >= shell.lifeSignTotalPages"
                        @click="shell.changeLifeSignPage(shell.lifeSignPagination.page + 1)"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </article>

                <article v-if="shell.selectedLifeBandCode" class="panel life-monitor-panel">
                  <div class="panel-head">
                    <h4>人员生命体征实时监测</h4>
                  </div>
                  <div class="life-vital-grid">
                    <div class="life-vital-card">
                      <div class="life-vital-head">
                        <span>心率</span>
                        <em class="life-vital-status">{{ shell.selectedLifeSignRealtime.statuses[0] }}</em>
                      </div>
                      <p class="life-vital-value">{{ shell.selectedLifeSignRealtime.heartRate }}</p>
                      <div class="life-vital-bar">
                        <span :style="{ width: `${shell.selectedLifeSignRealtime.bars[0]}%` }"></span>
                      </div>
                    </div>
                    <div class="life-vital-card">
                      <div class="life-vital-head">
                        <span>血压</span>
                        <em class="life-vital-status">{{ shell.selectedLifeSignRealtime.statuses[1] }}</em>
                      </div>
                      <p class="life-vital-value">{{ shell.selectedLifeSignRealtime.bloodPressure }}</p>
                      <div class="life-vital-bar">
                        <span :style="{ width: `${shell.selectedLifeSignRealtime.bars[1]}%` }"></span>
                      </div>
                    </div>
                    <div class="life-vital-card">
                      <div class="life-vital-head">
                        <span>血氧饱和度</span>
                        <em class="life-vital-status">{{ shell.selectedLifeSignRealtime.statuses[2] }}</em>
                      </div>
                      <p class="life-vital-value">{{ shell.selectedLifeSignRealtime.bloodOxygen }}</p>
                      <div class="life-vital-bar">
                        <span :style="{ width: `${shell.selectedLifeSignRealtime.bars[2]}%` }"></span>
                      </div>
                    </div>
                    <div class="life-vital-card">
                      <div class="life-vital-head">
                        <span>定位状态</span>
                        <em class="life-vital-status locate">{{ shell.selectedLifeSignRealtime.statuses[3] }}</em>
                      </div>
                      <p class="life-vital-value">{{ shell.selectedLifeSignRealtime.location }}</p>
                      <p class="life-vital-sub">{{ shell.selectedLifeSignRealtime.locationDetail }}</p>
                    </div>
                  </div>
                  <p class="life-monitor-tip">
                    生命体征超出安全范围时，系统将立即自动预警，提醒人员休息或求助
                  </p>
                </article>

                <div v-if="shell.showFatigueModal" class="adapter-modal-mask" @click.self="shell.closeFatigueModal">
                  <article class="adapter-modal fatigue-modal">
                    <header class="adapter-modal-head">
                      <h4>作业疲劳状态监测</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeFatigueModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <div class="panel-head fatigue-modal-head">
                        <span></span>
                        <label class="inline-check">
                          <input v-model="shell.fatigueMonitorEnabled" type="checkbox" />
                          开启疲劳监测
                        </label>
                      </div>
                      <div class="fatigue-grid">
                        <section class="fatigue-card">
                          <h5>疲劳分析依据</h5>
                          <ul>
                            <li>生理信号（心率/血氧）</li>
                            <li>连续作业时长</li>
                            <li>行为动作频率</li>
                            <li>岗位危险等级</li>
                          </ul>
                        </section>
                        <section class="fatigue-card">
                          <h5>预警联动机制</h5>
                          <ul class="warn-list">
                            <li>实时推送预警至本人</li>
                            <li>同步通知安全管理员</li>
                            <li>紧急情况联动急救人员</li>
                            <li>自动上报企业安全平台</li>
                          </ul>
                        </section>
                      </div>
                      <p class="fatigue-tip">
                        高危作业强制开启：疲劳状态识别准确率≥95%，严防疲劳作业引发安全事故
                      </p>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeFatigueModal">关闭</button>
                    </footer>
                  </article>
                </div>

                <div v-if="shell.showCommunicationModal" class="adapter-modal-mask" @click.self="shell.closeCommunicationModal">
                  <article class="adapter-modal communication-modal">
                    <header class="adapter-modal-head">
                      <h4>通信安全</h4>
                      <button type="button" class="modal-close-btn" @click="shell.closeCommunicationModal">×</button>
                    </header>
                    <div class="adapter-modal-body">
                      <article class="communication-security-top-panel in-modal">
                        <div class="panel-head">
                          <h4>人员数据通信安全保障</h4>
                          <span class="communication-badge">● AES-256 加密中</span>
                        </div>
                        <div class="communication-kpi-grid compact">
                          <div class="communication-kpi-card compact">
                            <p>加密状态</p>
                            <strong>全程加密</strong>
                          </div>
                          <div class="communication-kpi-card compact">
                            <p>网络信号</p>
                            <strong>强 (-65dBm)</strong>
                          </div>
                          <div class="communication-kpi-card compact">
                            <p>数据丢包率</p>
                            <strong>0.02%</strong>
                          </div>
                          <div class="communication-kpi-card compact">
                            <p>通信延迟</p>
                            <strong>18ms</strong>
                          </div>
                        </div>
                        <ul class="communication-point-list">
                          <li>采用 AES-256 高强度加密算法，加密所有人员数据</li>
                          <li>通过 PKI 技术统一管理通信密钥</li>
                          <li>网络故障时 自动切换备用通信链路</li>
                          <li>防窃听、防篡改、防伪造，保障人员数据传输绝对安全</li>
                        </ul>
                      </article>
                    </div>
                    <footer class="adapter-modal-foot">
                      <button type="button" class="action-btn" @click="shell.closeCommunicationModal">关闭</button>
                    </footer>
                  </article>
                </div>
              </template>
            </section>
</template>
