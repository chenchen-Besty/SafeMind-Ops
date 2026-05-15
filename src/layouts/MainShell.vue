<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import {
  loadPersonnelDirectoryFromStorage,
  persistPersonnelDirectory,
  buildDefaultLifeSignBindings,
  ownerPhonePoolsFromPersonnel,
  personAt,
  personLabelId,
  personOwnerPhone,
  personFaultPredictPushLine,
  personPushTargets,
  personnelDemoViolationLine,
  pcrSafetyReviewerLabel,
} from "../utils/personnelDirectory.js";

const USERS_KEY = "safety-system-users";
const CURRENT_USER_KEY = "safety-system-current-user";
const SYSTEM_NAME = "企业安全生产智能管理系统";
const SCHEDULE_CONFIG_KEY = "monitoring-schedule-config";
const CLEANSING_CONFIG_KEY = "monitoring-cleansing-config";
const CAMERA_DEVICE_MONITORING_KEY = "camera-device-monitoring-config";
const MULTI_PREVIEW_LAYOUT_KEY = "monitoring-multi-preview-layout";
const CAMERA_GROUPS_KEY = "camera-groups-config";
const DEFAULT_CAMERA_GROUPS_LIST = ["车间一组", "高危区域组", "关键设备组", "仓储通道组", "物流装卸组"];

const modules = [
  "生产流程实时监控",
  "安全风险智能预警",
  "设备健康管理",
  "人员安全行为管理",
  "安全生产培训与教育",
  "数据分析与可视化展示",
  "数据服务",
];
const statCards = [
  { title: "在岗人员", value: "1,286", trend: "+12", level: "up" },
  { title: "在线设备", value: "326", trend: "+8", level: "up" },
  { title: "今日隐患", value: "17", trend: "-3", level: "down" },
  { title: "告警事件", value: "5", trend: "-2", level: "down" },
];
const alerts = [
  { area: "3号生产线", type: "温度预警", level: "高", time: "10:21" },
  { area: "原料仓A区", type: "烟感异常", level: "中", time: "09:56" },
  { area: "叉车通道", type: "人员未戴头盔", level: "高", time: "09:42" },
  { area: "动力车间", type: "震动偏高", level: "低", time: "09:10" },
];
const todos = [
  "完成本周隐患整改复核（截止 04/30）",
  "组织5月第一周班组安全培训",
  "导出上周告警分析报表并提交主管",
  "检查特种设备巡检记录完整性",
];
const MONITORING_MODULE = "生产流程实时监控";
const monitoringDataLeafMenus = [
  { page: "monitoring-data-adapter", label: "多源设备接口适配" },
  { page: "monitoring-data-scheduling", label: "采集参数配置与调度" },
  { page: "monitoring-data-cleansing", label: "数据清洗与脱敏处理" },
  { page: "monitoring-data-link", label: "实时数据传输与链路保障" },
  { page: "monitoring-data-life-sign", label: "人员生命体征与通信安全" },
];
const monitoringVideoLeafMenus = [
  { page: "monitoring-video-camera-access", label: "摄像头接入管理" },
  { page: "monitoring-video-multi-preview", label: "多画面实时预览与控制" },
  { page: "monitoring-video-search-playback", label: "视频检索与回放" },
  { page: "monitoring-video-mobile-alert", label: "移动侦测与告警联动" },
];
const RISK_MODULE = "安全风险智能预警";
const riskDynamicLeafMenus = [
  { page: "risk-dynamic-history-mining", label: "历史数据挖掘与分析" },
  { page: "risk-dynamic-data-ingest", label: "多维度评估数据接入" },
  { page: "risk-dynamic-realtime", label: "实时风险计算与等级判定" },
  { page: "risk-dynamic-report", label: "风险评估报告生成与推送" },
];
const riskAlertDimLeafMenus = [
  { page: "risk-alert-threshold", label: "预警阈值与规则配置" },
  { page: "risk-alert-template", label: "预警通知模板管理" },
  { page: "risk-alert-closed-loop", label: "预警信息闭环管理" },
];
const riskChildren = [
  {
    key: "risk-dynamic",
    page: "risk-dynamic",
    label: "动态安全风险评估",
    children: riskDynamicLeafMenus,
  },
  {
    key: "risk-alert",
    page: "risk-alert",
    label: "多维度安全智能预警",
    children: riskAlertDimLeafMenus,
  },
];

const EQUIPMENT_HEALTH_MODULE = "设备健康管理";
const equipmentAwarenessLeafMenus = [
  { page: "equipment-awareness-ledger", label: "设备健康台账管理" },
  { page: "equipment-awareness-operation", label: "设备运行工况分析" },
  { page: "equipment-awareness-feature", label: "设备故障特征提取" },
];
const equipmentPredictiveLeafMenus = [
  { page: "equipment-predictive-model", label: "故障预测模型应用" },
  { page: "equipment-predictive-plan-opt", label: "维护计划智能优化" },
  { page: "equipment-predictive-plan-exec", label: "维护计划生成与执行" },
];
const equipmentHealthChildren = [
  {
    key: "equipment-awareness",
    page: "equipment-awareness",
    label: "设备安全态势感知",
    children: equipmentAwarenessLeafMenus,
  },
  {
    key: "equipment-predictive",
    page: "equipment-predictive",
    label: "设备预测性维护",
    children: equipmentPredictiveLeafMenus,
  },
];
const EQUIPMENT_HEALTH_LEAF_PAGES = [
  ...equipmentAwarenessLeafMenus.map((item) => item.page),
  ...equipmentPredictiveLeafMenus.map((item) => item.page),
];

const PERSONNEL_SAFETY_MODULE = "人员安全行为管理";
const personnelLocationLeafMenus = [
  { page: "personnel-location-access", label: "人员信息与权限管理" },
  { page: "personnel-location-realtime", label: "厂区人员实时定位" },
  { page: "personnel-location-track", label: "人员轨迹分析与管理" },
];
const personnelComplianceLeafMenus = [
  { page: "personnel-compliance-ai", label: "AI识别模型配置" },
  { page: "personnel-compliance-realtime", label: "实时合规检测与违规处置" },
  { page: "personnel-compliance-report", label: "违规统计与报表生成" },
];
const personnelSafetyChildren = [
  {
    key: "personnel-location",
    page: "personnel-location",
    label: "人员定位与轨迹追踪",
    children: personnelLocationLeafMenus,
  },
  {
    key: "personnel-compliance",
    page: "personnel-compliance",
    label: "人员安全操作合规监测",
    children: personnelComplianceLeafMenus,
  },
];
const PERSONNEL_SAFETY_LEAF_PAGES = [
  ...personnelLocationLeafMenus.map((item) => item.page),
  ...personnelComplianceLeafMenus.map((item) => item.page),
];

const RISK_LEAF_PAGES = [...riskDynamicLeafMenus, ...riskAlertDimLeafMenus].map((item) => item.page);
const RISK_HISTORY_RECORDS_KEY = "safety-risk-history-records-v1";
/** 种子数据扩容版本：代码升级后一次性把新增 RH-SEED-* 合并进本地库，无需手动清缓存 */
const RISK_HISTORY_SEED_REV = 3;
const RISK_HISTORY_SEED_REV_KEY = "safety-risk-history-seed-rev";
const RISK_EQUIPMENT_PREDICT_KEY = "safety-risk-equipment-predict-enabled";
const deviceTypeProtocolMap = {
  工业传感器: ["Modbus", "MQTT", "OPCUA"],
  PLC控制器: ["Profinet", "EtherNet/IP", "Modbus", "OPCUA"],
  DCS系统: ["OPCUA", "Modbus", "Profinet"],
  SCADA系统: ["OPCUA", "MQTT", "Modbus"],
  第三方智能监测设备: ["MQTT", "OPCUA", "HTTP"],
  人员智能手环: ["MQTT", "HTTP"],
};
const monitoringChildren = [
  {
    key: "monitoring-data",
    page: "monitoring-data",
    label: "多源生产数据采集与传输",
    children: monitoringDataLeafMenus,
  },
  {
    key: "monitoring-video",
    page: "monitoring-video",
    label: "生产场景视频实时监控",
    children: monitoringVideoLeafMenus,
  },
];
const pageHashMap = {
  home: "/home",
  monitoring: "/monitoring",
  "monitoring-data": "/monitoring/data",
  "monitoring-data-adapter": "/monitoring/data/adapter",
  "monitoring-data-scheduling": "/monitoring/data/scheduling",
  "monitoring-data-cleansing": "/monitoring/data/cleansing",
  "monitoring-data-link": "/monitoring/data/link",
  "monitoring-data-life-sign": "/monitoring/data/life-sign",
  "monitoring-video": "/monitoring/video",
  "monitoring-video-camera-access": "/monitoring/video/camera-access",
  "monitoring-video-multi-preview": "/monitoring/video/multi-preview",
  "monitoring-video-search-playback": "/monitoring/video/search-playback",
  "monitoring-video-mobile-alert": "/monitoring/video/mobile-alert",
  risk: "/risk",
  "risk-dynamic": "/risk/dynamic",
  "risk-alert": "/risk/alert",
  "risk-dynamic-history-mining": "/risk/dynamic/history-mining",
  "risk-dynamic-data-ingest": "/risk/dynamic/data-ingest",
  "risk-dynamic-realtime": "/risk/dynamic/realtime",
  "risk-dynamic-report": "/risk/dynamic/report",
  "risk-alert-threshold": "/risk/alert/threshold",
  "risk-alert-template": "/risk/alert/template",
  "risk-alert-closed-loop": "/risk/alert/closed-loop",
  "equipment-awareness-ledger": "/equipment-health/awareness/ledger",
  "equipment-awareness-operation": "/equipment-health/awareness/operation",
  "equipment-awareness-feature": "/equipment-health/awareness/feature",
  "equipment-predictive-model": "/equipment-health/predictive/model",
  "equipment-predictive-plan-opt": "/equipment-health/predictive/plan-opt",
  "equipment-predictive-plan-exec": "/equipment-health/predictive/plan-exec",
  "personnel-safety": "/personnel-safety",
  "personnel-location": "/personnel-safety/location",
  "personnel-compliance": "/personnel-safety/compliance",
  "personnel-location-access": "/personnel-safety/location/access",
  "personnel-location-realtime": "/personnel-safety/location/realtime",
  "personnel-location-track": "/personnel-safety/location/track",
  "personnel-compliance-ai": "/personnel-safety/compliance/ai",
  "personnel-compliance-realtime": "/personnel-safety/compliance/realtime",
  "personnel-compliance-report": "/personnel-safety/compliance/report",
};
const hashPageMap = Object.entries(pageHashMap).reduce((acc, [page, path]) => {
  acc[path] = page;
  return acc;
}, {});

function normalizeHashPath(hash) {
  const raw = (hash || "").replace(/^#/, "");
  if (!raw || raw === "/") return pageHashMap.home;
  return raw.startsWith("/") ? raw : `/${raw}`;
}

function getPageFromLocationHash() {
  const path = normalizeHashPath(window.location.hash);
  return hashPageMap[path] || "home";
}

const authMode = ref("login");
const loginForm = ref({ username: "", password: "", remember: true });
const registerForm = ref({ username: "", password: "", confirmPassword: "" });
const currentUser = ref(getCurrentUser());
const message = ref("");
const messageType = ref("success");
const currentPage = ref(getPageFromLocationHash());
const expandedMenus = ref({
  monitoring: true,
  "monitoring-data": true,
  "monitoring-video": true,
  risk: true,
  "risk-dynamic": true,
  "risk-alert": true,
  "equipment-health": true,
  "equipment-awareness": true,
  "equipment-predictive": true,
  "personnel-safety": true,
  "personnel-location": true,
  "personnel-compliance": true,
});
const adapterRealtime = ref(true);
const showAdapterModal = ref(false);
const adapterModalMode = ref("add");
const editingAdapterCode = ref("");
const adapterModalMessage = ref("");
const adapterModalMessageType = ref("error");
const adapterFilters = ref({ keyword: "", protocol: "", status: "" });
const adapterPagination = ref({ page: 1, pageSize: 5 });
const selectedAdapterCode = ref("DEV-2025001");
const hoveredTrendIndex = ref(-1);
const scheduleFilters = ref({
  keyword: "",
  deviceType: "",
  process: "",
  importance: "",
  area: "",
});
const scheduleBuckets = ref([
  {
    key: "device-type",
    title: "按设备类型分组",
    items: [
      {
        id: "group-type-sensor",
        name: "工业传感器",
        priority: "高优先级",
        mode: "group",
        scope: { area: "按生产区域筛选", device: "按设备编号筛选", point: "按采集点位筛选" },
      },
      {
        id: "group-type-plc",
        name: "PLC控制器",
        priority: "中优先级",
        mode: "single",
        scope: { area: "冲压车间", device: "DEV-2025002", point: "振动点位" },
      },
    ],
  },
  {
    key: "process",
    title: "按生产工序分组",
    items: [
      {
        id: "group-process-main",
        name: "生产加工工序",
        priority: "中优先级",
        mode: "group",
        scope: { area: "熔炼车间", device: "按设备编号筛选", point: "温度/压力点位" },
      },
      {
        id: "group-process-pack",
        name: "包装运输工序",
        priority: "低优先级",
        mode: "dynamic",
        scope: { area: "总装车间", device: "按设备编号筛选", point: "按采集点位筛选" },
      },
    ],
  },
  {
    key: "area",
    title: "按生产区域分组",
    items: [
      {
        id: "group-area-core",
        name: "核心生产区",
        priority: "高优先级",
        mode: "group",
        scope: { area: "核心生产区", device: "按设备编号筛选", point: "按采集点位筛选" },
      },
      {
        id: "group-area-support",
        name: "辅助生产区",
        priority: "低优先级",
        mode: "single",
        scope: { area: "辅助生产区", device: "按设备编号筛选", point: "按采集点位筛选" },
      },
    ],
  },
]);
const selectedScheduleGroupId = ref("group-type-sensor");
const showScheduleGroupModal = ref(false);
const scheduleGroupNameInput = ref("");
const draggingTargetId = ref("");
const draggingGroupItem = ref({ bucketKey: "", itemId: "" });
const groupSeed = ref(3);
const scheduleRuntime = ref({
  running: false,
  lastSavedAt: "",
  lastStartedAt: "",
});
const cleansingConfig = ref({
  enabled: true,
  noiseEnabled: true,
  removeNullThreshold: "0-100",
  removeAbnormalRecords: true,
  abnormalRule: "替换为前一时刻有效数据",
  recollectEnabled: true,
  autoFillMissing: true,
  fillRule: "线性插值算法（默认）",
  customFillRule: "",
});
const maskingConfig = ref({
  enabled: true,
  fields: ["生产线工艺参数", "人员敏感信息（姓名/工号）", "设备IP地址"],
  algorithm: "字段脱敏",
  formatMode: "保留前后缀格式",
  partialMask: "保留前4后2",
});
const cleansingDraftDirty = ref(false);
const cleansingPublishedAt = ref("");
const cleansingVersion = ref(1);
const cleansingConfigLoaded = ref(false);
const showCleansingConfigModal = ref(false);
const showMaskingConfigModal = ref(false);
const cleansingPreviewRows = ref([
  {
    source: "温度监测",
    rawValue: "999",
    status: "异常数据",
    processedValue: "56.2",
    method: "替换阈值",
  },
  {
    source: "员工工号",
    rawValue: "Y20250666",
    status: "敏感数据",
    processedValue: "Y2025****",
    method: "部分隐藏",
  },
  {
    source: "压力数据",
    rawValue: "-",
    status: "缺失数据",
    processedValue: "1.25MPa",
    method: "线性插值",
  },
]);
const linkRedundancyConfig = ref({
  enabled: true,
  primary: {
    name: "主传输链路",
    protocol: "MQTT",
    status: "正常运行",
    host: "192.168.2.10",
    port: "1883",
  },
  backup: {
    name: "备用传输链路",
    protocol: "OPCUA",
    status: "待机状态",
    host: "192.168.2.11",
    port: "4840",
  },
});
const showLinkAdvancedModal = ref(false);
const linkConfigDraft = ref({
  primary: {
    name: "主传输链路",
    protocol: "MQTT",
    status: "正常运行",
    host: "192.168.2.10",
    port: "1883",
  },
  backup: {
    name: "备用传输链路",
    protocol: "OPCUA",
    status: "待机状态",
    host: "192.168.2.11",
    port: "4840",
  },
});
const resumeTransferConfig = ref({
  enabled: true,
  cacheSize: "0 KB",
  latestBreakPoint: "无",
  replaySuccessRate: "100%",
});
const transmissionStatusCards = [
  { title: "带宽占用率", value: "35%", sub: "正常", type: "primary" },
  { title: "数据传输速率", value: "1.2 MB/s", sub: "", type: "primary" },
  { title: "传输成功率", value: "99.95%", sub: "↑99.9%", type: "success" },
  { title: "数据延迟时间", value: "12 ms", sub: "<500ms", type: "success" },
];
const transmissionTrend = [
  { time: "10:00", throughput: 1200, latency: 11 },
  { time: "10:10", throughput: 1260, latency: 9 },
  { time: "10:20", throughput: 1180, latency: 16 },
  { time: "10:30", throughput: 1210, latency: 8 },
  { time: "10:40", throughput: 1240, latency: 10 },
  { time: "10:50", throughput: 1190, latency: 9 },
];
const retransmissionLogs = ref([
  {
    time: "2026-03-29 15:42:10",
    duration: "3分20秒",
    dataSize: "2.4MB",
    progress: 100,
    result: "补传完成",
  },
  {
    time: "2026-03-28 09:15:33",
    duration: "1分55秒",
    dataSize: "1.1MB",
    progress: 100,
    result: "补传完成",
  },
]);
const lifeSignBindings = ref(buildDefaultLifeSignBindings());
const selectedLifeBandCode = ref("BAND-2026001");
const showFatigueModal = ref(false);
const showCommunicationModal = ref(false);
const fatigueMonitorEnabled = ref(true);
const lifeSignRealtimeMap = {
  "BAND-2026001": {
    heartRate: "78 BPM",
    bloodPressure: "126/82",
    bloodOxygen: "98 %",
    location: "正常",
    locationDetail: "核心生产区-3号工位",
    statuses: ["正常", "正常", "正常", "已定位"],
    bars: [68, 70, 92],
  },
  "BAND-2026002": {
    heartRate: "81 BPM",
    bloodPressure: "124/80",
    bloodOxygen: "97 %",
    location: "正常",
    locationDetail: "高危作业区-2号工位",
    statuses: ["正常", "正常", "正常", "已定位"],
    bars: [72, 66, 88],
  },
};
const lifeSignFilters = ref({
  bandCode: "",
  userName: "",
  area: "",
  status: "",
});
const lifeSignPagination = ref({
  page: 1,
  pageSize: 5,
});
const cameraSearchKeyword = ref("");
const cameraGroupFilter = ref("");
const cameraPagination = ref({
  page: 1,
  pageSize: 6,
});
const showCameraAccessModal = ref(false);
const cameraAccessModalMode = ref("add");
const editingCameraAccessCode = ref("");
const showCameraConfigModal = ref(false);
const showCameraDeviceMonitoringModal = ref(false);
const showCameraGroupManageModal = ref(false);
const cameraGroups = ref([...DEFAULT_CAMERA_GROUPS_LIST]);
const newCameraGroupInput = ref("");
const editingCameraGroup = ref(null);
const selectedCameraConfigCode = ref("");
const cameraAccessForm = ref({
  type: "网络摄像头",
  group: "车间一组",
  name: "",
  ipOrCode: "",
  installLocation: "",
});
const cameraDevices = ref([
  {
    code: "CAM-2026001",
    name: "车间一号摄像头",
    type: "网络摄像头",
    ip: "192.168.3.101",
    group: "车间一组",
    status: "在线",
    config: {
      resolution: "1920x1080",
      frameRate: "25fps",
      bitrate: "4Mbps",
      nightVision: "自动",
      ptzPermission: "管理员",
    },
  },
  {
    code: "CAM-2026002",
    name: "车间二号摄像头",
    type: "网络摄像头",
    ip: "192.168.3.102",
    group: "车间一组",
    status: "在线",
    config: {
      resolution: "1920x1080",
      frameRate: "25fps",
      bitrate: "4Mbps",
      nightVision: "自动",
      ptzPermission: "管理员",
    },
  },
  {
    code: "CAM-2026008",
    name: "高危区域监测",
    type: "防爆专用摄像头",
    ip: "192.168.3.108",
    group: "高危区域组",
    status: "在线",
    config: {
      resolution: "2560x1440",
      frameRate: "30fps",
      bitrate: "6Mbps",
      nightVision: "开启",
      ptzPermission: "安全员",
    },
  },
  {
    code: "CAM-2026012",
    name: "AI智能识别摄像头",
    type: "AI智能摄像头",
    ip: "192.168.3.112",
    group: "关键设备组",
    status: "离线",
    config: {
      resolution: "1920x1080",
      frameRate: "20fps",
      bitrate: "3Mbps",
      nightVision: "自动",
      ptzPermission: "只读",
    },
  },
  {
    code: "CAM-2026015",
    name: "仓储通道监控",
    type: "网络摄像头",
    ip: "192.168.3.115",
    group: "仓储通道组",
    status: "在线",
    config: {
      resolution: "1280x720",
      frameRate: "20fps",
      bitrate: "2Mbps",
      nightVision: "自动",
      ptzPermission: "班组长",
    },
  },
  {
    code: "CAM-2026019",
    name: "装卸平台监控",
    type: "网络摄像头",
    ip: "192.168.3.119",
    group: "物流装卸组",
    status: "在线",
    config: {
      resolution: "1920x1080",
      frameRate: "25fps",
      bitrate: "4Mbps",
      nightVision: "关闭",
      ptzPermission: "管理员",
    },
  },
  {
    code: "CAM-2026022",
    name: "动力间热成像",
    type: "热成像摄像头",
    ip: "192.168.3.122",
    group: "关键设备组",
    status: "在线",
    config: {
      resolution: "3840x2160",
      frameRate: "25fps",
      bitrate: "8Mbps",
      nightVision: "开启",
      ptzPermission: "管理员",
    },
  },
]);
const cameraConfigForm = ref({
  resolution: "1920x1080",
  frameRate: "25fps",
  bitrate: "4Mbps",
  nightVision: "自动",
  ptzPermission: "管理员",
});
const cameraDeviceMonitoring = ref({
  enabled: true,
  alarms: {
    offline: true,
    networkBreak: true,
    blurQuality: true,
    occlusion: true,
    hardwareFault: true,
  },
  defaults: {
    resolution: "1080P",
    frameRate: "25fps",
    bitrate: "4Mbps",
    nightVision: "自动",
    ptzControl: "开启",
  },
});
const multiPreviewGridCount = ref(4);
const multiPreviewSlots = ref([
  { cameraCode: "CAM-2026001", locked: false, lockLabel: "", lockPin: "" },
  { cameraCode: "CAM-2026008", locked: false, lockLabel: "", lockPin: "" },
  { cameraCode: null, locked: true, lockLabel: "关键设备监控", lockPin: "admin" },
  { cameraCode: null, locked: false, lockLabel: "", lockPin: "" },
]);
const multiPreviewSelectedIndex = ref(null);
const multiPreviewFullscreenIndex = ref(null);
/** 车间一号摄像头：前端模拟画面与云台状态（仅 CAM-2026001） */
const WORKSHOP_SIM_CAMERA_CODE = "CAM-2026001";
const simulatedWorkshopCameraPtz = ref({
  pan: 0,
  tilt: 0,
  zoom: 1,
});
const multiPreviewPictureAdjust = ref({
  brightness: 100,
  contrast: 100,
  saturate: 100,
  sharpness: 100,
});
const multiPreviewPresetList = ref([
  { id: "pre-1", name: "正门全景", note: "正对大门" },
  { id: "pre-2", name: "装卸区低位", note: "平台南侧" },
]);
const newMultiPreviewPresetName = ref("");
const showMultiPreviewPresetModal = ref(false);
const showMultiPreviewCruiseModal = ref(false);
const multiPreviewCruiseForm = ref({
  name: "默认夜间巡航",
  sequence: "正门全景 → 装卸区低位 → 正门全景",
  dwellSec: 15,
});
const multiPreviewExpanded = ref({});
const multiPreviewOnlineUsers = ref(3);
const logFilters = ref({
  deviceCode: "",
  executeDate: "",
  status: "",
  point: "",
});
const collectionLogs = ref([
  {
    id: "LOG-001",
    groupId: "group-type-sensor",
    executeAt: "2026-03-30 10:20:15",
    deviceCode: "DEV-2025001",
    dataSize: "1.2KB",
    status: "采集成功",
    failReason: "-",
    point: "温度/压力点位",
  },
  {
    id: "LOG-002",
    groupId: "group-type-plc",
    executeAt: "2026-03-30 10:20:10",
    deviceCode: "DEV-2025002",
    dataSize: "0KB",
    status: "采集失败",
    failReason: "设备离线",
    point: "振动点位",
  },
  {
    id: "LOG-003",
    groupId: "group-process-main",
    executeAt: "2026-03-30 10:19:40",
    deviceCode: "DEV-2025001",
    dataSize: "0.8KB",
    status: "采集成功",
    failReason: "-",
    point: "温度/压力点位",
  },
  {
    id: "LOG-004",
    groupId: "group-area-core",
    executeAt: "2026-03-30 10:18:20",
    deviceCode: "DEV-2025003",
    dataSize: "0.5KB",
    status: "采集成功",
    failReason: "-",
    point: "人员体征点位",
  },
]);
const schedulePriorityTasks = ref([
  {
    id: "P-001",
    taskName: "核心参数数据采集",
    relatedDevice: "工业传感器",
    relatedDeviceCode: "DEV-2025001",
    process: "熔炼",
    area: "熔炼车间",
    currentPriority: "高优先级",
    pendingPriority: "高优先级",
  },
  {
    id: "P-002",
    taskName: "常规运行数据采集",
    relatedDevice: "PLC控制器",
    relatedDeviceCode: "DEV-2025002",
    process: "冲压",
    area: "冲压车间",
    currentPriority: "中优先级",
    pendingPriority: "中优先级",
  },
]);
const scheduleTaskSeed = ref(3);
const showScheduleTaskModal = ref(false);
const scheduleTaskModalMode = ref("add");
const editingScheduleTaskId = ref("");
const scheduleTaskForm = ref({
  taskName: "",
  relatedDevice: "",
  relatedDeviceCode: "",
  process: "",
  area: "",
  currentPriority: "中优先级",
});
const availableCollectionTargets = ref([
  {
    id: "T-001",
    name: "1#炉温传感器",
    deviceType: "工业传感器",
    process: "熔炼",
    importance: "高",
    area: "熔炼车间",
    recommendedFrequency: "秒级",
  },
  {
    id: "T-002",
    name: "2#压机振动点位",
    deviceType: "PLC控制器",
    process: "冲压",
    importance: "高",
    area: "冲压车间",
    recommendedFrequency: "秒级",
  },
  {
    id: "T-003",
    name: "仓储温湿度点位",
    deviceType: "第三方智能监测设备",
    process: "仓储",
    importance: "中",
    area: "原料仓",
    recommendedFrequency: "分钟级",
  },
  {
    id: "T-004",
    name: "污水处理流量计",
    deviceType: "DCS系统",
    process: "环保处理",
    importance: "中",
    area: "环保区",
    recommendedFrequency: "分钟级",
  },
  {
    id: "T-005",
    name: "工段巡检手环",
    deviceType: "人员智能手环",
    process: "巡检",
    importance: "高",
    area: "总装车间",
    recommendedFrequency: "秒级",
  },
  {
    id: "T-006",
    name: "能源计量总表",
    deviceType: "SCADA系统",
    process: "能源管理",
    importance: "低",
    area: "动力中心",
    recommendedFrequency: "小时级",
  },
]);
const scheduleGroups = ref([
  {
    id: "G-001",
    name: "核心设备秒级采集组",
    area: "熔炼车间",
    priority: "高优先级",
    frequency: "秒级",
    items: ["T-001", "T-002"],
  },
  {
    id: "G-002",
    name: "常规运行采集组",
    area: "原料仓",
    priority: "中优先级",
    frequency: "分钟级",
    items: ["T-003"],
  },
]);
const adapterForm = ref({
  code: "",
  type: "工业传感器",
  protocol: "Modbus",
  ip: "",
  port: "502",
  frequency: "10s/次",
  points: "",
  status: "在线",
});
const adapterDevices = ref([
  {
    code: "DEV-2025001",
    type: "工业传感器",
    protocol: "Modbus",
    ip: "192.168.1.100",
    port: "502",
    frequency: "5s/次",
    points: "temp01,press02",
    status: "在线",
    monitor: {
      onlineCount: 24,
      abnormalCount: 2,
      todayAlerts: 5,
      trend: [
        { time: "00:00", online: 22, abnormal: 1 },
        { time: "04:00", online: 23, abnormal: 0 },
        { time: "08:00", online: 25, abnormal: 2 },
        { time: "12:00", online: 24, abnormal: 1 },
        { time: "16:00", online: 24, abnormal: 1 },
        { time: "20:00", online: 24, abnormal: 1 },
      ],
    },
  },
  {
    code: "DEV-2025002",
    type: "PLC控制器",
    protocol: "OPCUA",
    ip: "192.168.1.101",
    port: "4840",
    frequency: "10s/次",
    points: "plc_a_01,plc_a_02",
    status: "离线",
    monitor: {
      onlineCount: 18,
      abnormalCount: 4,
      todayAlerts: 9,
      trend: [
        { time: "00:00", online: 20, abnormal: 3 },
        { time: "04:00", online: 19, abnormal: 3 },
        { time: "08:00", online: 18, abnormal: 4 },
        { time: "12:00", online: 18, abnormal: 4 },
        { time: "16:00", online: 17, abnormal: 5 },
        { time: "20:00", online: 18, abnormal: 4 },
      ],
    },
  },
  {
    code: "DEV-2025003",
    type: "人员智能手环",
    protocol: "MQTT",
    ip: "192.168.1.120",
    port: "1883",
    frequency: "30s/次",
    points: "hr,spo2,loc",
    status: "在线",
    monitor: {
      onlineCount: 30,
      abnormalCount: 1,
      todayAlerts: 2,
      trend: [
        { time: "00:00", online: 28, abnormal: 1 },
        { time: "04:00", online: 29, abnormal: 1 },
        { time: "08:00", online: 30, abnormal: 1 },
        { time: "12:00", online: 30, abnormal: 1 },
        { time: "16:00", online: 30, abnormal: 1 },
        { time: "20:00", online: 30, abnormal: 1 },
      ],
    },
  },
]);

seedDefaultAdmin();
loadScheduleConfig();

const isLoggedIn = computed(() => Boolean(currentUser.value));

const sidebarItems = computed(() => [
  { key: "home", page: "home", label: "首页总览" },
  {
    key: "monitoring",
    page: "monitoring",
    label: MONITORING_MODULE,
    children: monitoringChildren,
  },
  {
    key: "risk",
    page: "risk",
    label: RISK_MODULE,
    children: riskChildren,
  },
  {
    key: "equipment-health",
    page: "equipment-health",
    label: EQUIPMENT_HEALTH_MODULE,
    children: equipmentHealthChildren,
  },
  {
    key: "personnel-safety",
    page: "personnel-safety",
    label: PERSONNEL_SAFETY_MODULE,
    children: personnelSafetyChildren,
  },
  ...modules
    .filter(
      (m) =>
        m !== MONITORING_MODULE && m !== RISK_MODULE && m !== EQUIPMENT_HEALTH_MODULE && m !== PERSONNEL_SAFETY_MODULE
    )
    .map((m) => ({
      key: m,
      page: null,
      label: m,
    })),
]);

const pageTitle = computed(() => {
  if (currentPage.value === "home") return "企业安全生产管理平台";
  if (currentPage.value === "monitoring-data")
    return "生产流程实时监控/多源生产数据采集与传输";
  const leaf = monitoringDataLeafMenus.find((item) => item.page === currentPage.value);
  if (leaf) return `生产流程实时监控/多源生产数据采集与传输/${leaf.label}`;
  const videoLeaf = monitoringVideoLeafMenus.find((item) => item.page === currentPage.value);
  if (videoLeaf) return `生产流程实时监控/生产场景视频实时监控/${videoLeaf.label}`;
  const riskLeaf = [...riskDynamicLeafMenus, ...riskAlertDimLeafMenus].find(
    (item) => item.page === currentPage.value
  );
  if (riskLeaf) {
    const grp = riskChildren.find((g) => g.children?.some((c) => c.page === currentPage.value));
    return `${RISK_MODULE}/${grp?.label || ""}/${riskLeaf.label}`;
  }
  const equipmentLeaf = [...equipmentAwarenessLeafMenus, ...equipmentPredictiveLeafMenus].find(
    (item) => item.page === currentPage.value
  );
  if (equipmentLeaf) {
    const grp = equipmentHealthChildren.find((g) => g.children?.some((c) => c.page === currentPage.value));
    return `${EQUIPMENT_HEALTH_MODULE}/${grp?.label || ""}/${equipmentLeaf.label}`;
  }
  const personnelLeafTitle = [...personnelLocationLeafMenus, ...personnelComplianceLeafMenus].find(
    (item) => item.page === currentPage.value
  );
  if (personnelLeafTitle) {
    const grp = personnelSafetyChildren.find((g) => g.children?.some((c) => c.page === currentPage.value));
    return `${PERSONNEL_SAFETY_MODULE}/${grp?.label || ""}/${personnelLeafTitle.label}`;
  }
  return MONITORING_MODULE;
});

const pageSubtitle = computed(() => {
  if (currentPage.value === "home") return "首页总览 · 实时掌握安全态势与处置进度";
  if (currentPage.value === "monitoring-data") return "子模块 · 采集接入、调度传输、链路保障";
  const leaf = monitoringDataLeafMenus.find((item) => item.page === currentPage.value);
  if (leaf) return `子菜单 · ${leaf.label}`;
  const videoLeaf = monitoringVideoLeafMenus.find((item) => item.page === currentPage.value);
  if (videoLeaf) return `子菜单 · ${videoLeaf.label}`;
  const riskLeaf = [...riskDynamicLeafMenus, ...riskAlertDimLeafMenus].find(
    (item) => item.page === currentPage.value
  );
  if (riskLeaf) return `子菜单 · ${riskLeaf.label}`;
  const equipmentLeaf = [...equipmentAwarenessLeafMenus, ...equipmentPredictiveLeafMenus].find(
    (item) => item.page === currentPage.value
  );
  if (equipmentLeaf) return `子菜单 · ${equipmentLeaf.label}`;
  const personnelLeafSub = [...personnelLocationLeafMenus, ...personnelComplianceLeafMenus].find(
    (item) => item.page === currentPage.value
  );
  if (personnelLeafSub) return `子菜单 · ${personnelLeafSub.label}`;
  return "模块总览 · 生产数据采集、传输与视频监控";
});

const equipmentActiveLeafMeta = computed(() =>
  [...equipmentAwarenessLeafMenus, ...equipmentPredictiveLeafMenus].find((item) => item.page === currentPage.value)
);

const equipmentActiveGroupLabel = computed(() => {
  const grp = equipmentHealthChildren.find((g) => g.children?.some((c) => c.page === currentPage.value));
  return grp?.label || "";
});

const personnelActiveLeafMeta = computed(() =>
  [...personnelLocationLeafMenus, ...personnelComplianceLeafMenus].find((item) => item.page === currentPage.value)
);

const personnelActiveGroupLabel = computed(() => {
  const locGrp = personnelSafetyChildren.find((g) => g.key === "personnel-location");
  if (locGrp?.children?.some((c) => c.page === currentPage.value)) return locGrp.label;
  const compGrp = personnelSafetyChildren.find((g) => g.key === "personnel-compliance");
  if (compGrp?.children?.some((c) => c.page === currentPage.value)) return compGrp.label;
  return "";
});

const isPersonnelSafetyLeafPage = computed(
  () =>
    PERSONNEL_SAFETY_LEAF_PAGES.includes(currentPage.value) &&
    currentPage.value !== "personnel-location-access" &&
    currentPage.value !== "personnel-location-realtime" &&
    currentPage.value !== "personnel-location-track"
);

/** 厂区人员实时定位 personnel-location-realtime（地图 / 列表 / 区域统计） */
const PLR_VIEW_SYNC_KEY = "safety-plr-view-mode-v1";
const plrViewMode = ref("map");
const plrLastSyncAt = ref("");

function plrTouchSyncClock() {
  const d = new Date();
  plrLastSyncAt.value = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
}

function plrBroadcastViewMode() {
  try {
    localStorage.setItem(PLR_VIEW_SYNC_KEY, JSON.stringify({ mode: plrViewMode.value, at: Date.now() }));
  } catch (_) {}
}

function onPlrStorageSync(ev) {
  if (ev.key !== PLR_VIEW_SYNC_KEY || !ev.newValue) return;
  try {
    const { mode } = JSON.parse(ev.newValue);
    if (mode === "map" || mode === "list" || mode === "stats") plrViewMode.value = mode;
  } catch (_) {}
}

watch(plrViewMode, () => {
  plrTouchSyncClock();
  plrBroadcastViewMode();
});

const plrAreas = [
  { key: "a1", label: "生产一车间A区", areaM2: 3200 },
  { key: "a2", label: "生产二车间B线", areaM2: 2800 },
  { key: "a3", label: "动力站房", areaM2: 1200 },
  { key: "a4", label: "仓储装卸区", areaM2: 2100 },
  { key: "a5", label: "联合厂房", areaM2: 4500 },
  { key: "forbidden", label: "高危禁入区域", areaM2: 800 },
];

const plrPersonnel = ref([
  {
    id: "EMP-2026001",
    name: personAt(0).name,
    areaKey: "forbidden",
    mapX: 74,
    mapY: 36,
    status: "alarm",
    statusLabel: "越界告警",
    battery: 58,
    terminalId: "UWB-001",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:02:08",
  },
  {
    id: "EMP-2026002",
    name: personAt(1).name,
    areaKey: "a1",
    mapX: 22,
    mapY: 42,
    status: "normal",
    statusLabel: "在岗",
    battery: 91,
    terminalId: "BAND-012",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:02:09",
  },
  {
    id: "EMP-2026003",
    name: personAt(2).name,
    areaKey: "a3",
    mapX: 48,
    mapY: 55,
    status: "normal",
    statusLabel: "在岗",
    battery: 88,
    terminalId: "UWB-088",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:02:07",
  },
  {
    id: "EMP-2026004",
    name: personAt(3).name,
    areaKey: "a4",
    mapX: 31,
    mapY: 68,
    status: "warn",
    statusLabel: "低电量",
    battery: 18,
    terminalId: "BD-088",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:01:58",
  },
  {
    id: "EMP-2026005",
    name: personAt(4).name,
    areaKey: "a5",
    mapX: 55,
    mapY: 72,
    status: "normal",
    statusLabel: "在岗",
    battery: 76,
    terminalId: "UWB-205",
    linkStatus: "online",
    terminalAlarm: "offline",
    duty: "在岗",
    updatedAt: "14:01:40",
  },
  {
    id: "EMP-2026006",
    name: personAt(5).name,
    areaKey: "a2",
    mapX: 63,
    mapY: 44,
    status: "normal",
    statusLabel: "在岗",
    battery: 82,
    terminalId: "UWB-203",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:02:01",
  },
  {
    id: "EMP-2026007",
    name: personAt(6).name,
    areaKey: "a1",
    mapX: 18,
    mapY: 58,
    status: "normal",
    statusLabel: "在岗",
    battery: 64,
    terminalId: "UWB-107",
    linkStatus: "online",
    terminalAlarm: "offline",
    duty: "在岗",
    updatedAt: "14:01:35",
  },
  {
    id: "EMP-2026008",
    name: personAt(7).name,
    areaKey: "a4",
    mapX: 36,
    mapY: 52,
    status: "normal",
    statusLabel: "在岗",
    battery: 95,
    terminalId: "BAND-088",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:02:03",
  },
  {
    id: "EMP-2026009",
    name: personAt(8).name,
    areaKey: "a3",
    mapX: 52,
    mapY: 62,
    status: "normal",
    statusLabel: "在岗",
    battery: 71,
    terminalId: "BD-112",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:01:59",
  },
  {
    id: "EMP-2026010",
    name: personAt(9).name,
    areaKey: "a5",
    mapX: 58,
    mapY: 28,
    status: "normal",
    statusLabel: "在岗",
    battery: 44,
    terminalId: "—",
    linkStatus: "offline",
    terminalAlarm: "normal",
    duty: "离岗",
    updatedAt: "13:58:12",
  },
  {
    id: "EMP-2026011",
    name: personAt(10).name,
    areaKey: "a2",
    mapX: 68,
    mapY: 58,
    status: "normal",
    statusLabel: "在岗",
    battery: 89,
    terminalId: "UWB-311",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:02:06",
  },
  {
    id: "EMP-2026012",
    name: personAt(11).name,
    areaKey: "a3",
    mapX: 42,
    mapY: 38,
    status: "warn",
    statusLabel: "低电量",
    battery: 22,
    terminalId: "BAND-205",
    linkStatus: "online",
    terminalAlarm: "normal",
    duty: "在岗",
    updatedAt: "14:01:52",
  },
]);

function plrAreaLabel(key) {
  return plrAreas.find((a) => a.key === key)?.label || key;
}

function plrPinClass(row) {
  if (row.status === "alarm") return "plr-pin plr-pin--alarm";
  if (row.status === "warn") return "plr-pin plr-pin--warn";
  return "plr-pin plr-pin--ok";
}

const plrKpiCards = computed(() => {
  const rows = plrPersonnel.value;
  const online = rows.filter((r) => r.linkStatus === "online").length;
  const offlineTerm = rows.filter((r) => r.terminalAlarm === "offline").length;
  const alarmZone = rows.filter((r) => r.areaKey === "forbidden" || r.status === "alarm").length;
  return [
    { key: "online", title: "实时在线人员", value: String(online) },
    { key: "offterm", title: "离线告警终端", value: String(offlineTerm) },
    { key: "alarmz", title: "告警区域人数", value: String(alarmZone) },
    { key: "tx", title: "数据传输状态", value: "加密传输", isText: true },
  ];
});

const plrListFilters = ref({
  keyword: "",
  areaKey: "",
  statusLevel: "",
});

const plrListFiltered = computed(() => {
  let rows = plrPersonnel.value;
  const kw = plrListFilters.value.keyword.trim().toLowerCase();
  if (kw) {
    rows = rows.filter(
      (r) =>
        r.id.toLowerCase().includes(kw) ||
        String(r.name).toLowerCase().includes(kw) ||
        String(r.terminalId).toLowerCase().includes(kw)
    );
  }
  const ak = plrListFilters.value.areaKey;
  if (ak) rows = rows.filter((r) => r.areaKey === ak);
  const sl = plrListFilters.value.statusLevel;
  if (sl === "alarm") rows = rows.filter((r) => r.status === "alarm");
  else if (sl === "warn") rows = rows.filter((r) => r.status === "warn");
  else if (sl === "normal") rows = rows.filter((r) => r.status === "normal");
  return rows;
});

const plrListPage = ref(1);
const plrListPageSize = ref(6);

const plrListTotalPages = computed(() => {
  const n = plrListFiltered.value.length;
  if (n === 0) return 1;
  return Math.ceil(n / plrListPageSize.value);
});

const plrListPaged = computed(() => {
  const list = plrListFiltered.value;
  const start = (plrListPage.value - 1) * plrListPageSize.value;
  return list.slice(start, start + plrListPageSize.value);
});

watch(plrListFilters, () => {
  plrListPage.value = 1;
}, { deep: true });

watch(plrListTotalPages, (tp) => {
  if (plrListPage.value > tp) plrListPage.value = tp;
});

function plrListPrevPage() {
  plrListPage.value = Math.max(1, plrListPage.value - 1);
}

function plrListNextPage() {
  plrListPage.value = Math.min(plrListTotalPages.value, plrListPage.value + 1);
}

function plrListSearch() {
  plrListPage.value = 1;
  showMessage(`已筛选 ${plrListFiltered.value.length} 条人员位置记录`);
}

function plrListReset() {
  plrListFilters.value = { keyword: "", areaKey: "", statusLevel: "" };
  plrListPage.value = 1;
}

const plrStatsByArea = computed(() => {
  const rows = plrPersonnel.value;
  return plrAreas.map((a) => {
    const count = rows.filter((r) => r.areaKey === a.key).length;
    const density = a.areaM2 > 0 ? ((count / a.areaM2) * 1000).toFixed(2) : "0";
    return {
      key: a.key,
      label: a.label,
      areaM2: a.areaM2,
      count,
      density,
    };
  });
});

const plrStatsMaxCount = computed(() => {
  const m = Math.max(1, ...plrStatsByArea.value.map((x) => x.count));
  return m;
});

/** 电子围栏：地图框选 + 规则 + 实时告警推送 */
const plrMapCanvasRef = ref(null);
let plrFenceDrawListenersActive = false;

const plrFenceMapMode = ref("view");
const plrFenceRectKind = ref("forbidden");
const plrNextFenceId = ref(4);

const plrFenceZones = ref([
  { id: "FEN-0001", name: "1号禁入区", kind: "forbidden", left: 58, top: 20, width: 30, height: 42 },
  { id: "FEN-0002", name: "化工辅房高危区", kind: "danger", left: 8, top: 12, width: 28, height: 35 },
  { id: "FEN-0003", name: "地下泵房受限空间", kind: "confined", left: 12, top: 58, width: 22, height: 28 },
]);

const plrFenceDrawStart = ref(null);
const plrFenceDrawEnd = ref(null);

const plrFencePreviewBox = computed(() => {
  const a = plrFenceDrawStart.value;
  const b = plrFenceDrawEnd.value;
  if (!a || !b) return null;
  const left = Math.min(a.x, b.x);
  const top = Math.min(a.y, b.y);
  const width = Math.abs(b.x - a.x);
  const height = Math.abs(b.y - a.y);
  return {
    left: `${left}%`,
    top: `${top}%`,
    width: `${width}%`,
    height: `${height}%`,
  };
});

const plrFenceRules = ref({
  entryWithoutAuth: true,
  overstayEnabled: true,
  overstayMinutes: 15,
  pushSafetyAdmin: true,
  pushOnsite: true,
  pushSms: false,
  voiceBroadcast: true,
});

const plrFenceAlerts = ref([
  {
    id: "PLR-A1",
    title: "电子围栏越界告警",
    body: `${personLabelId(0)} 于 2026-03-30 15:25 未经授权进入高危禁入区域，已推送告警至安全管理员与现场作业组`,
  },
  {
    id: "PLR-A2",
    title: "终端离线告警",
    body: `${personLabelId(4)} 定位终端离线，已触发离线告警并同步现场人员，请及时核查`,
  },
]);

const plrAlertModalOpen = ref(false);
const plrFenceConfigModalOpen = ref(false);

function plrFenceClientToPercent(clientX, clientY) {
  const el = plrMapCanvasRef.value;
  if (!el) return { x: 0, y: 0 };
  const r = el.getBoundingClientRect();
  const w = r.width || 1;
  const h = r.height || 1;
  let x = ((clientX - r.left) / w) * 100;
  let y = ((clientY - r.top) / h) * 100;
  x = Math.max(0, Math.min(100, x));
  y = Math.max(0, Math.min(100, y));
  return { x, y };
}

function plrFenceDefaultNameForKind(kind, seq) {
  const n = seq ?? plrNextFenceId.value;
  const map = {
    forbidden: `禁入围栏-${n}`,
    danger: `高危区域-${n}`,
    confined: `受限空间-${n}`,
  };
  return map[kind] || `围栏-${n}`;
}

function plrFenceZoneClass(kind) {
  return {
    forbidden: "plr-fence-zone plr-fence-zone--forbidden",
    danger: "plr-fence-zone plr-fence-zone--danger",
    confined: "plr-fence-zone plr-fence-zone--confined",
  }[kind] || "plr-fence-zone plr-fence-zone--forbidden";
}

function plrFenceKindLabel(kind) {
  return { forbidden: "禁入区域", danger: "高危区域", confined: "受限空间" }[kind] || kind;
}

function plrFenceZoneStyle(z) {
  return {
    left: `${z.left}%`,
    top: `${z.top}%`,
    width: `${z.width}%`,
    height: `${z.height}%`,
  };
}

function plrFenceRemoveZone(id) {
  const idx = plrFenceZones.value.findIndex((z) => z.id === id);
  if (idx === -1) return;
  plrFenceZones.value.splice(idx, 1);
  showMessage("已删除该电子围栏");
}

function plrFencePointerMove(e) {
  if (!plrFenceDrawStart.value) return;
  plrFenceDrawEnd.value = plrFenceClientToPercent(e.clientX, e.clientY);
}

function plrFencePointerUp(e) {
  if (!plrFenceDrawStart.value) return;
  window.removeEventListener("pointermove", plrFencePointerMove);
  window.removeEventListener("pointerup", plrFencePointerUp);
  plrFenceDrawListenersActive = false;

  const end = plrFenceClientToPercent(e.clientX, e.clientY);
  const a = plrFenceDrawStart.value;
  const left = Math.min(a.x, end.x);
  const top = Math.min(a.y, end.y);
  const width = Math.abs(end.x - a.x);
  const height = Math.abs(end.y - a.y);

  plrFenceDrawStart.value = null;
  plrFenceDrawEnd.value = null;

  if (width >= 0.8 && height >= 0.8) {
    const seq = plrNextFenceId.value;
    plrNextFenceId.value = seq + 1;
    const id = `FEN-${String(seq).padStart(4, "0")}`;
    plrFenceZones.value.push({
      id,
      name: plrFenceDefaultNameForKind(plrFenceRectKind.value, seq),
      kind: plrFenceRectKind.value,
      left,
      top,
      width,
      height,
    });
    showMessage(`已框选并保存${plrFenceKindLabel(plrFenceRectKind.value)}电子围栏`);
  } else {
    showMessage("框选范围过小，请拖拽更大的矩形区域", "warn");
  }
}

function plrFencePointerDown(e) {
  if (plrFenceMapMode.value !== "rect") return;
  e.preventDefault();
  plrFenceDrawStart.value = plrFenceClientToPercent(e.clientX, e.clientY);
  plrFenceDrawEnd.value = { ...plrFenceDrawStart.value };
  if (!plrFenceDrawListenersActive) {
    plrFenceDrawListenersActive = true;
    window.addEventListener("pointermove", plrFencePointerMove);
    window.addEventListener("pointerup", plrFencePointerUp);
  }
}

function savePlrFenceRules() {
  showMessage("围栏告警规则已保存，未授权进入与超时停留将触发推送");
}

watch(plrFenceMapMode, (m) => {
  if (m !== "rect") {
    plrFenceDrawStart.value = null;
    plrFenceDrawEnd.value = null;
  }
});

/** 人员轨迹分析与管理 personnel-location-track */
const pltKpiCards = [
  { key: "pts", title: "轨迹点记录数", value: "8.6万" },
  { key: "abn", title: "异常行为记录", value: "12" },
  { key: "ret", title: "轨迹存储时长", value: "180天" },
  { key: "audit", title: "查询操作留痕", value: "已开启", isText: true },
];

const pltFilters = ref({
  keyword: personAt(1).name,
  start: "2026-03-30T08:00",
  end: "2026-03-30T17:00",
  area: "全厂区域",
});

const pltWorkAreaOptions = ["全厂区域", "生产一车间A区", "生产二车间B线", "动力站房", "仓储装卸区", "联合厂房"];

const pltKeyMarkers = ref([
  { mapX: 16, mapY: 70, tRatio: 0, kind: "start", label: "开始上班", dwellMin: null },
  { mapX: 38, mapY: 55, tRatio: 0.22, kind: "inspect", label: "设备巡检", dwellMin: 15 },
  { mapX: 71, mapY: 34, tRatio: 0.58, kind: "risk", label: "违规进入高危区域", dwellMin: null },
  { mapX: 60, mapY: 50, tRatio: 1, kind: "end", label: "轨迹结束", dwellMin: null },
]);

function pltInterpolatePath(markers) {
  const sorted = [...markers].sort((a, b) => a.tRatio - b.tRatio);
  if (sorted.length < 2) return [];
  const out = [];
  const segPerSpan = 14;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    for (let s = 0; s <= segPerSpan; s++) {
      if (i > 0 && s === 0) continue;
      const t = s / segPerSpan;
      out.push({
        mapX: a.mapX + (b.mapX - a.mapX) * t,
        mapY: a.mapY + (b.mapY - a.mapY) * t,
        tRatio: a.tRatio + (b.tRatio - a.tRatio) * t,
      });
    }
  }
  return out;
}

const pltPathPoints = computed(() => pltInterpolatePath(pltKeyMarkers.value));

const pltPolylinePoints = computed(() =>
  pltPathPoints.value.map((p) => `${p.mapX},${p.mapY}`).join(" ")
);

const pltDayStartMin = 8 * 60;
const pltDayEndMin = 16 * 60 + 30;

const pltProgress = ref(0);
const pltPlaying = ref(false);
const pltSpeed = ref(1);
const PLT_PLAY_BASE_SEC = 48;
let pltTrajectoryLastTs = 0;
let pltTrajRafId = null;

function pltPositionAtRatio(ratio) {
  const pts = pltPathPoints.value;
  if (!pts.length) return { mapX: 50, mapY: 50 };
  const clamped = Math.max(0, Math.min(1, ratio));
  const x = clamped * (pts.length - 1);
  const i = Math.min(Math.floor(x), pts.length - 2);
  const f = x - i;
  const a = pts[i];
  const b = pts[i + 1];
  return {
    mapX: a.mapX + (b.mapX - a.mapX) * f,
    mapY: a.mapY + (b.mapY - a.mapY) * f,
  };
}

const pltCurrentPos = computed(() => pltPositionAtRatio(pltProgress.value));

function pltFormatHm(minutesFromMidnight) {
  const h = Math.floor(minutesFromMidnight / 60);
  const mm = Math.round(minutesFromMidnight % 60);
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

const pltCurrentClock = computed(() => {
  const m = pltDayStartMin + pltProgress.value * (pltDayEndMin - pltDayStartMin);
  return pltFormatHm(m);
});

const pltEndClock = computed(() => pltFormatHm(pltDayEndMin));

function pltMarkerCaption(m) {
  if (m.dwellMin != null) return `${m.label}（${m.dwellMin}min）`;
  return m.label;
}

function pltMarkerDotClass(kind) {
  const map = {
    start: "plt-mp-dot plt-mp-dot--start",
    inspect: "plt-mp-dot plt-mp-dot--inspect",
    risk: "plt-mp-dot plt-mp-dot--risk",
    end: "plt-mp-dot plt-mp-dot--end",
  };
  return map[kind] || "plt-mp-dot";
}

function pltTrajectoryTick(ts) {
  if (!pltPlaying.value) return;
  if (!pltTrajectoryLastTs) pltTrajectoryLastTs = ts;
  const dt = (ts - pltTrajectoryLastTs) / 1000;
  pltTrajectoryLastTs = ts;
  pltProgress.value += (dt / PLT_PLAY_BASE_SEC) * pltSpeed.value;
  if (pltProgress.value >= 1) {
    pltProgress.value = 1;
    pltPlaying.value = false;
    pltTrajectoryLastTs = 0;
    if (pltTrajRafId) {
      cancelAnimationFrame(pltTrajRafId);
      pltTrajRafId = null;
    }
    return;
  }
  pltTrajRafId = requestAnimationFrame(pltTrajectoryTick);
}

watch(pltPlaying, (on) => {
  if (on) {
    pltTrajectoryLastTs = 0;
    if (pltTrajRafId) cancelAnimationFrame(pltTrajRafId);
    pltTrajRafId = requestAnimationFrame(pltTrajectoryTick);
  } else {
    if (pltTrajRafId) {
      cancelAnimationFrame(pltTrajRafId);
      pltTrajRafId = null;
    }
    pltTrajectoryLastTs = 0;
  }
});

function pltTogglePlayback() {
  if (pltProgress.value >= 0.999) pltProgress.value = 0;
  pltPlaying.value = !pltPlaying.value;
}

function pltSetPlaybackSpeed(s) {
  pltSpeed.value = s;
}

function pltPauseForScrub() {
  pltPlaying.value = false;
}

function pltSearchTrajectory() {
  showMessage(
    `已检索历史轨迹：${pltFilters.value.keyword || "—"} · ${pltFilters.value.area} · ${pltFilters.value.start} ～ ${pltFilters.value.end}`,
    "success"
  );
  pltProgress.value = 0;
  pltPlaying.value = false;
}

function pltResetFilters() {
  pltFilters.value = {
    keyword: personAt(1).name,
    start: "2026-03-30T08:00",
    end: "2026-03-30T17:00",
    area: "全厂区域",
  };
  pltProgress.value = 0;
  pltPlaying.value = false;
}

function pltStopTrajectoryPlayback() {
  pltPlaying.value = false;
  if (pltTrajRafId) {
    cancelAnimationFrame(pltTrajRafId);
    pltTrajRafId = null;
  }
}

/** 人员信息与权限管理 personnel-location-access */
/** 定位权限 locPermLevel: none | view | manage；遵循最小权限，支持临时授权与自动回收 */
const plaPermPolicy = ref({
  defaultAutoReclaimHours: 48,
  syncPermOnJobChange: true,
});

const personnelAccessAllRows = ref(loadPersonnelDirectoryFromStorage());

watch(
  personnelAccessAllRows,
  (rows) => {
    persistPersonnelDirectory(rows);
    const byId = new Map(rows.map((r) => [r.id, r]));
    for (const m of plrPersonnel.value) {
      const p = byId.get(m.id);
      if (!p) continue;
      m.name = p.name;
      const tid = p.terminalId && String(p.terminalId).trim();
      m.terminalId = tid || "—";
    }
  },
  { deep: true, immediate: true }
);

const personnelAccessKpiCardsLive = computed(() => {
  const rows = personnelAccessAllRows.value;
  const total = rows.length;
  const bound = rows.filter((r) => r.terminalBound).length;
  const tempWorkers = rows.filter((r) => r.qual === "temp").length;
  const normalPerm = rows.filter((r) => r.perm === "normal").length;
  const ratePct = total ? ((normalPerm / total) * 100).toFixed(1) : "0";
  return [
    { key: "total", title: "总人员数量", value: String(total) },
    { key: "bound", title: "已绑定终端", value: String(bound) },
    { key: "temp", title: "临时作业人员", value: String(tempWorkers) },
    { key: "rate", title: "权限正常率", value: `${ratePct}%` },
  ];
});

const personnelAccessFilters = ref({
  keyword: "",
  dept: "",
  positionType: "",
  bindStatus: "",
});

const personnelAccessApplied = ref({
  keyword: "",
  dept: "",
  positionType: "",
  bindStatus: "",
});

const personnelAccessFilteredRows = computed(() => {
  let rows = personnelAccessAllRows.value;
  const f = personnelAccessApplied.value;
  const kw = f.keyword.trim().toLowerCase();
  if (kw) {
    rows = rows.filter(
      (r) => r.id.toLowerCase().includes(kw) || String(r.name).toLowerCase().includes(kw)
    );
  }
  if (f.dept) {
    rows = rows.filter((r) => r.deptPos.includes(f.dept));
  }
  if (f.positionType) {
    rows = rows.filter((r) => r.deptPos.includes(f.positionType));
  }
  if (f.bindStatus === "bound") rows = rows.filter((r) => r.terminalBound);
  else if (f.bindStatus === "unbound") rows = rows.filter((r) => !r.terminalBound);
  return rows;
});

const personnelAccessPage = ref(1);
const personnelAccessPageSize = ref(5);

const personnelAccessTotalFiltered = computed(() => personnelAccessFilteredRows.value.length);

const personnelAccessTotalPages = computed(() => {
  const n = personnelAccessTotalFiltered.value;
  if (n === 0) return 1;
  return Math.ceil(n / personnelAccessPageSize.value);
});

const personnelAccessPagedRows = computed(() => {
  const list = personnelAccessFilteredRows.value;
  const start = (personnelAccessPage.value - 1) * personnelAccessPageSize.value;
  return list.slice(start, start + personnelAccessPageSize.value);
});

watch(personnelAccessApplied, () => {
  personnelAccessPage.value = 1;
}, { deep: true });

watch(personnelAccessTotalPages, (tp) => {
  if (personnelAccessPage.value > tp) personnelAccessPage.value = tp;
});

function personnelAccessPrevPage() {
  personnelAccessPage.value = Math.max(1, personnelAccessPage.value - 1);
}

function personnelAccessNextPage() {
  personnelAccessPage.value = Math.min(personnelAccessTotalPages.value, personnelAccessPage.value + 1);
}

function personnelAccessSearch() {
  personnelAccessApplied.value = {
    keyword: personnelAccessFilters.value.keyword,
    dept: personnelAccessFilters.value.dept,
    positionType: personnelAccessFilters.value.positionType,
    bindStatus: personnelAccessFilters.value.bindStatus,
  };
  showMessage(`已按条件查询，共 ${personnelAccessFilteredRows.value.length} 条`);
}

function personnelAccessQualClass(q) {
  const map = {
    safety: "pla-tag pla-tag--qual-safety",
    equip: "pla-tag pla-tag--qual-equip",
    special: "pla-tag pla-tag--qual-special",
    temp: "pla-tag pla-tag--qual-temp",
  };
  return map[q] || "pla-tag";
}

function personnelAccessQualLabel(q) {
  return { safety: "安全管理证", equip: "设备运维证", special: "特种操作证", temp: "临时资质" }[q] || q;
}

function personnelAccessPermClass(p) {
  const map = {
    normal: "pla-tag pla-tag--perm-normal",
    temporary: "pla-tag pla-tag--perm-temp",
    unauthorized: "pla-tag pla-tag--perm-deny",
  };
  return map[p] || "pla-tag";
}

function personnelAccessPermLabel(p) {
  return { normal: "正常权限", temporary: "临时权限", unauthorized: "未授权" }[p] || p;
}

function personnelAccessLocPermLabel(row) {
  const lv = row.locPermLevel ?? "none";
  return { none: "无", view: "仅查看", manage: "查看+管理" }[lv] || lv;
}

function personnelAccessLocPermClass(row) {
  const lv = row.locPermLevel ?? "none";
  const map = {
    none: "pla-loc-tag pla-loc-tag--none",
    view: "pla-loc-tag pla-loc-tag--view",
    manage: "pla-loc-tag pla-loc-tag--manage",
  };
  return map[lv] || "pla-loc-tag";
}

const plaPermModalOpen = ref(false);
const plaPermModalTab = ref("single");
const plaPermSelectedEmpId = ref("");

const plaPermSingleForm = ref({
  locLevel: "view",
  isTemp: false,
  tempUntilInput: "",
  reclaimHours: 48,
});

const plaPermBatchForm = ref({
  dept: "",
  positionKw: "",
  locLevel: "view",
  onlyTempWorker: false,
});

function plaTempUntilToInput(s) {
  if (!s) return "";
  const m = String(s).match(/^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})$/);
  if (m) {
    const pad = (x) => String(x).padStart(2, "0");
    const hm = m[2].split(":");
    return `${m[1]}T${pad(hm[0])}:${pad(hm[1] || "00")}`;
  }
  return "";
}

function plaInputToTempUntil(s) {
  if (!s) return "";
  const m = String(s).match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
  if (m) return `${m[1]} ${m[2]}:${m[3]}`;
  return "";
}

function openPersonnelAccessPermModal(row, tab = "single") {
  plaPermModalTab.value = tab;
  if (tab === "single") {
    if (!row) return;
    plaPermSelectedEmpId.value = row.id;
    plaPermSingleForm.value = {
      locLevel: row.locPermLevel || "none",
      isTemp: Boolean(row.locTempFlag),
      tempUntilInput: plaTempUntilToInput(row.locTempUntil || ""),
      reclaimHours: Number(row.locAutoReclaimH) || plaPermPolicy.value.defaultAutoReclaimHours,
    };
  }
  plaPermModalOpen.value = true;
}

function openPersonnelAccessPermModalBatch() {
  plaPermModalTab.value = "batch";
  plaPermModalOpen.value = true;
}

function closePersonnelAccessPermModal() {
  plaPermModalOpen.value = false;
}

function personnelAccessPermissions(row) {
  openPersonnelAccessPermModal(row, "single");
}

function submitPlaPermSingleSave() {
  const id = plaPermSelectedEmpId.value;
  if (!id) {
    showMessage("请先在列表中点击「权限」选择要授权的人员", "warn");
    return;
  }
  const r = personnelAccessAllRows.value.find((x) => x.id === id);
  if (!r) return;
  const f = plaPermSingleForm.value;
  r.locPermLevel = f.locLevel;
  r.locTempFlag = f.locLevel === "none" ? false : Boolean(f.isTemp);
  const tu = plaInputToTempUntil(f.tempUntilInput);
  r.locTempUntil = r.locTempFlag && tu ? tu : "";
  r.locAutoReclaimH = Math.max(1, Number(f.reclaimHours) || plaPermPolicy.value.defaultAutoReclaimHours);
  if (r.locPermLevel === "none") {
    r.locTempFlag = false;
    r.locTempUntil = "";
  }
  closePersonnelAccessPermModal();
  showMessage(`已更新「${r.name}」定位权限（最小权限原则已校验标签），临时授权与自动回收已写入`);
}

function submitPlaPermReclaimCurrent() {
  const id = plaPermSelectedEmpId.value;
  if (!id) {
    showMessage("请先在列表中选择人员后再回收权限", "warn");
    return;
  }
  const r = personnelAccessAllRows.value.find((x) => x.id === id);
  if (!r) return;
  r.locPermLevel = "none";
  r.locTempFlag = false;
  r.locTempUntil = "";
  closePersonnelAccessPermModal();
  showMessage(`已立即回收「${r.name}」的全部定位查看/管理权限`);
}

function submitPlaPermBatch() {
  const f = plaPermBatchForm.value;
  let n = 0;
  personnelAccessAllRows.value.forEach((r) => {
    if (f.dept && !r.deptPos.includes(f.dept)) return;
    if (f.positionKw && !r.deptPos.includes(String(f.positionKw).trim())) return;
    if (f.onlyTempWorker && r.qual !== "temp") return;
    r.locPermLevel = f.locLevel;
    r.locAutoReclaimH = plaPermPolicy.value.defaultAutoReclaimHours;
    if (f.locLevel === "none") {
      r.locTempFlag = false;
      r.locTempUntil = "";
    } else if (f.onlyTempWorker) {
      r.locTempFlag = true;
    }
    n += 1;
  });
  closePersonnelAccessPermModal();
  showMessage(`已按部门/岗位批量配置定位权限，本次覆盖 ${n} 人`);
}

function submitPlaPermPolicySave() {
  closePersonnelAccessPermModal();
  showMessage("已保存全局策略：默认回收时限、岗位变动联动同步");
}

const plaPermSingleTargetLabel = computed(() => {
  const r = personnelAccessAllRows.value.find((x) => x.id === plaPermSelectedEmpId.value);
  return r ? `${r.name}（${r.id}）` : "";
});

function personnelAccessEdit(row) {
  showMessage(`打开编辑：${row.name}（${row.id}）`);
}

const plaBindModalOpen = ref(false);
const plaBindTargetId = ref("");
const plaBindTesting = ref(false);
const plaBindForm = ref({
  terminalType: "uwb",
  terminalId: "",
  signalTestOk: false,
});

const plaBindTargetName = computed(() => {
  const r = personnelAccessAllRows.value.find((x) => x.id === plaBindTargetId.value);
  return r ? `${r.name}（${r.id}）` : "";
});

function personnelAccessTerminalTypeLabel(t) {
  return { uwb: "UWB标签", beidou: "北斗终端", band: "智能手环" }[t] || "终端";
}

function personnelAccessTerminalTypeShort(t) {
  return { uwb: "UWB", beidou: "北斗", band: "手环" }[t] || "";
}

function openPersonnelAccessBindModal(row) {
  plaBindTargetId.value = row.id;
  plaBindForm.value = {
    terminalType: "uwb",
    terminalId: "",
    signalTestOk: false,
  };
  plaBindModalOpen.value = true;
}

function closePersonnelAccessBindModal() {
  plaBindModalOpen.value = false;
}

function testPlaBindSignal() {
  const tid = String(plaBindForm.value.terminalId || "").trim();
  if (!tid) {
    showMessage("请先录入终端编号", "warn");
    return;
  }
  plaBindTesting.value = true;
  plaBindForm.value.signalTestOk = false;
  window.setTimeout(() => {
    plaBindTesting.value = false;
    plaBindForm.value.signalTestOk = true;
    showMessage("定位信号连通性测试通过（上行时延约 120ms，丢包率 0%）");
  }, 720);
}

function submitPlaBindConfirm() {
  const tid = String(plaBindForm.value.terminalId || "").trim();
  if (!tid) {
    showMessage("请录入终端编号", "warn");
    return;
  }
  if (!plaBindForm.value.signalTestOk) {
    showMessage("请先点击「测试定位信号连通性」并通过后再确认绑定", "warn");
    return;
  }
  const r = personnelAccessAllRows.value.find((x) => x.id === plaBindTargetId.value);
  if (!r) return;
  r.terminalType = plaBindForm.value.terminalType;
  r.terminalId = tid;
  r.terminalBound = true;
  closePersonnelAccessBindModal();
  showMessage(
    `已完成「${r.name}」与 ${personnelAccessTerminalTypeLabel(r.terminalType)}「${tid}」一对一绑定；系统将关联定位轨迹与个人信息，可追溯`
  );
}

function personnelAccessToggleBind(row) {
  const r = personnelAccessAllRows.value.find((x) => x.id === row.id);
  if (!r) return;
  if (r.terminalBound) {
    r.terminalBound = false;
    r.terminalId = "";
    r.terminalType = "";
    showMessage(`已回收终端绑定，一人一终端关系已解除：${r.name}`);
  } else {
    openPersonnelAccessBindModal(row);
  }
}

const plaHrModalOpen = ref(false);
const plaHrTab = ref("add");

const plaHrAddForm = ref({
  name: "",
  empId: "",
  dept: "",
  position: "",
  phone: "",
  workArea: "",
  qual: "safety",
  specQualNote: "",
});

const plaHrLeaveEmpId = ref("");

const plaHrTransferForm = ref({
  empId: "",
  newDept: "",
  newPosition: "",
  newWorkArea: "",
});

function plaNextEmpId() {
  let max = 2026000;
  personnelAccessAllRows.value.forEach((r) => {
    const m = String(r.id).match(/^EMP-(\d+)$/);
    if (m) max = Math.max(max, Number(m[1]));
  });
  return `EMP-${max + 1}`;
}

function openPersonnelAccessHrModal(tab = "add") {
  plaHrTab.value = tab;
  if (tab === "add") {
    plaHrAddForm.value = {
      name: "",
      empId: "",
      dept: "",
      position: "",
      phone: "",
      workArea: "",
      qual: "safety",
      specQualNote: "",
    };
  } else if (tab === "leave") {
    plaHrLeaveEmpId.value = personnelAccessAllRows.value[0]?.id || "";
  } else {
    const first = personnelAccessAllRows.value[0];
    plaHrTransferForm.value = {
      empId: first?.id || "",
      newDept: "",
      newPosition: "",
      newWorkArea: "",
    };
  }
  plaHrModalOpen.value = true;
}

function closePersonnelAccessHrModal() {
  plaHrModalOpen.value = false;
}

function submitPlaHrAdd() {
  const f = plaHrAddForm.value;
  const name = String(f.name || "").trim();
  if (!name) {
    showMessage("请填写姓名", "warn");
    return;
  }
  const manualId = String(f.empId || "").trim();
  const id = manualId || plaNextEmpId();
  if (personnelAccessAllRows.value.some((r) => r.id === id)) {
    showMessage("工号已存在，请修改或留空以自动生成", "warn");
    return;
  }
  const dept = String(f.dept || "").trim();
  const pos = String(f.position || "").trim();
  if (!dept) {
    showMessage("请选择部门", "warn");
    return;
  }
  if (!pos) {
    showMessage("请填写岗位", "warn");
    return;
  }
  const phone = String(f.phone || "").trim() || "—";
  const workArea = String(f.workArea || "").trim() || "全厂区域";
  const qual = f.qual || "safety";
  personnelAccessAllRows.value.push({
    id,
    name,
    deptPos: `${dept} / ${pos}`,
    phone,
    workArea,
    qual,
    terminalBound: false,
    terminalType: "",
    terminalId: "",
    perm: "normal",
    locPermLevel: "view",
    locTempFlag: false,
    locTempUntil: "",
    locAutoReclaimH: plaPermPolicy.value.defaultAutoReclaimHours,
  });
  closePersonnelAccessHrModal();
  nextTick(() => {
    personnelAccessPage.value = personnelAccessTotalPages.value;
  });
  showMessage(`已新增人员 ${name}（${id}），列表与统计已同步更新`);
}

function submitPlaHrLeave() {
  if (!personnelAccessAllRows.value.length) {
    showMessage("当前无在岗人员记录", "warn");
    return;
  }
  const id = plaHrLeaveEmpId.value;
  if (!id) {
    showMessage("请选择离职人员", "warn");
    return;
  }
  const idx = personnelAccessAllRows.value.findIndex((r) => r.id === id);
  if (idx === -1) return;
  const name = personnelAccessAllRows.value[idx].name;
  personnelAccessAllRows.value.splice(idx, 1);
  closePersonnelAccessHrModal();
  showMessage(`已办理离职：${name}（${id}），人员库与权限已回收`);
}

function submitPlaHrTransfer() {
  if (!personnelAccessAllRows.value.length) {
    showMessage("当前无人员记录", "warn");
    return;
  }
  const f = plaHrTransferForm.value;
  const id = f.empId;
  if (!id) {
    showMessage("请选择调岗人员", "warn");
    return;
  }
  const r = personnelAccessAllRows.value.find((x) => x.id === id);
  if (!r) return;
  const newDept = String(f.newDept || "").trim();
  const newPos = String(f.newPosition || "").trim();
  const newArea = String(f.newWorkArea || "").trim();
  if (!newDept || !newPos) {
    showMessage("请填写新部门与新岗位", "warn");
    return;
  }
  r.deptPos = `${newDept} / ${newPos}`;
  if (newArea) r.workArea = newArea;
  if (plaPermPolicy.value.syncPermOnJobChange) {
    r.locPermLevel = "view";
    r.locTempFlag = false;
    r.locTempUntil = "";
    r.locAutoReclaimH = plaPermPolicy.value.defaultAutoReclaimHours;
  }
  closePersonnelAccessHrModal();
  showMessage(
    `已更新 ${r.name} 的部门、岗位与作业区域；${
      plaPermPolicy.value.syncPermOnJobChange
        ? "定位权限已按最小权限重置为「仅查看」，请必要时复核"
        : "档案已同步"
    }`
  );
}

/** 故障预测模型应用 equipment-predictive-model */
const EQUIPMENT_PREDICTIVE_MODEL_LEAD =
  "系统基于机器学习算法、设备历史故障数据、长期运行工况数据、性能衰减趋势，自动构建专属故障预测模型，无需人工手动建模和专业算法知识，操作简单便捷。模型实时分析设备运行状态，精准预判设备潜在故障发生时间、故障部位、故障类型，提前推送预测性维护提醒，告知运维人员维护内容和最佳维护时间，从源头规避设备突发故障导致的生产中断，实现从「被动维修」到「主动预判」的转变。";

const equipmentPredictiveModelAlgoNote =
  "系统基于梯度提升决策树(GBDT)和长短期记忆网络(LSTM)融合算法，结合设备5年历史故障数据、24小时实时工况数据、性能衰减趋势特征，自动构建专属故障预测模型。无需人工手动建模和算法知识，模型每24小时自动迭代更新，预测准确率持续优化。";

const equipmentPredictiveModelState = reactive({
  version: "v2.5.8",
  statusLabel: "运行中",
  trainingPct: 98,
});

const equipmentPredictiveUpdateModalOpen = ref(false);
const equipmentPredictiveUpdateModalStep = ref("confirm");
const equipmentPredictiveUpdating = ref(false);
let equipmentPredictiveUpdateInterval = null;

const equipmentPredictiveGenPlanModalOpen = ref(false);
const equipmentPredictivePlanListModalOpen = ref(false);
const equipmentPredictiveGenPlanDrafts = [
  {
    alertId: "pa1",
    summary: "润滑系统 — 主轴润滑油路",
    planTime: "2026-04-02 08:00",
    content: "主轴润滑系统更换润滑油、清理油路；复核油压与滤芯状态",
    owner: personOwnerPhone(0),
    risk: "high",
    duration: "2小时",
  },
  {
    alertId: "pa2",
    summary: "冷却系统 — 冷却泵叶轮",
    planTime: "2026-04-07 07:00",
    content: "冷却泵叶轮检查、清洗与动平衡复核；记录出入口温差",
    owner: personOwnerPhone(1),
    risk: "medium",
    duration: "4小时",
  },
  {
    alertId: "pa3",
    summary: "主轴轴承 — 磨损趋势跟进",
    planTime: "2026-04-14 09:00",
    content: "主轴轴承振动与温度联合检测；按结论安排更换窗口",
    owner: personOwnerPhone(2),
    risk: "medium",
    duration: "3小时",
  },
];
const equipmentPredictiveGenPlanPick = ref(equipmentPredictiveGenPlanDrafts.map((d) => d.alertId));

const equipmentPredictiveTrainMilestones = [
  { pct: 0, label: "开始" },
  { pct: 50, label: "特征提取" },
  { pct: 80, label: "模型训练" },
  { pct: 100, label: "部署完成" },
];

const equipmentPredictiveKpis = [
  {
    key: "acc",
    title: "预测准确率",
    value: "92.8%",
    footLeft: "行业基准：85%",
    footRight: "+9.18%",
    footRightClass: "epm-kpi-mark--pos",
    tone: "purple",
  },
  {
    key: "lead",
    title: "故障提前预警时间",
    value: "72 小时",
    footLeft: "目标值：48小时",
    footRight: "超出目标50%",
    footRightClass: "epm-kpi-mark--pos",
    tone: "blue",
  },
  {
    key: "data",
    title: "训练数据量",
    value: "186 万条",
    footLeft: "更新时间：2026-03-29 22:00",
    footRight: "",
    footRightClass: "",
    tone: "green",
  },
  {
    key: "dim",
    title: "预测维度精度",
    value: "6 个维度",
    footLeft: "温度/压力/振动/转速/电流/电压",
    footRight: "",
    footRightClass: "",
    tone: "teal",
  },
];

const equipmentPredictiveProbSeries = {
  labels: ["今日", "4月1日", "4月2日", "4月3日", "4月4日", "4月5日", "4月6日"],
  lubrication: [75, 82, 90, 85, 78, 72, 68],
  cooling: [45, 52, 58, 62, 68, 74, 80],
  bearing: [30, 38, 42, 48, 52, 58, 65],
};

const equipmentPredictivePerfSeries = {
  labels: ["3月24日", "3月25日", "3月26日", "3月27日", "3月28日", "3月29日", "3月30日"],
  score: [95, 93, 91, 88, 84, 79, 75],
  degrade: [0.35, 0.42, 0.55, 0.72, 0.95, 1.2, 1.45],
};

const equipmentPredictiveAlerts = [
  {
    id: "pa1",
    tone: "purple",
    title: "润滑系统故障预测",
    meta: personFaultPredictPushLine(0, "2026-04-02 10:00", "主轴润滑油路", "92%"),
    btnLabel: "生成维护计划",
  },
  {
    id: "pa2",
    tone: "orange",
    title: "冷却系统性能衰减预警",
    meta: personFaultPredictPushLine(1, "2026-04-08 08:00", "冷却泵叶轮", "78%"),
    btnLabel: "查看详情",
  },
  {
    id: "pa3",
    tone: "orange",
    title: "轴承磨损趋势异常预警",
    meta: personFaultPredictPushLine(2, "2026-04-15 14:00", "主轴轴承", "65%"),
    btnLabel: "查看详情",
  },
];

const equipmentPredictiveAlertDetailById = {
  pa2: {
    title: "冷却系统性能衰减预警",
    tagLine: "冷却泵叶轮 · 出入口温差偏离基线",
    kv: [
      ["预测故障时间", "2026-04-08 08:00"],
      ["故障部位", "冷却泵叶轮"],
      ["故障概率", "78%"],
      ["责任运维", personOwnerPhone(1)],
      ["建议窗口", "避开午间生产峰值，优先夜班或周末停机窗口"],
    ],
    signals: [
      "出入口温差连续 72 小时高于 Seasonal 基线约 +12%",
      "泵振动 RMS 周环比 +8%，频谱在 2× 叶片通过频率处抬升",
      "冷却流量设定未变，换热器效能指标下降至 0.82",
    ],
    advice:
      "建议在 4 月 7 日前完成叶轮损伤排查与流道清洗；若振动持续抬升，优先评估备泵切换与轴承更换窗口。",
  },
  pa3: {
    title: "轴承磨损趋势异常预警",
    tagLine: "主轴轴承 · 磨损趋势超出置信区间",
    kv: [
      ["预测故障时间", "2026-04-15 14:00"],
      ["故障部位", "主轴轴承"],
      ["故障概率", "65%"],
      ["责任运维", personOwnerPhone(2)],
      ["建议窗口", "结合下周计划停机窗口安排拆解检测"],
    ],
    signals: [
      "高频加速度包络谱在 BPFO 附近出现宽带能量积聚",
      "主轴温度相对负载曲线滞后放大，润滑回路压力正常",
      "近 14 天振动峭度指标呈单调上升趋势",
    ],
    advice:
      "建议在下次一级保养窗口拆检轴承游隙与滚道状态；若游隙超过上限，优先更换整套轴承组件并复核润滑分配。",
  },
};

const equipmentPredictiveAlertDetailOpen = ref(false);
const equipmentPredictiveAlertDetailId = ref(null);

const equipmentPredictiveAlertDetailPayload = computed(() => {
  const id = equipmentPredictiveAlertDetailId.value;
  return id ? equipmentPredictiveAlertDetailById[id] : null;
});

const equipmentPredictivePlanTab = ref("pending");

const equipmentPredictivePlansAll = ref([
  {
    id: "M20260402001",
    planType: "预测性维护",
    planTime: "2026-04-02 08:00",
    content: "主轴润滑系统更换润滑油、清理油路",
    owner: personOwnerPhone(0),
    risk: "high",
    duration: "2小时",
    status: "pending",
  },
  {
    id: "M20260405002",
    planType: "预测性维护",
    planTime: "2026-04-05 09:30",
    content: "冷却泵叶轮检查与清洗",
    owner: personOwnerPhone(1),
    risk: "medium",
    duration: "4小时",
    status: "pending",
  },
  {
    id: "M20260328003",
    planType: "预测性维护",
    planTime: "2026-03-28 14:00",
    content: "电控柜接触器预防性检测",
    owner: personOwnerPhone(2),
    risk: "medium",
    duration: "1.5小时",
    status: "completed",
  },
  {
    id: "M20260310004",
    planType: "预测性维护",
    planTime: "2026-03-10 10:00",
    content: "液压站滤芯更换（已取消）",
    owner: personOwnerPhone(3),
    risk: "medium",
    duration: "1小时",
    status: "canceled",
  },
]);

const equipmentPredictivePlanOptimizeTip =
  "维护计划优化建议：基于故障预测模型分析，建议将润滑系统维护提前至4月2日早班开始前完成，可避免生产高峰期 (10:00-12:00) 设备突发故障，预计减少生产中断风险92%，降低维护成本15%。";

const equipmentPredictivePlansFiltered = computed(() =>
  equipmentPredictivePlansAll.value.filter((r) => r.status === equipmentPredictivePlanTab.value)
);

function stopEquipmentPredictiveUpdateInterval() {
  if (equipmentPredictiveUpdateInterval) {
    clearInterval(equipmentPredictiveUpdateInterval);
    equipmentPredictiveUpdateInterval = null;
  }
}

function openEquipmentPredictiveUpdateDialog() {
  if (equipmentPredictiveUpdating.value) return;
  equipmentPredictiveUpdateModalStep.value = "confirm";
  equipmentPredictiveUpdateModalOpen.value = true;
}

function closeEquipmentPredictiveUpdateDialog() {
  equipmentPredictiveUpdateModalOpen.value = false;
}

function beginEquipmentPredictiveModelUpdate() {
  equipmentPredictiveUpdateModalStep.value = "progress";
  equipmentPredictiveUpdating.value = true;
  equipmentPredictiveModelState.statusLabel = "训练中";
  equipmentPredictiveModelState.trainingPct = 0;
  stopEquipmentPredictiveUpdateInterval();
  equipmentPredictiveUpdateInterval = window.setInterval(() => {
    const cur = equipmentPredictiveModelState.trainingPct;
    const next = Math.min(100, cur + 6 + Math.floor(Math.random() * 8));
    equipmentPredictiveModelState.trainingPct = next;
    if (next >= 100) {
      stopEquipmentPredictiveUpdateInterval();
      window.setTimeout(finalizeEquipmentPredictiveModelUpdate, 380);
    }
  }, 165);
}

function finalizeEquipmentPredictiveModelUpdate() {
  equipmentPredictiveModelState.trainingPct = 98;
  equipmentPredictiveModelState.statusLabel = "运行中";
  const v = equipmentPredictiveModelState.version;
  const m = v.match(/^v(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    equipmentPredictiveModelState.version = `v${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
  }
  equipmentPredictiveUpdating.value = false;
  equipmentPredictiveUpdateModalStep.value = "confirm";
  closeEquipmentPredictiveUpdateDialog();
  showMessage(`模型已更新至 ${equipmentPredictiveModelState.version}，预测曲线与置信度已刷新`);
}

function openEquipmentPredictiveGenPlanModal(presetAlertIds = null) {
  equipmentPredictiveGenPlanPick.value =
    presetAlertIds && presetAlertIds.length > 0
      ? [...presetAlertIds]
      : equipmentPredictiveGenPlanDrafts.map((d) => d.alertId);
  equipmentPredictiveGenPlanModalOpen.value = true;
}

function closeEquipmentPredictiveGenPlanModal() {
  equipmentPredictiveGenPlanModalOpen.value = false;
}

function openEquipmentPredictivePlanListModal() {
  equipmentPredictivePlanListModalOpen.value = true;
}

function closeEquipmentPredictivePlanListModal() {
  equipmentPredictivePlanListModalOpen.value = false;
}

const equipmentPredictivePlanEditModalOpen = ref(false);
const equipmentPredictivePlanEditForm = ref({
  id: "",
  planType: "",
  planTime: "",
  planTimeInput: "",
  content: "",
  owner: "",
  risk: "medium",
  duration: "",
});

function equipmentPredictivePlanTimeToInput(s) {
  if (!s) return "";
  const m = String(s).match(/^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})$/);
  if (m) {
    const pad = (x) => x.padStart(2, "0");
    const hm = m[2].split(":");
    return `${m[1]}T${pad(hm[0])}:${pad(hm[1] || "00")}`;
  }
  return s;
}

function equipmentPredictiveInputToPlanTime(s) {
  if (!s) return "";
  const m = String(s).match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
  if (m) return `${m[1]} ${m[2]}:${m[3]}`;
  return s;
}

function openEquipmentPredictivePlanEdit(pr) {
  if (pr.status !== "pending") {
    showMessage("仅「待执行」中的计划支持编辑", "warn");
    return;
  }
  equipmentPredictivePlanEditForm.value = {
    id: pr.id,
    planType: pr.planType,
    planTime: pr.planTime,
    planTimeInput: equipmentPredictivePlanTimeToInput(pr.planTime),
    content: pr.content,
    owner: pr.owner,
    risk: pr.risk === "high" ? "high" : "medium",
    duration: pr.duration,
  };
  equipmentPredictivePlanEditModalOpen.value = true;
}

function closeEquipmentPredictivePlanEdit() {
  equipmentPredictivePlanEditModalOpen.value = false;
}

function saveEquipmentPredictivePlanEdit() {
  const f = equipmentPredictivePlanEditForm.value;
  const row = equipmentPredictivePlansAll.value.find((r) => r.id === f.id);
  if (!row) {
    showMessage("未找到该维护计划", "warn");
    return;
  }
  if (row.status !== "pending") {
    showMessage("该计划已不可编辑", "warn");
    closeEquipmentPredictivePlanEdit();
    return;
  }
  const t = equipmentPredictiveInputToPlanTime(f.planTimeInput);
  if (t) row.planTime = t;
  const ct = f.content != null ? String(f.content).trim() : "";
  if (ct) row.content = ct;
  const ow = f.owner != null ? String(f.owner).trim() : "";
  if (ow) row.owner = ow;
  row.risk = f.risk === "high" ? "high" : "medium";
  const du = f.duration != null ? String(f.duration).trim() : "";
  if (du) row.duration = du;
  closeEquipmentPredictivePlanEdit();
  showMessage(`已保存维护计划 ${f.id}`);
}

function completeEquipmentPredictivePlan(pr) {
  if (pr.status !== "pending") return;
  const row = equipmentPredictivePlansAll.value.find((r) => r.id === pr.id);
  if (!row) {
    showMessage("未找到该维护计划", "warn");
    return;
  }
  row.status = "completed";
  showMessage(`维护计划 ${pr.id} 已标记为完成`);
}

function confirmEquipmentPredictiveGenPlan() {
  const ids = equipmentPredictiveGenPlanPick.value;
  if (!ids.length) {
    showMessage("请至少勾选一项维护计划", "warn");
    return;
  }
  const base = Date.now();
  let n = 0;
  const newEpexRows = [];
  ids.forEach((alertId, idx) => {
    const d = equipmentPredictiveGenPlanDrafts.find((x) => x.alertId === alertId);
    if (!d) return;
    equipmentPredictivePlansAll.value.push({
      id: `M${base}${idx}`,
      planType: "预测性维护",
      planTime: d.planTime,
      content: d.content,
      owner: d.owner,
      risk: d.risk,
      duration: d.duration,
      status: "pending",
    });
    const ownerShort = String(d.owner).split("(")[0].trim() || "运维";
    const pri = d.risk === "high" ? "high" : d.risk === "low" ? "low" : "medium";
    newEpexRows.push({
      id: `MP-${base}-${String(idx).padStart(3, "0")}`,
      equipment: equipmentPredictiveGenPlanDeviceLabel.value || "当前设备",
      content: d.content,
      priority: pri,
      planTime: d.planTime,
      owner: ownerShort,
      channels: ["wecom", "task"],
      execStatus: "pending",
    });
    n += 1;
  });
  if (newEpexRows.length) {
    epexPlans.value = [...newEpexRows, ...epexPlans.value];
    epexPage.value = 1;
  }
  equipmentPredictivePlanTab.value = "pending";
  closeEquipmentPredictiveGenPlanModal();
  equipmentPredictivePlanListModalOpen.value = true;
  showMessage(`已生成 ${n} 条维护计划并加入「待执行」，已同步至「维护计划生成与执行」列表`);
}

function openEquipmentPredictiveAlertDetail(row) {
  if (!equipmentPredictiveAlertDetailById[row.id]) {
    showMessage("暂无该预测的详情数据", "warn");
    return;
  }
  equipmentPredictiveAlertDetailId.value = row.id;
  equipmentPredictiveAlertDetailOpen.value = true;
}

function closeEquipmentPredictiveAlertDetail() {
  equipmentPredictiveAlertDetailOpen.value = false;
  equipmentPredictiveAlertDetailId.value = null;
}

function equipmentPredictiveStripClick(row) {
  if (row.btnLabel === "生成维护计划") {
    openEquipmentPredictiveGenPlanModal([row.id]);
    return;
  }
  if (row.btnLabel === "查看详情") {
    openEquipmentPredictiveAlertDetail(row);
    return;
  }
  equipmentPredictiveAction(`${row.btnLabel}`);
}

function onEquipmentPredictiveUpdateBackdrop() {
  if (equipmentPredictiveUpdateModalStep.value === "confirm") closeEquipmentPredictiveUpdateDialog();
}

/** 维护计划智能优化 equipment-predictive-plan-opt */
const epmOptKpiCards = [
  {
    key: "todo",
    title: "待优化维护任务",
    value: "24",
    trend: "较昨日下降12%",
    trendDir: "down",
  },
  {
    key: "gap",
    title: "生产空档期匹配",
    value: "96.8%",
    trend: "优化率提升",
    trendDir: "up",
  },
  {
    key: "cost",
    title: "运维成本降低",
    value: "23.5%",
    trend: "环比提升",
    trendDir: "up",
  },
  {
    key: "learn",
    title: "自学习迭代次数",
    value: "156",
    trend: "持续优化中",
    trendDir: "loop",
  },
];

const epmOptDimensions = [
  { key: "risk", tone: "blue", glyph: "⚠", title: "故障风险等级", sub: "高风险优先处理" },
  { key: "health", tone: "orange", glyph: "✚", title: "实时健康状态", sub: "健康预测智能评估" },
  { key: "sched", tone: "green", glyph: "▦", title: "生产排程计划", sub: "生产空档精准匹配" },
  { key: "res", tone: "red", glyph: "◆", title: "现场运维资源", sub: "资源有效性调配" },
  { key: "cycle", tone: "gray", glyph: "◔", title: "维保周期", sub: "周期动态调整" },
];

const EPM_OPT_TASKS_INITIAL = [
  {
    id: "OPT-20260330-001",
    deviceName: "螺杆压缩机A1",
    content: "定期保养、滤芯更换",
    optTime: "2026-03-31 18:00",
    basis: "生产空档期+低风险",
    status: "pending",
  },
  {
    id: "OPT-20260329-018",
    deviceName: "冲压液压站H2",
    content: "液压油温偏高复核、散热器清洗",
    optTime: "2026-04-01 22:30",
    basis: "夜间排程窗口+资源在位",
    status: "confirm",
  },
  {
    id: "OPT-20260328-006",
    deviceName: "冷却塔风机组C3",
    content: "皮带张紧与振动复核",
    optTime: "2026-03-30 14:00",
    basis: "模型判定高风险窗口前移",
    status: "highrisk",
  },
  {
    id: "OPT-20260327-012",
    deviceName: "离心泵组P4",
    content: "轴承测温与密封检查",
    optTime: "2026-04-02 09:00",
    basis: "振动趋势预警",
    status: "pending",
  },
  {
    id: "OPT-20260326-008",
    deviceName: "配电柜D7",
    content: "红外测温与端子紧固",
    optTime: "2026-03-29 16:00",
    basis: "负荷低谷窗口",
    status: "confirm",
  },
  {
    id: "OPT-20260325-003",
    deviceName: "输送线电机M9",
    content: "链条润滑与对齐复核",
    optTime: "2026-04-03 11:30",
    basis: "排产间隙+资源可用",
    status: "pending",
  },
  {
    id: "OPT-20260324-015",
    deviceName: "蒸汽阀门组V2",
    content: "阀体泄漏排查",
    optTime: "2026-03-28 08:30",
    basis: "高危窗口后置",
    status: "highrisk",
  },
  {
    id: "OPT-20260323-021",
    deviceName: "空压机站S1",
    content: "油分芯与冷却器保养",
    optTime: "2026-04-04 02:00",
    basis: "夜班停机窗口",
    status: "done",
  },
];

const epmOptTasks = ref(JSON.parse(JSON.stringify(EPM_OPT_TASKS_INITIAL)));

const epmOptFilterKeyword = ref("");
const epmOptFilterStatus = ref("all");
const epmOptPage = ref(1);
const epmOptPageSize = ref(5);

const epmOptTasksFiltered = computed(() => {
  let rows = epmOptTasks.value;
  const kw = epmOptFilterKeyword.value.trim().toLowerCase();
  if (kw) {
    rows = rows.filter((r) =>
      [r.id, r.deviceName, r.content, r.basis].some((s) => String(s).toLowerCase().includes(kw))
    );
  }
  if (epmOptFilterStatus.value !== "all") {
    rows = rows.filter((r) => r.status === epmOptFilterStatus.value);
  }
  return rows;
});

const epmOptTotalFiltered = computed(() => epmOptTasksFiltered.value.length);

const epmOptTotalPages = computed(() => {
  const n = epmOptTotalFiltered.value;
  if (n === 0) return 1;
  return Math.ceil(n / epmOptPageSize.value);
});

const epmOptTasksPaged = computed(() => {
  const start = (epmOptPage.value - 1) * epmOptPageSize.value;
  return epmOptTasksFiltered.value.slice(start, start + epmOptPageSize.value);
});

watch([epmOptFilterKeyword, epmOptFilterStatus], () => {
  epmOptPage.value = 1;
});

watch(epmOptTotalPages, (tp) => {
  if (epmOptPage.value > tp) epmOptPage.value = tp;
});

function epmOptApplyFilter() {
  epmOptPage.value = 1;
}

function epmOptResetFilter() {
  epmOptFilterKeyword.value = "";
  epmOptFilterStatus.value = "all";
  epmOptPage.value = 1;
}

function epmOptPrevPage() {
  epmOptPage.value = Math.max(1, epmOptPage.value - 1);
}

function epmOptNextPage() {
  epmOptPage.value = Math.min(epmOptTotalPages.value, epmOptPage.value + 1);
}

function refreshEpmOptTasksFromNav() {
  if (currentPage.value !== "equipment-predictive-plan-opt") return;
  const base = JSON.parse(JSON.stringify(EPM_OPT_TASKS_INITIAL));
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const optTime = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const ts = Date.now();
  base.unshift({
    id: `OPT-${ts}-NX`,
    deviceName: "导航触发·智能优化",
    content: "算法重新排程后的复核任务",
    optTime,
    basis: "顶部「智能优化」一键刷新",
    status: "pending",
  });
  epmOptTasks.value = base;
  epmOptResetFilter();
  showMessage("智能优化完成：已更新维护任务列表");
}

const epmOptDetailModalOpen = ref(false);
const epmOptDetailRow = ref(null);

const epmOptEditModalOpen = ref(false);
const epmOptEditForm = ref({
  id: "",
  deviceName: "",
  content: "",
  optTimeInput: "",
  basis: "",
});

function epmOptStatusTagClass(st) {
  if (st === "pending") return "epo-tag epo-tag--pending";
  if (st === "confirm") return "epo-tag epo-tag--confirm";
  if (st === "highrisk") return "epo-tag epo-tag--high";
  if (st === "done") return "epo-tag epo-tag--done";
  return "epo-tag";
}

function epmOptStatusLabel(st) {
  const map = { pending: "待执行", confirm: "待确认", highrisk: "高危", done: "已完成" };
  return map[st] || st;
}

function openEpmOptDetail(row) {
  epmOptDetailRow.value = row;
  epmOptDetailModalOpen.value = true;
}

function closeEpmOptDetail() {
  epmOptDetailModalOpen.value = false;
}

function openEpmOptEdit(row) {
  if (row.status !== "pending") {
    showMessage("仅「待执行」任务可编辑", "warn");
    return;
  }
  epmOptEditForm.value = {
    id: row.id,
    deviceName: row.deviceName,
    content: row.content,
    optTimeInput: equipmentPredictivePlanTimeToInput(row.optTime),
    basis: row.basis,
  };
  epmOptEditModalOpen.value = true;
}

function closeEpmOptEdit() {
  epmOptEditModalOpen.value = false;
}

function saveEpmOptEdit() {
  const f = epmOptEditForm.value;
  const row = epmOptTasks.value.find((r) => r.id === f.id);
  if (!row || row.status !== "pending") {
    showMessage("该任务不可编辑", "warn");
    closeEpmOptEdit();
    return;
  }
  const t = equipmentPredictiveInputToPlanTime(f.optTimeInput);
  if (t) row.optTime = t;
  const dn = f.deviceName != null ? String(f.deviceName).trim() : "";
  if (dn) row.deviceName = dn;
  const ct = f.content != null ? String(f.content).trim() : "";
  if (ct) row.content = ct;
  const bs = f.basis != null ? String(f.basis).trim() : "";
  if (bs) row.basis = bs;
  closeEpmOptEdit();
  showMessage(`已保存任务 ${f.id}`);
}

function completeEpmOptTask(row) {
  if (row.status !== "pending") return;
  const r = epmOptTasks.value.find((x) => x.id === row.id);
  if (!r) return;
  r.status = "done";
  showMessage(`任务 ${row.id} 已闭环完成`);
}

/** 维护计划生成与执行 equipment-predictive-plan-exec */
const epexChannelLabels = {
  wecom: "企业微信",
  sms: "短信",
  task: "任务中心",
  print: "纸质打印",
};

const epexKpiCards = [
  {
    key: "total",
    title: "本月计划总数",
    value: "126",
    sub: "较上月增长8%",
    trendDir: "up",
    trendTone: "good",
    kind: "trend",
  },
  {
    key: "doneRate",
    title: "计划完成率",
    value: "92.3%",
    kind: "progress",
    progress: 92.3,
  },
  {
    key: "delay",
    title: "任务延误率",
    value: "4.2%",
    sub: "持续下降",
    trendDir: "down",
    trendTone: "bad",
    kind: "trend",
  },
  {
    key: "qual",
    title: "维修合格率",
    value: "98.5%",
    sub: "质量达标",
    trendDir: "up",
    trendTone: "good",
    kind: "trend",
  },
];

const epexPlans = ref([
  {
    id: "MP-20260330-001",
    equipment: "螺杆压缩机A1",
    content: "定期保养、滤芯更换",
    priority: "medium",
    planTime: "2026-03-31 18:00",
    owner: personAt(0).name,
    channels: ["wecom", "sms"],
    execStatus: "completed",
  },
  {
    id: "MP-20260330-002",
    equipment: "冷却塔风机B3",
    content: "皮带更换、轴承测温",
    priority: "low",
    planTime: "2026-04-01 09:00",
    owner: "刘晓红",
    channels: ["task", "print"],
    execStatus: "running",
  },
  {
    id: "MP-20260328-014",
    equipment: "冲压生产线R1",
    content: "气动组件润滑与密封检查",
    priority: "high",
    planTime: "2026-03-30 14:30",
    owner: "韩志勇",
    channels: ["wecom", "task"],
    execStatus: "pending",
  },
  {
    id: "MP-20260327-009",
    equipment: "数控龙门铣X7",
    content: "导轨精度复检、冷却液更换",
    priority: "medium",
    planTime: "2026-03-29 16:00",
    owner: "吴秀兰",
    channels: ["sms", "wecom"],
    execStatus: "pendingAccept",
  },
  {
    id: "MP-20260330-005",
    equipment: "冲压机E2",
    content: "模具检查、安全测试",
    priority: "high",
    planTime: "2026-03-31 19:30",
    owner: "孙立新",
    channels: ["task", "wecom"],
    execStatus: "failed",
  },
  {
    id: "MP-20260326-011",
    equipment: "立式加工中心V3",
    content: "主轴动平衡与冷却水路冲洗",
    priority: "medium",
    planTime: "2026-03-28 10:00",
    owner: "周志远",
    channels: ["wecom", "sms"],
    execStatus: "completed",
  },
  {
    id: "MP-20260325-022",
    equipment: "燃气锅炉B1",
    content: "燃烧器年检、安全阀校验",
    priority: "high",
    planTime: "2026-03-27 08:00",
    owner: "吴俊峰",
    channels: ["task", "print"],
    execStatus: "pending",
  },
  {
    id: "MP-20260324-033",
    equipment: "货梯提升机T2",
    content: "钢丝绳检查、限位开关测试",
    priority: "low",
    planTime: "2026-04-02 15:00",
    owner: "郑晓波",
    channels: ["sms"],
    execStatus: "running",
  },
  {
    id: "MP-20260323-044",
    equipment: "污水处理站P5",
    content: "泵组巡检、药剂投加校准",
    priority: "medium",
    planTime: "2026-03-26 11:00",
    owner: "钱林志",
    channels: ["wecom", "task"],
    execStatus: "pendingAccept",
  },
  {
    id: "MP-20260322-055",
    equipment: "高压配电室K1",
    content: "绝缘测试、接地电阻复测",
    priority: "high",
    planTime: "2026-03-25 09:30",
    owner: "孙立新",
    channels: ["task", "wecom", "print"],
    execStatus: "completed",
  },
]);

const epexFilterKeyword = ref("");
const epexFilterPriority = ref("all");
const epexFilterExecStatus = ref("all");
const epexFilterDateStart = ref("");
const epexFilterDateEnd = ref("");
const epexPage = ref(1);
const epexPageSize = ref(5);

function epexPlanDatePart(planTime) {
  const m = String(planTime || "").match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : "";
}

const epexPlansFiltered = computed(() => {
  let rows = epexPlans.value;
  const kw = epexFilterKeyword.value.trim().toLowerCase();
  if (kw) {
    rows = rows.filter((r) =>
      [r.id, r.equipment, r.content, r.owner].some((s) => String(s).toLowerCase().includes(kw))
    );
  }
  if (epexFilterPriority.value !== "all") {
    rows = rows.filter((r) => r.priority === epexFilterPriority.value);
  }
  if (epexFilterExecStatus.value !== "all") {
    rows = rows.filter((r) => r.execStatus === epexFilterExecStatus.value);
  }
  const ds = epexFilterDateStart.value;
  const de = epexFilterDateEnd.value;
  if (ds || de) {
    rows = rows.filter((r) => {
      const d = epexPlanDatePart(r.planTime);
      if (!d) return false;
      if (ds && d < ds) return false;
      if (de && d > de) return false;
      return true;
    });
  }
  return rows;
});

const epexTotalFiltered = computed(() => epexPlansFiltered.value.length);

const epexTotalPages = computed(() => {
  const n = epexTotalFiltered.value;
  if (n === 0) return 1;
  return Math.ceil(n / epexPageSize.value);
});

const epexPlansPaged = computed(() => {
  const start = (epexPage.value - 1) * epexPageSize.value;
  return epexPlansFiltered.value.slice(start, start + epexPageSize.value);
});

watch(
  [epexFilterKeyword, epexFilterPriority, epexFilterExecStatus, epexFilterDateStart, epexFilterDateEnd],
  () => {
    epexPage.value = 1;
  }
);

watch(epexTotalPages, (tp) => {
  if (epexPage.value > tp) epexPage.value = tp;
});

function epexApplyFilter() {
  epexPage.value = 1;
}

function epexResetFilter() {
  epexFilterKeyword.value = "";
  epexFilterPriority.value = "all";
  epexFilterExecStatus.value = "all";
  epexFilterDateStart.value = "";
  epexFilterDateEnd.value = "";
  epexPage.value = 1;
}

function epexPrevPage() {
  epexPage.value = Math.max(1, epexPage.value - 1);
}

function epexNextPage() {
  epexPage.value = Math.min(epexTotalPages.value, epexPage.value + 1);
}

const epexAutoGenModalOpen = ref(false);
const epexDetailModalOpen = ref(false);
const epexDetailRow = ref(null);

const epexOmStatsModalOpen = ref(false);

const epexOmStatsFlowRows = [
  {
    phase: "📢 计划推送",
    opContent: "多渠道通知",
    funcDesc: "任务中心、企业微信、短信、纸质打印派发",
    dataTrace: "推送时间、接收状态、阅读记录",
  },
  {
    phase: "🔧 现场执行",
    opContent: "维护作业",
    funcDesc: "手机/电脑更新进度、上传照片、填写记录",
    dataTrace: "执行时间、现场照片、维护详情",
  },
  {
    phase: "✅ 验收申请",
    opContent: "提交审核",
    funcDesc: "维护完成后提交验收，等待管理人员审核",
    dataTrace: "申请时间、维护总结、完工报告",
  },
  {
    phase: "🔨 在线验收",
    opContent: "审核判定",
    funcDesc: "合格→任务完成；不合格→退回整改",
    dataTrace: "验收意见、审核结果、整改要求",
  },
  {
    phase: "📊 统计考核",
    opContent: "绩效依据",
    funcDesc: "完成率、延误率、合格率作为绩效考核",
    dataTrace: "统计报表、考核数据、历史记录",
  },
];

const epexOmStatsPerfRows = [
  {
    owner: personAt(0).name,
    totalPlans: 32,
    completed: 31,
    completionRate: "96.9%",
    delays: 1,
    delayRate: "3.1%",
    qualifiedCnt: 31,
    qualRate: "100%",
    grade: "excellent",
  },
  {
    owner: "刘晓红",
    totalPlans: 28,
    completed: 26,
    completionRate: "92.9%",
    delays: 2,
    delayRate: "7.1%",
    qualifiedCnt: 26,
    qualRate: "100%",
    grade: "good",
  },
  {
    owner: "韩志勇",
    totalPlans: 35,
    completed: 32,
    completionRate: "91.4%",
    delays: 3,
    delayRate: "8.6%",
    qualifiedCnt: 31,
    qualRate: "96.9%",
    grade: "qualified",
  },
];

function epexPriorityLabel(p) {
  return { high: "高级", medium: "中级", low: "低级" }[p] || p;
}

function epexPriorityDotClass(p) {
  return { high: "epex-pri-dot epex-pri-dot--high", medium: "epex-pri-dot epex-pri-dot--mid", low: "epex-pri-dot epex-pri-dot--low" }[p] || "epex-pri-dot";
}

function epexExecStatusLabel(st) {
  const map = {
    completed: "已完成",
    running: "执行中",
    pending: "待执行",
    pendingAccept: "待验收",
    failed: "验收不合格",
  };
  return map[st] || st;
}

function epexExecStatusClass(st) {
  const map = {
    completed: "epex-st epex-st--ok",
    running: "epex-st epex-st--run",
    pending: "epex-st epex-st--wait",
    pendingAccept: "epex-st epex-st--acc",
    failed: "epex-st epex-st--fail",
  };
  return map[st] || "epex-st";
}

function epexSecondaryBtn(row) {
  const st = row.execStatus;
  if (st === "pending") return { label: "执行", cls: "epex-act epex-act--exe" };
  if (st === "running") return { label: "上报", cls: "epex-act epex-act--report" };
  if (st === "pendingAccept") return { label: "验收", cls: "epex-act epex-act--accept" };
  if (st === "completed") return { label: "验收", cls: "epex-act epex-act--accept" };
  if (st === "failed") return { label: "整改", cls: "epex-act epex-act--fix" };
  return null;
}

function openEpexDetail(row) {
  epexDetailRow.value = row;
  epexDetailModalOpen.value = true;
}

function closeEpexDetail() {
  epexDetailModalOpen.value = false;
}

function openEpexAutoGenModal() {
  epexAutoGenModalOpen.value = true;
}

function closeEpexAutoGenModal() {
  epexAutoGenModalOpen.value = false;
}

function openEpexOmStatsModal() {
  epexOmStatsModalOpen.value = true;
}

function closeEpexOmStatsModal() {
  epexOmStatsModalOpen.value = false;
}

function epexOmStatsGradeLabel(grade) {
  const map = { excellent: "优秀", good: "良好", qualified: "合格" };
  return map[grade] || grade;
}

function epexOmStatsGradeClass(grade) {
  const map = {
    excellent: "epex-om-tag epex-om-tag--excellent",
    good: "epex-om-tag epex-om-tag--good",
    qualified: "epex-om-tag epex-om-tag--qualified",
  };
  return map[grade] || "epex-om-tag";
}

function confirmEpexAutoGen() {
  const ts = Date.now();
  epexPlans.value.unshift(
    {
      id: `MP-${ts}-A`,
      equipment: "新增接入设备",
      content: "自动生成：例行点检与润滑路线复核",
      priority: "medium",
      planTime: "2026-04-05 08:00",
      owner: "运维班组",
      channels: ["wecom", "task"],
      execStatus: "pending",
    },
    {
      id: `MP-${ts}-B`,
      equipment: "仓储叉车F12",
      content: "蓄电池检测、制动与警示灯复核",
      priority: "low",
      planTime: "2026-04-06 10:00",
      owner: "仓储组",
      channels: ["sms", "print"],
      execStatus: "pending",
    }
  );
  epexPage.value = 1;
  closeEpexAutoGenModal();
  showMessage("已自动生成 2 条维护计划并推送至相关渠道");
}

function epexSecondaryClick(row) {
  const r = epexPlans.value.find((x) => x.id === row.id);
  if (!r) return;
  const st = r.execStatus;
  if (st === "pending") {
    r.execStatus = "running";
    showMessage(`${row.id} 已开始执行`);
  } else if (st === "running") {
    r.execStatus = "pendingAccept";
    showMessage(`${row.id} 已上报完工，进入待验收`);
  } else if (st === "pendingAccept") {
    r.execStatus = "completed";
    showMessage(`${row.id} 验收通过，已归档`);
  } else if (st === "completed") {
    showMessage(`${row.id} 验收资料已确认`);
  } else if (st === "failed") {
    r.execStatus = "pending";
    showMessage(`${row.id} 整改工单已下发，状态回退为待执行`);
  }
}

const equipmentPredictiveProbChartPack = computed(() => {
  const W = 640;
  const H = 280;
  const padL = 54;
  const padR = 24;
  const padT = 40;
  const padB = 56;
  const ymin = 0;
  const ymax = 100;
  const { labels, lubrication, cooling, bearing } = equipmentPredictiveProbSeries;
  const n = labels.length;
  const gw = W - padL - padR;
  const gh = H - padT - padB;
  const sx = (i) => padL + (n <= 1 ? 0 : (i / (n - 1)) * gw);
  const sy = (y) => padT + gh - ((y - ymin) / (ymax - ymin)) * gh;
  const linePath = (arr) =>
    arr
      .map((y, i) => {
        const x = sx(i);
        const py = sy(y);
        return `${i === 0 ? "M" : "L"} ${x} ${py}`;
      })
      .join(" ");
  const areaPath = (arr) => {
    const top = linePath(arr);
    return `${top} L ${sx(n - 1)} ${sy(0)} L ${sx(0)} ${sy(0)} Z`;
  };
  const xLabelPos = labels.map((_, i) => sx(i));
  return {
    W,
    H,
    padL,
    padT,
    padB,
    labels,
    xLabelPos,
    lineLub: linePath(lubrication),
    lineCool: linePath(cooling),
    lineBear: linePath(bearing),
    areaLub: areaPath(lubrication),
    areaCool: areaPath(cooling),
    areaBear: areaPath(bearing),
    yTicks: [0, 20, 40, 60, 80, 100],
    tickYs: [0, 20, 40, 60, 80, 100].map((y) => sy(y)),
  };
});

const equipmentPredictivePerfChartPack = computed(() => {
  const W = 640;
  const H = 280;
  const padL = 54;
  const padR = 52;
  const padT = 40;
  const padB = 56;
  const { labels, score, degrade } = equipmentPredictivePerfSeries;
  const n = labels.length;
  const gw = W - padL - padR;
  const gh = H - padT - padB;
  const sx = (i) => padL + (n <= 1 ? 0 : (i / (n - 1)) * gw);
  const syS = (v) => padT + gh - ((v - 70) / (100 - 70)) * gh;
  const syD = (v) => padT + gh - (v / 2.5) * gh;
  const lineScore = score
    .map((y, i) => `${i === 0 ? "M" : "L"} ${sx(i)} ${syS(y)}`)
    .join(" ");
  const thresholdY = syS(80);
  const slot = gw / Math.max(n, 1);
  const barW = Math.min(22, slot * 0.42);
  const bars = degrade.map((d, i) => {
    const x = sx(i) - barW / 2;
    const yTop = syD(d);
    const yBot = padT + gh;
    return { x, y: yTop, w: barW, h: yBot - yTop };
  });
  const scoreDots = score.map((y, i) => ({ cx: sx(i), cy: syS(y) }));
  const rightTicks = [0, 0.5, 1, 1.5, 2, 2.5];
  return {
    W,
    H,
    padL,
    padR,
    padT,
    padB,
    gh,
    labels,
    lineScore,
    thresholdY,
    bars,
    scoreDots,
    scoreTicks: [70, 75, 80, 85, 90, 95, 100],
    scoreTickYs: [70, 75, 80, 85, 90, 95, 100].map((v) => syS(v)),
    rightTicks,
    rightTickYs: rightTicks.map((v) => syD(v)),
    xLabelPos: labels.map((_, i) => sx(i)),
  };
});

function equipmentPredictiveAction(msg) {
  showMessage(msg);
}

const isEquipmentHealthLeafPage = computed(
  () =>
    EQUIPMENT_HEALTH_LEAF_PAGES.includes(currentPage.value) &&
    currentPage.value !== "equipment-awareness-ledger" &&
    currentPage.value !== "equipment-awareness-operation" &&
    currentPage.value !== "equipment-awareness-feature" &&
    currentPage.value !== "equipment-predictive-model" &&
    currentPage.value !== "equipment-predictive-plan-opt" &&
    currentPage.value !== "equipment-predictive-plan-exec"
);

const riskActiveLeafMeta = computed(() =>
  [...riskDynamicLeafMenus, ...riskAlertDimLeafMenus].find((item) => item.page === currentPage.value)
);

const riskActiveGroupLabel = computed(() => {
  const grp = riskChildren.find((g) => g.children?.some((c) => c.page === currentPage.value));
  return grp?.label || "";
});

const riskHistoryMainTab = ref("list");
const riskHistoryEntryModalOpen = ref(false);
const riskEquipmentPredictEnabled = ref(true);
const riskEquipmentPredictRows = [
  {
    id: "EP-1",
    equipmentName: "冲压机-01",
    equipmentCode: "CYJ-2023001",
    faultType: "机械卡滞",
    timeRange: "2026-04-15 ~ 2026-04-20",
    riskPct: 78,
    riskTone: "orange",
    suggestion: "提前润滑保养，检查传动部件",
  },
  {
    id: "EP-2",
    equipmentName: "电焊机-05",
    equipmentCode: "DHJ-2023005",
    faultType: "电气故障",
    timeRange: "2026-04-08 ~ 2026-04-12",
    riskPct: 89,
    riskTone: "red",
    suggestion: "检查线缆绝缘与接地，排查变频器散热风道",
  },
  {
    id: "EP-3",
    equipmentName: "输送线-03",
    equipmentCode: "SSL-2022048",
    faultType: "皮带磨损",
    timeRange: "2026-04-01 ~ 2026-04-06",
    riskPct: 65,
    riskTone: "blue",
    suggestion: "计划停机更换皮带并校正张紧轮",
  },
  {
    id: "EP-4",
    equipmentName: "液压站-A",
    equipmentCode: "YYZ-2021099",
    faultType: "液压泄漏风险",
    timeRange: "2026-04-20 ~ 2026-04-28",
    riskPct: 42,
    riskTone: "green",
    suggestion: "关注油温与滤芯压差，择机更换密封件",
  },
];
const riskHistoryDataType = ref("accident");
const riskHistoryRecords = ref([]);
const riskHistoryImportFileName = ref("");
const riskHistoryImportDragging = ref(false);
const riskAccidentForm = ref({
  accidentTime: "",
  location: "",
  accidentType: "机械伤害",
  riskLevel: "一级（重大风险）",
  lossYuan: "",
  casualty: "无伤亡",
  directCause: "",
  indirectCause: "",
  emergency: "",
});
const riskEquipmentForm = ref({
  faultCode: "",
  faultFrequency: "",
  repairDurationHours: "",
  repairCostYuan: "",
  faultCause: "",
});
const riskViolationForm = ref({
  violationType: "",
  frequency: "",
  rectification: "",
  remark: "",
});
const riskEnvironmentForm = ref({
  temperature: "",
  humidity: "",
  dust: "",
  gas: "",
  remark: "",
});

function buildRiskHistorySeedRecords() {
  return [
    {
      id: "RH-SEED-001",
      category: "accident",
      createdAt: "2026-04-28 14:30:00",
      payload: {
        accidentTime: "2026-04-27 09:15:00",
        location: "一号车间立柱作业区",
        accidentType: "机械伤害",
        riskLevel: "二级（较大风险）",
        lossYuan: "12800",
        casualty: "轻伤",
        directCause: "防护罩未复位即启动设备",
        indirectCause: "交接班未确认安全联锁状态",
        emergency: "停机断电、伤员送医、现场警戒",
      },
    },
    {
      id: "RH-SEED-002",
      category: "equipment",
      createdAt: "2026-04-02 08:10:00",
      payload: {
        faultCode: "FLT-HYD-009",
        faultFrequency: "3次/月",
        repairDurationHours: "6.5",
        repairCostYuan: "4200",
        faultCause: "液压站滤芯堵塞导致压力波动",
      },
    },
    {
      id: "RH-SEED-003",
      category: "accident",
      createdAt: "2026-03-12 09:00:00",
      payload: {
        accidentTime: "2026-03-11 14:20:00",
        location: "冲压区A线送料口",
        accidentType: "机械伤害",
        riskLevel: "三级（一般风险）",
        lossYuan: "5600",
        casualty: "无伤亡",
        directCause: "模具更换后行程开关未复位",
        indirectCause: "双人作业信号确认不完整",
        emergency: "急停、挂牌上锁、复查联锁",
      },
    },
    {
      id: "RH-SEED-004",
      category: "accident",
      createdAt: "2026-03-08 16:40:00",
      payload: {
        accidentTime: "2026-03-08 10:05:00",
        location: "焊接区回转工位",
        accidentType: "机械伤害",
        riskLevel: "二级（较大风险）",
        lossYuan: "8900",
        casualty: "轻伤",
        directCause: "工件夹具松动导致旋转干涉",
        indirectCause: "点检周期过长，螺栓扭矩衰减未发现",
        emergency: "停机检修夹具、区域隔离、复查同类工位",
      },
    },
    {
      id: "RH-SEED-005",
      category: "accident",
      createdAt: "2026-03-19 11:15:00",
      payload: {
        accidentTime: "2026-03-18 08:50:00",
        location: "冲压区B线收料端",
        accidentType: "机械伤害",
        riskLevel: "三级（一般风险）",
        lossYuan: "2100",
        casualty: "无伤亡",
        directCause: "光电护手短时遮挡误判频繁复位",
        indirectCause: "现场光照角度变更未重新标定",
        emergency: "降低节拍、重新标定光电、增设遮光罩",
      },
    },
    {
      id: "RH-SEED-006",
      category: "accident",
      createdAt: "2026-04-21 13:20:00",
      payload: {
        accidentTime: "2026-04-20 15:30:00",
        location: "配电间旁临时堆放区",
        accidentType: "触电",
        riskLevel: "一级（重大风险）",
        lossYuan: "15000",
        casualty: "轻伤",
        directCause: "潮湿地面导电与破损电缆接触",
        indirectCause: "临时用电审批缺漏，巡检未覆盖",
        emergency: "断电挂牌、伤员救治、电缆更换与防潮处理",
      },
    },
    {
      id: "RH-SEED-007",
      category: "accident",
      createdAt: "2026-04-14 09:45:00",
      payload: {
        accidentTime: "2026-04-13 11:00:00",
        location: "二号车间登高作业平台",
        accidentType: "高处坠落",
        riskLevel: "二级（较大风险）",
        lossYuan: "7200",
        casualty: "轻伤",
        directCause: "安全带挂钩挂点强度不足脱落",
        indirectCause: "外包登高作业监管不到位",
        emergency: "停工整顿挂点、送医、全面复查登高装备",
      },
    },
    {
      id: "RH-SEED-008",
      category: "accident",
      createdAt: "2026-04-09 07:30:00",
      payload: {
        accidentTime: "2026-04-08 13:40:00",
        location: "冲压区A线",
        accidentType: "机械伤害",
        riskLevel: "二级（较大风险）",
        lossYuan: "18500",
        casualty: "轻伤",
        directCause: "高温下手套油污打滑误触启动踏板",
        indirectCause: "转季人机功效评估缺失",
        emergency: "停机整改踏板防护、清凉休息与再培训",
      },
    },
    {
      id: "RH-SEED-009",
      category: "accident",
      createdAt: "2026-04-26 18:10:00",
      payload: {
        accidentTime: "2026-04-25 16:20:00",
        location: "焊接区装配岛",
        accidentType: "机械伤害",
        riskLevel: "三级（一般风险）",
        lossYuan: "4300",
        casualty: "无伤亡",
        directCause: "焊接烟尘遮挡视线误伸手入干涉区",
        indirectCause: "除尘风量夏季衰减未及时清洗滤芯",
        emergency: "停机清洗除尘、加装局部照明与警示条",
      },
    },
    {
      id: "RH-SEED-010",
      category: "accident",
      createdAt: "2026-04-03 10:00:00",
      payload: {
        accidentTime: "2026-04-02 09:10:00",
        location: "冲压区模具库门口",
        accidentType: "机械伤害",
        riskLevel: "三级（一般风险）",
        lossYuan: "3800",
        casualty: "无伤亡",
        directCause: "叉车与行人通道交叉视野盲区碰撞",
        indirectCause: "旺季物料吞吐加大未分流人车",
        emergency: "设置地面标线与人车分时、加装转角镜",
      },
    },
    {
      id: "RH-SEED-011",
      category: "accident",
      createdAt: "2026-04-17 14:25:00",
      payload: {
        accidentTime: "2026-04-16 11:55:00",
        location: "焊接区",
        accidentType: "火灾",
        riskLevel: "一级（重大风险）",
        lossYuan: "46000",
        casualty: "无伤亡",
        directCause: "焊接飞溅引燃周边可燃包装",
        indirectCause: "动火监护半径内可燃物清理不彻底",
        emergency: "扑灭初起火灾、疏散、停产清查易燃物",
      },
    },
    {
      id: "RH-SEED-012",
      category: "accident",
      createdAt: "2026-04-06 08:50:00",
      payload: {
        accidentTime: "2026-04-05 17:10:00",
        location: "仓库装卸区坡道",
        accidentType: "高处坠落",
        riskLevel: "三级（一般风险）",
        lossYuan: "2900",
        casualty: "无伤亡",
        directCause: "雨天坡道湿滑踩空",
        indirectCause: "防滑条磨损未及时更换",
        emergency: "伤员包扎、坡道防滑整改与限速标识",
      },
    },
    {
      id: "RH-SEED-013",
      category: "accident",
      createdAt: "2026-04-22 15:00:00",
      payload: {
        accidentTime: "2026-04-21 10:30:00",
        location: "一号车间通道交叉口",
        accidentType: "机械伤害",
        riskLevel: "四级（低风险）",
        lossYuan: "800",
        casualty: "无伤亡",
        directCause: "手推车与AGV路径干涉剐蹭",
        indirectCause: "AGV路径变更会议纪要不闭环",
        emergency: "调整路径隔离墩、更新现场张贴图",
      },
    },
    {
      id: "RH-SEED-014",
      category: "accident",
      createdAt: "2026-04-11 12:00:00",
      payload: {
        accidentTime: "2026-04-10 14:00:00",
        location: "液压站旁巡检通道",
        accidentType: "中毒窒息",
        riskLevel: "二级（较大风险）",
        lossYuan: "22000",
        casualty: "重伤",
        directCause: "泄漏油气蒸气在低位洼积聚",
        indirectCause: "通风检测频次不足",
        emergency: "通风排毒、送医、停产检修密封件",
      },
    },
    {
      id: "RH-SEED-015",
      category: "accident",
      createdAt: "2026-04-05 09:20:00",
      payload: {
        accidentTime: "2026-04-04 16:45:00",
        location: "冲压区夜班线",
        accidentType: "机械伤害",
        riskLevel: "三级（一般风险）",
        lossYuan: "5100",
        casualty: "无伤亡",
        directCause: "旺季赶产交接不清重复送料卡滞",
        indirectCause: "夜班班长临时请假替补不熟流程",
        emergency: "停机拆模检查、双人复述交接清单",
      },
    },
    {
      id: "RH-SEED-016",
      category: "accident",
      createdAt: "2026-04-20 13:50:00",
      payload: {
        accidentTime: "2026-04-19 08:30:00",
        location: "焊接区返修台",
        accidentType: "触电",
        riskLevel: "三级（一般风险）",
        lossYuan: "6200",
        casualty: "轻伤",
        directCause: "焊机接地松动导致外壳带电",
        indirectCause: "维保窗口紧张接地检测滞后",
        emergency: "断电检修接地、更换电缆接头",
      },
    },
    {
      id: "RH-SEED-017",
      category: "equipment",
      createdAt: "2026-03-18 08:00:00",
      payload: {
        faultCode: "FLT-MECH-112",
        faultFrequency: "5次/月",
        repairDurationHours: "3.2",
        repairCostYuan: "2800",
        faultCause: "传动链条拉长导致机械卡滞",
      },
    },
    {
      id: "RH-SEED-018",
      category: "equipment",
      createdAt: "2026-03-03 10:30:00",
      payload: {
        faultCode: "FLT-EL-208",
        faultFrequency: "2次/月",
        repairDurationHours: "4.8",
        repairCostYuan: "6100",
        faultCause: "变频器散热风机故障引发电机过热短路风险",
      },
    },
    {
      id: "RH-SEED-019",
      category: "equipment",
      createdAt: "2026-04-11 14:15:00",
      payload: {
        faultCode: "FLT-HYD-015",
        faultFrequency: "4次/月",
        repairDurationHours: "5.5",
        repairCostYuan: "5300",
        faultCause: "液压阀芯卡滞压力上不去",
      },
    },
    {
      id: "RH-SEED-020",
      category: "equipment",
      createdAt: "2026-04-22 09:20:00",
      payload: {
        faultCode: "FLT-LUB-031",
        faultFrequency: "6次/月",
        repairDurationHours: "2.1",
        repairCostYuan: "1500",
        faultCause: "润滑油脂供给不足轴承磨损异响",
      },
    },
    {
      id: "RH-SEED-021",
      category: "equipment",
      createdAt: "2026-04-09 07:45:00",
      payload: {
        faultCode: "FLT-EL-305",
        faultFrequency: "3次/月",
        repairDurationHours: "6.0",
        repairCostYuan: "7800",
        faultCause: "电缆接头绝缘老化间歇放电",
      },
    },
    {
      id: "RH-SEED-022",
      category: "equipment",
      createdAt: "2026-04-14 16:00:00",
      payload: {
        faultCode: "FLT-MECH-088",
        faultFrequency: "2次/季",
        repairDurationHours: "8.0",
        repairCostYuan: "9200",
        faultCause: "工装夹具螺栓疲劳断裂咬死主轴",
      },
    },
    {
      id: "RH-SEED-023",
      category: "equipment",
      createdAt: "2026-04-01 11:30:00",
      payload: {
        faultCode: "FLT-HYD-022",
        faultFrequency: "1次/周",
        repairDurationHours: "3.6",
        repairCostYuan: "4100",
        faultCause: "油泵叶片磨损压力泄漏",
      },
    },
    {
      id: "RH-SEED-024",
      category: "equipment",
      createdAt: "2026-04-05 13:40:00",
      payload: {
        faultCode: "FLT-OTH-901",
        faultFrequency: "偶发",
        repairDurationHours: "1.5",
        repairCostYuan: "900",
        faultCause: "上位机通讯抖动造成误停机（待复核）",
      },
    },
    {
      id: "RH-SEED-025",
      category: "equipment",
      createdAt: "2026-04-12 08:25:00",
      payload: {
        faultCode: "FLT-LUB-044",
        faultFrequency: "4次/月",
        repairDurationHours: "2.4",
        repairCostYuan: "1900",
        faultCause: "冬季低温润滑脂粘度升高润滑不良",
      },
    },
    {
      id: "RH-SEED-026",
      category: "equipment",
      createdAt: "2026-04-10 09:00:00",
      payload: {
        faultCode: "FLT-MECH-201",
        faultFrequency: "3次/月",
        repairDurationHours: "5.2",
        repairCostYuan: "6700",
        faultCause: "输送辊筒轴承卡滞导致堵料",
      },
    },
    {
      id: "RH-SEED-027",
      category: "violation",
      createdAt: "2026-03-14 10:00:00",
      payload: {
        violationType: "未戴安全帽进入冲压区",
        frequency: "本月第 3 次",
        rectification: "整改中",
        remark: "已约谈班组并加装入口闸机提示",
      },
    },
    {
      id: "RH-SEED-028",
      category: "violation",
      createdAt: "2026-04-08 15:30:00",
      payload: {
        violationType: "焊接作业未使用防护屏",
        frequency: "本周第 2 次",
        rectification: "已闭环",
        remark: "加装移动防护屏培训到位",
      },
    },
    {
      id: "RH-SEED-029",
      category: "violation",
      createdAt: "2026-04-30 09:15:00",
      payload: {
        violationType: "擅自跨越辊道隔离栏",
        frequency: "春季专项治理",
        rectification: "待整改",
        remark: "与旺季临时用工培训挂钩",
      },
    },
    {
      id: "RH-SEED-030",
      category: "violation",
      createdAt: "2026-04-20 11:00:00",
      payload: {
        violationType: "登高未挂双钩安全带",
        frequency: "抽查发现 1 次",
        rectification: "整改中",
        remark: "外包队伍专项考核",
      },
    },
    {
      id: "RH-SEED-031",
      category: "environment",
      createdAt: "2026-03-22 08:00:00",
      payload: {
        temperature: "6",
        humidity: "62",
        dust: "3.1",
        gas: "正常",
        remark: "早春温差粉尘略升",
      },
    },
    {
      id: "RH-SEED-032",
      category: "environment",
      createdAt: "2026-04-15 14:00:00",
      payload: {
        temperature: "34",
        humidity: "71",
        dust: "5.8",
        gas: "正常",
        remark: "回暖时段焊接烟尘偏高",
      },
    },
    {
      id: "RH-SEED-033",
      category: "environment",
      createdAt: "2026-04-05 12:30:00",
      payload: {
        temperature: "36",
        humidity: "68",
        dust: "6.2",
        gas: "正常",
        remark: "峰值时段加强除尘风机档位",
      },
    },
    {
      id: "RH-SEED-034",
      category: "environment",
      createdAt: "2026-04-01 09:00:00",
      payload: {
        temperature: "5",
        humidity: "58",
        dust: "4.0",
        gas: "正常",
        remark: "月初清扫粉尘回落",
      },
    },
  ];
}

function loadRiskHistoryRecords() {
  let list = [];
  try {
    const raw = localStorage.getItem(RISK_HISTORY_RECORDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
    }
  } catch {
    /* ignore */
  }

  if (list.length === 0) {
    list = buildRiskHistorySeedRecords();
  }

  let rev = 0;
  try {
    const r = localStorage.getItem(RISK_HISTORY_SEED_REV_KEY);
    if (r) rev = parseInt(r, 10) || 0;
  } catch {
    /* ignore */
  }

  if (rev < RISK_HISTORY_SEED_REV) {
    const seed = buildRiskHistorySeedRecords();
    const seedIdSet = new Set(seed.map((row) => row.id));
    list = list.filter((row) => !seedIdSet.has(row.id));
    const ids = new Set(list.map((row) => row.id));
    for (const row of seed) {
      if (!ids.has(row.id)) {
        list.push(row);
        ids.add(row.id);
      }
    }
    try {
      localStorage.setItem(RISK_HISTORY_SEED_REV_KEY, String(RISK_HISTORY_SEED_REV));
    } catch {
      /* ignore */
    }
  }

  riskHistoryRecords.value = list;
  persistRiskHistoryRecords();
}

function persistRiskHistoryRecords() {
  try {
    localStorage.setItem(RISK_HISTORY_RECORDS_KEY, JSON.stringify(riskHistoryRecords.value.slice(0, 500)));
  } catch {
    /* ignore */
  }
}

function riskHistoryCategoryLabel(cat) {
  const map = {
    accident: "安全事故数据",
    equipment: "设备故障记录",
    violation: "人员违规记录",
    environment: "环境监测数据",
  };
  return map[cat] || cat;
}

function riskHistoryRowSummary(row) {
  const p = row.payload || {};
  if (row.category === "accident")
    return `${p.location || "—"} · ${p.accidentType || ""} · 损失 ${p.lossYuan || "—"} 元`;
  if (row.category === "equipment")
    return `${p.faultCode || "—"} · 频次 ${p.faultFrequency || "—"} · 维修 ${p.repairCostYuan || "—"} 元`;
  if (row.category === "violation") return `${p.violationType || "—"} · 整改 ${p.rectification || "—"}`;
  if (row.category === "environment") return `温度 ${p.temperature || "—"} · 粉尘 ${p.dust || "—"}`;
  return "—";
}

function riskHistoryRecordSearchBlob(row) {
  const p = row.payload || {};
  const vals = Object.values(p)
    .map((v) => String(v ?? ""))
    .join(" ");
  return `${riskHistoryCategoryLabel(row.category)} ${riskHistoryRowSummary(row)} ${row.id} ${vals}`.toLowerCase();
}

function riskHistoryRecordDayKey(row) {
  const s = String(row.createdAt || "");
  return s.length >= 10 ? s.slice(0, 10) : "";
}

const riskHistoryListFilterCategory = ref("");
const riskHistoryListKeyword = ref("");
const riskHistoryListDateFrom = ref("");
const riskHistoryListDateTo = ref("");
const riskHistoryListPage = ref(1);
const riskHistoryListPageSize = ref(10);

const riskHistoryFilteredRecords = computed(() => {
  const kw = riskHistoryListKeyword.value.trim().toLowerCase();
  const cat = riskHistoryListFilterCategory.value;
  const from = riskHistoryListDateFrom.value;
  const to = riskHistoryListDateTo.value;
  return riskHistoryRecords.value.filter((row) => {
    if (cat && row.category !== cat) return false;
    if (kw && !riskHistoryRecordSearchBlob(row).includes(kw)) return false;
    const day = riskHistoryRecordDayKey(row);
    if (from && day && day < from) return false;
    if (to && day && day > to) return false;
    return true;
  });
});

const riskHistoryListTotalPages = computed(() => {
  const n = riskHistoryFilteredRecords.value.length;
  const sz = riskHistoryListPageSize.value || 10;
  return Math.max(1, Math.ceil(n / sz) || 1);
});

const riskHistoryPaginatedRecords = computed(() => {
  const sz = riskHistoryListPageSize.value || 10;
  const totalP = riskHistoryListTotalPages.value;
  const page = Math.min(Math.max(1, riskHistoryListPage.value), totalP);
  const start = (page - 1) * sz;
  return riskHistoryFilteredRecords.value.slice(start, start + sz);
});

watch(
  () => [
    riskHistoryListFilterCategory.value,
    riskHistoryListKeyword.value,
    riskHistoryListDateFrom.value,
    riskHistoryListDateTo.value,
  ],
  () => {
    riskHistoryListPage.value = 1;
  }
);

watch(riskHistoryListPageSize, () => {
  riskHistoryListPage.value = 1;
});

watch(
  () => [riskHistoryFilteredRecords.value.length, riskHistoryListTotalPages.value],
  () => {
    if (riskHistoryListPage.value > riskHistoryListTotalPages.value) {
      riskHistoryListPage.value = riskHistoryListTotalPages.value;
    }
  }
);

function resetRiskHistoryListFilters() {
  riskHistoryListFilterCategory.value = "";
  riskHistoryListKeyword.value = "";
  riskHistoryListDateFrom.value = "";
  riskHistoryListDateTo.value = "";
  riskHistoryListPage.value = 1;
}

function submitRiskHistoryManual() {
  const cat = riskHistoryDataType.value;
  let payload = {};
  if (cat === "accident") payload = { ...riskAccidentForm.value };
  else if (cat === "equipment") payload = { ...riskEquipmentForm.value };
  else if (cat === "violation") payload = { ...riskViolationForm.value };
  else payload = { ...riskEnvironmentForm.value };

  riskHistoryRecords.value.unshift({
    id: `RH-${Date.now()}`,
    category: cat,
    createdAt: formatPlaybackLogNow(),
    payload,
  });
  persistRiskHistoryRecords();
  showMessage("数据已提交并写入历史库");
  riskHistoryMainTab.value = "list";
  riskHistoryEntryModalOpen.value = false;
}

function openRiskHistoryEntryModal() {
  riskHistoryEntryModalOpen.value = true;
}

function closeRiskHistoryEntryModal() {
  riskHistoryEntryModalOpen.value = false;
}

function loadRiskEquipmentPredictPref() {
  try {
    const v = localStorage.getItem(RISK_EQUIPMENT_PREDICT_KEY);
    if (v === "0") riskEquipmentPredictEnabled.value = false;
    else if (v === "1") riskEquipmentPredictEnabled.value = true;
  } catch {
    /* ignore */
  }
}

function pushRiskEquipmentPredictReminder(row) {
  showMessage(`已向设备管理人员推送「${row.equipmentName}」维护提醒（提前约 7 天）`);
}

watch(riskEquipmentPredictEnabled, (on) => {
  try {
    localStorage.setItem(RISK_EQUIPMENT_PREDICT_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
});

function addRiskHistoryDraftRow() {
  if (riskHistoryDataType.value === "accident") {
    riskAccidentForm.value = {
      accidentTime: "",
      location: "",
      accidentType: "机械伤害",
      riskLevel: "一级（重大风险）",
      lossYuan: "",
      casualty: "无伤亡",
      directCause: "",
      indirectCause: "",
      emergency: "",
    };
  } else if (riskHistoryDataType.value === "equipment") {
    riskEquipmentForm.value = {
      faultCode: "",
      faultFrequency: "",
      repairDurationHours: "",
      repairCostYuan: "",
      faultCause: "",
    };
  } else if (riskHistoryDataType.value === "violation") {
    riskViolationForm.value = { violationType: "", frequency: "", rectification: "", remark: "" };
  } else {
    riskEnvironmentForm.value = { temperature: "", humidity: "", dust: "", gas: "", remark: "" };
  }
  showMessage("表单已重置，可继续录入下一条（当前记录请先点「提交数据」保存）");
}

function deleteRiskHistoryRecord(id) {
  if (!window.confirm("确认删除该条历史记录？")) return;
  riskHistoryRecords.value = riskHistoryRecords.value.filter((r) => r.id !== id);
  persistRiskHistoryRecords();
  showMessage("已删除");
}

function downloadRiskHistoryTemplate() {
  const cat = riskHistoryDataType.value;
  let header = [];
  if (cat === "accident") {
    header = [
      "事故发生时间",
      "事故发生地点",
      "事故类型",
      "风险等级",
      "直接经济损失(元)",
      "人员伤亡情况",
      "事故直接原因",
      "事故间接原因",
      "应急处置措施",
    ];
  } else if (cat === "equipment") {
    header = ["故障代码", "故障频次", "维修时长(小时)", "维修成本(元)", "故障原因"];
  } else if (cat === "violation") {
    header = ["违规类型", "发生频次", "整改状态", "备注"];
  } else {
    header = ["温度", "湿度", "粉尘", "气体浓度", "备注"];
  }
  const csv = "\ufeff" + header.join(",") + "\n";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `history-template-${cat}-${formatPlaybackLogNow().replace(/[: ]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showMessage("模板已下载（CSV，可用 Excel 打开编辑）");
}

function onRiskHistoryFilePick(e) {
  riskHistoryImportFileName.value = e.target?.files?.[0]?.name || "";
}

function startRiskHistoryImport() {
  const demoRows = [
    {
      id: `RH-IMP-${Date.now()}-1`,
      category: riskHistoryDataType.value,
      createdAt: formatPlaybackLogNow(),
      payload:
        riskHistoryDataType.value === "accident"
          ? {
              accidentTime: "",
              location: "批量导入-冲压线",
              accidentType: "机械伤害",
              riskLevel: "三级（一般风险）",
              lossYuan: "3200",
              casualty: "无伤亡",
              directCause: "批量导入",
              indirectCause: "培训不足",
              emergency: "现场停机排查",
            }
          : riskHistoryDataType.value === "equipment"
            ? {
                faultCode: "IMP-001-01",
                faultFrequency: "1次/季",
                repairDurationHours: "2",
                repairCostYuan: "1800",
                faultCause: "导入：传感器漂移",
              }
            : {},
    },
  ];
  if (riskHistoryDataType.value === "violation") {
    demoRows[0].payload = {
      violationType: "未戴安全帽",
      frequency: "2",
      rectification: "已闭环",
      remark: "批量导入",
    };
  }
  if (riskHistoryDataType.value === "environment") {
    demoRows[0].payload = {
      temperature: "26",
      humidity: "55",
      dust: "4.2",
      gas: "正常",
      remark: "批量导入",
    };
  }
  riskHistoryRecords.value = [...demoRows, ...riskHistoryRecords.value];
  persistRiskHistoryRecords();
  showMessage("已模拟 Excel 解析并导入 1 条记录（可切换类型后再次导入）");
  riskHistoryImportFileName.value = "";
  riskHistoryMainTab.value = "list";
  riskHistoryEntryModalOpen.value = false;
}

const riskHistoryMiningStamp = ref(0);

function parseFlexibleDateStr(s) {
  if (!s || typeof s !== "string") return null;
  const t = s.trim();
  if (!t) return null;
  const normalized = t.includes("T") ? t : t.replace(" ", "T");
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function classifyEquipmentFaultPayload(payload) {
  const text = `${payload?.faultCause ?? ""} ${payload?.faultCode ?? ""}`;
  if (/液压|压力|滤芯|油泵|阀|泄漏/i.test(text))
    return { key: "hydraulic", label: "液压系统", color: "#ea580c" };
  if (/电|绝缘|短路|变频|电机|接线/i.test(text))
    return { key: "electrical", label: "电气故障", color: "#dc2626" };
  if (/卡滞|卡顿|咬死|堵塞|传动/i.test(text))
    return { key: "mechanical", label: "机械卡滞", color: "#2563eb" };
  if (/润滑|缺油|油脂|磨损/i.test(text))
    return { key: "lubrication", label: "润滑不良", color: "#16a34a" };
  return { key: "other", label: "其他故障", color: "#94a3b8" };
}

const RISK_FAULT_ORDER = ["mechanical", "electrical", "hydraulic", "lubrication", "other"];

function arcDonutSlice(cx, cy, r0, r1, a0, a1) {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const x0o = cx + r1 * Math.cos(a0);
  const y0o = cy + r1 * Math.sin(a0);
  const x1o = cx + r1 * Math.cos(a1);
  const y1o = cy + r1 * Math.sin(a1);
  const x0i = cx + r0 * Math.cos(a1);
  const y0i = cy + r0 * Math.sin(a1);
  const x1i = cx + r0 * Math.cos(a0);
  const y1i = cy + r0 * Math.sin(a0);
  return `M ${x0o} ${y0o} A ${r1} ${r1} 0 ${large} 1 ${x1o} ${y1o} L ${x0i} ${y0i} A ${r0} ${r0} 0 ${large} 0 ${x1i} ${y1i} Z`;
}

function computeRiskHistoryMiningAnalysis(records) {
  function averageRepairHours(rows) {
    let s = 0;
    let n = 0;
    for (const r of rows) {
      const raw = String(r.payload?.repairDurationHours ?? "").replace(/[^\d.+-]/g, "");
      const h = parseFloat(raw);
      if (!Number.isNaN(h)) {
        s += h;
        n++;
      }
    }
    return n ? s / n : 0;
  }

  const accidents = records.filter((r) => r.category === "accident");
  const equipment = records.filter((r) => r.category === "equipment");
  const analysisYear = new Date().getFullYear();

  const monthCounts = Array.from({ length: 12 }, () => 0);
  for (const r of accidents) {
    const d = parseFlexibleDateStr(r.payload?.accidentTime) || parseFlexibleDateStr(r.createdAt);
    if (d && d.getFullYear() === analysisYear) monthCounts[d.getMonth()]++;
  }

  const rankedMonths = monthCounts
    .map((c, i) => ({ c, i }))
    .filter((x) => x.c > 0)
    .sort((a, b) => b.c - a.c);
  const topThreeIdx = rankedMonths.slice(0, 3).map((x) => x.i);
  const highMonthsText =
    topThreeIdx.length > 0 ? topThreeIdx.map((m) => `${m + 1}月`).join("、") : "—";

  let envMonthHint = "环境与季节性因素综合影响";
  if (topThreeIdx.some((m) => m === 2 || m === 3)) envMonthHint = "春季（3–4 月）生产与环境因素叠加";
  else if (topThreeIdx.some((m) => m === 6 || m === 7)) envMonthHint = "高温/暑期作业环境影响";
  else if (topThreeIdx.some((m) => m === 11 || m === 0)) envMonthHint = "低温与年末赶产等因素叠加";
  if (topThreeIdx.some((m) => m === 5 || m === 6 || m === 7) && topThreeIdx.some((m) => m === 11))
    envMonthHint = "高温/低温季节两端波动";

  const locMap = new Map();
  for (const r of accidents) {
    const loc = String(r.payload?.location ?? "").trim() || "未填地点";
    locMap.set(loc, (locMap.get(loc) || 0) + 1);
  }
  const locSorted = [...locMap.entries()].sort((a, b) => b[1] - a[1]);
  const topLocRows = locSorted.slice(0, 2);
  const totalAcc = accidents.length;
  const topLocSum = topLocRows.reduce((s, [, n]) => s + n, 0);
  const topLocPct = totalAcc ? Math.min(100, Math.round((topLocSum / totalAcc) * 100)) : 0;
  const topLocText = topLocRows.map(([name]) => name).join("、") || "—";

  const bucket = {};
  for (const r of equipment) {
    const m = classifyEquipmentFaultPayload(r.payload || {});
    if (!bucket[m.key]) bucket[m.key] = { ...m, count: 0 };
    bucket[m.key].count++;
  }
  const faultSlices = RISK_FAULT_ORDER.map((k) => bucket[k]).filter(Boolean).filter((s) => s.count > 0);
  const sortedFaultTypes = Object.values(bucket).sort((a, b) => b.count - a.count);
  const mainFaultText =
    sortedFaultTypes.length > 0 ? sortedFaultTypes.slice(0, 2).map((s) => s.label).join("、") : "—";
  const mainFaultPct =
    equipment.length && sortedFaultTypes.length > 0
      ? Math.min(
          100,
          Math.round(
            ((sortedFaultTypes[0]?.count || 0) + (sortedFaultTypes[1]?.count || 0)) / equipment.length * 100
          )
        )
      : 0;

  let sumH = 0;
  let nH = 0;
  for (const r of equipment) {
    const raw = String(r.payload?.repairDurationHours ?? "").replace(/[^\d.+-]/g, "");
    const h = parseFloat(raw);
    if (!Number.isNaN(h)) {
      sumH += h;
      nH++;
    }
  }
  const avgRepair = nH ? Math.round((sumH / nH) * 10) / 10 : null;
  const avgRepairText = avgRepair != null ? `${avgRepair}小时` : "—";

  const eqDated = equipment
    .map((r) => ({ r, d: parseFlexibleDateStr(r.createdAt) }))
    .filter((x) => x.d)
    .sort((a, b) => a.d - b.d);
  let repairTrendText = "样本量增加后可输出分段对比";
  if (eqDated.length >= 4) {
    const mid = Math.floor(eqDated.length / 2);
    const avgFirst = averageRepairHours(eqDated.slice(0, mid).map((x) => x.r));
    const avgSecond = averageRepairHours(eqDated.slice(mid).map((x) => x.r));
    if (avgFirst > 0) {
      const pct = Math.round(((avgFirst - avgSecond) / avgFirst) * 100);
      if (pct > 0) repairTrendText = `较前半样本降低${pct}%`;
      else if (pct < 0) repairTrendText = `较前半样本上升${Math.abs(pct)}%`;
      else repairTrendText = "前后半样本持平";
    }
  }

  const maxAcc = Math.max(1, ...monthCounts);
  const W = 520;
  const H = 208;
  const pl = 42;
  const pr = 14;
  const pt = 16;
  const pb = 34;
  const cw = W - pl - pr;
  const ch = H - pt - pb;
  const pts = monthCounts.map((c, i) => {
    const x = pl + (i / 11) * cw;
    const y = pt + ch - (c / maxAcc) * ch;
    return { x, y, c };
  });
  let linePathD = "";
  pts.forEach((p, i) => {
    linePathD += `${i === 0 ? "M" : "L"} ${p.x} ${p.y} `;
  });
  linePathD = linePathD.trim();
  const areaPathD =
    pts.length > 0
      ? `${linePathD} L ${pts[11].x} ${pt + ch} L ${pts[0].x} ${pt + ch} Z`
      : "";

  let angle = -Math.PI / 2;
  const cx = 100;
  const cy = 100;
  const r0 = 46;
  const r1 = 76;
  const donutTotal = faultSlices.reduce((s, sl) => s + sl.count, 0) || 1;
  const donutPaths = faultSlices.map((sl) => {
    const sweep = (sl.count / donutTotal) * 2 * Math.PI;
    const a0 = angle;
    const a1 = angle + sweep;
    angle = a1;
    return {
      d: arcDonutSlice(cx, cy, r0, r1, a0, a1),
      color: sl.color,
      label: sl.label,
      count: sl.count,
      pct: Math.round((sl.count / donutTotal) * 100),
    };
  });

  return {
    analysisYear,
    monthCounts,
    highMonthsText,
    envMonthHint,
    topLocText,
    topLocPct,
    mainFaultText,
    mainFaultPct,
    avgRepairText,
    repairTrendText,
    faultSlices,
    donutPaths,
    lineChart: {
      W,
      H,
      pts,
      linePathD,
      areaPathD,
      maxAcc,
    },
    sampleAccidents: accidents.length,
    sampleEquipment: equipment.length,
  };
}

function escapeHtmlLite(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const riskHistoryMiningAnalysis = computed(() => {
  void riskHistoryMiningStamp.value;
  return computeRiskHistoryMiningAnalysis(riskHistoryRecords.value);
});

function runRiskHistoryMiningReanalyze() {
  riskHistoryMiningStamp.value++;
  showMessage("已基于当前历史库重新运行关联规则、聚类与文本挖掘流水线");
}

function openRiskHistoryMiningPrintWindow(title, bodyHtml) {
  const w = window.open("", "_blank");
  if (!w) {
    showMessage("请允许弹出窗口以完成 PDF 导出（使用打印对话框另存为 PDF）");
    return;
  }
  w.document.write(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>${escapeHtmlLite(
    title
  )}</title>
<style>
  body { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; padding: 28px; color: #0f172a; font-size: 13px; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  .meta { color: #64748b; font-size: 12px; margin-bottom: 20px; }
  table { border-collapse: collapse; width: 100%; margin-top: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; font-weight: 600; }
  .section { margin-top: 22px; }
  h2 { font-size: 15px; margin: 0 0 10px; }
</style></head><body>
<h1>${escapeHtmlLite(title)}</h1>
<div class="meta">生成时间：${escapeHtmlLite(formatPlaybackLogNow())} · 数据来源：本地历史库</div>
${bodyHtml}
</body></html>`);
  w.document.close();
  w.onload = () => {
    w.focus();
    w.print();
  };
}

function exportRiskHistoryMiningFaultTrendPdf() {
  const a = riskHistoryMiningAnalysis.value;
  const rows = a.monthCounts
    .map((c, i) => `<tr><td>${i + 1}月</td><td>${c}</td></tr>`)
    .join("");
  const faultRows = a.faultSlices
    .map((s) => `<tr><td>${escapeHtmlLite(s.label)}</td><td>${s.count}</td></tr>`)
    .join("");
  openRiskHistoryMiningPrintWindow(
    "故障与事故趋势分析报告",
    `<div class="section"><h2>一、${a.analysisYear} 年各月事故次数</h2><table><thead><tr><th>月份</th><th>事故次数</th></tr></thead><tbody>${rows}</tbody></table></div>
<div class="section"><h2>二、设备故障类型分布（关键词归类）</h2><table><thead><tr><th>类型</th><th>记录数</th></tr></thead><tbody>${faultRows}</tbody></table></div>
<div class="section"><h2>三、摘要指标</h2><p>事故高发月份：${escapeHtmlLite(a.highMonthsText)}；高频点位：${escapeHtmlLite(
      a.topLocText
    )}（约占 ${a.topLocPct}%）；平均维修时长：${escapeHtmlLite(a.avgRepairText)}。</p></div>`
  );
}

function exportRiskHistoryMiningHazardExcel() {
  const rows = riskHistoryRecords.value.filter((r) => r.category === "accident");
  const header = [
    "事故发生时间",
    "地点",
    "事故类型",
    "风险等级",
    "经济损失(元)",
    "伤亡",
    "直接原因",
    "间接原因",
    "应急处置",
    "录入时间",
  ];
  const lines = [
    header.join(","),
    ...rows.map((r) => {
      const p = r.payload || {};
      const cells = [
        p.accidentTime,
        p.location,
        p.accidentType,
        p.riskLevel,
        p.lossYuan,
        p.casualty,
        p.directCause,
        p.indirectCause,
        p.emergency,
        r.createdAt,
      ].map((cell) => {
        const t = String(cell ?? "").replace(/"/g, '""');
        return `"${t}"`;
      });
      return cells.join(",");
    }),
  ];
  const csv = "\ufeff" + lines.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `安全隐患分析报表-${formatPlaybackLogNow().replace(/[: ]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showMessage("已导出 Excel 可直接打开的 CSV 报表");
}

function exportRiskHistoryMiningRiskWord() {
  const an = riskHistoryMiningAnalysis.value;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"><title>风险评估总报告</title></head><body>
<h2>企业安全生产风险评估总报告</h2>
<p>统计年度：${an.analysisYear}</p>
<p>事故样本：${an.sampleAccidents} 条；设备故障样本：${an.sampleEquipment} 条。</p>
<p>高发月份：${escapeHtmlLite(an.highMonthsText)}；重点巡查点位：${escapeHtmlLite(an.topLocText)}。</p>
<p>主要故障类型：${escapeHtmlLite(an.mainFaultText)}（约占记录 ${an.mainFaultPct}%）。</p>
</body></html>`;
  const blob = new Blob(["\ufeff" + html], { type: "application/msword;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `风险评估总报告-${formatPlaybackLogNow().replace(/[: ]/g, "-")}.doc`;
  a.click();
  URL.revokeObjectURL(a.href);
  showMessage("已下载 Word 兼容文档（.doc）");
}

function exportRiskHistoryMiningRiskPdf() {
  const an = riskHistoryMiningAnalysis.value;
  openRiskHistoryMiningPrintWindow(
    "风险评估总报告",
    `<div class="section"><h2>关键指标</h2><table>
<tr><th>事故高发月份</th><td>${escapeHtmlLite(an.highMonthsText)}</td></tr>
<tr><th>高频风险点位</th><td>${escapeHtmlLite(an.topLocText)}（合计占比约 ${an.topLocPct}%）</td></tr>
<tr><th>主要故障类型</th><td>${escapeHtmlLite(an.mainFaultText)}（合计约占故障记录 ${an.mainFaultPct}%）</td></tr>
<tr><th>平均维修时长</th><td>${escapeHtmlLite(an.avgRepairText)}（趋势：${escapeHtmlLite(an.repairTrendText)}）</td></tr>
</table></div>`
  );
}

function onRiskHistoryDrop(e) {
  riskHistoryImportDragging.value = false;
  const f = e.dataTransfer?.files?.[0];
  if (f && /\.(xlsx|xls|csv)$/i.test(f.name)) {
    riskHistoryImportFileName.value = f.name;
    showMessage(`已选择文件：${f.name}（点击「开始导入」完成解析）`);
  }
}

const RISK_INGEST_CONFIG_KEY = "safety-risk-ingest-update-mode-v1";

const riskIngestOverviewCards = [
  {
    title: "数据接入总览",
    value: "89%",
    sub: "整体数据完整性",
    footer: "12/14 数据源在线",
    footerDot: "green",
    tag: "实时监控",
    tagTone: "blue",
  },
  {
    title: "生产监控模块",
    value: "100%",
    sub: "数据完整性",
    footer: "更新频率：5秒/次",
    footerDot: "green",
    tag: "已接入",
    tagTone: "green",
  },
  {
    title: "设备健康管理",
    value: "85%",
    sub: "数据完整性",
    footer: "更新频率：30秒/次",
    footerDot: "green",
    tag: "部分缺失",
    tagTone: "orange",
  },
  {
    title: "人员监测模块",
    value: "62%",
    sub: "数据完整性",
    footer: "更新提示：异常（离线）",
    footerDot: "red",
    tag: "异常告警",
    tagTone: "red",
  },
];

const riskIngestMonitorRows = [
  {
    id: "ing-1",
    module: "生产监控",
    dataType: "工艺数据",
    sourceName: "MES系统",
    online: true,
    updateFreq: "5秒/次",
    integrity: 99,
    level: "关键",
    levelTone: "critical",
    processLabel: "正常接入",
    processTone: "ok",
    op: "detail",
  },
  {
    id: "ing-2",
    module: "生产监控",
    dataType: "运行数据",
    sourceName: "SCADA系统",
    online: true,
    updateFreq: "10秒/次",
    integrity: 98,
    level: "关键",
    levelTone: "critical",
    processLabel: "正常接入",
    processTone: "ok",
    op: "detail",
  },
  {
    id: "ing-3",
    module: "设备健康",
    dataType: "运行数据",
    sourceName: "IoT平台",
    online: true,
    updateFreq: "30秒/次",
    integrity: 85,
    level: "非关键",
    levelTone: "normal",
    processLabel: "部分缺失",
    processTone: "partial",
    op: "detail",
  },
  {
    id: "ing-4",
    module: "人员监测",
    dataType: "生命体征",
    sourceName: "智能手环",
    online: false,
    updateFreq: "异常",
    integrity: 45,
    level: "关键",
    levelTone: "critical",
    processLabel: "异常暂停评估",
    processTone: "abnormal",
    op: "alarm",
  },
  {
    id: "ing-5",
    module: "设备健康",
    dataType: "振动数据",
    sourceName: "边缘网关-A3",
    online: true,
    updateFreq: "1分钟/次",
    integrity: 92,
    level: "关键",
    levelTone: "critical",
    processLabel: "默认值填充",
    processTone: "filled",
    op: "detail",
  },
  {
    id: "ing-6",
    module: "生产监控",
    dataType: "能耗数据",
    sourceName: "能源管理系统",
    online: true,
    updateFreq: "15秒/次",
    integrity: 96,
    level: "非关键",
    levelTone: "normal",
    processLabel: "正常接入",
    processTone: "ok",
    op: "detail",
  },
  {
    id: "ing-7",
    module: "人员监测",
    dataType: "定位数据",
    sourceName: "UWB基站",
    online: true,
    updateFreq: "5秒/次",
    integrity: 88,
    level: "非关键",
    levelTone: "normal",
    processLabel: "部分缺失",
    processTone: "partial",
    op: "detail",
  },
  {
    id: "ing-8",
    module: "设备健康",
    dataType: "油液数据",
    sourceName: "化验室LIMS",
    online: false,
    updateFreq: "异常",
    integrity: 0,
    level: "关键",
    levelTone: "critical",
    processLabel: "异常暂停评估",
    processTone: "abnormal",
    op: "alarm",
  },
];

const riskIngestUpdateMode = ref("realtime");
const riskIngestScheduleInterval = ref("30");
const riskIngestFilterOpen = ref(false);
const riskIngestFilterKeyword = ref("");
const riskIngestListPage = ref(1);
const RISK_INGEST_PAGE_SIZE = 5;

const riskIngestPool = {
  totalGb: 286.5,
  usedPct: 76,
  todayGb: 12.8,
  todayTrend: "+12%",
};

const riskIngestDonutCircumference = 2 * Math.PI * 46;

const riskIngestFilteredRows = computed(() => {
  const kw = riskIngestFilterKeyword.value.trim().toLowerCase();
  if (!kw) return riskIngestMonitorRows;
  return riskIngestMonitorRows.filter(
    (r) =>
      r.module.toLowerCase().includes(kw) ||
      r.sourceName.toLowerCase().includes(kw) ||
      r.dataType.toLowerCase().includes(kw)
  );
});

const riskIngestTotalPages = computed(() => {
  const n = riskIngestFilteredRows.value.length;
  return Math.max(1, Math.ceil(n / RISK_INGEST_PAGE_SIZE));
});

const riskIngestPaginatedRows = computed(() => {
  const list = riskIngestFilteredRows.value;
  const totalP = riskIngestTotalPages.value;
  const page = Math.min(Math.max(1, riskIngestListPage.value), totalP);
  const start = (page - 1) * RISK_INGEST_PAGE_SIZE;
  return list.slice(start, start + RISK_INGEST_PAGE_SIZE);
});

watch(riskIngestFilterKeyword, () => {
  riskIngestListPage.value = 1;
});

watch(
  () => [riskIngestFilteredRows.value.length, riskIngestTotalPages.value],
  () => {
    if (riskIngestListPage.value > riskIngestTotalPages.value) {
      riskIngestListPage.value = riskIngestTotalPages.value;
    }
  }
);

function loadRiskIngestConfig() {
  try {
    const raw = localStorage.getItem(RISK_INGEST_CONFIG_KEY);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (o.mode === "realtime" || o.mode === "scheduled") riskIngestUpdateMode.value = o.mode;
    if (o.interval) riskIngestScheduleInterval.value = String(o.interval);
  } catch {
    /* ignore */
  }
}

function saveRiskIngestUpdateMode() {
  const payload = {
    mode: riskIngestUpdateMode.value,
    interval: riskIngestScheduleInterval.value,
  };
  try {
    localStorage.setItem(RISK_INGEST_CONFIG_KEY, JSON.stringify(payload));
  } catch {
    showMessage("保存失败：无法写入本地存储，请检查浏览器权限");
    return;
  }
  showMessage("已保存更改");
}

function exportRiskIngestStatusCsv() {
  const header = [
    "数据模块",
    "数据类型",
    "数据源名称",
    "在线状态",
    "更新频率",
    "数据完整性",
    "数据级别",
    "处理状态",
  ];
  const lines = [
    header.join(","),
    ...riskIngestFilteredRows.value.map((r) =>
      [
        r.module,
        r.dataType,
        r.sourceName,
        r.online ? "在线" : "离线",
        r.updateFreq,
        `${r.integrity}%`,
        r.level,
        r.processLabel,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",")
    ),
  ];
  const csv = "\ufeff" + lines.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `数据接入状态-${formatPlaybackLogNow().replace(/[: ]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showMessage("状态明细已导出（CSV）");
}

function openRiskIngestRowDetail(row) {
  showMessage(`查看「${row.sourceName}」接入详情`);
}

function handleRiskIngestRowAlarm(row) {
  showMessage(`已打开「${row.sourceName}」告警处置工单`);
}

/** 实时风险计算与等级判定（示例数据） */
const riskRealtimeKpiCards = [
  {
    title: "极高风险",
    tag: "需立即处置",
    value: 2,
    sub: "风险点位数量",
    footer: "处置时限：15分钟",
    tagTone: "critical",
    footerTone: "critical",
  },
  {
    title: "高风险",
    tag: "需优先处置",
    value: 5,
    sub: "风险点位数量",
    footer: "处置时限：1小时",
    tagTone: "high",
    footerTone: "high",
  },
  {
    title: "中风险",
    tag: "需按时处置",
    value: 8,
    sub: "风险点位数量",
    footer: "处置时限：8小时",
    tagTone: "medium",
    footerTone: "medium",
  },
  {
    title: "低风险",
    tag: "常规管控",
    value: 12,
    sub: "风险点位数量",
    footer: "处置时限：24小时",
    tagTone: "low",
    footerTone: "low",
  },
];

const riskRealtimeRows = [
  {
    id: "rt-1",
    riskObject: "冲压车间-1号机",
    area: "生产一区",
    dimension: "设备温度、运行振动",
    level: "critical",
    levelLabel: "极高风险",
    review: "pending",
    reviewLabel: "待复核",
    basis: "温度 120℃（阈值 80℃），振动超标约 2 倍",
    scope: "冲压车间（约 50㎡）",
    hazard: "持续高温可能导致模具变形及局部火险，振动异常易引发设备连锁停机与人员机械伤害。",
    tag: "RH-CRT-冲压-01",
  },
  {
    id: "rt-2",
    riskObject: "涂装车间-1号机",
    area: "生产一区",
    dimension: "VOC 浓度、排风负压",
    level: "high",
    levelLabel: "高风险",
    review: "reviewed",
    reviewLabel: "已复核",
    basis: "VOC 短时峰值超过工艺上限 35%，排风负压波动超出设定带宽",
    scope: "涂装车间 Line-A（约 120㎡）",
    hazard: "有害气体积聚与静电起火风险上升，需优先通风与工艺核对。",
    tag: "RH-HGH-涂装-02",
  },
  {
    id: "rt-3",
    riskObject: "焊装线-3号站",
    area: "生产二区",
    dimension: "焊接电流、烟尘浓度",
    level: "medium",
    levelLabel: "中风险",
    review: "pending",
    reviewLabel: "待复核",
    basis: "烟尘浓度接近上限，焊接电流偶发偏离工艺卡",
    scope: "焊装岛及周边通道（约 80㎡）",
    hazard: "职业健康暴露与焊缝质量波动，可能影响下游总装节拍。",
    tag: "RH-MED-焊装-03",
  },
  {
    id: "rt-4",
    riskObject: "总装车间-2号工位",
    area: "生产三区",
    dimension: "扭矩追溯、AGV 避让",
    level: "low",
    levelLabel: "低风险",
    review: "reviewed",
    reviewLabel: "已复核",
    basis: "扭矩数据均在窗口内，AGV 避让响应正常",
    scope: "总装工位及周边（约 40㎡）",
    hazard: "常规管控即可，关注节拍疲劳导致的漏拧隐患。",
    tag: "RH-LOW-总装-04",
  },
  {
    id: "rt-5",
    riskObject: "热处理炉-A",
    area: "生产一区",
    dimension: "炉温均匀性、可燃气体",
    level: "high",
    levelLabel: "高风险",
    review: "pending",
    reviewLabel: "待复核",
    basis: "炉温均匀性超差，可燃气体监测短时逼近一级报警线",
    scope: "热处理单元（约 60㎡）",
    hazard: "过烧或欠烧导致批量报废，气体积聚存在燃爆隐患。",
    tag: "RH-HGH-热处-05",
  },
  {
    id: "rt-6",
    riskObject: "危化暂存间",
    area: "仓储作业区",
    dimension: "温湿度、泄漏探头",
    level: "critical",
    levelLabel: "极高风险",
    review: "reviewed",
    reviewLabel: "已复核",
    basis: "溶剂桶区探头触发二级报警，温湿度连续偏离管控曲线",
    scope: "危化暂存间全区域（约 30㎡）",
    hazard: "泄漏或高温引发火灾爆炸，需立即处置与现场管控。",
    tag: "RH-CRT-危化-06",
  },
  {
    id: "rt-7",
    riskObject: "空压站-主机",
    area: "动力站房",
    dimension: "排气温度、油分含量",
    level: "medium",
    levelLabel: "中风险",
    review: "reviewed",
    reviewLabel: "已复核",
    basis: "排气温度偏高趋势延续，油分含量接近保养阈值",
    scope: "空压站房及周边管线（约 45㎡）",
    hazard: "设备寿命缩短及下游用气品质波动，影响精密工序。",
    tag: "RH-MED-动力-07",
  },
  {
    id: "rt-8",
    riskObject: "配电房-B区",
    area: "动力站房",
    dimension: "负载率、谐波、节点温度",
    level: "low",
    levelLabel: "低风险",
    review: "pending",
    reviewLabel: "待复核",
    basis: "负载率与节点温度正常，谐波略高但未超管控值",
    scope: "配电房 B 区柜体及电缆沟（约 25㎡）",
    hazard: "维持巡检频次，关注谐波劣化趋势。",
    tag: "RH-LOW-配电-08",
  },
  {
    id: "rt-9",
    riskObject: "物流仓库-装卸平台",
    area: "仓储作业区",
    dimension: "人车交叉、月台高度差",
    level: "high",
    levelLabel: "高风险",
    review: "reviewed",
    reviewLabel: "已复核",
    basis: "高峰时段人车交叉事件频次异常升高，月台高度差报警增多",
    scope: "装卸平台及倒车区（约 200㎡）",
    hazard: "车辆伤害与坠落风险，需优化交通组织与防护设施。",
    tag: "RH-HGH-物流-09",
  },
  {
    id: "rt-10",
    riskObject: "污水处理站",
    area: "环保设施区",
    dimension: "液位、药剂投加、出水 COD",
    level: "medium",
    levelLabel: "中风险",
    review: "pending",
    reviewLabel: "待复核",
    basis: "液位波动偏大，出水 COD 逼近排放上限",
    scope: "污水处理站工艺区（约 90㎡）",
    hazard: "超标排放合规风险，极端情况下可能影响周边水体。",
    tag: "RH-MED-环保-10",
  },
];

const riskRealtimeMapPoints = [
  { id: "rt-1", label: "冲压车间-1号机", level: "critical", left: 12, top: 22 },
  { id: "rt-2", label: "涂装车间-1号机", level: "high", left: 68, top: 14 },
  { id: "rt-3", label: "焊装线-3号站", level: "medium", left: 44, top: 52 },
  { id: "rt-4", label: "总装车间-2号工位", level: "low", left: 78, top: 60 },
  { id: "rt-5", label: "热处理炉-A", level: "high", left: 24, top: 46 },
  { id: "rt-6", label: "危化暂存间", level: "critical", left: 54, top: 30 },
  { id: "rt-7", label: "空压站-主机", level: "medium", left: 86, top: 36 },
  { id: "rt-8", label: "配电房-B区", level: "low", left: 32, top: 70 },
  { id: "rt-9", label: "物流仓库-装卸平台", level: "high", left: 48, top: 18 },
  { id: "rt-10", label: "污水处理站", level: "medium", left: 72, top: 76 },
];

const riskRealtimeDetailOpen = ref(false);
const riskRealtimeDetailRow = ref(null);

function openRiskRealtimeDetail(row) {
  riskRealtimeDetailRow.value = row;
  riskRealtimeDetailOpen.value = true;
}

function closeRiskRealtimeDetail() {
  riskRealtimeDetailOpen.value = false;
  riskRealtimeDetailRow.value = null;
}

function openRiskRealtimeFromMap(point) {
  const row = riskRealtimeRows.find((r) => r.id === point.id);
  if (row) openRiskRealtimeDetail(row);
}

const riskReportNavModalOpen = ref(false);
const riskReportNavListPage = ref(1);
const RISK_REPORT_NAV_PAGE_SIZE = 5;

const riskReportNavTotalPages = computed(() => {
  const n = riskRealtimeRows.length;
  return Math.max(1, Math.ceil(n / RISK_REPORT_NAV_PAGE_SIZE));
});

const riskReportNavPagedRows = computed(() => {
  const totalP = riskReportNavTotalPages.value;
  const page = Math.min(Math.max(1, riskReportNavListPage.value), totalP);
  const start = (page - 1) * RISK_REPORT_NAV_PAGE_SIZE;
  return riskRealtimeRows.slice(start, start + RISK_REPORT_NAV_PAGE_SIZE);
});

function openRiskReportNavModal() {
  riskReportNavListPage.value = 1;
  riskReportNavModalOpen.value = true;
}

function closeRiskReportNavModal() {
  riskReportNavModalOpen.value = false;
}

function exportRiskRealtimeCsv() {
  const header = [
    "风险对象",
    "所属区域",
    "判定维度",
    "自动判定等级",
    "人工复核状态",
    "判定依据",
    "影响范围",
    "风险标签",
  ];
  const rows = riskRealtimeRows;
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [
        r.riskObject,
        r.area,
        r.dimension,
        r.levelLabel,
        r.reviewLabel,
        r.basis,
        r.scope,
        r.tag,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",")
    ),
  ];
  const csv = "\ufeff" + lines.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `风险等级判定报告-${formatPlaybackLogNow().replace(/[: ]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showMessage("判定报告已导出（CSV）");
}

const RISK_REPORT_SCHEDULE_KEY = "safety-risk-report-schedule-v1";
const RISK_REPORT_EXPORT_KEY = "safety-risk-report-export-v1";

const riskReportScheduleEnabled = ref(true);
const riskReportScheduleCycle = ref("daily");
const riskReportScheduleTime = ref("08:00");
const riskReportScheduleExtra = ref("");
const riskReportScheduleScope = ref({
  wholePlant: true,
  prod1: false,
  prod2: false,
  storage: false,
});

const riskReportManualType = ref("区域专项评估报告");
const riskReportManualTypeOptions = ["区域专项评估报告", "设备专项评估报告", "全厂区综合评估报告"];
const riskReportManualObject = ref("生产一区-冲压车间");
const riskReportManualObjectOptions = [
  "生产一区-冲压车间",
  "生产二区-焊接车间",
  "仓储区-危化暂存间",
  "动力站-空压主机",
  "全厂区",
];
const riskReportManualStart = ref("2026-03-01");
const riskReportManualEnd = ref("2026-03-30");
const riskReportManualContent = ref({
  basic: true,
  dataSource: true,
  process: true,
  mainRisks: true,
  trend: true,
  suggest: true,
});

const riskReportFormats = ref({ word: true, pdf: true, excel: true });
const riskReportPush = ref({ internal: true, wechat: true, email: true });
const riskReportPushSummary = ref(true);
const riskReportExportModalOpen = ref(false);

function openRiskReportExportModal() {
  riskReportExportModalOpen.value = true;
}

function closeRiskReportExportModal() {
  riskReportExportModalOpen.value = false;
}

const riskReportHistoryModalOpen = ref(false);

function openRiskReportHistoryModal() {
  riskReportHistoryPage.value = 1;
  riskReportHistoryModalOpen.value = true;
}

function closeRiskReportHistoryModal() {
  riskReportHistoryModalOpen.value = false;
}

const riskReportHistorySeed = [
  {
    id: "hr1",
    name: "20260330_生产一区_综合评估报告_V1.0",
    type: "全厂区综合评估报告",
    generatedAt: "2026-03-30 08:00",
    method: "scheduled",
    version: "V1.0",
    pushStatus: "full",
  },
  {
    id: "hr2",
    name: "20260329_焊接车间_设备评估报告_V1.0",
    type: "设备专项评估报告",
    generatedAt: "2026-03-29 14:20",
    method: "manual",
    version: "V1.0",
    pushStatus: "partial",
  },
  {
    id: "hr3",
    name: "20260328_仓储区_区域专项评估报告_V2.0",
    type: "区域专项评估报告",
    generatedAt: "2026-03-28 09:05",
    method: "scheduled",
    version: "V2.0",
    pushStatus: "full",
  },
  {
    id: "hr4",
    name: "20260327_全厂区_综合评估报告_V1.0",
    type: "全厂区综合评估报告",
    generatedAt: "2026-03-27 08:00",
    method: "scheduled",
    version: "V1.0",
    pushStatus: "partial",
  },
  {
    id: "hr5",
    name: "20260326_冲压车间_设备评估报告_V1.0",
    type: "设备专项评估报告",
    generatedAt: "2026-03-26 16:40",
    method: "manual",
    version: "V1.0",
    pushStatus: "full",
  },
  {
    id: "hr6",
    name: "20260325_生产二区_区域专项评估报告_V1.0",
    type: "区域专项评估报告",
    generatedAt: "2026-03-25 11:12",
    method: "manual",
    version: "V1.0",
    pushStatus: "pending",
  },
  {
    id: "hr7",
    name: "20260324_危化暂存_专项评估报告_V1.0",
    type: "区域专项评估报告",
    generatedAt: "2026-03-24 10:00",
    method: "scheduled",
    version: "V1.0",
    pushStatus: "full",
  },
  {
    id: "hr8",
    name: "20260323_污水处理站_设备评估报告_V2.0",
    type: "设备专项评估报告",
    generatedAt: "2026-03-23 13:45",
    method: "manual",
    version: "V2.0",
    pushStatus: "partial",
  },
];

const riskReportHistoryKeyword = ref("");
const riskReportHistoryFilterOpen = ref(false);
const riskReportHistoryTypeFilter = ref("");
const riskReportHistoryPage = ref(1);
const RISK_REPORT_HISTORY_PAGE_SIZE = 5;

const riskReportScheduleExtraOptions = computed(() => {
  const c = riskReportScheduleCycle.value;
  if (c === "daily") return [];
  if (c === "weekly") {
    return [
      { value: "1", label: "每周一" },
      { value: "2", label: "每周二" },
      { value: "3", label: "每周三" },
      { value: "4", label: "每周四" },
      { value: "5", label: "每周五" },
      { value: "6", label: "每周六" },
      { value: "7", label: "每周日" },
    ];
  }
  if (c === "monthly") {
    return [
      { value: "1", label: "每月1日" },
      { value: "15", label: "每月15日" },
      { value: "28", label: "每月28日" },
    ];
  }
  return [
    { value: "q1", label: "每季度首日（首月1日）" },
    { value: "q15", label: "每季度月中（首月15日）" },
  ];
});

watch(riskReportScheduleCycle, (c) => {
  const opts = riskReportScheduleExtraOptions.value;
  if (c === "daily") {
    riskReportScheduleExtra.value = "";
    return;
  }
  riskReportScheduleExtra.value = opts[0]?.value || "";
});

const riskReportHistoryFiltered = computed(() => {
  let list = riskReportHistorySeed;
  const tf = riskReportHistoryTypeFilter.value;
  if (tf) list = list.filter((r) => r.type === tf);
  const kw = riskReportHistoryKeyword.value.trim().toLowerCase();
  if (!kw) return list;
  return list.filter((r) => r.name.toLowerCase().includes(kw) || r.type.toLowerCase().includes(kw));
});

const riskReportHistoryTotalPages = computed(() => {
  const n = riskReportHistoryFiltered.value.length;
  return Math.max(1, Math.ceil(n / RISK_REPORT_HISTORY_PAGE_SIZE));
});

const riskReportHistoryPaged = computed(() => {
  const list = riskReportHistoryFiltered.value;
  const totalP = riskReportHistoryTotalPages.value;
  const page = Math.min(Math.max(1, riskReportHistoryPage.value), totalP);
  const start = (page - 1) * RISK_REPORT_HISTORY_PAGE_SIZE;
  return list.slice(start, start + RISK_REPORT_HISTORY_PAGE_SIZE);
});

watch(riskReportHistoryKeyword, () => {
  riskReportHistoryPage.value = 1;
});

watch(riskReportHistoryTypeFilter, () => {
  riskReportHistoryPage.value = 1;
});

watch(
  () => [riskReportHistoryFiltered.value.length, riskReportHistoryTotalPages.value],
  () => {
    if (riskReportHistoryPage.value > riskReportHistoryTotalPages.value) {
      riskReportHistoryPage.value = riskReportHistoryTotalPages.value;
    }
  }
);

const riskReportViewOpen = ref(false);
const riskReportViewRow = ref(null);

function loadRiskReportPageConfig() {
  try {
    const s = localStorage.getItem(RISK_REPORT_SCHEDULE_KEY);
    if (s) {
      const o = JSON.parse(s);
      if (typeof o.enabled === "boolean") riskReportScheduleEnabled.value = o.enabled;
      if (["daily", "weekly", "monthly", "quarterly"].includes(o.cycle)) riskReportScheduleCycle.value = o.cycle;
      if (o.time) riskReportScheduleTime.value = o.time;
      if (o.extra !== undefined) riskReportScheduleExtra.value = o.extra;
      if (o.scope && typeof o.scope === "object") riskReportScheduleScope.value = { ...riskReportScheduleScope.value, ...o.scope };
    }
    const e = localStorage.getItem(RISK_REPORT_EXPORT_KEY);
    if (e) {
      const o = JSON.parse(e);
      if (o.formats && typeof o.formats === "object") riskReportFormats.value = { ...riskReportFormats.value, ...o.formats };
      if (o.push && typeof o.push === "object") riskReportPush.value = { ...riskReportPush.value, ...o.push };
      if (typeof o.pushSummary === "boolean") riskReportPushSummary.value = o.pushSummary;
    }
  } catch {
    /* ignore */
  }
  if (riskReportScheduleCycle.value !== "daily") {
    const opts = riskReportScheduleExtraOptions.value;
    const ok = opts.some((o) => o.value === riskReportScheduleExtra.value);
    if (!ok) riskReportScheduleExtra.value = opts[0]?.value || "";
  } else {
    riskReportScheduleExtra.value = "";
  }
}

function saveRiskReportSchedule() {
  const payload = {
    enabled: riskReportScheduleEnabled.value,
    cycle: riskReportScheduleCycle.value,
    time: riskReportScheduleTime.value,
    extra: riskReportScheduleExtra.value,
    scope: { ...riskReportScheduleScope.value },
  };
  try {
    localStorage.setItem(RISK_REPORT_SCHEDULE_KEY, JSON.stringify(payload));
  } catch {
    showMessage("保存失败：无法写入本地存储", "error");
    return;
  }
  showMessage("定时设置已保存");
}

function saveRiskReportExportPush() {
  const payload = {
    formats: { ...riskReportFormats.value },
    push: { ...riskReportPush.value },
    pushSummary: riskReportPushSummary.value,
  };
  try {
    localStorage.setItem(RISK_REPORT_EXPORT_KEY, JSON.stringify(payload));
  } catch {
    showMessage("保存失败：无法写入本地存储", "error");
    return;
  }
  showMessage("导出与推送配置已保存");
  closeRiskReportExportModal();
}

function toggleRiskReportFormat(key) {
  riskReportFormats.value[key] = !riskReportFormats.value[key];
  const { word, pdf, excel } = riskReportFormats.value;
  if (!word && !pdf && !excel) riskReportFormats.value.pdf = true;
}

function generateManualRiskReport() {
  showMessage("已提交手动生成任务，完成后将按推送配置分发");
}

function hintRiskReportSpecial() {
  showMessage("可在右侧选择报告类型与评估对象，生成区域/设备专项报告");
}

function configureRiskReportRecipients() {
  showMessage("打开接收人/群组配置");
}

function openRiskReportHistoryView(row) {
  riskReportViewRow.value = row;
  riskReportViewOpen.value = true;
}

function closeRiskReportHistoryView() {
  riskReportViewOpen.value = false;
  riskReportViewRow.value = null;
}

function exportRiskReportHistoryRow(row) {
  showMessage(`正在导出「${row.name}」`);
}

function resendRiskReportHistoryRow(row) {
  showMessage(`已重新推送「${row.name}」至所选渠道`);
}

const riskAlertThresholdTab = ref("threshold");

const riskRuleEffectiveTimeStart = ref("08:00");
const riskRuleEffectiveTimeEnd = ref("22:00");
const riskRuleEffectiveAllDay = ref(false);
const riskRuleWeekdays = ref([
  { label: "周一", on: false },
  { label: "周二", on: true },
  { label: "周三", on: true },
  { label: "周四", on: true },
  { label: "周五", on: true },
  { label: "周六", on: false },
  { label: "周日", on: false },
]);
const riskRuleRepeatAlertEnabled = ref(false);
const riskRuleRepeatIntervalMin = ref(5);
const riskRuleRepeatMaxTimes = ref(10);

function saveRiskRuleEffectiveConfig() {
  showMessage("规则生效配置已保存");
}

const riskAlertFilters = ref({
  indicator: "",
  deviceType: "",
  scenario: "",
  riskLevel: "",
});

const riskAlertIndicatorOptions = ["全部指标", "一氧化碳浓度", "可燃气体", "温度", "振动"];
const riskAlertDeviceOptions = ["全部设备", "气体检测仪", "温度传感器", "PLC控制单元"];
const riskAlertScenarioOptions = ["全部场景", "焊接车间", "涂装车间", "危化仓储", "总装线"];
const riskAlertLevelOptions = ["全部等级", "低风险", "中风险", "高风险", "极高风险"];

const riskAlertThresholdMode = ref("static");
const riskAlertIndicatorName = ref("一氧化碳浓度");
const riskAlertIndicatorUnit = ref("ppm");
const riskAlertApplicableArea = ref("焊接车间（全部设备）");
const riskAlertApplicableAreaOptions = [
  "焊接车间（全部设备）",
  "涂装车间（全部设备）",
  "仓储区（气体检测点）",
  "全厂区",
];

const riskAlertThrLow = ref(10);
const riskAlertThrMid = ref(20);
const riskAlertThrHigh = ref(30);
const riskAlertThrCrit = ref(40);

const riskAlertHistorySeries = [9, 11, 15, 22, 19, 13, 10];
const RISK_ALERT_CHART_X_LABELS = ["0时", "4时", "8时", "12时", "16时", "20时", "24时"];

const ALERT_CHART_Y_MAX = 45;
const ALERT_CHART_Y_TICKS = [0, 15, 30, 45];

function buildCatmullRomSmoothPath(dots) {
  if (!dots || dots.length < 2) return "";
  if (dots.length === 2) {
    return `M ${dots[0].cx} ${dots[0].cy} L ${dots[1].cx} ${dots[1].cy}`;
  }
  let d = `M ${dots[0].cx} ${dots[0].cy}`;
  for (let i = 0; i < dots.length - 1; i++) {
    const p0 = dots[Math.max(0, i - 1)];
    const p1 = dots[i];
    const p2 = dots[i + 1];
    const p3 = dots[Math.min(dots.length - 1, i + 2)];
    const cp1x = p1.cx + (p2.cx - p0.cx) / 6;
    const cp1y = p1.cy + (p2.cy - p0.cy) / 6;
    const cp2x = p2.cx - (p3.cx - p1.cx) / 6;
    const cp2y = p2.cy - (p3.cy - p1.cy) / 6;
    d += ` C ${cp1x} ${cp1y} ${cp2x} ${cp2y} ${p2.cx} ${p2.cy}`;
  }
  return d;
}

const riskAlertChartLayout = computed(() => {
  const W = 640;
  const H = 232;
  const padL = 52;
  const padR = 22;
  const padT = 18;
  const padB = 38;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yMax = ALERT_CHART_Y_MAX;
  const n = riskAlertHistorySeries.length;
  const dotYs = (thr) => padT + plotH - (thr / yMax) * plotH;
  const dots = riskAlertHistorySeries.map((v, i) => {
    const cx = padL + (i / (n - 1)) * plotW;
    const cy = padT + plotH - (v / yMax) * plotH;
    return { cx, cy };
  });
  const smoothPath = buildCatmullRomSmoothPath(dots);
  const baseY = padT + plotH;
  const areaPath =
    dots.length >= 2
      ? `${smoothPath} L ${dots[dots.length - 1].cx} ${baseY} L ${dots[0].cx} ${baseY} Z`
      : "";
  const points = dots.map((d) => `${d.cx},${d.cy}`).join(" ");
  const xAxisTickY = H - 10;
  return {
    W,
    H,
    padL,
    padT,
    padB,
    plotW,
    plotH,
    yMax,
    points,
    dots,
    smoothPath,
    areaPath,
    lineMidY: dotYs(riskAlertThrMid.value),
    lineHighY: dotYs(riskAlertThrHigh.value),
    yTicks: ALERT_CHART_Y_TICKS,
    axisRight: W - padR,
    baseY,
    xAxisTickY,
  };
});

function resetRiskAlertFilters() {
  riskAlertFilters.value = {
    indicator: "",
    deviceType: "",
    scenario: "",
    riskLevel: "",
  };
}

function queryRiskAlertFilters() {
  showMessage("已按筛选条件查询并刷新配置视图");
}

function saveRiskAlertThresholdPage() {
  showMessage("阈值与规则配置已保存");
}

function importRiskAlertRules() {
  showMessage("请选择待导入的规则文件（JSON/YAML）");
}

const riskRuleOperationRows = ref([
  {
    id: "rule-weld-co",
    name: "焊接车间CO浓度预警规则",
    indicator: "一氧化碳浓度",
    thresholdMode: "static",
    enabled: false,
    lastTestAt: "2026-03-29 14:30:25",
  },
  {
    id: "rule-stamp-temp",
    name: "冲压设备温度预警规则",
    indicator: "设备温度",
    thresholdMode: "dynamic",
    enabled: true,
    lastTestAt: "2026-03-30 09:15:40",
  },
]);

function riskRuleThresholdModeLabel(mode) {
  return mode === "dynamic" ? "动态阈值" : "静态阈值";
}

function bulkCopyRiskRulesFromToolbar() {
  showMessage("复制规则：请先在列表中勾选需复制的条目");
}

function bulkSimRiskRulesFromToolbar() {
  showMessage("模拟测试：已对当前筛选范围内的规则发起批量模拟");
}

function bulkEnableRiskRulesFromToolbar() {
  showMessage("启用规则：批量启用已提交后台任务");
}

function editRiskRuleOperationRow(row) {
  showMessage(`打开编辑「${row.name}」`);
}

function copyRiskRuleOperationRow(row) {
  showMessage(`已复制规则「${row.name}」至剪贴板模板`);
}

function deleteRiskRuleOperationRow(row) {
  showMessage(`已删除规则「${row.name}」`);
}

const isRiskLeafPlaceholderPage = computed(
  () =>
    RISK_LEAF_PAGES.includes(currentPage.value) &&
    currentPage.value !== "risk-dynamic-history-mining" &&
    currentPage.value !== "risk-dynamic-data-ingest" &&
    currentPage.value !== "risk-dynamic-realtime" &&
    currentPage.value !== "risk-dynamic-report" &&
    currentPage.value !== "risk-alert-threshold" &&
    currentPage.value !== "risk-alert-template" &&
    currentPage.value !== "risk-alert-closed-loop"
);

const RISK_CL_DEMO_ANCHOR_MS = new Date("2026-04-07T12:00:00").getTime();

function riskClosedLoopPresetDays(preset) {
  if (preset === "7d") return 7;
  if (preset === "30d") return 30;
  return 90;
}

function formatRiskClosedLoopTime(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function riskClosedLoopStepsForStatus(statusKey) {
  if (statusKey === "pending") {
    return [
      { label: "预警触发", done: true, overdue: false },
      { label: "已确认", done: false, overdue: false },
      { label: "已处置", done: false, overdue: false },
      { label: "已归档", done: false, overdue: false },
    ];
  }
  if (statusKey === "processing") {
    return [
      { label: "预警触发", done: true, overdue: false },
      { label: "已确认", done: true, overdue: false },
      { label: "已处置", done: false, overdue: false },
      { label: "已归档", done: false, overdue: false },
    ];
  }
  if (statusKey === "done") {
    return [
      { label: "预警触发", done: true, overdue: false },
      { label: "已确认", done: true, overdue: false },
      { label: "已处置", done: true, overdue: false },
      { label: "已归档", done: true, overdue: false },
    ];
  }
  return [
    { label: "预警触发", done: true, overdue: false },
    { label: "已确认", done: false, overdue: true },
    { label: "已处置", done: false, overdue: false },
    { label: "已归档", done: false, overdue: false },
  ];
}

function buildRiskClosedLoopAllRows() {
  const anchor = RISK_CL_DEMO_ANCHOR_MS;
  const synthStatuses = [...Array(2).fill("pending"), ...Array(7).fill("processing"), ...Array(41).fill("done")];
  const { owners, phoneMasks } = ownerPhonePoolsFromPersonnel(personnelAccessAllRows.value);
  const targets = ["焊接车间", "原料仓B区", "冲压一线", "危化暂存间", "锅炉房", "配电室"];
  const levelOpts = [
    ["critical", "极高风险"],
    ["high", "高风险"],
    ["medium", "中风险"],
  ];
  const pickPrimary = (statusKey) => {
    if (statusKey === "pending") return "confirm";
    if (statusKey === "processing") return "feedback";
    if (statusKey === "done") return "";
    return "emergency";
  };
  const pickRemain = (statusKey, i) => {
    if (statusKey === "pending") return i % 3 === 0 ? "8分25秒" : "15分钟内确认";
    if (statusKey === "processing") return "剩余复核 2小时15分";
    if (statusKey === "done") return "—";
    return "已超时2小时";
  };
  const detailed = [
    {
      id: "cl-1",
      code: "YJ20260506001",
      target: "焊接车间-气体检测点",
      levelKey: "critical",
      levelLabel: "极高风险",
      alarmAt: new Date("2026-04-06 10:12:33").getTime(),
      time: "",
      owner: owners[0 % owners.length],
      phoneMask: phoneMasks[0 % phoneMasks.length],
      statusKey: "pending",
      statusLabel: "待确认",
      remainLabel: "8分25秒",
      remainDanger: true,
      steps: riskClosedLoopStepsForStatus("pending"),
      primaryKind: "confirm",
    },
    {
      id: "cl-2",
      code: "YJ20260505088",
      target: "原料仓B区-温湿度探头",
      levelKey: "high",
      levelLabel: "高风险",
      alarmAt: new Date("2026-04-05 16:42:18").getTime(),
      time: "",
      owner: owners[1 % owners.length],
      phoneMask: phoneMasks[1 % phoneMasks.length],
      statusKey: "processing",
      statusLabel: "处置中",
      remainLabel: "剩余复核 2小时15分",
      remainDanger: false,
      steps: riskClosedLoopStepsForStatus("processing"),
      primaryKind: "feedback",
    },
    {
      id: "cl-3",
      code: "YJ20260504102",
      target: "冲压一线-设备振动监测",
      levelKey: "medium",
      levelLabel: "中风险",
      alarmAt: new Date("2026-04-04 09:05:41").getTime(),
      time: "",
      owner: owners[2 % owners.length],
      phoneMask: phoneMasks[2 % phoneMasks.length],
      statusKey: "done",
      statusLabel: "已完成",
      remainLabel: "—",
      remainDanger: false,
      steps: riskClosedLoopStepsForStatus("done"),
      primaryKind: "",
    },
    {
      id: "cl-4",
      code: "YJ20260503056",
      target: "危化暂存间-可燃气体",
      levelKey: "critical",
      levelLabel: "极高风险",
      alarmAt: new Date("2026-04-03 21:33:09").getTime(),
      time: "",
      owner: owners[3 % owners.length],
      phoneMask: phoneMasks[3 % phoneMasks.length],
      statusKey: "timeout",
      statusLabel: "待确认",
      remainLabel: "已超时2小时",
      remainDanger: true,
      steps: riskClosedLoopStepsForStatus("timeout"),
      primaryKind: "emergency",
    },
  ];
  detailed.forEach((r) => {
    r.time = formatRiskClosedLoopTime(r.alarmAt);
  });
  const rows = [...detailed];
  for (let k = 0; k < synthStatuses.length; k++) {
    const i = k + 5;
    const statusKey = synthStatuses[k];
    const alarmAt = anchor - ((i * 3) % 28) * 86400000 - (i % 12) * 3600000;
    const lvl = levelOpts[i % 3];
    const remainDanger = statusKey === "pending" && k % 2 === 0;
    rows.push({
      id: `cl-${i}`,
      code: `YJ2026${String(3050000 + i).slice(-7)}`,
      target: `${targets[i % targets.length]}-${["气体", "温湿度", "振动", "可燃气体", "压力", "温度"][i % 6]}监测点`,
      levelKey: lvl[0],
      levelLabel: lvl[1],
      alarmAt,
      time: formatRiskClosedLoopTime(alarmAt),
      owner: owners[i % owners.length],
      phoneMask: phoneMasks[i % phoneMasks.length],
      statusKey,
      statusLabel:
        statusKey === "pending" ? "待确认" : statusKey === "processing" ? "处置中" : statusKey === "done" ? "已完成" : "待确认",
      remainLabel: pickRemain(statusKey, i),
      remainDanger,
      steps: riskClosedLoopStepsForStatus(statusKey),
      primaryKind: pickPrimary(statusKey),
    });
  }
  return rows;
}

const riskClosedLoopAllRows = ref(buildRiskClosedLoopAllRows());

const RISK_CL_DEFAULT_FILTERS = Object.freeze({ keyword: "", datePreset: "30d" });

const riskClosedLoopFilters = ref({
  keyword: RISK_CL_DEFAULT_FILTERS.keyword,
  datePreset: RISK_CL_DEFAULT_FILTERS.datePreset,
});

/** 已点击「查询」后生效的条件，保证列表与 KPI 同步于同一结果集 */
const riskClosedLoopAppliedFilters = ref({
  keyword: RISK_CL_DEFAULT_FILTERS.keyword,
  datePreset: RISK_CL_DEFAULT_FILTERS.datePreset,
});

const riskClosedLoopDetailModalOpen = ref(false);
const riskClosedLoopReportModalOpen = ref(false);
const riskClosedLoopModalRowId = ref(null);

const riskClosedLoopModalRow = computed(() => {
  if (!riskClosedLoopModalRowId.value) return null;
  return riskClosedLoopAllRows.value.find((r) => r.id === riskClosedLoopModalRowId.value) || null;
});

const riskClosedLoopFilteredRows = computed(() => {
  const { keyword, datePreset } = riskClosedLoopAppliedFilters.value;
  const kw = keyword.trim().toLowerCase();
  const days = riskClosedLoopPresetDays(datePreset);
  const cutoff = RISK_CL_DEMO_ANCHOR_MS - days * 86400000;
  let list = riskClosedLoopAllRows.value.filter((row) => {
    if (row.alarmAt < cutoff) return false;
    if (!kw) return true;
    const hay = `${row.code} ${row.target} ${row.owner} ${row.phoneMask}`.toLowerCase();
    return hay.includes(kw);
  });
  list = [...list].sort((a, b) => b.alarmAt - a.alarmAt);
  return list;
});

const riskClosedLoopFilteredTotal = computed(() => riskClosedLoopFilteredRows.value.length);

const riskClosedLoopSummaryCards = computed(() => {
  const rows = riskClosedLoopFilteredRows.value;
  const total = rows.length;
  const pending = rows.filter((r) => r.statusKey === "pending").length;
  const processing = rows.filter((r) => r.statusKey === "processing").length;
  const done = rows.filter((r) => r.statusKey === "done").length;
  const overdue = rows.filter((r) => r.statusKey === "timeout").length;
  const pendingSoon = rows.filter((r) => r.statusKey === "pending" && r.remainDanger).length;
  const disposalRate = total ? Math.round((done / total) * 1000) / 10 : 0;
  const fixRate = total ? Math.round((done / total) * 1000) / 10 : 0;
  return [
    {
      key: "pending",
      title: "待确认预警",
      tag: "需立即确认",
      tagTone: "warn",
      value: pending,
      valueTone: "warn",
      foot: pendingSoon ? `其中 ${pendingSoon} 项即将超时` : "暂无即将超时项",
      footTone: "warn",
    },
    {
      key: "process",
      title: "处置中预警",
      tag: "处理中",
      tagTone: "info",
      value: processing,
      valueTone: "info",
      foot: processing ? "平均处置时长：45分钟" : "暂无处置中记录",
      footTone: "info",
    },
    {
      key: "done",
      title: "已完成预警",
      tag: "已归档",
      tagTone: "success",
      value: done,
      valueTone: "success",
      foot: total ? `整改完成率：${fixRate}%` : "—",
      footTone: "success",
    },
    {
      key: "overdue",
      title: "已超时预警",
      tag: "已上报",
      tagTone: "danger",
      value: overdue,
      valueTone: "danger",
      foot: overdue ? "已推送至安全总监" : "暂无超时项",
      footTone: "danger",
    },
    {
      key: "month",
      title: "本月总预警",
      tag: "统计",
      tagTone: "purple",
      value: total,
      valueTone: "purple",
      foot: total ? `处置率：${disposalRate}%` : "—",
      footTone: "purple",
    },
  ];
});

const riskClosedLoopPagination = ref({
  page: 1,
  pageSize: 10,
});

function riskClosedLoopLevelClass(key) {
  const map = {
    critical: "risk-cl-level--critical",
    high: "risk-cl-level--high",
    medium: "risk-cl-level--medium",
    low: "risk-cl-level--low",
  };
  return map[key] || "risk-cl-level--medium";
}

function riskClosedLoopStatusClass(key) {
  const map = {
    pending: "risk-cl-status--pending",
    processing: "risk-cl-status--processing",
    done: "risk-cl-status--done",
    timeout: "risk-cl-status--timeout",
  };
  return map[key] || "risk-cl-status--pending";
}

function riskClosedLoopPrimaryLabel(kind) {
  const map = {
    confirm: "确认接收",
    feedback: "处置反馈",
    emergency: "紧急处理",
  };
  return map[kind] || "操作";
}

function riskClosedLoopPrimaryClass(kind) {
  const map = {
    confirm: "risk-cl-btn--confirm",
    feedback: "risk-cl-btn--feedback",
    emergency: "risk-cl-btn--emergency",
  };
  return map[kind] || "risk-cl-btn--ghost";
}

function handleRiskClosedLoopPrimary(row) {
  const list = riskClosedLoopAllRows.value;
  const idx = list.findIndex((r) => r.id === row.id);
  if (idx === -1) return;
  const cur = list[idx];
  const kind = cur.primaryKind;
  if (kind === "confirm") {
    list[idx] = {
      ...cur,
      statusKey: "processing",
      statusLabel: "处置中",
      steps: riskClosedLoopStepsForStatus("processing"),
      primaryKind: "feedback",
      remainLabel: "剩余复核 2小时15分",
      remainDanger: false,
    };
    showMessage(`已确认接收预警「${cur.code}」，请尽快完成现场处置与反馈。`);
    return;
  }
  if (kind === "feedback") {
    list[idx] = {
      ...cur,
      statusKey: "done",
      statusLabel: "已完成",
      steps: riskClosedLoopStepsForStatus("done"),
      primaryKind: "",
      remainLabel: "—",
      remainDanger: false,
    };
    showMessage(`处置反馈已提交，预警「${cur.code}」已闭环归档。`);
    return;
  }
  if (kind === "emergency") {
    list[idx] = {
      ...cur,
      statusKey: "processing",
      statusLabel: "处置中",
      steps: riskClosedLoopStepsForStatus("processing"),
      primaryKind: "feedback",
      remainLabel: "紧急处置跟进中",
      remainDanger: false,
    };
    showMessage(`已对「${cur.code}」启动紧急处置流程，已通知相关负责人。`);
  }
}

function handleRiskClosedLoopDetail(row) {
  riskClosedLoopModalRowId.value = row.id;
  riskClosedLoopDetailModalOpen.value = true;
}

function closeRiskClosedLoopDetailModal() {
  riskClosedLoopDetailModalOpen.value = false;
  riskClosedLoopModalRowId.value = null;
}

function handleRiskClosedLoopReport(row) {
  riskClosedLoopModalRowId.value = row.id;
  riskClosedLoopReportModalOpen.value = true;
}

function closeRiskClosedLoopReportModal() {
  riskClosedLoopReportModalOpen.value = false;
  riskClosedLoopModalRowId.value = null;
}

function queryRiskClosedLoopList() {
  riskClosedLoopAppliedFilters.value = {
    keyword: riskClosedLoopFilters.value.keyword.trim(),
    datePreset: riskClosedLoopFilters.value.datePreset,
  };
  riskClosedLoopPagination.value.page = 1;
}

function resetRiskClosedLoopFilters() {
  riskClosedLoopFilters.value = {
    keyword: RISK_CL_DEFAULT_FILTERS.keyword,
    datePreset: RISK_CL_DEFAULT_FILTERS.datePreset,
  };
  riskClosedLoopAppliedFilters.value = {
    keyword: RISK_CL_DEFAULT_FILTERS.keyword,
    datePreset: RISK_CL_DEFAULT_FILTERS.datePreset,
  };
  riskClosedLoopPagination.value.page = 1;
  showMessage("已重置查询条件");
}

function changeRiskClosedLoopPage(next) {
  const tp = Math.max(1, Math.ceil(riskClosedLoopFilteredTotal.value / riskClosedLoopPagination.value.pageSize));
  riskClosedLoopPagination.value.page = Math.min(Math.max(1, next), tp);
}

const riskClosedLoopTotalPages = computed(() =>
  Math.max(1, Math.ceil(riskClosedLoopFilteredTotal.value / riskClosedLoopPagination.value.pageSize))
);

const riskClosedLoopDisplayedRows = computed(() => {
  const { page, pageSize } = riskClosedLoopPagination.value;
  const list = riskClosedLoopFilteredRows.value;
  const start = (page - 1) * pageSize;
  return list.slice(start, start + pageSize);
});

watch(
  riskClosedLoopFilteredRows,
  () => {
    const tp = Math.max(1, Math.ceil(riskClosedLoopFilteredTotal.value / riskClosedLoopPagination.value.pageSize));
    if (riskClosedLoopPagination.value.page > tp) {
      riskClosedLoopPagination.value.page = tp;
    }
  },
  { deep: true }
);

const EQ_LEDGER_ANCHOR_MS = new Date("2026-04-07T12:00:00").getTime();

function formatEqLedgerTime(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function eqLedgerPresetDays(preset) {
  if (preset === "7d") return 7;
  if (preset === "30d") return 30;
  return 90;
}

const EQ_LEDGER_KIND_OPTIONS = [
  { key: "production", label: "生产设备" },
  { key: "monitor", label: "监测设备" },
  { key: "power", label: "动力设备" },
];

const EQ_LEDGER_IMPORTANCE_OPTIONS = [
  { key: "core", label: "核心设备" },
  { key: "major", label: "重要设备" },
  { key: "normal", label: "一般设备" },
];

const EQ_LEDGER_USE_STATE_OPTIONS = [
  { key: "in_use", label: "在用" },
  { key: "standby", label: "备用" },
  { key: "repair", label: "维修" },
  { key: "scrapped", label: "报废" },
];

function ledgerKindToLabel(key) {
  return EQ_LEDGER_KIND_OPTIONS.find((o) => o.key === key)?.label || "生产设备";
}

function importanceToLabel(key) {
  return EQ_LEDGER_IMPORTANCE_OPTIONS.find((o) => o.key === key)?.label || "一般设备";
}

function useStateToLabel(key) {
  return EQ_LEDGER_USE_STATE_OPTIONS.find((o) => o.key === key)?.label || "在用";
}

function normalizeLedgerKindKey(input) {
  const s = String(input || "").trim();
  if (!s) return "production";
  if (/监测|monitor/i.test(s)) return "monitor";
  if (/动力|power/i.test(s)) return "power";
  const hit = EQ_LEDGER_KIND_OPTIONS.find((o) => o.label === s || o.key === s);
  return hit ? hit.key : "production";
}

function normalizeImportanceKey(input) {
  const s = String(input || "").trim();
  if (!s) return "normal";
  if (/核心|core/i.test(s)) return "core";
  if (/重要|major/i.test(s)) return "major";
  const hit = EQ_LEDGER_IMPORTANCE_OPTIONS.find((o) => o.label === s || o.key === s);
  return hit ? hit.key : "normal";
}

function normalizeUseStateKey(input) {
  const s = String(input || "").trim();
  if (!s) return "in_use";
  if (/备|standby/i.test(s)) return "standby";
  if (/修|repair/i.test(s)) return "repair";
  if (/废|scrap/i.test(s)) return "scrapped";
  const hit = EQ_LEDGER_USE_STATE_OPTIONS.find((o) => o.label === s || o.key === s);
  return hit ? hit.key : "in_use";
}

function formatEqLedgerDateOnly(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dateOnlyInputToMs(s) {
  if (!s || !String(s).trim()) return EQ_LEDGER_ANCHOR_MS;
  const d = new Date(`${String(s).trim()}T12:00:00`);
  return Number.isNaN(d.getTime()) ? EQ_LEDGER_ANCHOR_MS : d.getTime();
}

function buildEquipmentLedgerRows() {
  const anchor = EQ_LEDGER_ANCHOR_MS;
  const areas = ["冲压车间", "焊接车间", "原料仓储", "危化库", "配电室", "锅炉房"];
  const types = ["冲压设备", "焊切设备", "输送设备", "起重设备", "锅炉", "泵站"];
  const kindKeys = ["production", "monitor", "power"];
  const impKeys = ["core", "major", "normal"];
  const useKeys = ["in_use", "in_use", "in_use", "standby", "repair", "in_use", "in_use", "in_use", "in_use", "scrapped"];
  const mfs = ["华力机电", "智控科技", "安泰电气", "恒信重工"];
  const { owners, phoneMasks } = ownerPhonePoolsFromPersonnel(personnelAccessAllRows.value);
  const rows = [];
  for (let i = 1; i <= 42; i++) {
    const inspectAt = anchor - ((i * 11) % 58) * 86400000 - (i % 9) * 3600000;
    const maintainCycleDays = 30 + (i % 5) * 15;
    const nextMaintainAt = inspectAt + maintainCycleDays * 86400000;
    const score = 52 + (i * 7) % 48;
    const statusKey = score >= 72 ? "running" : score >= 58 ? "degraded" : "down";
    const statusLabel = statusKey === "running" ? "正常运行" : statusKey === "degraded" ? "带病运行" : "停机";
    const healthKey = score >= 82 ? "good" : score >= 68 ? "medium" : score >= 55 ? "warn" : "bad";
    const healthLabel = score >= 82 ? "良好" : score >= 68 ? "中等" : score >= 55 ? "欠佳" : "高危";
    const steps = [
      { label: "建档", done: true, overdue: false },
      { label: "检验", done: score >= 60, overdue: EQ_LEDGER_ANCHOR_MS - inspectAt > 100 * 86400000 },
      { label: "维保", done: score >= 82 && i % 5 === 0, overdue: nextMaintainAt < anchor },
      { label: "归档", done: statusKey === "down" && i % 7 === 0, overdue: false },
    ];
    const daysToMv = Math.ceil((nextMaintainAt - anchor) / 86400000);
    const remainMaintainLabel =
      nextMaintainAt >= anchor
        ? daysToMv <= 0
          ? "今日到期"
          : `剩余${daysToMv}天`
        : `已逾期${Math.ceil((anchor - nextMaintainAt) / 86400000)}天`;
    const purchaseAt = anchor - (200 + (i * 13) % 400) * 86400000;
    const productionAt = purchaseAt + (7 + (i % 20)) * 86400000;
    const ledgerKindKey = kindKeys[i % 3];
    const importanceKey = impKeys[i % 3];
    const useStateKey = useKeys[i % useKeys.length];
    rows.push({
      id: `eq-ledger-${i}`,
      code: `SB2026${String(10000 + i).slice(-5)}`,
      name: `${types[i % types.length]}-${String(i).padStart(2, "0")}`,
      modelSpec: `XH-${(2000 + (i % 900)).toString(16).toUpperCase()}`,
      manufacturer: mfs[i % mfs.length],
      purchaseAt,
      purchaseDateLabel: formatEqLedgerDateOnly(purchaseAt),
      productionAt,
      productionDateLabel: formatEqLedgerDateOnly(productionAt),
      techParams: `主电机 ${15 + (i % 8)}kW，控制 ${i % 2 ? "PLC" : "DCS"}`,
      ratedMetrics: `振动≤4.5mm/s，噪声≤75dB，${i % 2 ? "Ex" : "非防爆"}`,
      maintainCycleDays,
      maintainCycleLabel: `${maintainCycleDays}天/次`,
      area: areas[i % areas.length],
      type: types[i % types.length],
      ledgerKindKey,
      ledgerKindLabel: ledgerKindToLabel(ledgerKindKey),
      importanceKey,
      importanceLabel: importanceToLabel(importanceKey),
      useStateKey,
      useStateLabel: useStateToLabel(useStateKey),
      score,
      healthKey,
      healthLabel,
      statusKey,
      statusLabel,
      inspectAt,
      inspectTime: formatEqLedgerTime(inspectAt),
      nextMaintainAt,
      nextMaintainLabel: formatEqLedgerTime(nextMaintainAt),
      owner: owners[i % owners.length],
      phoneMask: phoneMasks[i % phoneMasks.length],
      remainMaintainLabel,
      remainDanger: nextMaintainAt < anchor || (daysToMv >= 0 && daysToMv <= 7),
      steps,
      primaryKind: nextMaintainAt < anchor || (daysToMv >= 0 && daysToMv <= 3) ? "booking" : "",
    });
  }
  return rows;
}

const equipmentLedgerAllRows = ref(buildEquipmentLedgerRows());

const EQ_LEDGER_DEFAULT_FILTERS = Object.freeze({
  keyword: "",
  datePreset: "30d",
  ledgerKind: "",
  importance: "",
  useState: "",
});

const equipmentLedgerFilters = ref({
  keyword: EQ_LEDGER_DEFAULT_FILTERS.keyword,
  datePreset: EQ_LEDGER_DEFAULT_FILTERS.datePreset,
  ledgerKind: EQ_LEDGER_DEFAULT_FILTERS.ledgerKind,
  importance: EQ_LEDGER_DEFAULT_FILTERS.importance,
  useState: EQ_LEDGER_DEFAULT_FILTERS.useState,
});

const equipmentLedgerAppliedFilters = ref({
  keyword: EQ_LEDGER_DEFAULT_FILTERS.keyword,
  datePreset: EQ_LEDGER_DEFAULT_FILTERS.datePreset,
  ledgerKind: EQ_LEDGER_DEFAULT_FILTERS.ledgerKind,
  importance: EQ_LEDGER_DEFAULT_FILTERS.importance,
  useState: EQ_LEDGER_DEFAULT_FILTERS.useState,
});

const equipmentLedgerFilteredRows = computed(() => {
  const { keyword, datePreset, ledgerKind, importance, useState } = equipmentLedgerAppliedFilters.value;
  const kw = keyword.trim().toLowerCase();
  const days = eqLedgerPresetDays(datePreset);
  const cutoff = EQ_LEDGER_ANCHOR_MS - days * 86400000;
  let list = equipmentLedgerAllRows.value.filter((row) => {
    if (row.inspectAt < cutoff) return false;
    if (ledgerKind && row.ledgerKindKey !== ledgerKind) return false;
    if (importance && row.importanceKey !== importance) return false;
    if (useState && row.useStateKey !== useState) return false;
    if (!kw) return true;
    const hay = `${row.code} ${row.name} ${row.area} ${row.type} ${row.modelSpec || ""} ${row.manufacturer || ""} ${
      row.owner
    } ${row.phoneMask || ""} ${row.techParams || ""}`.toLowerCase();
    return hay.includes(kw);
  });
  list = [...list].sort((a, b) => b.inspectAt - a.inspectAt);
  return list;
});

const equipmentLedgerFilteredTotal = computed(() => equipmentLedgerFilteredRows.value.length);

const equipmentLedgerSummaryCards = computed(() => {
  const rows = equipmentLedgerFilteredRows.value;
  const total = rows.length;
  const normal = rows.filter((r) => r.statusKey === "running" && r.score >= 75).length;
  const subHealth = rows.filter(
    (r) => r.statusKey === "degraded" || (r.score >= 60 && r.score < 75)
  ).length;
  const pendingMv = rows.filter((r) => {
    const d = (r.nextMaintainAt - EQ_LEDGER_ANCHOR_MS) / 86400000;
    return d >= 0 && d <= 14;
  }).length;
  const overdueInspect = rows.filter((r) => EQ_LEDGER_ANCHOR_MS - r.inspectAt > 90 * 86400000).length;
  const normalPct = total ? Math.round((normal / total) * 1000) / 10 : 0;
  const fixPct = total ? Math.round(((total - overdueInspect) / total) * 1000) / 10 : 0;
  return [
    {
      key: "normal",
      title: "正常运行",
      tag: "在线",
      tagTone: "success",
      value: normal,
      valueTone: "success",
      foot: total ? `台账占比 ${normalPct}%` : "—",
      footTone: "success",
    },
    {
      key: "sub",
      title: "亚健康",
      tag: "关注",
      tagTone: "warn",
      value: subHealth,
      valueTone: "warn",
      foot: subHealth ? "建议加强点检频次" : "暂无亚健康设备",
      footTone: "warn",
    },
    {
      key: "pendingMv",
      title: "待维保窗口",
      tag: "14天内",
      tagTone: "info",
      value: pendingMv,
      valueTone: "info",
      foot: pendingMv ? "含即将到期工单" : "近期无集中维保",
      footTone: "info",
    },
    {
      key: "overdue",
      title: "检验超期",
      tag: "预警",
      tagTone: "danger",
      value: overdueInspect,
      valueTone: "danger",
      foot: overdueInspect ? "超90天未复检" : "检验均在周期内",
      footTone: "danger",
    },
    {
      key: "total",
      title: "台账总数",
      tag: "统计",
      tagTone: "purple",
      value: total,
      valueTone: "purple",
      foot: total ? `检验覆盖率 ${fixPct}%` : "—",
      footTone: "purple",
    },
  ];
});

const equipmentLedgerPagination = ref({ page: 1, pageSize: 10 });

function equipmentLedgerScoreClass(key) {
  const map = {
    good: "risk-cl-level--low",
    medium: "risk-cl-level--medium",
    warn: "risk-cl-level--high",
    bad: "risk-cl-level--critical",
  };
  return map[key] || "risk-cl-level--medium";
}

function equipmentLedgerRunStatusClass(key) {
  const map = {
    running: "risk-cl-status--done",
    degraded: "risk-cl-status--pending",
    down: "risk-cl-status--timeout",
  };
  return map[key] || "risk-cl-status--pending";
}

function equipmentLedgerPrimaryLabel(kind) {
  return kind === "booking" ? "维保预约" : "操作";
}

function equipmentLedgerPrimaryClass(kind) {
  return kind === "booking" ? "risk-cl-btn--confirm" : "risk-cl-btn--ghost";
}

function handleEquipmentLedgerPrimary(row) {
  showMessage(`已提交「${row.name}」维保预约，工单号 WO-${row.code.slice(-6)}`);
}

function queryEquipmentLedgerList() {
  equipmentLedgerAppliedFilters.value = {
    keyword: equipmentLedgerFilters.value.keyword.trim(),
    datePreset: equipmentLedgerFilters.value.datePreset,
    ledgerKind: equipmentLedgerFilters.value.ledgerKind,
    importance: equipmentLedgerFilters.value.importance,
    useState: equipmentLedgerFilters.value.useState,
  };
  equipmentLedgerPagination.value.page = 1;
}

function resetEquipmentLedgerFilters() {
  equipmentLedgerFilters.value = {
    keyword: EQ_LEDGER_DEFAULT_FILTERS.keyword,
    datePreset: EQ_LEDGER_DEFAULT_FILTERS.datePreset,
    ledgerKind: EQ_LEDGER_DEFAULT_FILTERS.ledgerKind,
    importance: EQ_LEDGER_DEFAULT_FILTERS.importance,
    useState: EQ_LEDGER_DEFAULT_FILTERS.useState,
  };
  equipmentLedgerAppliedFilters.value = {
    keyword: EQ_LEDGER_DEFAULT_FILTERS.keyword,
    datePreset: EQ_LEDGER_DEFAULT_FILTERS.datePreset,
    ledgerKind: EQ_LEDGER_DEFAULT_FILTERS.ledgerKind,
    importance: EQ_LEDGER_DEFAULT_FILTERS.importance,
    useState: EQ_LEDGER_DEFAULT_FILTERS.useState,
  };
  equipmentLedgerPagination.value.page = 1;
  showMessage("已重置查询条件");
}

function changeEquipmentLedgerPage(next) {
  const tp = Math.max(1, Math.ceil(equipmentLedgerFilteredTotal.value / equipmentLedgerPagination.value.pageSize));
  equipmentLedgerPagination.value.page = Math.min(Math.max(1, next), tp);
}

const equipmentLedgerTotalPages = computed(() =>
  Math.max(1, Math.ceil(equipmentLedgerFilteredTotal.value / equipmentLedgerPagination.value.pageSize))
);

const equipmentLedgerDisplayedRows = computed(() => {
  const { page, pageSize } = equipmentLedgerPagination.value;
  const list = equipmentLedgerFilteredRows.value;
  const start = (page - 1) * pageSize;
  return list.slice(start, start + pageSize);
});

const equipmentLedgerVizPack = computed(() => {
  const rows = equipmentLedgerFilteredRows.value;
  const n = rows.length;
  const avg = n ? Math.round((rows.reduce((s, r) => s + r.score, 0) / n) * 10) / 10 : 0;
  const trend = [];
  for (let i = 0; i < 10; i++) {
    const blend = i / 9;
    const noise = (i * 7 + (n % 11)) % 6;
    trend.push(Math.round(Math.max(48, Math.min(97, avg + (1 - blend) * 14 + noise - 7))));
  }
  const perf = [];
  for (let i = 0; i < 10; i++) {
    perf.push(Math.round(Math.max(62, Math.min(96, 93 - i * 2.6 + (n % 5)))));
  }
  let riskLow = 0;
  let riskMed = 0;
  let riskHigh = 0;
  for (const r of rows) {
    if (r.score >= 75) riskLow++;
    else if (r.score >= 60) riskMed++;
    else riskHigh++;
  }
  return { avg, trend, perf, riskLow, riskMed, riskHigh, total: n };
});

function eqLedgerPointsToSvgPolyline(values, w = 100, h = 48, pad = 2) {
  if (!values.length) return "";
  if (values.length === 1) return `${pad},${h / 2}`;
  const min = Math.min(...values) - 4;
  const max = Math.max(...values) + 4;
  const range = max - min || 1;
  return values
    .map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (w - 2 * pad);
      const y = h - pad - ((v - min) / range) * (h - 2 * pad);
      return `${x},${y}`;
    })
    .join(" ");
}

const equipmentLedgerHealthLinePoints = computed(() =>
  eqLedgerPointsToSvgPolyline(equipmentLedgerVizPack.value.trend)
);

const equipmentLedgerPerfLinePoints = computed(() =>
  eqLedgerPointsToSvgPolyline(equipmentLedgerVizPack.value.perf)
);

const equipmentLedgerRiskSegments = computed(() => {
  const p = equipmentLedgerVizPack.value;
  const t = p.total || 1;
  return [
    {
      key: "low",
      label: "低风险（评分≥75）",
      count: p.riskLow,
      pct: Math.round((p.riskLow / t) * 1000) / 10,
      barClass: "eq-ledger-risk-bar__fill--low",
    },
    {
      key: "med",
      label: "中风险（60～74）",
      count: p.riskMed,
      pct: Math.round((p.riskMed / t) * 1000) / 10,
      barClass: "eq-ledger-risk-bar__fill--med",
    },
    {
      key: "high",
      label: "高风险（<60）",
      count: p.riskHigh,
      pct: Math.round((p.riskHigh / t) * 1000) / 10,
      barClass: "eq-ledger-risk-bar__fill--high",
    },
  ];
});

function equipmentLedgerLinkParamHint(row) {
  const seed = (row.code && row.code.charCodeAt(row.code.length - 1)) || 7;
  const vib = ((seed % 8) + 1).toFixed(1);
  const temp = 34 + (seed % 18);
  const load = 55 + (seed % 40);
  return `振动${vib}mm/s · ${temp}℃ · 负载${load}%`;
}

function equipmentLedgerLinkRiskLabel(row) {
  if (row.score >= 82) return "低";
  if (row.score >= 68) return "中";
  if (row.score >= 55) return "高";
  return "极高";
}

function equipmentLedgerLinkRiskLevelClass(row) {
  if (row.score >= 82) return "risk-cl-level--low";
  if (row.score >= 68) return "risk-cl-level--medium";
  if (row.score >= 55) return "risk-cl-level--high";
  return "risk-cl-level--critical";
}

const equipmentLedgerDetailModalOpen = ref(false);
const equipmentLedgerModalRowId = ref(null);

const equipmentLedgerModalRow = computed(() => {
  if (!equipmentLedgerModalRowId.value) return null;
  return equipmentLedgerAllRows.value.find((r) => r.id === equipmentLedgerModalRowId.value) || null;
});

function handleEquipmentLedgerDetail(row) {
  equipmentLedgerModalRowId.value = row.id;
  equipmentLedgerDetailModalOpen.value = true;
}

function closeEquipmentLedgerDetailModal() {
  equipmentLedgerDetailModalOpen.value = false;
  equipmentLedgerModalRowId.value = null;
}

const equipmentLedgerLinkageModalOpen = ref(false);

function openEquipmentLedgerLinkageModal() {
  equipmentLedgerLinkageModalOpen.value = true;
}

function closeEquipmentLedgerLinkageModal() {
  equipmentLedgerLinkageModalOpen.value = false;
}

function handleEquipmentLedgerMaintainLog(row) {
  showMessage(`打开「${row.name}」检修履历`);
}

function escapeEquipmentLedgerCsvCell(val) {
  const s = String(val ?? "");
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function computeLedgerHealthFromScore(rawScore) {
  const n = Number(rawScore);
  const score = Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  const healthKey = score >= 82 ? "good" : score >= 68 ? "medium" : score >= 55 ? "warn" : "bad";
  const healthLabel = score >= 82 ? "良好" : score >= 68 ? "中等" : score >= 55 ? "欠佳" : "高危";
  const statusKey = score >= 72 ? "running" : score >= 58 ? "degraded" : "down";
  const statusLabel = statusKey === "running" ? "正常运行" : statusKey === "degraded" ? "带病运行" : "停机";
  return { score, healthKey, healthLabel, statusKey, statusLabel };
}

function parseEquipmentLedgerInspectMs(text) {
  if (!text || !String(text).trim()) return EQ_LEDGER_ANCHOR_MS;
  const s = String(text).trim();
  const d = new Date(s.includes("T") ? s : s.replace(/-/g, "/"));
  return Number.isNaN(d.getTime()) ? EQ_LEDGER_ANCHOR_MS : d.getTime();
}

function localDatetimeValueToMs(localVal) {
  if (!localVal) return EQ_LEDGER_ANCHOR_MS;
  const d = new Date(localVal);
  return Number.isNaN(d.getTime()) ? EQ_LEDGER_ANCHOR_MS : d.getTime();
}

function buildEquipmentLedgerRowFromInput(params) {
  const anchor = EQ_LEDGER_ANCHOR_MS;
  const inspectAt = params.inspectAt;
  const maintainCycleDays = Math.max(7, Math.min(365, Number(params.maintainCycleDays) || 90));
  const { score, healthKey, healthLabel, statusKey, statusLabel } = computeLedgerHealthFromScore(params.score);
  const nextMaintainAt = inspectAt + maintainCycleDays * 86400000;
  const daysToMv = Math.ceil((nextMaintainAt - anchor) / 86400000);
  const remainMaintainLabel =
    nextMaintainAt >= anchor
      ? daysToMv <= 0
        ? "今日到期"
        : `剩余${daysToMv}天`
      : `已逾期${Math.ceil((anchor - nextMaintainAt) / 86400000)}天`;
  const overdueInsp = anchor - inspectAt > 90 * 86400000;
  const steps = [
    { label: "建档", done: true, overdue: false },
    { label: "检验", done: score >= 60, overdue: overdueInsp },
    { label: "维保", done: false, overdue: nextMaintainAt < anchor },
    { label: "归档", done: false, overdue: false },
  ];
  const suffix = String(params.phoneSuffix || "0000").replace(/\D/g, "").slice(-4).padStart(4, "0");
  const ledgerKindKey = normalizeLedgerKindKey(params.ledgerKindKey);
  const importanceKey = normalizeImportanceKey(params.importanceKey);
  const useStateKey = normalizeUseStateKey(params.useStateKey);
  const purchaseAt =
    typeof params.purchaseAt === "number" && !Number.isNaN(params.purchaseAt)
      ? params.purchaseAt
      : EQ_LEDGER_ANCHOR_MS;
  const productionAt =
    typeof params.productionAt === "number" && !Number.isNaN(params.productionAt)
      ? params.productionAt
      : purchaseAt;
  return {
    id: params.id || `eq-ledger-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    code: params.code.trim(),
    name: params.name.trim(),
    modelSpec: String(params.modelSpec || "").trim() || "—",
    manufacturer: String(params.manufacturer || "").trim() || "—",
    purchaseAt,
    purchaseDateLabel: formatEqLedgerDateOnly(purchaseAt),
    productionAt,
    productionDateLabel: formatEqLedgerDateOnly(productionAt),
    techParams: String(params.techParams || "").trim() || "—",
    ratedMetrics: String(params.ratedMetrics || "").trim() || "—",
    maintainCycleDays,
    maintainCycleLabel: `${maintainCycleDays}天/次`,
    area: params.area.trim(),
    type: params.type.trim(),
    ledgerKindKey,
    ledgerKindLabel: ledgerKindToLabel(ledgerKindKey),
    importanceKey,
    importanceLabel: importanceToLabel(importanceKey),
    useStateKey,
    useStateLabel: useStateToLabel(useStateKey),
    score,
    healthKey,
    healthLabel,
    statusKey,
    statusLabel,
    inspectAt,
    inspectTime: formatEqLedgerTime(inspectAt),
    nextMaintainAt,
    nextMaintainLabel: formatEqLedgerTime(nextMaintainAt),
    owner: params.owner.trim(),
    phoneMask: `139****${suffix}`,
    remainMaintainLabel,
    remainDanger: nextMaintainAt < anchor || (daysToMv >= 0 && daysToMv <= 7),
    steps,
    primaryKind: nextMaintainAt < anchor || (daysToMv >= 0 && daysToMv <= 3) ? "booking" : "",
  };
}

function equipmentLedgerCodesSet() {
  return new Set(equipmentLedgerAllRows.value.map((r) => r.code));
}

const equipmentLedgerAddModalOpen = ref(false);
const equipmentLedgerEditingId = ref(null);

const equipmentLedgerAddForm = ref({
  code: "",
  name: "",
  ledgerKindKey: "production",
  modelSpec: "",
  manufacturer: "",
  purchaseLocal: "",
  productionLocal: "",
  techParams: "",
  ratedMetrics: "",
  maintainCycleDays: 90,
  area: "",
  type: "",
  importanceKey: "normal",
  useStateKey: "in_use",
  score: 82,
  inspectLocal: "",
  owner: "",
  phoneSuffix: "5620",
});

const equipmentLedgerAreaOptions = ["冲压车间", "焊接车间", "原料仓储", "危化库", "配电室", "锅炉房"];
const equipmentLedgerTypeOptions = ["冲压设备", "焊切设备", "输送设备", "起重设备", "锅炉", "泵站"];

function getDefaultEquipmentLedgerForm() {
  const now = new Date(EQ_LEDGER_ANCHOR_MS);
  const pad = (n) => String(n).padStart(2, "0");
  return {
    code: "",
    name: "",
    ledgerKindKey: "production",
    modelSpec: "",
    manufacturer: "",
    purchaseLocal: formatEqLedgerDateOnly(EQ_LEDGER_ANCHOR_MS - 120 * 86400000),
    productionLocal: formatEqLedgerDateOnly(EQ_LEDGER_ANCHOR_MS - 90 * 86400000),
    techParams: "",
    ratedMetrics: "",
    maintainCycleDays: 90,
    area: equipmentLedgerAreaOptions[0],
    type: equipmentLedgerTypeOptions[0],
    importanceKey: "normal",
    useStateKey: "in_use",
    score: 82,
    inspectLocal: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(
      now.getMinutes()
    )}`,
    owner: "",
    phoneSuffix: "5620",
  };
}

function openEquipmentLedgerAddModal() {
  equipmentLedgerEditingId.value = null;
  equipmentLedgerAddForm.value = getDefaultEquipmentLedgerForm();
  equipmentLedgerAddModalOpen.value = true;
}

function openEquipmentLedgerEditModal(row) {
  equipmentLedgerEditingId.value = row.id;
  const suf = String(row.phoneMask || "").replace(/\D/g, "").slice(-4).padStart(4, "0") || "5620";
  const ins = new Date(row.inspectAt);
  const pad = (n) => String(n).padStart(2, "0");
  equipmentLedgerAddForm.value = {
    code: row.code,
    name: row.name,
    ledgerKindKey: row.ledgerKindKey || "production",
    modelSpec: row.modelSpec && row.modelSpec !== "—" ? row.modelSpec : "",
    manufacturer: row.manufacturer && row.manufacturer !== "—" ? row.manufacturer : "",
    purchaseLocal: row.purchaseAt ? formatEqLedgerDateOnly(row.purchaseAt) : "",
    productionLocal: row.productionAt ? formatEqLedgerDateOnly(row.productionAt) : "",
    techParams: row.techParams && row.techParams !== "—" ? row.techParams : "",
    ratedMetrics: row.ratedMetrics && row.ratedMetrics !== "—" ? row.ratedMetrics : "",
    maintainCycleDays: row.maintainCycleDays ?? 90,
    area: row.area,
    type: row.type,
    importanceKey: row.importanceKey || "normal",
    useStateKey: row.useStateKey || "in_use",
    score: row.score,
    inspectLocal: `${ins.getFullYear()}-${pad(ins.getMonth() + 1)}-${pad(ins.getDate())}T${pad(ins.getHours())}:${pad(
      ins.getMinutes()
    )}`,
    owner: row.owner,
    phoneSuffix: suf,
  };
  equipmentLedgerAddModalOpen.value = true;
}

function closeEquipmentLedgerAddModal() {
  equipmentLedgerAddModalOpen.value = false;
  equipmentLedgerEditingId.value = null;
}

function submitEquipmentLedgerForm() {
  const f = equipmentLedgerAddForm.value;
  const code = f.code.trim();
  const name = f.name.trim();
  if (!code || !name) {
    showMessage("请填写设备编号与设备名称", "error");
    return;
  }
  const owner = f.owner.trim();
  if (!owner) {
    showMessage("请填写责任人", "error");
    return;
  }
  const editingId = equipmentLedgerEditingId.value;
  const codes = equipmentLedgerCodesSet();
  if (!editingId && codes.has(code)) {
    showMessage("设备编号已存在，请更换编号", "error");
    return;
  }
  if (editingId) {
    const old = equipmentLedgerAllRows.value.find((r) => r.id === editingId);
    if (old && old.code !== code && codes.has(code)) {
      showMessage("设备编号已存在，请更换编号", "error");
      return;
    }
  }
  const row = buildEquipmentLedgerRowFromInput({
    id: editingId || undefined,
    code,
    name,
    ledgerKindKey: f.ledgerKindKey,
    modelSpec: f.modelSpec,
    manufacturer: f.manufacturer,
    purchaseAt: dateOnlyInputToMs(f.purchaseLocal),
    productionAt: dateOnlyInputToMs(f.productionLocal),
    techParams: f.techParams,
    ratedMetrics: f.ratedMetrics,
    maintainCycleDays: f.maintainCycleDays,
    area: f.area || equipmentLedgerAreaOptions[0],
    type: f.type || equipmentLedgerTypeOptions[0],
    importanceKey: f.importanceKey,
    useStateKey: f.useStateKey,
    score: f.score,
    inspectAt: localDatetimeValueToMs(f.inspectLocal),
    owner,
    phoneSuffix: f.phoneSuffix,
  });
  if (editingId) {
    const idx = equipmentLedgerAllRows.value.findIndex((r) => r.id === editingId);
    if (idx !== -1) {
      equipmentLedgerAllRows.value.splice(idx, 1, row);
    }
    showMessage(`已保存「${row.name}」台账（${row.code}）`);
  } else {
    equipmentLedgerAllRows.value = [row, ...equipmentLedgerAllRows.value];
    showMessage(`已新增设备「${row.name}」（${row.code}），一台一档已建档`);
  }
  equipmentLedgerAddModalOpen.value = false;
  equipmentLedgerEditingId.value = null;
  queryEquipmentLedgerList();
}

function deleteEquipmentLedgerRow(row) {
  const ok = window.confirm(`确认删除设备「${row.name}」（${row.code}）？删除后不可恢复。`);
  if (!ok) return;
  equipmentLedgerAllRows.value = equipmentLedgerAllRows.value.filter((r) => r.id !== row.id);
  queryEquipmentLedgerList();
  showMessage("已删除该台账记录");
}

function handleEquipmentLedgerAdd() {
  openEquipmentLedgerAddModal();
}

function parseEquipmentLedgerCsvRaw(text) {
  const src = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let field = "";
  let i = 0;
  let inQuotes = false;
  while (i < src.length) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === ",") {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
      continue;
    }
    if (c === "\r") {
      i++;
      continue;
    }
    field += c;
    i++;
  }
  row.push(field);
  if (row.some((cell) => String(cell).length > 0)) rows.push(row);
  return rows;
}

const IMPORT_LEDGER_COL = {
  设备编号: "code",
  设备名称: "name",
  设备分类: "ledgerKindLabel",
  重要程度: "importanceLabel",
  使用状态: "useStateLabel",
  安装区域: "area",
  工艺类型: "type",
  设备类型: "type",
  型号规格: "modelSpec",
  生产厂家: "manufacturer",
  采购日期: "purchaseDate",
  投产日期: "productionDate",
  技术参数: "techParams",
  额定运行指标: "ratedMetrics",
  维保周期天: "maintainCycleDays",
  健康评分: "score",
  健康评价: "healthLabelSkip",
  运行状态: "statusSkip",
  上次检验: "inspectTime",
  维保余量: "marginSkip",
  责任人: "owner",
};

const equipmentLedgerImportModalOpen = ref(false);
const equipmentLedgerImportFileName = ref("");
const equipmentLedgerImportPreview = ref([]);
const equipmentLedgerImportError = ref("");

function openEquipmentLedgerImportModal() {
  equipmentLedgerImportFileName.value = "";
  equipmentLedgerImportPreview.value = [];
  equipmentLedgerImportError.value = "";
  equipmentLedgerImportModalOpen.value = true;
}

function closeEquipmentLedgerImportModal() {
  equipmentLedgerImportModalOpen.value = false;
}

function handleEquipmentLedgerBatchImport() {
  openEquipmentLedgerImportModal();
}

function mapLedgerImportHeader(cell) {
  const h = String(cell || "")
    .trim()
    .replace(/^\uFEFF/, "");
  return IMPORT_LEDGER_COL[h] || null;
}

function onEquipmentLedgerImportFileChange(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  equipmentLedgerImportError.value = "";
  equipmentLedgerImportPreview.value = [];
  equipmentLedgerImportFileName.value = "";
  if (!file) return;
  equipmentLedgerImportFileName.value = file.name;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = String(reader.result || "");
      const table = parseEquipmentLedgerCsvRaw(text);
      if (!table.length) {
        equipmentLedgerImportError.value = "未能解析出有效行";
        return;
      }
      const header = table[0].map((x) => String(x).trim());
      const colIndex = {};
      header.forEach((h, idx) => {
        const key = mapLedgerImportHeader(h);
        if (key && !key.endsWith("Skip")) colIndex[key] = idx;
      });
      if (colIndex.code === undefined || colIndex.name === undefined) {
        equipmentLedgerImportError.value = "表头需包含「设备编号」「设备名称」（可与导出模板一致）";
        return;
      }
      const preview = [];
      const existing = equipmentLedgerCodesSet();
      for (let r = 1; r < table.length; r++) {
        const line = table[r];
        const get = (k) => {
          const i = colIndex[k];
          return i === undefined ? "" : String(line[i] ?? "").trim();
        };
        const code = get("code");
        const name = get("name");
        if (!code && !name) continue;
        if (!code || !name) {
          preview.push({ code: code || "—", name: name || "—", error: "编号或名称缺失", skip: true });
          continue;
        }
        if (existing.has(code)) {
          preview.push({ code, name, error: "编号已存在", skip: true });
          continue;
        }
        const score = Number(get("score")) || 75;
        const inspectAt = parseEquipmentLedgerInspectMs(get("inspectTime"));
        const purchaseRaw = get("purchaseDate");
        const productionRaw = get("productionDate");
        const mcd = Number(get("maintainCycleDays")) || 90;
        preview.push({
          code,
          name,
          area: get("area") || "未分区",
          type: get("type") || "通用设备",
          ledgerKindLabel: get("ledgerKindLabel"),
          importanceLabel: get("importanceLabel"),
          useStateLabel: get("useStateLabel"),
          modelSpec: get("modelSpec"),
          manufacturer: get("manufacturer"),
          purchaseDate: purchaseRaw,
          productionDate: productionRaw,
          techParams: get("techParams"),
          ratedMetrics: get("ratedMetrics"),
          maintainCycleDays: mcd,
          score,
          inspectAt,
          inspectTime: formatEqLedgerTime(inspectAt),
          owner: get("owner") || "待定",
          skip: false,
        });
        existing.add(code);
      }
      if (!preview.length) {
        equipmentLedgerImportError.value = "没有可导入的数据行";
        return;
      }
      equipmentLedgerImportPreview.value = preview;
    } catch (e) {
      equipmentLedgerImportError.value = "文件解析失败，请使用 UTF-8 CSV";
    }
  };
  reader.readAsText(file, "UTF-8");
}

function parseLedgerDateFlexible(s) {
  if (!s || !String(s).trim()) return EQ_LEDGER_ANCHOR_MS;
  const t = String(s).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return dateOnlyInputToMs(t);
  return parseEquipmentLedgerInspectMs(t);
}

function confirmEquipmentLedgerImport() {
  const list = equipmentLedgerImportPreview.value.filter((p) => !p.skip);
  if (!list.length) {
    showMessage("没有可导入的有效行", "error");
    return;
  }
  const newRows = list.map((p, idx) =>
    buildEquipmentLedgerRowFromInput({
      id: `eq-ledger-import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: p.code,
      name: p.name,
      ledgerKindKey: normalizeLedgerKindKey(p.ledgerKindLabel),
      importanceKey: normalizeImportanceKey(p.importanceLabel),
      useStateKey: normalizeUseStateKey(p.useStateLabel),
      modelSpec: p.modelSpec || "",
      manufacturer: p.manufacturer || "",
      purchaseAt: parseLedgerDateFlexible(p.purchaseDate),
      productionAt: parseLedgerDateFlexible(p.productionDate),
      techParams: p.techParams || "",
      ratedMetrics: p.ratedMetrics || "",
      maintainCycleDays: p.maintainCycleDays || 90,
      area: p.area,
      type: p.type,
      score: p.score,
      inspectAt: p.inspectAt,
      owner: p.owner,
      phoneSuffix: String(5620 + (idx % 80)).padStart(4, "0").slice(-4),
    })
  );
  equipmentLedgerAllRows.value = [...newRows, ...equipmentLedgerAllRows.value];
  equipmentLedgerImportModalOpen.value = false;
  queryEquipmentLedgerList();
  showMessage(`成功导入 ${newRows.length} 条设备台账`);
}

const equipmentLedgerExportModalOpen = ref(false);
const equipmentLedgerExportScope = ref("filtered");

function openEquipmentLedgerExportModal() {
  equipmentLedgerExportScope.value = "filtered";
  equipmentLedgerExportModalOpen.value = true;
}

function closeEquipmentLedgerExportModal() {
  equipmentLedgerExportModalOpen.value = false;
}

function handleEquipmentLedgerBatchExport() {
  openEquipmentLedgerExportModal();
}

function downloadEquipmentLedgerCsv(rows) {
  const headers = [
    "设备编号",
    "设备名称",
    "设备分类",
    "重要程度",
    "使用状态",
    "安装区域",
    "工艺类型",
    "型号规格",
    "生产厂家",
    "采购日期",
    "投产日期",
    "技术参数",
    "额定运行指标",
    "维保周期天",
    "健康评分",
    "健康评价",
    "运行状态",
    "上次检验",
    "维保余量",
    "责任人",
  ];
  const lines = [headers.map(escapeEquipmentLedgerCsvCell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.code,
        r.name,
        r.ledgerKindLabel || ledgerKindToLabel(r.ledgerKindKey),
        r.importanceLabel || importanceToLabel(r.importanceKey),
        r.useStateLabel || useStateToLabel(r.useStateKey),
        r.area,
        r.type,
        r.modelSpec,
        r.manufacturer,
        r.purchaseDateLabel || formatEqLedgerDateOnly(r.purchaseAt),
        r.productionDateLabel || formatEqLedgerDateOnly(r.productionAt),
        r.techParams,
        r.ratedMetrics,
        r.maintainCycleDays ?? 90,
        r.score,
        r.healthLabel,
        r.statusLabel,
        r.inspectTime,
        r.remainMaintainLabel,
        r.owner,
      ]
        .map(escapeEquipmentLedgerCsvCell)
        .join(",")
    );
  }
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `设备健康台账_${new Date().toISOString().slice(0, 10)}.csv`;
  a.rel = "noopener";
  a.click();
  URL.revokeObjectURL(url);
}

function confirmEquipmentLedgerExport() {
  const rows =
    equipmentLedgerExportScope.value === "all"
      ? [...equipmentLedgerAllRows.value].sort((a, b) => b.inspectAt - a.inspectAt)
      : equipmentLedgerFilteredRows.value;
  if (!rows.length) {
    showMessage("当前没有可导出的数据", "error");
    return;
  }
  downloadEquipmentLedgerCsv(rows);
  equipmentLedgerExportModalOpen.value = false;
  const scopeTip = equipmentLedgerExportScope.value === "all" ? "全部台账" : "当前查询结果";
  showMessage(`已导出 ${rows.length} 条（${scopeTip}）`);
}

watch(
  equipmentLedgerFilteredRows,
  () => {
    const tp = Math.max(1, Math.ceil(equipmentLedgerFilteredTotal.value / equipmentLedgerPagination.value.pageSize));
    if (equipmentLedgerPagination.value.page > tp) {
      equipmentLedgerPagination.value.page = tp;
    }
  },
  { deep: true }
);

const EQUIPMENT_OPERATION_TIME_OPTIONS = [
  { key: "24h", label: "近24小时" },
  { key: "7d", label: "近7天" },
];

const equipmentOperationDevices = [
  { id: "d1", label: "冲压车间-1号机 (SC-2026-001)" },
  { id: "d2", label: "焊接车间-3号线 (HJ-2026-015)" },
];

const equipmentOperationDemoByDevice = {
  d1: {
    abnormalMetricCount: 2,
    warningMetricCount: 1,
    score: 75,
    scoreLabel: "异常",
    scoreTone: "danger",
    kpis: [
      {
        key: "temp",
        name: "运行温度",
        unit: "°C",
        value: 89,
        range: "0–80",
        offsetPct: 11.25,
        tone: "danger",
      },
      {
        key: "press",
        name: "运行压力",
        unit: "MPa",
        value: 9.8,
        range: "0–10",
        offsetPct: 8.0,
        tone: "warn",
      },
      {
        key: "rpm",
        name: "运行转速",
        unit: "r/min",
        value: 1480,
        range: "1450–1500",
        normalText: "正常",
        tone: "ok",
      },
      {
        key: "vib",
        name: "振动值",
        unit: "mm/s",
        value: 8.5,
        range: "0–7.1",
        offsetPct: 19.7,
        tone: "danger",
      },
      {
        key: "amp",
        name: "运行电流",
        unit: "A",
        value: 285,
        range: "250–300",
        normalText: "正常",
        tone: "ok",
      },
      {
        key: "volt",
        name: "运行电压",
        unit: "V",
        value: 382,
        range: "380±5%",
        normalText: "正常",
        tone: "ok",
      },
    ],
    alerts: [
      {
        id: "a1",
        level: "critical",
        title: "设备运行温度异常",
        time: "2026-03-30 12:45:23",
        detail: "温度值 89°C",
        owner: personAt(0).name,
        phone: "138****5620",
        action: "handle",
      },
      {
        id: "a2",
        level: "critical",
        title: "设备振动值异常",
        time: "2026-03-30 12:30:15",
        detail: "振动值 8.5mm/s",
        owner: personAt(0).name,
        phone: "138****5620",
        action: "handle",
      },
      {
        id: "a3",
        level: "warn",
        title: "设备运行压力接近阈值",
        time: "2026-03-30 12:20:45",
        detail: "压力值 9.8MPa",
        owner: personAt(0).name,
        phone: "138****5620",
        action: "view",
      },
    ],
    chartTemp: [72, 74, 76, 82, 89],
    chartPress: [8.2, 8.5, 8.9, 9.4, 9.8],
    chartVib: [6.2, 6.5, 7.1, 7.8, 8.5],
    chartRpm: [1495, 1488, 1482, 1481, 1480],
    chartLabels: ["00:00", "04:00", "08:00", "12:00", "当前"],
    comparisonViews: {
      current: {
        rows: [
          {
            period: "00:00–08:00",
            temp: { v: 76, s: "ok" },
            press: { v: 8.6, s: "ok" },
            rpm: { v: 1492, s: "ok" },
            vib: { v: 6.4, s: "ok" },
            amp: { v: 268, s: "ok" },
            volt: { v: 381, s: "ok" },
            efficiency: 94,
            score: 92,
            scoreTone: "ok",
          },
          {
            period: "08:00–当前",
            temp: { v: 89, s: "bad" },
            press: { v: 9.8, s: "warn" },
            rpm: { v: 1480, s: "ok" },
            vib: { v: 8.5, s: "bad" },
            amp: { v: 285, s: "ok" },
            volt: { v: 382, s: "ok" },
            efficiency: 78,
            score: 75,
            scoreTone: "bad",
          },
        ],
        conclusion:
          "数据分析结论：设备在高负荷生产时段（08:00–当前）出现温度与振动指标异常抬升，运行效率下降约 17%，性能评分降至 75 分（异常区间）。建议尽快停机检查润滑与轴承磨损情况，并结合维保计划安排复检。",
      },
      history: {
        rows: [
          {
            period: "近30日同班次均值",
            temp: { v: 77, s: "ok" },
            press: { v: 8.9, s: "ok" },
            rpm: { v: 1488, s: "ok" },
            vib: { v: 6.9, s: "ok" },
            amp: { v: 272, s: "ok" },
            volt: { v: 381, s: "ok" },
            efficiency: 89,
            score: 86,
            scoreTone: "warn",
          },
          {
            period: "近90日全天均值",
            temp: { v: 74, s: "ok" },
            press: { v: 8.5, s: "ok" },
            rpm: { v: 1490, s: "ok" },
            vib: { v: 6.2, s: "ok" },
            amp: { v: 270, s: "ok" },
            volt: { v: 381, s: "ok" },
            efficiency: 91,
            score: 88,
            scoreTone: "ok",
          },
        ],
        conclusion:
          "数据分析结论：与历史统计对比，当前负荷段的温度与振动峰值高于近30日同班次平均水平，负荷冲高特征明显；建议结合工单复核轴承润滑周期与冷却换热效果。",
      },
      standard: {
        rows: [
          {
            period: "手册额定工况",
            temp: { v: 72, s: "ok" },
            press: { v: 8.5, s: "ok" },
            rpm: { v: 1495, s: "ok" },
            vib: { v: 6.0, s: "ok" },
            amp: { v: 275, s: "ok" },
            volt: { v: 380, s: "ok" },
            efficiency: 92,
            score: 90,
            scoreTone: "ok",
          },
          {
            period: "允许上限（预警阈值）",
            temp: { v: 80, s: "warn" },
            press: { v: 10.0, s: "warn" },
            rpm: { v: 1500, s: "ok" },
            vib: { v: 7.1, s: "warn" },
            amp: { v: 300, s: "ok" },
            volt: { v: 399, s: "warn" },
            efficiency: 85,
            score: 82,
            scoreTone: "warn",
          },
        ],
        conclusion:
          "数据分析结论：当前实测若干指标已超过手册额定工况下的允许上限（预警口径），其中温度、振动接近或突破阈值带，应按标准作业程序安排停机检查与复检。",
      },
    },
  },
  d2: {
    abnormalMetricCount: 0,
    warningMetricCount: 0,
    score: 92,
    scoreLabel: "正常",
    scoreTone: "ok",
    kpis: [
      {
        key: "temp",
        name: "运行温度",
        unit: "°C",
        value: 62,
        range: "0–80",
        normalText: "正常",
        tone: "ok",
      },
      {
        key: "press",
        name: "运行压力",
        unit: "MPa",
        value: 7.2,
        range: "0–10",
        normalText: "正常",
        tone: "ok",
      },
      {
        key: "rpm",
        name: "运行转速",
        unit: "r/min",
        value: 1488,
        range: "1450–1500",
        normalText: "正常",
        tone: "ok",
      },
      {
        key: "vib",
        name: "振动值",
        unit: "mm/s",
        value: 4.2,
        range: "0–7.1",
        normalText: "正常",
        tone: "ok",
      },
      {
        key: "amp",
        name: "运行电流",
        unit: "A",
        value: 262,
        range: "250–300",
        normalText: "正常",
        tone: "ok",
      },
      {
        key: "volt",
        name: "运行电压",
        unit: "V",
        value: 381,
        range: "380±5%",
        normalText: "正常",
        tone: "ok",
      },
    ],
    alerts: [],
    chartTemp: [60, 61, 62, 61, 62],
    chartPress: [7.0, 7.1, 7.2, 7.15, 7.2],
    chartVib: [3.8, 4.0, 4.1, 4.15, 4.2],
    chartRpm: [1490, 1489, 1488, 1489, 1488],
    chartLabels: ["00:00", "04:00", "08:00", "12:00", "当前"],
    comparisonViews: {
      current: {
        rows: [
          {
            period: "00:00–12:00",
            temp: { v: 61, s: "ok" },
            press: { v: 7.1, s: "ok" },
            rpm: { v: 1489, s: "ok" },
            vib: { v: 4.0, s: "ok" },
            amp: { v: 260, s: "ok" },
            volt: { v: 381, s: "ok" },
            efficiency: 96,
            score: 93,
            scoreTone: "ok",
          },
          {
            period: "12:00–当前",
            temp: { v: 62, s: "ok" },
            press: { v: 7.2, s: "ok" },
            rpm: { v: 1488, s: "ok" },
            vib: { v: 4.2, s: "ok" },
            amp: { v: 262, s: "ok" },
            volt: { v: 381, s: "ok" },
            efficiency: 95,
            score: 92,
            scoreTone: "ok",
          },
        ],
        conclusion:
          "数据分析结论：当前时段各工况参数稳定在标准带内，性能评分保持在正常区间，可持续观察并与历史基线对比。",
      },
      history: {
        rows: [
          {
            period: "近30日同班次均值",
            temp: { v: 61, s: "ok" },
            press: { v: 7.08, s: "ok" },
            rpm: { v: 1489, s: "ok" },
            vib: { v: 3.95, s: "ok" },
            amp: { v: 259, s: "ok" },
            volt: { v: 381, s: "ok" },
            efficiency: 96,
            score: 94,
            scoreTone: "ok",
          },
          {
            period: "近90日全天均值",
            temp: { v: 60.5, s: "ok" },
            press: { v: 7.05, s: "ok" },
            rpm: { v: 1490, s: "ok" },
            vib: { v: 3.9, s: "ok" },
            amp: { v: 258, s: "ok" },
            volt: { v: 381, s: "ok" },
            efficiency: 96,
            score: 93,
            scoreTone: "ok",
          },
        ],
        conclusion:
          "数据分析结论：与历史均值对比，当前波动处于正常噪声范围内，指标随班次变化与统计规律一致，可持续跟踪。",
      },
      standard: {
        rows: [
          {
            period: "手册额定工况",
            temp: { v: 65, s: "ok" },
            press: { v: 7.5, s: "ok" },
            rpm: { v: 1492, s: "ok" },
            vib: { v: 5.0, s: "ok" },
            amp: { v: 265, s: "ok" },
            volt: { v: 380, s: "ok" },
            efficiency: 94,
            score: 91,
            scoreTone: "ok",
          },
          {
            period: "允许上限（预警阈值）",
            temp: { v: 80, s: "warn" },
            press: { v: 10.0, s: "warn" },
            rpm: { v: 1520, s: "ok" },
            vib: { v: 7.1, s: "warn" },
            amp: { v: 300, s: "ok" },
            volt: { v: 399, s: "warn" },
            efficiency: 88,
            score: 85,
            scoreTone: "warn",
          },
        ],
        conclusion:
          "数据分析结论：当前实测相对手册额定值仍有裕量，距离预警阈值保留安全余量，可按周期维保维持运行。",
      },
    },
  },
};

const equipmentOperationDeviceId = ref(equipmentOperationDevices[0].id);

const equipmentPredictiveGenPlanDeviceLabel = computed(
  () => equipmentOperationDevices.find((d) => d.id === equipmentOperationDeviceId.value)?.label || ""
);
const equipmentOperationTimePreset = ref("24h");
const equipmentOperationCompareMode = ref("current");
const equipmentOperationAnalysisModalOpen = ref(false);
const equipmentOperationAnalysisContext = ref(null);

const equipmentOperationSnapshot = computed(() => {
  const raw = equipmentOperationDemoByDevice[equipmentOperationDeviceId.value];
  return raw || equipmentOperationDemoByDevice.d1;
});

const equipmentOperationComparisonView = computed(() => {
  const s = equipmentOperationSnapshot.value;
  const mode = equipmentOperationCompareMode.value;
  const key = mode === "history" ? "history" : mode === "standard" ? "standard" : "current";
  return s.comparisonViews?.[key] ?? { rows: [], conclusion: "" };
});

function eqOpValueToY(value, yMin, yMax, bottomY = 46, topY = 8) {
  const t = (Number(value) - yMin) / (yMax - yMin || 1);
  return bottomY - Math.min(1, Math.max(0, t)) * (bottomY - topY);
}

function eqOpAxisTicks(yMin, yMax, tickCount = 5) {
  const n = Math.max(2, tickCount);
  const lo = Number(yMin);
  const hi = Number(yMax);
  const rows = [];
  for (let i = 0; i < n; i++) {
    const value = lo + ((hi - lo) * i) / (n - 1);
    rows.push({ value, y: eqOpValueToY(value, lo, hi) });
  }
  return rows;
}

function eqOpSeriesToPoints(values, yMin, yMax, bottomY = 46, topY = 8) {
  if (!values?.length) return "";
  const n = values.length;
  return values
    .map((v, i) => {
      const x = n === 1 ? 50 : (i / (n - 1)) * 100;
      const t = (Number(v) - yMin) / (yMax - yMin || 1);
      const y = bottomY - Math.min(1, Math.max(0, t)) * (bottomY - topY);
      return `${x},${y}`;
    })
    .join(" ");
}

const equipmentOperationChartPack = computed(() => {
  const s = equipmentOperationSnapshot.value;
  const tMin = Math.min(...s.chartTemp) - 2;
  const tMax = Math.max(...s.chartTemp) + 2;
  const pMin = Math.min(...s.chartPress) - 0.3;
  const pMax = Math.max(...s.chartPress) + 0.3;
  const vMin = Math.min(...s.chartVib) - 0.5;
  const vMax = Math.max(...s.chartVib) + 0.5;
  const rMin = Math.min(...s.chartRpm) - 5;
  const rMax = Math.max(...s.chartRpm) + 5;
  return {
    tempPoints: eqOpSeriesToPoints(s.chartTemp, tMin, tMax),
    pressPoints: eqOpSeriesToPoints(s.chartPress, pMin, pMax),
    vibPoints: eqOpSeriesToPoints(s.chartVib, vMin, vMax),
    rpmPoints: eqOpSeriesToPoints(s.chartRpm, rMin, rMax),
    tempThresholdY: eqOpSeriesToPoints([80, 80, 80, 80, 80], tMin, tMax),
    scales: {
      temp: { min: tMin, max: tMax },
      press: { min: pMin, max: pMax },
      vib: { min: vMin, max: vMax },
      rpm: { min: rMin, max: rMax },
    },
    axisTicks: {
      temp: eqOpAxisTicks(tMin, tMax),
      press: eqOpAxisTicks(pMin, pMax),
      vib: eqOpAxisTicks(vMin, vMax),
      rpm: eqOpAxisTicks(rMin, rMax),
    },
    labels: s.chartLabels,
  };
});

function equipmentOperationScoreMarkerPct(score) {
  const n = Number(score);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

function refreshEquipmentOperationData() {
  showMessage("已刷新工况与预警数据", "success");
}

function openEquipmentOperationAnalysisModal(alert) {
  equipmentOperationAnalysisContext.value = alert;
  equipmentOperationCompareMode.value = "current";
  equipmentOperationAnalysisModalOpen.value = true;
}

function closeEquipmentOperationAnalysisModal() {
  equipmentOperationAnalysisModalOpen.value = false;
  equipmentOperationAnalysisContext.value = null;
}

function equipmentOperationCellStatusLabel(cell) {
  if (cell.s === "ok") return "（正常）";
  if (cell.s === "warn") return "（预警）";
  return "（异常）";
}

function equipmentOperationKpiValueClass(tone) {
  if (tone === "danger") return "eq-op-kpi-value--danger";
  if (tone === "warn") return "eq-op-kpi-value--warn";
  return "eq-op-kpi-value--ok";
}

function equipmentOperationScoreBarClass(tone) {
  if (tone === "danger") return "eq-op-score-fill--danger";
  if (tone === "warn") return "eq-op-score-fill--warn";
  return "eq-op-score-fill--ok";
}

const equipmentFaultFeatureTimeOptions = EQUIPMENT_OPERATION_TIME_OPTIONS;

const equipmentFaultFeatureDemoByDevice = {
  d1: {
    severeCount: 1,
    majorCount: 1,
    minorCount: 2,
    riskScore: 86,
    riskTone: "danger",
    faults: [
      {
        id: "ff1",
        location: "主轴轴承",
        level: "severe",
        levelLabel: "严重故障",
        typeLabel: "疲劳磨损",
        lines: [
          "特征频率 128.5 Hz（匹配度 98%）",
          "振动幅值 8.5 mm/s（超限 19.7%）",
          "故障程度 78%（建议立即更换）",
        ],
      },
      {
        id: "ff2",
        location: "润滑系统",
        level: "major",
        levelLabel: "较大故障",
        typeLabel: "润滑油劣化",
        lines: [
          "特征温度 89°C（超限 11.25%）",
          "粘度 180 cSt（超限约 20%）",
          "故障程度 65%（建议尽快保养）",
        ],
      },
      {
        id: "ff3",
        location: "冷却系统",
        level: "minor",
        levelLabel: "轻微故障",
        typeLabel: "散热能力下降",
        lines: [
          "温差 2°C（标准约 5°C）",
          "流量 1.8 L/min（略偏低）",
          "故障程度 35%（建议清洗维护）",
        ],
      },
      {
        id: "ff4",
        location: "轴端密封件",
        level: "minor",
        levelLabel: "轻微故障",
        typeLabel: "轻微渗漏",
        lines: ["压降 0.2 MPa", "泄漏约 5 mL/h", "故障程度 28%（可计划更换）"],
      },
    ],
    spectrumInsight:
      "算法已自动提取故障特征频率 128.5 Hz，匹配主轴轴承故障特征库，置信度 98%。",
    spectrumFreqs: [20, 45, 70, 95, 128.5, 150, 175, 200],
    spectrumAmplitudes: [1.2, 2.5, 3.8, 5.1, 8.4, 4.7, 3.1, 2.1],
    spectrumThreshold: 7,
    fusionInsight: "融合 12 路监测数据（振动、温度、压力、电流等），综合判定故障类型与严重度。",
    radarLabels: ["振动幅值", "温度值", "压力值", "转速稳定性", "电流波动", "润滑状态", "噪声", "温升速率"],
    radarNormal: [0.48, 0.48, 0.48, 0.48, 0.48, 0.48, 0.48, 0.48],
    radarCurrent: [0.92, 0.88, 0.62, 0.42, 0.7, 0.84, 0.52, 0.9],
  },
  d2: {
    severeCount: 0,
    majorCount: 0,
    minorCount: 1,
    riskScore: 28,
    riskTone: "ok",
    faults: [
      {
        id: "ffx",
        location: "输送带张紧",
        level: "minor",
        levelLabel: "轻微故障",
        typeLabel: "张力略低",
        lines: ["张力偏差 +3%（允许 ±5%）", "故障程度 18%（建议观察）"],
      },
    ],
    spectrumInsight: "频谱能量分布平稳，未见显著特征峰超出阈值带。",
    spectrumFreqs: [20, 45, 70, 95, 128.5, 150, 175, 200],
    spectrumAmplitudes: [0.8, 1.0, 1.1, 1.2, 1.4, 1.0, 0.9, 0.85],
    spectrumThreshold: 7,
    fusionInsight: "多源特征融合显示整体处于正常波动区间，可持续跟踪。",
    radarLabels: ["振动幅值", "温度值", "压力值", "转速稳定性", "电流波动", "润滑状态", "噪声", "温升速率"],
    radarNormal: [0.48, 0.48, 0.48, 0.48, 0.48, 0.48, 0.48, 0.48],
    radarCurrent: [0.42, 0.45, 0.44, 0.5, 0.43, 0.46, 0.41, 0.44],
  },
};

const equipmentFaultFeatureDeviceId = ref("d1");
const equipmentFaultFeatureTimePreset = ref("24h");

const equipmentFaultFeatureSnapshot = computed(() => {
  const raw = equipmentFaultFeatureDemoByDevice[equipmentFaultFeatureDeviceId.value];
  return raw || equipmentFaultFeatureDemoByDevice.d1;
});

function faultFeatureRadarPolygon(values, cx, cy, rMax) {
  const n = values.length;
  const pts = values.map((v, i) => {
    const t = Math.min(1, Math.max(0, Number(v)));
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const r = rMax * t;
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
  });
  return pts.join(" ");
}

const equipmentFaultFeatureRadarPack = computed(() => {
  const s = equipmentFaultFeatureSnapshot.value;
  const cx = 100;
  const cy = 100;
  const rMax = 78;
  const n = s.radarLabels.length;
  const ringPolygon = (radius) =>
    Array.from({ length: n }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`;
    }).join(" ");
  const axes = s.radarLabels.map((label, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return {
      label,
      x2: cx + rMax * Math.cos(angle),
      y2: cy + rMax * Math.sin(angle),
      lx: cx + (rMax + 14) * Math.cos(angle),
      ly: cy + (rMax + 14) * Math.sin(angle),
    };
  });
  return {
    cx,
    cy,
    rMax,
    gridRingPolygons: [0.25, 0.5, 0.75, 1].map((t) => ringPolygon(rMax * t)),
    axes,
    polyNormal: faultFeatureRadarPolygon(s.radarNormal, cx, cy, rMax),
    polyCurrent: faultFeatureRadarPolygon(s.radarCurrent, cx, cy, rMax),
  };
});

const equipmentFaultFeatureSpectrumPack = computed(() => {
  const s = equipmentFaultFeatureSnapshot.value;
  const n = s.spectrumAmplitudes.length;
  const maxAmp = 10;
  const W = 400;
  const H = 132;
  const padL = 50;
  const padR = 18;
  const padB = 38;
  const padT = 6;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const baseY = padT + plotH;
  const plotRight = W - padR;
  const barW = Math.max(2, plotW / n - 5);
  const gap = 5;
  const bars = s.spectrumAmplitudes.map((v, i) => {
    const x = padL + (i * plotW) / n + gap / 2;
    const h = (v / maxAmp) * plotH;
    const y = baseY - h;
    const fv = Number(s.spectrumFreqs[i]);
    const peak = Math.abs(fv - 128.5) < 0.2;
    return { x, y, h, w: barW, peak, freq: s.spectrumFreqs[i], amp: v };
  });
  const thrY = baseY - (s.spectrumThreshold / maxAmp) * plotH;
  const yTicks = Array.from({ length: 11 }, (_, i) => {
    const v = i;
    return { v, y: baseY - (v / maxAmp) * plotH };
  });
  const yMid = padT + plotH / 2;
  const xTitleY = H - 5;
  const freqLabelY = baseY + 14;
  return {
    W,
    H,
    baseY,
    padL,
    padR,
    padT,
    plotW,
    plotH,
    plotRight,
    bars,
    thrY,
    maxAmp,
    yTicks,
    yMid,
    xTitleY,
    freqLabelY,
    axisX0: padL,
  };
});

function runEquipmentFaultFeatureAnalysis() {
  showMessage("已完成特征提取与智能分析，下方图表与结论已更新。", "success");
}

function equipmentFaultFeatureDetailHint(card) {
  showMessage(`查看「${card.location}」诊断明细与证据链`, "success");
}

const faultAnalysisHistoryFilter = ref("all");

const faultAnalysisHistoryByDevice = {
  d1: [
    {
      id: "FJ20230328001",
      time: "2026-03-28 08:42",
      location: "主轴总成",
      type: "轴承磨损",
      level: "severe",
      levelLabel: "严重故障",
      repairStatus: "repaired",
      duration: "2小时15分",
      ops: "detail",
      planId: "plan-spindle",
    },
    {
      id: "FJ20240315102",
      time: "2026-03-15 14:20",
      location: "输送辊筒",
      type: "润滑不足",
      level: "major",
      levelLabel: "主要故障",
      repairStatus: "pending",
      duration: "—",
      ops: "repair",
      planId: "plan-lube",
    },
    {
      id: "FJ20240222188",
      time: "2026-03-22 09:05",
      location: "液压站",
      type: "压力波动",
      level: "major",
      levelLabel: "主要故障",
      repairStatus: "repaired",
      duration: "3小时40分",
      ops: "detail",
      planId: "plan-hydraulic",
    },
    {
      id: "FJ20240110156",
      time: "2026-03-10 16:30",
      location: "电控柜",
      type: "接触器老化",
      level: "severe",
      levelLabel: "严重故障",
      repairStatus: "repaired",
      duration: "4小时05分",
      ops: "detail",
      planId: "plan-electrical",
    },
  ],
  d2: [
    {
      id: "FJ20250301199",
      time: "2026-03-01 11:18",
      location: "输送带张紧",
      type: "张力略低",
      level: "minor",
      levelLabel: "轻微故障",
      repairStatus: "repaired",
      duration: "45分",
      ops: "detail",
      planId: "plan-belt",
    },
  ],
};

const faultAnalysisHistoryRows = computed(() => {
  const dev = equipmentFaultFeatureDeviceId.value;
  return faultAnalysisHistoryByDevice[dev] || faultAnalysisHistoryByDevice.d1;
});

const faultAnalysisHistoryFiltered = computed(() => {
  const f = faultAnalysisHistoryFilter.value;
  const rows = faultAnalysisHistoryRows.value;
  if (f === "repaired") return rows.filter((r) => r.repairStatus === "repaired");
  if (f === "pending") return rows.filter((r) => r.repairStatus === "pending");
  return rows;
});

function exportFaultAnalysisHistory() {
  showMessage("历史故障记录已导出（CSV）", "success");
}

function faultAnalysisHistoryOp(row, kind) {
  if (kind === "detail") showMessage(`查看故障 ${row.id} 详情`, "success");
  else showMessage(`已打开 ${row.id} 维修处理工单`, "success");
}

const faultAnalysisPlansByDevice = {
  d1: [
    {
      id: "plan-spindle",
      title: "主轴轴承维修方案",
      level: "severe",
      levelLabel: "严重故障",
      stepsTitle: "维修步骤",
      steps: [
        "停机断电，挂牌上锁，释放主轴残压并确认无回转。",
        "拆卸端盖与密封组件，记录轴承编号与间隙。",
        "清洗轴颈与座孔，检测圆度与粗糙度。",
        "按手册扭矩分步安装新轴承并复测预紧力。",
        "低速盘车确认无异响后逐级升速试运转。",
        "复核振动与温升曲线，填写交检记录后复产。",
      ],
      materials: ["SKF 7218 AC 轴承 ×2", "Mobil SHC 460 润滑脂", "扭矩扳手与液压拉马套装"],
      labor: "2 人 · 合计约 3 小时",
      cost: "1200.00",
      primaryLabel: "生成维修工单",
      secondaryLabel: "指派维修人员",
      secondaryKind: "assign",
    },
    {
      id: "plan-lube",
      title: "润滑系统维护建议",
      level: "major",
      levelLabel: "主要故障",
      stepsTitle: "维护内容",
      steps: [
        "排空旧油并清洗油箱滤网。",
        "更换滤芯并检查管路渗漏点。",
        "加注指定粘度润滑油至刻度中线。",
        "短时循环排气并采样化验水分与杂质。",
        "记录油液批次与下次更换日期。",
      ],
      materials: ["工业闭式齿轮油 ISO VG220", "滤芯套件 LF-88"],
      labor: "1 人 · 合计约 1.5 小时",
      cost: "400.00",
      primaryLabel: "生成维修工单",
      secondaryLabel: "加入维护计划",
      secondaryKind: "schedule",
    },
    {
      id: "plan-hydraulic",
      title: "液压系统压力检修方案",
      level: "major",
      levelLabel: "主要故障",
      stepsTitle: "维修步骤",
      steps: [
        "停机泄压至安全范围，确认蓄能器已隔离。",
        "排查泵组与溢流阀设定，记录压力—流量曲线。",
        "更换老化密封与滤芯，清洗阀芯与阻尼孔。",
        "排气补油后分段升压试漏，观察稳态压降。",
        "复核联锁与报警阈值，填写试压记录后复产。",
      ],
      materials: ["高压密封圈套件", "液压油 ISO VG46", "压力表与转接头"],
      labor: "2 人 · 合计约 2 小时",
      cost: "2800.00",
      primaryLabel: "生成维修工单",
      secondaryLabel: "加入维护计划",
      secondaryKind: "schedule",
    },
    {
      id: "plan-electrical",
      title: "电控柜接触器更换方案",
      level: "severe",
      levelLabel: "严重故障",
      stepsTitle: "维修步骤",
      steps: [
        "断电验电挂牌，拆除负载侧接线并做好标识。",
        "拆卸故障接触器，检测触点烧蚀与线圈阻值。",
        "按图纸更换同规格元件并复核扭矩与线号。",
        "逐级送电测试控制回路，测量吸合与释放时间。",
        "带载试运行并记录温升与噪声，归档检验单。",
      ],
      materials: ["AC 接触器 AC-40 型", "冷压端子与线号套管", "万用表与绝缘测试仪"],
      labor: "2 人 · 合计约 2.5 小时",
      cost: "1850.00",
      primaryLabel: "生成维修工单",
      secondaryLabel: "指派维修人员",
      secondaryKind: "assign",
    },
  ],
  d2: [
    {
      id: "plan-belt",
      title: "输送带张紧调整方案",
      level: "minor",
      levelLabel: "轻微故障",
      stepsTitle: "维护步骤",
      steps: ["测量带垂度与跑偏量。", "按标准调整张紧螺栓对称拧紧。", "试运转观察 30 分钟并复测。"],
      materials: ["张力计", "扭力扳手"],
      labor: "1 人 · 约 0.5 小时",
      cost: "120.00",
      primaryLabel: "生成维修工单",
      secondaryLabel: "加入维护计划",
      secondaryKind: "schedule",
    },
  ],
};

const faultAnalysisPlans = computed(() => {
  const dev = equipmentFaultFeatureDeviceId.value;
  return faultAnalysisPlansByDevice[dev] || faultAnalysisPlansByDevice.d1;
});

function faultAnalysisPlanPrimary(plan) {
  showMessage(`已生成维修工单草案：${plan.title}`, "success");
}

function faultAnalysisPlanSecondary(plan) {
  if (plan.secondaryKind === "assign") showMessage("请选择维修班组与人员（派工）", "success");
  else showMessage(`「${plan.title}」已加入维护计划`, "success");
}

const faultPlanModalOpen = ref(false);
const faultPlanModalPlan = ref(null);
const faultPlanModalFaultRow = ref(null);

function openFaultPlanModal(row) {
  const pid = row.planId;
  const plan = faultAnalysisPlans.value.find((p) => p.id === pid);
  if (!plan) {
    showMessage("暂无与该故障匹配的维修方案模板", "success");
    return;
  }
  faultPlanModalFaultRow.value = row;
  faultPlanModalPlan.value = plan;
  faultPlanModalOpen.value = true;
}

function closeFaultPlanModal() {
  faultPlanModalOpen.value = false;
  faultPlanModalPlan.value = null;
  faultPlanModalFaultRow.value = null;
}

function faultAnalysisPlanPrimaryFromModal(plan) {
  faultAnalysisPlanPrimary(plan);
  closeFaultPlanModal();
}

function faultAnalysisPlanSecondaryFromModal(plan) {
  faultAnalysisPlanSecondary(plan);
  closeFaultPlanModal();
}

const faultAnalysisShellModalOpen = ref(false);

function openFaultAnalysisShellModal() {
  faultAnalysisShellModalOpen.value = true;
}

function closeFaultAnalysisShellModal() {
  faultAnalysisShellModalOpen.value = false;
  closeFaultPlanModal();
}

function faultAnalysisGoFeaturePage() {
  closeFaultAnalysisShellModal();
  goToPage("equipment-awareness-feature");
}

const RISK_NOTIFY_DEFAULT_TEXT_BODY =
  "【安全生产紧急预警】\n{报警时间}，{风险位置}的{报警对象}检测到{风险等级}风险：一氧化碳浓度超标至35ppm（阈值20ppm），通风系统故障。\n{处置要求}：请责任人{责任人}（{联系电话}）立即前往现场处置，15分钟内完成人员疏散和通风系统抢修，避免人员中毒或爆炸风险！";

const RISK_NOTIFY_DEFAULT_VOICE_SCRIPT = "（语音脚本可与文本模板联动生成。）";
const RISK_NOTIFY_DEFAULT_IMAGE_HINT = "（图片模板用于推送配图或示意图。）";

const riskNotifyTemplateTab = ref("text");

const riskNotifyTemplateForm = ref({
  name: "极高风险-气体浓度超标通知",
  level: "极高风险",
  scenario: "气体浓度超标",
  textBody: RISK_NOTIFY_DEFAULT_TEXT_BODY,
  voiceScript: RISK_NOTIFY_DEFAULT_VOICE_SCRIPT,
  imageHint: RISK_NOTIFY_DEFAULT_IMAGE_HINT,
});

const riskNotifyModalOpen = ref(false);
const riskNotifyEditingId = ref(null);
const riskNotifyPreviewModalOpen = ref(false);
const riskNotifyPreviewSnapshot = ref({
  name: "",
  level: "",
  scenario: "",
  textRendered: "",
  voiceRendered: "",
  imageRendered: "",
});

const riskNotifyListFilters = ref({
  keyword: "",
  levelKey: "",
  scenario: "",
  status: "",
});

const riskNotifyPagination = ref({
  page: 1,
  pageSize: 10,
});

const riskNotifyLevelFilterOptions = [
  { value: "", label: "全部等级" },
  { value: "critical", label: "极高风险" },
  { value: "high", label: "高风险" },
  { value: "medium", label: "中风险" },
  { value: "low", label: "低风险" },
];

const riskNotifyStatusFilterOptions = [
  { value: "", label: "全部状态" },
  { value: "on", label: "已启用" },
  { value: "off", label: "未启用" },
];

const riskNotifyDynamicFields = [
  "{报警时间}",
  "{风险位置}",
  "{报警对象}",
  "{风险等级}",
  "{处置要求}",
  "{责任人}",
  "{联系电话}",
];

const riskNotifyLevelOptions = ["极低风险", "低风险", "中风险", "高风险", "极高风险"];
const riskNotifyScenarioOptions = ["气体浓度超标", "温度异常", "设备振动", "明火烟雾", "其它场景"];

const riskNotifySavedRows = ref([
  {
    id: "nt-1",
    name: "极高风险-气体浓度超标通知",
    types: "文本+语音+图片",
    levelKey: "critical",
    scenario: "气体浓度超标",
    createdAt: "2026-03-28 10:22:18",
    enabled: true,
  },
  {
    id: "nt-2",
    name: "高风险-温度异常预警",
    types: "文本",
    levelKey: "high",
    scenario: "温度异常",
    createdAt: "2026-03-27 15:06:41",
    enabled: false,
  },
  {
    id: "nt-3",
    name: "中风险-设备振动提示",
    types: "文本+语音",
    levelKey: "medium",
    scenario: "设备振动",
    createdAt: "2026-03-26 09:40:05",
    enabled: true,
  },
  {
    id: "nt-4",
    name: "低风险-门禁超时提醒",
    types: "文本",
    levelKey: "low",
    scenario: "其它场景",
    createdAt: "2026-03-25 14:20:11",
    enabled: true,
  },
  {
    id: "nt-5",
    name: "极高风险-明火烟雾联动",
    types: "文本+语音",
    levelKey: "critical",
    scenario: "明火烟雾",
    createdAt: "2026-03-24 09:05:52",
    enabled: false,
  },
  {
    id: "nt-6",
    name: "高风险-危化仓储泄漏",
    types: "文本+图片",
    levelKey: "high",
    scenario: "气体浓度超标",
    createdAt: "2026-03-23 21:33:09",
    enabled: true,
  },
  {
    id: "nt-7",
    name: "中风险-涂装线 VOC",
    types: "文本",
    levelKey: "medium",
    scenario: "气体浓度超标",
    createdAt: "2026-03-22 08:17:44",
    enabled: true,
  },
  {
    id: "nt-8",
    name: "低风险-电梯对讲自检",
    types: "文本",
    levelKey: "low",
    scenario: "其它场景",
    createdAt: "2026-03-21 16:48:30",
    enabled: false,
  },
  {
    id: "nt-9",
    name: "高风险-冲压设备急停",
    types: "文本+语音+图片",
    levelKey: "high",
    scenario: "设备振动",
    createdAt: "2026-03-20 11:02:55",
    enabled: true,
  },
  {
    id: "nt-10",
    name: "极高风险-变电站巡检缺岗",
    types: "文本+语音",
    levelKey: "critical",
    scenario: "其它场景",
    createdAt: "2026-03-19 07:29:18",
    enabled: false,
  },
  {
    id: "nt-11",
    name: "中风险-库房温湿度偏移",
    types: "文本",
    levelKey: "medium",
    scenario: "温度异常",
    createdAt: "2026-03-18 13:55:41",
    enabled: true,
  },
  {
    id: "nt-12",
    name: "低风险-班组班会点名",
    types: "文本",
    levelKey: "low",
    scenario: "其它场景",
    createdAt: "2026-03-17 19:12:03",
    enabled: true,
  },
]);

const riskNotifyFilteredRows = computed(() => {
  const kw = riskNotifyListFilters.value.keyword.trim().toLowerCase();
  const { levelKey, scenario, status } = riskNotifyListFilters.value;
  return riskNotifySavedRows.value.filter((row) => {
    if (kw && !row.name.toLowerCase().includes(kw)) return false;
    if (levelKey && row.levelKey !== levelKey) return false;
    if (scenario && row.scenario !== scenario) return false;
    if (status === "on" && !row.enabled) return false;
    if (status === "off" && row.enabled) return false;
    return true;
  });
});

const riskNotifyFilteredTotal = computed(() => riskNotifyFilteredRows.value.length);

const riskNotifyTotalPages = computed(() => {
  const ps = Math.max(1, riskNotifyPagination.value.pageSize);
  return Math.max(1, Math.ceil(riskNotifyFilteredTotal.value / ps));
});

const riskNotifyPagedRows = computed(() => {
  const { page, pageSize } = riskNotifyPagination.value;
  const start = (page - 1) * pageSize;
  return riskNotifyFilteredRows.value.slice(start, start + pageSize);
});

watch([riskNotifyFilteredTotal, () => riskNotifyPagination.value.pageSize], () => {
  const tp = riskNotifyTotalPages.value;
  if (riskNotifyPagination.value.page > tp) riskNotifyPagination.value.page = tp;
});

function insertRiskNotifyField(tok) {
  riskNotifyTemplateForm.value.textBody += tok;
}

function riskNotifyLevelLabel(key) {
  const map = { critical: "极高风险", high: "高风险", medium: "中风险", low: "低风险" };
  return map[key] || key;
}

function riskNotifyLevelStringToKey(levelStr) {
  const map = {
    极低风险: "low",
    低风险: "low",
    中风险: "medium",
    高风险: "high",
    极高风险: "critical",
  };
  return map[levelStr] || "medium";
}

function createEmptyRiskNotifyForm() {
  return {
    name: "",
    level: "极高风险",
    scenario: "气体浓度超标",
    textBody: RISK_NOTIFY_DEFAULT_TEXT_BODY,
    voiceScript: RISK_NOTIFY_DEFAULT_VOICE_SCRIPT,
    imageHint: RISK_NOTIFY_DEFAULT_IMAGE_HINT,
  };
}

function deriveRiskNotifyTypes(form) {
  const hasText = !!form.textBody?.trim();
  const hasVoice = !!form.voiceScript?.trim() && form.voiceScript !== RISK_NOTIFY_DEFAULT_VOICE_SCRIPT;
  const hasImg = !!form.imageHint?.trim() && form.imageHint !== RISK_NOTIFY_DEFAULT_IMAGE_HINT;
  const bits = [];
  if (hasText) bits.push("文本");
  if (hasVoice) bits.push("语音");
  if (hasImg) bits.push("图片");
  return bits.length ? bits.join("+") : "文本";
}

function openRiskNotifyModalAdd() {
  riskNotifyEditingId.value = null;
  riskNotifyTemplateForm.value = createEmptyRiskNotifyForm();
  riskNotifyTemplateTab.value = "text";
  riskNotifyModalOpen.value = true;
}

function openRiskNotifyModalEdit(row) {
  riskNotifyEditingId.value = row.id;
  riskNotifyTemplateForm.value = {
    name: row.name,
    level: riskNotifyLevelLabel(row.levelKey),
    scenario: row.scenario,
    textBody: RISK_NOTIFY_DEFAULT_TEXT_BODY,
    voiceScript: RISK_NOTIFY_DEFAULT_VOICE_SCRIPT,
    imageHint: RISK_NOTIFY_DEFAULT_IMAGE_HINT,
  };
  riskNotifyTemplateTab.value = "text";
  riskNotifyModalOpen.value = true;
}

function closeRiskNotifyModal() {
  riskNotifyModalOpen.value = false;
  riskNotifyEditingId.value = null;
  riskNotifyPreviewModalOpen.value = false;
}

function renderRiskNotifyPlaceholders(raw, form) {
  const text = raw != null ? String(raw) : "";
  const ts = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const alarmTime = `${ts.getFullYear()}-${pad(ts.getMonth() + 1)}-${pad(ts.getDate())} ${pad(ts.getHours())}:${pad(ts.getMinutes())}:${pad(ts.getSeconds())}`;
  const samples = {
    "{报警时间}": alarmTime,
    "{风险位置}": "3号车间·涂装线东侧",
    "{报警对象}": "一氧化碳传感器 CO-03",
    "{风险等级}": form.level || "中风险",
    "{处置要求}": "立即停机通风并组织人员疏散",
    "{责任人}": "周建明（值班长）",
    "{联系电话}": "138****5620",
  };
  let out = text;
  for (const [token, val] of Object.entries(samples)) {
    out = out.split(token).join(val);
  }
  out = out.replace(/\{([^}]+)\}/g, (_, name) => `【${name}】`);
  return out;
}

function closeRiskNotifyPreviewModal() {
  riskNotifyPreviewModalOpen.value = false;
}

function saveRiskNotifyModal() {
  const form = riskNotifyTemplateForm.value;
  const levelKey = riskNotifyLevelStringToKey(form.level);
  const types = deriveRiskNotifyTypes(form);
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  if (riskNotifyEditingId.value) {
    const idx = riskNotifySavedRows.value.findIndex((r) => r.id === riskNotifyEditingId.value);
    if (idx >= 0) {
      const prev = riskNotifySavedRows.value[idx];
      riskNotifySavedRows.value[idx] = {
        ...prev,
        name: form.name.trim() || prev.name,
        types,
        levelKey,
        scenario: form.scenario,
      };
    }
  } else {
    riskNotifySavedRows.value.unshift({
      id: `nt-${Date.now()}`,
      name: form.name.trim() || "未命名模板",
      types,
      levelKey,
      scenario: form.scenario,
      createdAt: ts,
      enabled: true,
    });
  }
  showMessage("通知模板已保存");
  closeRiskNotifyModal();
}

function previewRiskNotifyTemplateFromModal() {
  const form = riskNotifyTemplateForm.value;
  const name = form.name?.trim() || "未命名模板";
  riskNotifyPreviewSnapshot.value = {
    name,
    level: form.level || "—",
    scenario: form.scenario || "—",
    textRendered: renderRiskNotifyPlaceholders(form.textBody, form),
    voiceRendered: renderRiskNotifyPlaceholders(form.voiceScript, form),
    imageRendered: renderRiskNotifyPlaceholders(form.imageHint, form),
  };
  riskNotifyPreviewModalOpen.value = true;
  showMessage(`已按「${name}」生成样例预览`);
}

function resetRiskNotifyListFilters() {
  riskNotifyListFilters.value = {
    keyword: "",
    levelKey: "",
    scenario: "",
    status: "",
  };
  riskNotifyPagination.value.page = 1;
}

function queryRiskNotifyList() {
  riskNotifyPagination.value.page = 1;
  showMessage("查询条件已应用");
}

function changeRiskNotifyPage(next) {
  riskNotifyPagination.value.page = Math.min(Math.max(1, next), riskNotifyTotalPages.value);
}

function copyRiskNotifySavedRow(row) {
  showMessage(`已复制模板「${row.name}」`);
}

function deleteRiskNotifySavedRow(row) {
  riskNotifySavedRows.value = riskNotifySavedRows.value.filter((r) => r.id !== row.id);
  showMessage(`已删除模板「${row.name}」`);
}

const filteredAdapterDevices = computed(() =>
  adapterDevices.value.filter((item) => {
    const keyword = adapterFilters.value.keyword.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      item.code.toLowerCase().includes(keyword) ||
      item.type.toLowerCase().includes(keyword);
    const matchProtocol = !adapterFilters.value.protocol || item.protocol === adapterFilters.value.protocol;
    const matchStatus = !adapterFilters.value.status || item.status === adapterFilters.value.status;
    return matchKeyword && matchProtocol && matchStatus;
  })
);
const currentProtocolOptions = computed(
  () => deviceTypeProtocolMap[adapterForm.value.type] || []
);
const selectedScheduleGroup = computed(() => {
  for (const bucket of scheduleBuckets.value) {
    const found = bucket.items.find((item) => item.id === selectedScheduleGroupId.value);
    if (found) return found;
  }
  return null;
});
const selectedScheduleMode = computed({
  get() {
    return selectedScheduleGroup.value?.mode || "group";
  },
  set(value) {
    if (selectedScheduleGroup.value) selectedScheduleGroup.value.mode = value;
  },
});
const selectedScheduleScopeArea = computed({
  get() {
    return selectedScheduleGroup.value?.scope.area || "按生产区域筛选";
  },
  set(value) {
    if (selectedScheduleGroup.value) selectedScheduleGroup.value.scope.area = value;
  },
});
const selectedScheduleScopeDevice = computed({
  get() {
    return selectedScheduleGroup.value?.scope.device || "按设备编号筛选";
  },
  set(value) {
    if (selectedScheduleGroup.value) selectedScheduleGroup.value.scope.device = value;
  },
});
const selectedScheduleScopePoint = computed({
  get() {
    return selectedScheduleGroup.value?.scope.point || "按采集点位筛选";
  },
  set(value) {
    if (selectedScheduleGroup.value) selectedScheduleGroup.value.scope.point = value;
  },
});
const filteredCollectionLogs = computed(() =>
  collectionLogs.value.filter((item) => {
    if (selectedScheduleGroupId.value && item.groupId !== selectedScheduleGroupId.value) return false;
    const matchDevice = !logFilters.value.deviceCode || item.deviceCode.includes(logFilters.value.deviceCode);
    const matchStatus = !logFilters.value.status || item.status === logFilters.value.status;
    const matchPoint = !logFilters.value.point || item.point.includes(logFilters.value.point);
    const matchDate = !logFilters.value.executeDate || item.executeAt.startsWith(logFilters.value.executeDate);
    return matchDevice && matchStatus && matchPoint && matchDate;
  })
);
const scheduleProcessOptions = computed(() => {
  const values = new Set(
    availableCollectionTargets.value.map((item) => item.process).filter(Boolean)
  );
  scheduleBuckets.value
    .find((bucket) => bucket.key === "process")
    ?.items.forEach((item) => values.add(item.name));
  return Array.from(values);
});
const scheduleAreaOptions = computed(() => {
  const values = new Set(availableCollectionTargets.value.map((item) => item.area).filter(Boolean));
  scheduleBuckets.value.forEach((bucket) => {
    bucket.items.forEach((item) => {
      if (item.scope?.area && item.scope.area !== "按生产区域筛选") {
        values.add(item.scope.area);
      }
    });
  });
  return Array.from(values);
});
const scheduleDeviceOptions = computed(() =>
  adapterDevices.value.map((item) => ({
    code: item.code,
    type: item.type,
    label: `${item.code}｜${item.type}｜${item.protocol}`,
  }))
);
const assignedTargetIds = computed(() => {
  const ids = new Set();
  scheduleGroups.value.forEach((group) => {
    group.items.forEach((itemId) => ids.add(itemId));
  });
  return ids;
});
const filteredScheduleTargets = computed(() => {
  const keyword = scheduleFilters.value.keyword.trim().toLowerCase();
  return availableCollectionTargets.value.filter((item) => {
    if (assignedTargetIds.value.has(item.id)) return false;
    const matchKeyword = !keyword || item.name.toLowerCase().includes(keyword) || item.id.toLowerCase().includes(keyword);
    const matchDeviceType = !scheduleFilters.value.deviceType || item.deviceType === scheduleFilters.value.deviceType;
    const matchProcess = !scheduleFilters.value.process || item.process === scheduleFilters.value.process;
    const matchImportance = !scheduleFilters.value.importance || item.importance === scheduleFilters.value.importance;
    const matchArea = !scheduleFilters.value.area || item.area === scheduleFilters.value.area;
    return matchKeyword && matchDeviceType && matchProcess && matchImportance && matchArea;
  });
});

const adapterTotalPages = computed(() =>
  Math.max(1, Math.ceil(filteredAdapterDevices.value.length / adapterPagination.value.pageSize))
);

const pagedAdapterDevices = computed(() => {
  const page = Math.min(adapterPagination.value.page, adapterTotalPages.value);
  const start = (page - 1) * adapterPagination.value.pageSize;
  const end = start + adapterPagination.value.pageSize;
  return filteredAdapterDevices.value.slice(start, end);
});
const selectedAdapter = computed(
  () =>
    adapterDevices.value.find((item) => item.code === selectedAdapterCode.value) ||
    adapterDevices.value[0] ||
    null
);
const selectedMonitor = computed(
  () =>
    selectedAdapter.value?.monitor || {
      onlineCount: 0,
      abnormalCount: 0,
      todayAlerts: 0,
      trend: [],
    }
);
const monitorMaxValue = computed(() => {
  const series = selectedMonitor.value.trend.flatMap((item) => [item.online, item.abnormal]);
  const max = Math.max(...series, 0);
  return Math.max(10, max + 2);
});
const onlinePolylinePoints = computed(() =>
  selectedMonitor.value.trend
    .map((item, idx, arr) => {
      const x = arr.length <= 1 ? 0 : (idx / (arr.length - 1)) * 100;
      const y = 100 - (item.online / monitorMaxValue.value) * 100;
      return `${x},${y}`;
    })
    .join(" ")
);
const abnormalPolylinePoints = computed(() =>
  selectedMonitor.value.trend
    .map((item, idx, arr) => {
      const x = arr.length <= 1 ? 0 : (idx / (arr.length - 1)) * 100;
      const y = 100 - (item.abnormal / monitorMaxValue.value) * 100;
      return `${x},${y}`;
    })
    .join(" ")
);
const onlineAreaPoints = computed(() => {
  const line = onlinePolylinePoints.value;
  if (!line) return "";
  return `0,100 ${line} 100,100`;
});
const chartYTicks = computed(() => {
  const max = monitorMaxValue.value;
  return [max, Math.round(max * 0.75), Math.round(max * 0.5), Math.round(max * 0.25), 0];
});
const transmissionMaxThroughput = computed(() => {
  const max = Math.max(...transmissionTrend.map((item) => item.throughput), 0);
  return Math.max(1400, max + 100);
});
const transmissionMaxLatency = computed(() => {
  const max = Math.max(...transmissionTrend.map((item) => item.latency), 0);
  return Math.max(16, max + 2);
});
const throughputPolylinePoints = computed(() =>
  transmissionTrend
    .map((item, idx, arr) => {
      const x = arr.length <= 1 ? 0 : (idx / (arr.length - 1)) * 100;
      const y = 100 - (item.throughput / transmissionMaxThroughput.value) * 100;
      return `${x},${y}`;
    })
    .join(" ")
);
const latencyPolylinePoints = computed(() =>
  transmissionTrend
    .map((item, idx, arr) => {
      const x = arr.length <= 1 ? 0 : (idx / (arr.length - 1)) * 100;
      const y = 100 - (item.latency / transmissionMaxLatency.value) * 100;
      return `${x},${y}`;
    })
    .join(" ")
);
const transmissionThroughputTicks = computed(() => {
  const max = transmissionMaxThroughput.value;
  return [max, Math.round(max * 0.75), Math.round(max * 0.5), Math.round(max * 0.25), 0];
});
const transmissionLatencyTicks = computed(() => {
  const max = transmissionMaxLatency.value;
  return [max, Math.round(max * 0.75), Math.round(max * 0.5), Math.round(max * 0.25), 0];
});
const filteredLifeSignBindings = computed(() => {
  const bandCode = lifeSignFilters.value.bandCode.trim().toLowerCase();
  const userName = lifeSignFilters.value.userName.trim();
  const area = lifeSignFilters.value.area;
  const status = lifeSignFilters.value.status;
  return lifeSignBindings.value.filter((item) => {
    const matchBandCode = !bandCode || item.bandCode.toLowerCase().includes(bandCode);
    const matchUserName = !userName || item.userName.includes(userName);
    const matchArea = !area || item.area === area;
    const matchStatus = !status || item.status === status;
    return matchBandCode && matchUserName && matchArea && matchStatus;
  });
});
const lifeSignTotalPages = computed(() =>
  Math.max(1, Math.ceil(filteredLifeSignBindings.value.length / lifeSignPagination.value.pageSize))
);
const pagedLifeSignBindings = computed(() => {
  const page = Math.min(lifeSignPagination.value.page, lifeSignTotalPages.value);
  const start = (page - 1) * lifeSignPagination.value.pageSize;
  return filteredLifeSignBindings.value.slice(start, start + lifeSignPagination.value.pageSize);
});
const filteredCameraDevices = computed(() => {
  const keyword = cameraSearchKeyword.value.trim().toLowerCase();
  return cameraDevices.value.filter((item) => {
    const matchKeyword =
      !keyword ||
      item.code.toLowerCase().includes(keyword) ||
      item.name.toLowerCase().includes(keyword) ||
      item.ip.toLowerCase().includes(keyword);
    const matchGroup = !cameraGroupFilter.value || item.group === cameraGroupFilter.value;
    return matchKeyword && matchGroup;
  });
});
const cameraTotalPages = computed(() =>
  Math.max(1, Math.ceil(filteredCameraDevices.value.length / cameraPagination.value.pageSize))
);
const pagedCameraDevices = computed(() => {
  const page = Math.min(cameraPagination.value.page, cameraTotalPages.value);
  const start = (page - 1) * cameraPagination.value.pageSize;
  return filteredCameraDevices.value.slice(start, start + cameraPagination.value.pageSize);
});
const cameraStats = computed(() => {
  const total = cameraDevices.value.length;
  const online = cameraDevices.value.filter((item) => item.status === "在线").length;
  const offline = total - online;
  const groupCount = cameraGroups.value.length;
  return { total, online, offline, groupCount };
});
const multiPreviewGroupedCameras = computed(() => {
  const map = {};
  for (const g of cameraGroups.value) {
    map[g] = [];
  }
  for (const cam of cameraDevices.value) {
    const g = cam.group;
    if (!map[g]) map[g] = [];
    map[g].push(cam);
  }
  return map;
});
const multiPreviewGroupOrder = computed(() => {
  const map = multiPreviewGroupedCameras.value;
  const ordered = [];
  const seen = new Set();
  for (const g of cameraGroups.value) {
    if (Object.prototype.hasOwnProperty.call(map, g)) {
      ordered.push(g);
      seen.add(g);
    }
  }
  for (const k of Object.keys(map)) {
    if (!seen.has(k)) ordered.push(k);
  }
  return ordered;
});
const multiPreviewUserCaption = computed(() => {
  const u = currentUser.value;
  if (u === "admin") return "管理员 (全权限)";
  return u ? `${u} (登录用户)` : "访客";
});
const multiPreviewToolbarLockActive = computed(() => {
  const i = multiPreviewSelectedIndex.value;
  if (i === null || i === undefined) return false;
  return Boolean(multiPreviewSlots.value[i]?.locked);
});
const multiPreviewVideoFilterStyle = computed(() => {
  const a = multiPreviewPictureAdjust.value;
  const blurPx = Math.max(0, ((160 - Math.min(160, Math.max(40, a.sharpness))) / 120) * 1.25);
  return {
    filter: `brightness(${a.brightness}%) contrast(${a.contrast}%) saturate(${a.saturate}%) blur(${blurPx}px)`,
  };
});
const simulatedWorkshopCameraWorldStyle = computed(() => {
  const { pan, tilt, zoom } = simulatedWorkshopCameraPtz.value;
  return {
    transform: `translate(${pan}px, ${tilt}px) scale(${zoom})`,
    transformOrigin: "center center",
  };
});
const selectedLifeSignRealtime = computed(
  () =>
    lifeSignRealtimeMap[selectedLifeBandCode.value] || {
      heartRate: "--",
      bloodPressure: "--",
      bloodOxygen: "--",
      location: "未定位",
      locationDetail: "暂无定位信息",
      statuses: ["待采集", "待采集", "待采集", "未定位"],
      bars: [0, 0, 0],
    }
);

function transmissionPointYByThroughput(value) {
  return 100 - (value / transmissionMaxThroughput.value) * 100;
}

function chartPointX(idx, total) {
  if (total <= 1) return 0;
  return (idx / (total - 1)) * 100;
}

function chartPointY(value) {
  return 100 - (value / monitorMaxValue.value) * 100;
}

function goNav(item) {
  resetMessage();
  if (item.children) {
    expandedMenus.value[item.key] = !expandedMenus.value[item.key];
    return;
  }
  if (item.page) {
    goToPage(item.page);
    return;
  }
  showMessage(`${item.label} 模块正在建设中`, "error");
}

function isNavActive(item) {
  if (item.page === "home") return currentPage.value === "home";
  if (item.key === "monitoring") return currentPage.value.startsWith("monitoring");
  if (item.key === "risk") return currentPage.value.startsWith("risk");
  if (item.key === "equipment-health") return currentPage.value.startsWith("equipment-");
  if (item.key === "personnel-safety") return currentPage.value.startsWith("personnel-");
  return false;
}

function goChildNav(item) {
  resetMessage();
  if (item.children) {
    expandedMenus.value[item.key] = !expandedMenus.value[item.key];
    return;
  }
  goToPage(item.page);
}

function goLeafNav(item) {
  resetMessage();
  goToPage(item.page);
}

function resetAdapterFilters() {
  adapterFilters.value = { keyword: "", protocol: "", status: "" };
  adapterPagination.value.page = 1;
}

function onAdapterFilterChange() {
  adapterPagination.value.page = 1;
}

function changeAdapterPage(page) {
  if (page < 1 || page > adapterTotalPages.value) return;
  adapterPagination.value.page = page;
}

function selectAdapterDevice(code) {
  selectedAdapterCode.value = code;
  hoveredTrendIndex.value = -1;
}

function handleTrendHover(idx) {
  hoveredTrendIndex.value = idx;
}

function clearTrendHover() {
  hoveredTrendIndex.value = -1;
}

function onScheduleTargetDragStart(targetId) {
  draggingTargetId.value = targetId;
}

function allowScheduleDrop(event) {
  event.preventDefault();
}

function onScheduleDrop(groupId) {
  if (!draggingTargetId.value) return;
  const targetId = draggingTargetId.value;
  const group = scheduleGroups.value.find((item) => item.id === groupId);
  if (!group) return;
  const alreadyAssigned = scheduleGroups.value.some((item) => item.items.includes(targetId));
  if (!alreadyAssigned) {
    group.items.push(targetId);
    showMessage(`已将 ${targetId} 加入 ${group.name}`);
  }
  draggingTargetId.value = "";
}

function removeTargetFromGroup(groupId, targetId) {
  const group = scheduleGroups.value.find((item) => item.id === groupId);
  if (!group) return;
  group.items = group.items.filter((id) => id !== targetId);
}

function getTargetById(targetId) {
  return availableCollectionTargets.value.find((item) => item.id === targetId);
}

function addScheduleGroup() {
  const name = scheduleGroupNameInput.value.trim();
  if (!name) {
    window.alert("请输入分组名称");
    return;
  }
  const bucketKey = `custom-${groupSeed.value}`;
  const id = `group-${bucketKey}-default`;
  groupSeed.value += 1;
  scheduleBuckets.value.push({
    key: bucketKey,
    title: name.trim(),
    items: [
      {
        id,
        name: `${name.trim()}默认组`,
        priority: "中优先级",
        mode: "group",
        scope: { area: "按生产区域筛选", device: "按设备编号筛选", point: "按采集点位筛选" },
      },
    ],
  });
  selectedScheduleGroupId.value = id;
  showScheduleGroupModal.value = false;
  scheduleGroupNameInput.value = "";
}

function openScheduleGroupModal() {
  scheduleGroupNameInput.value = `新分组-${groupSeed.value}`;
  showScheduleGroupModal.value = true;
}

function closeScheduleGroupModal() {
  showScheduleGroupModal.value = false;
  scheduleGroupNameInput.value = "";
}

function getPriorityClass(priority) {
  if (priority.includes("高")) return "high";
  if (priority.includes("中")) return "mid";
  return "low";
}

function selectScheduleGroup(id) {
  selectedScheduleGroupId.value = id;
}

function applyTaskPriority(taskId) {
  const task = schedulePriorityTasks.value.find((item) => item.id === taskId);
  if (!task) return;
  task.currentPriority = task.pendingPriority;
  syncTaskPriorityToGroup(task);
  window.alert(`${task.taskName} 已调整为${task.currentPriority}`);
}

function openAddScheduleTaskModal() {
  const defaultArea =
    selectedScheduleGroup.value?.scope?.area &&
    selectedScheduleGroup.value.scope.area !== "按生产区域筛选"
      ? selectedScheduleGroup.value.scope.area
      : "";
  const defaultProcess =
    scheduleBuckets.value.find((bucket) => bucket.key === "process")?.items.find((item) => item.id === selectedScheduleGroupId.value)
      ?.name || "";

  scheduleTaskModalMode.value = "add";
  editingScheduleTaskId.value = "";
  scheduleTaskForm.value = {
    taskName: "",
    relatedDevice: scheduleDeviceOptions.value[0]?.code || "",
    relatedDeviceCode: "",
    process: defaultProcess,
    area: defaultArea,
    currentPriority: "中优先级",
  };
  onTaskDeviceCodeChange();
  showScheduleTaskModal.value = true;
}

function openEditScheduleTaskModal(taskId) {
  const target = schedulePriorityTasks.value.find((item) => item.id === taskId);
  if (!target) return;
  scheduleTaskModalMode.value = "edit";
  editingScheduleTaskId.value = taskId;
  scheduleTaskForm.value = {
    taskName: target.taskName,
    relatedDevice: target.relatedDeviceCode || target.relatedDevice,
    relatedDeviceCode: target.relatedDeviceCode || "",
    process: target.process || "",
    area: target.area || "",
    currentPriority: target.currentPriority,
  };
  onTaskDeviceCodeChange(false);
  showScheduleTaskModal.value = true;
}

function closeScheduleTaskModal() {
  showScheduleTaskModal.value = false;
}

function saveScheduleTask() {
  const payload = {
    taskName: scheduleTaskForm.value.taskName.trim(),
    relatedDevice: scheduleTaskForm.value.relatedDevice.trim(),
    relatedDeviceCode: scheduleTaskForm.value.relatedDeviceCode.trim(),
    process: scheduleTaskForm.value.process.trim(),
    area: scheduleTaskForm.value.area.trim(),
    currentPriority: scheduleTaskForm.value.currentPriority,
  };
  if (
    !payload.taskName ||
    !payload.relatedDevice ||
    !payload.relatedDeviceCode ||
    !payload.process ||
    !payload.area
  ) {
    window.alert("请完整填写采集任务信息");
    return;
  }

  if (scheduleTaskModalMode.value === "add") {
    const taskId = `P-${String(scheduleTaskSeed.value).padStart(3, "0")}`;
    scheduleTaskSeed.value += 1;
    schedulePriorityTasks.value.unshift({
      id: taskId,
      ...payload,
      pendingPriority: payload.currentPriority,
    });
    window.alert("采集任务新增成功");
  } else {
    const target = schedulePriorityTasks.value.find((item) => item.id === editingScheduleTaskId.value);
    if (!target) return;
    target.taskName = payload.taskName;
    target.relatedDevice = payload.relatedDevice;
    target.relatedDeviceCode = payload.relatedDeviceCode;
    target.process = payload.process;
    target.area = payload.area;
    target.currentPriority = payload.currentPriority;
    target.pendingPriority = payload.currentPriority;
    window.alert("采集任务更新成功");
  }
  showScheduleTaskModal.value = false;
}

function deleteScheduleTask(taskId) {
  const target = schedulePriorityTasks.value.find((item) => item.id === taskId);
  if (!target) return;
  const confirmed = window.confirm(`确认删除任务「${target.taskName}」吗？`);
  if (!confirmed) return;
  schedulePriorityTasks.value = schedulePriorityTasks.value.filter((item) => item.id !== taskId);
  window.alert("采集任务已删除");
}

function onTaskDeviceChange() {
  onTaskDeviceCodeChange();
}

function onTaskDeviceCodeChange(allowOverride = true) {
  const selectedCode = scheduleTaskForm.value.relatedDevice;
  const matchedDevice = adapterDevices.value.find((item) => item.code === selectedCode);
  if (!matchedDevice) return;
  scheduleTaskForm.value.relatedDeviceCode = matchedDevice.code;
  const matchedTarget = availableCollectionTargets.value.find(
    (item) => item.deviceType === matchedDevice.type
  );
  if (allowOverride) {
    scheduleTaskForm.value.process = matchedTarget?.process || scheduleTaskForm.value.process;
    scheduleTaskForm.value.area = matchedTarget?.area || scheduleTaskForm.value.area;
  }
  if (!allowOverride) {
    if (!scheduleTaskForm.value.process) scheduleTaskForm.value.process = matchedTarget?.process || "";
    if (!scheduleTaskForm.value.area) scheduleTaskForm.value.area = matchedTarget?.area || "";
  }
}

function getTaskDeviceType(deviceCode) {
  const matched = adapterDevices.value.find((item) => item.code === deviceCode);
  return matched?.type || "-";
}

function getTaskDeviceDisplay(task) {
  const code = task.relatedDeviceCode || task.relatedDevice;
  return code || "-";
}

function getTaskProtocol(task) {
  const code = task.relatedDeviceCode || task.relatedDevice;
  const matched = adapterDevices.value.find((item) => item.code === code);
  return matched?.protocol || "-";
}

function autoPatchTaskDeviceFields(task) {
  const code = task.relatedDeviceCode || task.relatedDevice;
  const matchedDevice = adapterDevices.value.find((item) => item.code === code);
  if (!matchedDevice) return;
  task.relatedDevice = matchedDevice.code;
  task.relatedDeviceCode = matchedDevice.code;
}

watch(
  schedulePriorityTasks,
  (list) => {
    list.forEach((task) => autoPatchTaskDeviceFields(task));
  },
  { deep: true, immediate: true }
);

function syncTaskPriorityToGroup(task) {
  const deviceType = getTaskDeviceType(task.relatedDeviceCode || task.relatedDevice);
  for (const bucket of scheduleBuckets.value) {
    const target = bucket.items.find((item) => item.name === deviceType);
    if (target) {
      target.priority = task.currentPriority;
      return;
    }
  }
}

function syncGroupPriorityToTasks() {
  schedulePriorityTasks.value.forEach((task) => {
    const deviceType = getTaskDeviceType(task.relatedDeviceCode || task.relatedDevice);
    for (const bucket of scheduleBuckets.value) {
      const target = bucket.items.find((item) => item.name === deviceType);
      if (target) {
        task.currentPriority = target.priority;
        task.pendingPriority = target.priority;
        break;
      }
    }
  });
}

function onGroupItemDragStart(event, bucketKey, itemId) {
  draggingGroupItem.value = { bucketKey, itemId };
  if (!event.dataTransfer) return;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", itemId);
  const transparentDragImage = document.createElement("canvas");
  transparentDragImage.width = 1;
  transparentDragImage.height = 1;
  event.dataTransfer.setDragImage(transparentDragImage, 0, 0);
}

function onGroupItemDrop(targetBucketKey, targetItemId) {
  const { bucketKey, itemId } = draggingGroupItem.value;
  if (!bucketKey || !itemId) return;
  const sourceBucket = scheduleBuckets.value.find((bucket) => bucket.key === bucketKey);
  const targetBucket = scheduleBuckets.value.find((bucket) => bucket.key === targetBucketKey);
  if (!sourceBucket || !targetBucket) return;
  const sourceIndex = sourceBucket.items.findIndex((item) => item.id === itemId);
  const targetIndex = targetBucket.items.findIndex((item) => item.id === targetItemId);
  if (sourceIndex < 0 || targetIndex < 0) return;

  const [movedItem] = sourceBucket.items.splice(sourceIndex, 1);
  targetBucket.items.splice(targetIndex, 0, movedItem);
  draggingGroupItem.value = { bucketKey: "", itemId: "" };
}

function onGroupListDrop(targetBucketKey) {
  const { bucketKey, itemId } = draggingGroupItem.value;
  if (!bucketKey || !itemId) return;
  const sourceBucket = scheduleBuckets.value.find((bucket) => bucket.key === bucketKey);
  const targetBucket = scheduleBuckets.value.find((bucket) => bucket.key === targetBucketKey);
  if (!sourceBucket || !targetBucket) return;
  const sourceIndex = sourceBucket.items.findIndex((item) => item.id === itemId);
  if (sourceIndex < 0) return;

  const [movedItem] = sourceBucket.items.splice(sourceIndex, 1);
  targetBucket.items.push(movedItem);
  draggingGroupItem.value = { bucketKey: "", itemId: "" };
}

function searchCollectionLogs() {
  // Computed list updates automatically by conditions.
}

function exportCollectionLogs() {
  if (filteredCollectionLogs.value.length === 0) {
    window.alert("当前没有可导出的日志数据");
    return;
  }
  window.alert(`已导出 ${filteredCollectionLogs.value.length} 条日志（示例）`);
}

function toggleMaskField(field) {
  if (maskingConfig.value.fields.includes(field)) {
    maskingConfig.value.fields = maskingConfig.value.fields.filter((item) => item !== field);
    return;
  }
  maskingConfig.value.fields = [...maskingConfig.value.fields, field];
}

function resetCleansingConfig() {
  cleansingConfig.value = {
    enabled: true,
    noiseEnabled: true,
    removeNullThreshold: "0-100",
    removeAbnormalRecords: true,
    abnormalRule: "替换为前一时刻有效数据",
    recollectEnabled: true,
    autoFillMissing: true,
    fillRule: "线性插值算法（默认）",
    customFillRule: "",
  };
  maskingConfig.value = {
    enabled: true,
    fields: ["生产线工艺参数", "人员敏感信息（姓名/工号）", "设备IP地址"],
    algorithm: "字段脱敏",
    formatMode: "保留前后缀格式",
    partialMask: "保留前4后2",
  };
  cleansingDraftDirty.value = true;
  showCleansingConfigModal.value = false;
  showMaskingConfigModal.value = false;
  window.alert("已重置数据清洗与脱敏配置");
}

function saveCleansingConfig() {
  localStorage.setItem(
    CLEANSING_CONFIG_KEY,
    JSON.stringify({
      cleansingConfig: cleansingConfig.value,
      maskingConfig: maskingConfig.value,
      version: cleansingVersion.value,
      publishedAt: cleansingPublishedAt.value,
      draftDirty: true,
    })
  );
  cleansingDraftDirty.value = true;
  window.alert("配置已保存，当前状态：待发布");
}

function publishCleansingConfig() {
  const confirmed = window.confirm("确认发布当前配置并立即生效吗？");
  if (!confirmed) return;
  cleansingVersion.value += 1;
  cleansingPublishedAt.value = new Date().toLocaleString();
  cleansingDraftDirty.value = false;
  localStorage.setItem(
    CLEANSING_CONFIG_KEY,
    JSON.stringify({
      cleansingConfig: cleansingConfig.value,
      maskingConfig: maskingConfig.value,
      version: cleansingVersion.value,
      publishedAt: cleansingPublishedAt.value,
      draftDirty: false,
    })
  );
  window.alert("配置已发布生效");
}

function loadCleansingConfig() {
  const raw = localStorage.getItem(CLEANSING_CONFIG_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (parsed.cleansingConfig) cleansingConfig.value = parsed.cleansingConfig;
    if (parsed.maskingConfig) maskingConfig.value = parsed.maskingConfig;
    if (parsed.version) cleansingVersion.value = parsed.version;
    if (parsed.publishedAt) cleansingPublishedAt.value = parsed.publishedAt;
    cleansingDraftDirty.value = Boolean(parsed.draftDirty);
  } catch {
    // ignore invalid local cache
  }
  cleansingConfigLoaded.value = true;
}

function onCleansingEnabledChange(event) {
  const enabled = event.target.checked;
  cleansingConfig.value.enabled = enabled;
  showCleansingConfigModal.value = enabled;
  if (!enabled) showCleansingConfigModal.value = false;
}

function onMaskingEnabledChange(event) {
  const enabled = event.target.checked;
  maskingConfig.value.enabled = enabled;
  showMaskingConfigModal.value = enabled;
  if (!enabled) showMaskingConfigModal.value = false;
}

function closeCleansingConfigModal() {
  showCleansingConfigModal.value = false;
}

function closeMaskingConfigModal() {
  showMaskingConfigModal.value = false;
}

function openCleansingConfigModal() {
  showCleansingConfigModal.value = true;
}

function openMaskingConfigModal() {
  showMaskingConfigModal.value = true;
}

function applyLinkConfig() {
  if (!linkRedundancyConfig.value.enabled) {
    window.alert("请先开启链路冗余功能");
    return;
  }
  window.alert("配置已应用，主备链路保障策略已生效");
}

function openLinkAdvancedConfig() {
  linkConfigDraft.value = {
    primary: { ...linkRedundancyConfig.value.primary },
    backup: { ...linkRedundancyConfig.value.backup },
  };
  showLinkAdvancedModal.value = true;
}

function closeLinkAdvancedModal() {
  showLinkAdvancedModal.value = false;
}

function saveLinkAdvancedConfig() {
  linkRedundancyConfig.value = {
    ...linkRedundancyConfig.value,
    primary: { ...linkConfigDraft.value.primary },
    backup: { ...linkConfigDraft.value.backup },
  };
  showLinkAdvancedModal.value = false;
  window.alert("链路配置已保存并生效");
}

function addLifeBandBinding() {
  window.alert("新增手环绑定功能开发中");
}

function viewLifeBandData(binding) {
  selectedLifeBandCode.value = binding.bandCode;
}

function unbindLifeBand(binding) {
  const confirmed = window.confirm(`确认解绑 ${binding.bandCode} 吗？`);
  if (!confirmed) return;
  lifeSignBindings.value = lifeSignBindings.value.filter((item) => item.bandCode !== binding.bandCode);
  if (selectedLifeBandCode.value === binding.bandCode) {
    selectedLifeBandCode.value = lifeSignBindings.value[0]?.bandCode || "";
  }
  if (lifeSignPagination.value.page > lifeSignTotalPages.value) {
    lifeSignPagination.value.page = lifeSignTotalPages.value;
  }
}

function selectLifeBand(binding) {
  selectedLifeBandCode.value = binding.bandCode;
}

function openFatigueModal() {
  showFatigueModal.value = true;
}

function closeFatigueModal() {
  showFatigueModal.value = false;
}

function openCommunicationModal() {
  showCommunicationModal.value = true;
}

function closeCommunicationModal() {
  showCommunicationModal.value = false;
}

function addCameraDevice() {
  cameraAccessModalMode.value = "add";
  editingCameraAccessCode.value = "";
  cameraAccessForm.value = {
    type: "网络摄像头",
    group: cameraGroups.value[0] || DEFAULT_CAMERA_GROUPS_LIST[0],
    name: "",
    ipOrCode: "",
    installLocation: "",
  };
  showCameraAccessModal.value = true;
}

function editCameraDevice(device) {
  cameraAccessModalMode.value = "edit";
  editingCameraAccessCode.value = device.code;
  cameraAccessForm.value = {
    type: device.type || "网络摄像头",
    group: device.group || cameraGroups.value[0] || DEFAULT_CAMERA_GROUPS_LIST[0],
    name: device.name || "",
    ipOrCode: device.ip || "",
    installLocation: typeof device.installLocation === "string" ? device.installLocation : "",
  };
  showCameraAccessModal.value = true;
}

function closeCameraAccessModal() {
  showCameraAccessModal.value = false;
  cameraAccessModalMode.value = "add";
  editingCameraAccessCode.value = "";
}

function saveCameraAccess() {
  const payload = {
    type: cameraAccessForm.value.type.trim(),
    group: cameraAccessForm.value.group.trim(),
    name: cameraAccessForm.value.name.trim(),
    ipOrCode: cameraAccessForm.value.ipOrCode.trim(),
    installLocation: cameraAccessForm.value.installLocation.trim(),
  };
  if (!payload.type || !payload.group || !payload.name || !payload.ipOrCode) {
    window.alert("请完整填写设备类型、所属分组、设备名称、IP地址/设备编号");
    return;
  }
  if (cameraAccessModalMode.value === "edit") {
    const target = cameraDevices.value.find((item) => item.code === editingCameraAccessCode.value);
    if (!target) {
      window.alert("未找到该设备，请刷新后重试");
      return;
    }
    target.type = payload.type;
    target.group = payload.group;
    target.name = payload.name;
    target.ip = payload.ipOrCode;
    target.installLocation = payload.installLocation;
    showCameraAccessModal.value = false;
    cameraAccessModalMode.value = "add";
    editingCameraAccessCode.value = "";
    window.alert("摄像头信息已保存");
    return;
  }
  const seed = cameraDevices.value.length + 1;
  const code = payload.ipOrCode.startsWith("CAM-")
    ? payload.ipOrCode
    : `CAM-${String(2026000 + seed).padStart(7, "0")}`;
  cameraDevices.value.unshift({
    code,
    name: payload.name,
    type: payload.type,
    ip: payload.ipOrCode,
    group: payload.group,
    status: "在线",
    installLocation: payload.installLocation,
    config: {
      resolution: "1920x1080",
      frameRate: "25fps",
      bitrate: "4Mbps",
      nightVision: "自动",
      ptzPermission: "管理员",
    },
  });
  showCameraAccessModal.value = false;
  window.alert("摄像头已保存并接入");
}

function refreshCameraDevices() {
  window.alert("设备状态已刷新");
}

function configCameraDevice(device) {
  selectedCameraConfigCode.value = device.code;
  cameraConfigForm.value = {
    resolution: device.config?.resolution || "1920x1080",
    frameRate: device.config?.frameRate || "25fps",
    bitrate: device.config?.bitrate || "4Mbps",
    nightVision: device.config?.nightVision || "自动",
    ptzPermission: device.config?.ptzPermission || "管理员",
  };
  showCameraConfigModal.value = true;
}

function previewCameraDevice(device) {
  window.alert(`预览 ${device.code} 视频流`);
}

function deleteCameraDevice(device) {
  const confirmed = window.confirm(`确认删除摄像头 ${device.code} 吗？`);
  if (!confirmed) return;
  cameraDevices.value = cameraDevices.value.filter((item) => item.code !== device.code);
  if (cameraPagination.value.page > cameraTotalPages.value) {
    cameraPagination.value.page = cameraTotalPages.value;
  }
}

function closeCameraConfigModal() {
  showCameraConfigModal.value = false;
  selectedCameraConfigCode.value = "";
}

function saveCameraConfig() {
  const target = cameraDevices.value.find((item) => item.code === selectedCameraConfigCode.value);
  if (!target) return;
  target.config = { ...cameraConfigForm.value };
  showCameraConfigModal.value = false;
  window.alert(`摄像头 ${target.code} 参数配置已保存`);
}

function onCameraFilterChange() {
  cameraPagination.value.page = 1;
}

function changeCameraPage(page) {
  if (page < 1 || page > cameraTotalPages.value) return;
  cameraPagination.value.page = page;
}

function loadCameraDeviceMonitoring() {
  const raw = localStorage.getItem(CAMERA_DEVICE_MONITORING_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    const base = cameraDeviceMonitoring.value;
    cameraDeviceMonitoring.value = {
      ...base,
      ...parsed,
      alarms: { ...base.alarms, ...(parsed.alarms || {}) },
      defaults: { ...base.defaults, ...(parsed.defaults || {}) },
    };
  } catch {
    // ignore invalid cache
  }
}

function openCameraDeviceMonitoringModal() {
  showCameraDeviceMonitoringModal.value = true;
}

function closeCameraDeviceMonitoringModal() {
  showCameraDeviceMonitoringModal.value = false;
}

function saveCameraDeviceMonitoring() {
  localStorage.setItem(CAMERA_DEVICE_MONITORING_KEY, JSON.stringify(cameraDeviceMonitoring.value));
  showCameraDeviceMonitoringModal.value = false;
  window.alert("设备状态监测配置已保存");
}

function persistCameraGroups() {
  localStorage.setItem(CAMERA_GROUPS_KEY, JSON.stringify(cameraGroups.value));
}

function ensureCameraGroupsCoverDevices() {
  const seen = new Set(cameraGroups.value);
  for (const d of cameraDevices.value) {
    if (d.group && !seen.has(d.group)) {
      cameraGroups.value.push(d.group);
      seen.add(d.group);
    }
  }
  if (!cameraGroups.value.length) {
    cameraGroups.value.push(DEFAULT_CAMERA_GROUPS_LIST[0]);
  }
}

function loadCameraGroups() {
  const raw = localStorage.getItem(CAMERA_GROUPS_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every((x) => typeof x === "string")) {
        cameraGroups.value = parsed;
      }
    } catch {
      // keep default
    }
  }
  ensureCameraGroupsCoverDevices();
}

function countCamerasInGroup(groupName) {
  return cameraDevices.value.filter((d) => d.group === groupName).length;
}

function openCameraGroupManageModal() {
  newCameraGroupInput.value = "";
  editingCameraGroup.value = null;
  showCameraGroupManageModal.value = true;
}

function closeCameraGroupManageModal() {
  showCameraGroupManageModal.value = false;
  editingCameraGroup.value = null;
}

function submitNewCameraGroup() {
  const t = newCameraGroupInput.value.trim();
  if (!t) {
    window.alert("请输入分组名称");
    return;
  }
  if (cameraGroups.value.includes(t)) {
    window.alert("该分组名称已存在");
    return;
  }
  cameraGroups.value.push(t);
  newCameraGroupInput.value = "";
  persistCameraGroups();
}

function startEditCameraGroup(name) {
  editingCameraGroup.value = { original: name, draft: name };
}

function cancelCameraGroupEdit() {
  editingCameraGroup.value = null;
}

function renameCameraGroup(from, to) {
  const t = to.trim();
  if (!t) {
    window.alert("分组名称不能为空");
    return false;
  }
  if (from === t) return true;
  const idx = cameraGroups.value.indexOf(from);
  if (idx < 0) return false;
  if (cameraGroups.value.includes(t)) {
    window.alert("已存在同名分组");
    return false;
  }
  cameraGroups.value[idx] = t;
  for (const d of cameraDevices.value) {
    if (d.group === from) d.group = t;
  }
  if (cameraAccessForm.value.group === from) cameraAccessForm.value.group = t;
  if (cameraGroupFilter.value === from) cameraGroupFilter.value = t;
  const exp = multiPreviewExpanded.value;
  if (Object.prototype.hasOwnProperty.call(exp, from)) {
    const next = { ...exp };
    next[t] = next[from];
    delete next[from];
    multiPreviewExpanded.value = next;
  }
  persistCameraGroups();
  return true;
}

function saveCameraGroupEdit() {
  if (!editingCameraGroup.value) return;
  const { original, draft } = editingCameraGroup.value;
  if (renameCameraGroup(original, draft)) {
    editingCameraGroup.value = null;
  }
}

function deleteCameraGroup(name) {
  const n = countCamerasInGroup(name);
  if (n > 0) {
    window.alert(`该分组下仍有 ${n} 个摄像头，无法删除。请先在列表中将摄像头调整到其他分组。`);
    return;
  }
  if (!window.confirm(`确认删除分组「${name}」？`)) return;
  cameraGroups.value = cameraGroups.value.filter((g) => g !== name);
  if (!cameraGroups.value.length) {
    cameraGroups.value.push(DEFAULT_CAMERA_GROUPS_LIST[0]);
  }
  if (cameraGroupFilter.value === name) cameraGroupFilter.value = "";
  if (cameraAccessForm.value.group === name) {
    cameraAccessForm.value.group = cameraGroups.value[0];
  }
  if (editingCameraGroup.value?.original === name) editingCameraGroup.value = null;
  persistCameraGroups();
}

function normalizeMultiPreviewSlots(slots, gridCount) {
  const next = [];
  for (let i = 0; i < gridCount; i++) {
    const s = slots[i];
    next.push(
      s && typeof s === "object"
        ? {
            cameraCode: s.cameraCode || null,
            locked: Boolean(s.locked),
            lockLabel: s.lockLabel || "",
            lockPin: typeof s.lockPin === "string" ? s.lockPin : "",
          }
        : { cameraCode: null, locked: false, lockLabel: "", lockPin: "" }
    );
  }
  return next;
}

function initMultiPreviewSlotsDefault() {
  multiPreviewGridCount.value = 4;
  multiPreviewSlots.value = [
    { cameraCode: "CAM-2026001", locked: false, lockLabel: "", lockPin: "" },
    { cameraCode: "CAM-2026008", locked: false, lockLabel: "", lockPin: "" },
    { cameraCode: null, locked: true, lockLabel: "关键设备监控", lockPin: "admin" },
    { cameraCode: null, locked: false, lockLabel: "", lockPin: "" },
  ];
}

function loadMultiPreviewLayout() {
  const raw = localStorage.getItem(MULTI_PREVIEW_LAYOUT_KEY);
  if (!raw) {
    initMultiPreviewSlotsDefault();
    return;
  }
  try {
    const p = JSON.parse(raw);
    const gc = [4, 9, 16].includes(p.gridCount) ? p.gridCount : 4;
    multiPreviewGridCount.value = gc;
    if (Array.isArray(p.slots) && p.slots.length) {
      multiPreviewSlots.value = normalizeMultiPreviewSlots(p.slots, gc);
    } else {
      initMultiPreviewSlotsDefault();
    }
  } catch {
    initMultiPreviewSlotsDefault();
  }
}

function saveMultiPreviewLayout() {
  localStorage.setItem(
    MULTI_PREVIEW_LAYOUT_KEY,
    JSON.stringify({
      gridCount: multiPreviewGridCount.value,
      slots: multiPreviewSlots.value,
    })
  );
  window.alert("布局已保存");
}

function setMultiPreviewGrid(n) {
  const prev = multiPreviewSlots.value;
  const next = [];
  for (let i = 0; i < n; i++) {
    if (prev[i]) {
      next.push({ ...prev[i] });
    } else {
      next.push({ cameraCode: null, locked: false, lockLabel: "", lockPin: "" });
    }
  }
  multiPreviewGridCount.value = n;
  multiPreviewSlots.value = next;
  const sel = multiPreviewSelectedIndex.value;
  if (sel !== null && sel !== undefined && sel >= n) {
    multiPreviewSelectedIndex.value = null;
  }
}

function selectMultiPreviewSlot(index) {
  if (multiPreviewSelectedIndex.value === index) {
    multiPreviewSelectedIndex.value = null;
  } else {
    multiPreviewSelectedIndex.value = index;
  }
}

function applyMultiPreviewScreenLock() {
  const i = multiPreviewSelectedIndex.value;
  if (i === null || i === undefined) {
    window.alert("请先点击选中要锁定的画面");
    return;
  }
  const slot = multiPreviewSlots.value[i];
  if (!slot) return;
  if (slot.locked) {
    window.alert("该画面已锁定，请在画面上使用密码解锁");
    return;
  }
  const pwdRaw = window.prompt(
    "请设置该画面的解锁密码（不少于 4 位）\n锁定后，解锁时将校验此密码。"
  );
  if (pwdRaw === null) return;
  const pwd = pwdRaw.trim();
  if (pwd.length < 4) {
    window.alert("密码长度不能少于 4 位");
    return;
  }
  const pwdAgainRaw = window.prompt("请再次输入密码以确认");
  if (pwdAgainRaw === null) return;
  if (pwd !== pwdAgainRaw.trim()) {
    window.alert("两次输入的密码不一致，请重新尝试锁定");
    return;
  }
  let lockLabel = "";
  if (slot.cameraCode) {
    const c = multiPreviewCameraByCode(slot.cameraCode);
    lockLabel = c ? c.name : "已锁定画面";
  } else {
    lockLabel = `画面 ${i + 1}`;
  }
  multiPreviewSlots.value.splice(i, 1, {
    cameraCode: slot.cameraCode,
    locked: true,
    lockLabel,
    lockPin: pwd,
  });
}

function isMultiPreviewGroupExpanded(group) {
  return multiPreviewExpanded.value[group] !== false;
}

function toggleMultiPreviewGroup(group) {
  multiPreviewExpanded.value[group] = !isMultiPreviewGroupExpanded(group);
}

function multiPreviewCameraByCode(code) {
  return cameraDevices.value.find((c) => c.code === code);
}

function multiPreviewCellCaption(slot) {
  if (slot.lockLabel) return slot.lockLabel;
  if (slot.cameraCode) {
    const c = multiPreviewCameraByCode(slot.cameraCode);
    return c ? c.name : "";
  }
  return "";
}

function onMultiPreviewDragStart(event, code) {
  event.dataTransfer.setData("text/plain", code);
  event.dataTransfer.effectAllowed = "copy";
}

function onMultiPreviewDragOver(index, event) {
  const slot = multiPreviewSlots.value[index];
  if (slot?.locked) {
    event.dataTransfer.dropEffect = "none";
    return;
  }
  event.dataTransfer.dropEffect = "copy";
}

function onMultiPreviewDrop(index, event) {
  const slot = multiPreviewSlots.value[index];
  if (!slot || slot.locked) return;
  const code = event.dataTransfer.getData("text/plain");
  if (!code) return;
  const cam = multiPreviewCameraByCode(code);
  if (!cam) return;
  multiPreviewSlots.value.splice(index, 1, {
    cameraCode: code,
    locked: false,
    lockLabel: "",
    lockPin: "",
  });
}

function unlockMultiPreviewSlot(index) {
  const slot = multiPreviewSlots.value[index];
  if (!slot?.locked) return;
  const pwdRaw = window.prompt("请输入解锁密码");
  if (pwdRaw === null) return;
  const entered = pwdRaw.trim();
  const expected = slot.lockPin?.trim() || "";
  const ok = expected ? entered === expected : entered === "admin";
  if (!ok) {
    window.alert("密码错误");
    return;
  }
  multiPreviewSlots.value.splice(index, 1, {
    cameraCode: slot.cameraCode,
    locked: false,
    lockLabel: "",
    lockPin: "",
  });
}

function multiPreviewPtzHint(direction) {
  const o = simulatedWorkshopCameraPtz.value;
  const pStep = 16;
  const tStep = 14;
  const zStep = 0.07;
  const maxP = 140;
  const maxT = 110;
  const minZ = 0.65;
  const maxZ = 1.75;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  switch (direction) {
    case "左":
      o.pan = clamp(o.pan - pStep, -maxP, maxP);
      break;
    case "右":
      o.pan = clamp(o.pan + pStep, -maxP, maxP);
      break;
    case "上":
      o.tilt = clamp(o.tilt - tStep, -maxT, maxT);
      break;
    case "下":
      o.tilt = clamp(o.tilt + tStep, -maxT, maxT);
      break;
    case "左上":
      o.pan = clamp(o.pan - pStep, -maxP, maxP);
      o.tilt = clamp(o.tilt - tStep, -maxT, maxT);
      break;
    case "右上":
      o.pan = clamp(o.pan + pStep, -maxP, maxP);
      o.tilt = clamp(o.tilt - tStep, -maxT, maxT);
      break;
    case "左下":
      o.pan = clamp(o.pan - pStep, -maxP, maxP);
      o.tilt = clamp(o.tilt + tStep, -maxT, maxT);
      break;
    case "右下":
      o.pan = clamp(o.pan + pStep, -maxP, maxP);
      o.tilt = clamp(o.tilt + tStep, -maxT, maxT);
      break;
    case "变焦缩小":
      o.zoom = clamp(o.zoom - zStep, minZ, maxZ);
      break;
    case "变焦放大":
      o.zoom = clamp(o.zoom + zStep, minZ, maxZ);
      break;
    case "停止":
      o.pan = 0;
      o.tilt = 0;
      o.zoom = 1;
      break;
    default:
      break;
  }
}

function onMultiPreviewCellDblclick(index) {
  if (multiPreviewFullscreenIndex.value === index) {
    multiPreviewFullscreenIndex.value = null;
  } else {
    multiPreviewFullscreenIndex.value = index;
  }
}

function clearMultiPreviewFullscreen() {
  multiPreviewFullscreenIndex.value = null;
}

function onMultiPreviewFullscreenKeydown(e) {
  if (e.key === "Escape") {
    multiPreviewFullscreenIndex.value = null;
  }
}

watch(multiPreviewFullscreenIndex, (v) => {
  if (v !== null) {
    window.addEventListener("keydown", onMultiPreviewFullscreenKeydown);
  } else {
    window.removeEventListener("keydown", onMultiPreviewFullscreenKeydown);
  }
});

function openMultiPreviewPresetModal() {
  newMultiPreviewPresetName.value = "";
  showMultiPreviewPresetModal.value = true;
}

function closeMultiPreviewPresetModal() {
  showMultiPreviewPresetModal.value = false;
}

function addMultiPreviewPreset() {
  const name = newMultiPreviewPresetName.value.trim();
  if (!name) {
    window.alert("请输入预置位名称");
    return;
  }
  if (multiPreviewPresetList.value.some((p) => p.name === name)) {
    window.alert("已存在同名预置位");
    return;
  }
  multiPreviewPresetList.value.push({
    id: `pre-${Date.now()}`,
    name,
    note: "自定义",
  });
  newMultiPreviewPresetName.value = "";
  window.alert(`预置位「${name}」已保存`);
}

function callMultiPreviewPreset(p) {
  window.alert(`已转动云台至预置位「${p.name}」`);
}

function openMultiPreviewCruiseModal() {
  showMultiPreviewCruiseModal.value = true;
}

function closeMultiPreviewCruiseModal() {
  showMultiPreviewCruiseModal.value = false;
}

function saveMultiPreviewCruise() {
  window.alert(
    `巡航「${multiPreviewCruiseForm.value.name}」配置已保存：路径 ${multiPreviewCruiseForm.value.sequence}，单点停留 ${multiPreviewCruiseForm.value.dwellSec} 秒`
  );
  showMultiPreviewCruiseModal.value = false;
}

function searchLifeSignBindings() {
  lifeSignPagination.value.page = 1;
}

function resetLifeSignFilters() {
  lifeSignFilters.value = { bandCode: "", userName: "", area: "", status: "" };
  lifeSignPagination.value.page = 1;
}

function changeLifeSignPage(page) {
  if (page < 1 || page > lifeSignTotalPages.value) return;
  lifeSignPagination.value.page = page;
}

function getScheduleSnapshot() {
  return {
    buckets: scheduleBuckets.value,
    selectedGroupId: selectedScheduleGroupId.value,
    groupSeed: groupSeed.value,
    taskSeed: scheduleTaskSeed.value,
    tasks: schedulePriorityTasks.value,
    runtime: scheduleRuntime.value,
  };
}

function saveScheduleConfig() {
  scheduleRuntime.value = {
    ...scheduleRuntime.value,
    lastSavedAt: new Date().toLocaleString(),
  };
  localStorage.setItem(SCHEDULE_CONFIG_KEY, JSON.stringify(getScheduleSnapshot()));
  window.alert("配置已保存");
}

function startSchedule() {
  if (!selectedScheduleGroup.value) {
    window.alert("请先选择一个分组后再启动调度");
    return;
  }
  scheduleRuntime.value = {
    ...scheduleRuntime.value,
    running: true,
    lastStartedAt: new Date().toLocaleString(),
  };
  localStorage.setItem(SCHEDULE_CONFIG_KEY, JSON.stringify(getScheduleSnapshot()));
  window.alert(`调度运行中：${selectedScheduleGroup.value.name}`);
}

function loadScheduleConfig() {
  const raw = localStorage.getItem(SCHEDULE_CONFIG_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.buckets) && parsed.buckets.length > 0) {
      scheduleBuckets.value = parsed.buckets;
    }
    if (parsed.selectedGroupId) selectedScheduleGroupId.value = parsed.selectedGroupId;
    if (parsed.groupSeed) groupSeed.value = parsed.groupSeed;
    if (parsed.taskSeed) scheduleTaskSeed.value = parsed.taskSeed;
    if (Array.isArray(parsed.tasks)) schedulePriorityTasks.value = parsed.tasks;
    if (parsed.runtime) scheduleRuntime.value = parsed.runtime;
  } catch {
    // ignore invalid local cache
  }
}

watch(
  () => scheduleBuckets.value,
  () => {
    syncGroupPriorityToTasks();
  },
  { deep: true }
);

watch(
  [cleansingConfig, maskingConfig],
  () => {
    if (!cleansingConfigLoaded.value) return;
    cleansingDraftDirty.value = true;
  },
  { deep: true }
);

function openAddAdapterModal() {
  adapterModalMode.value = "add";
  editingAdapterCode.value = "";
  adapterForm.value = {
    code: "",
    type: "",
    protocol: "",
    ip: "",
    port: "502",
    frequency: "5秒/次",
    points: "",
    status: "在线",
    monitor: {
      onlineCount: 20,
      abnormalCount: 1,
      todayAlerts: 0,
      trend: [
        { time: "00:00", online: 18, abnormal: 1 },
        { time: "04:00", online: 19, abnormal: 1 },
        { time: "08:00", online: 20, abnormal: 1 },
        { time: "12:00", online: 20, abnormal: 1 },
        { time: "16:00", online: 20, abnormal: 1 },
        { time: "20:00", online: 20, abnormal: 1 },
      ],
    },
  };
  adapterModalMessage.value = "";
  showAdapterModal.value = true;
}

function openEditAdapterModal(code) {
  const target = adapterDevices.value.find((item) => item.code === code);
  if (!target) return;
  adapterModalMode.value = "edit";
  editingAdapterCode.value = code;
  adapterForm.value = {
    code: target.code,
    type: target.type,
    protocol: target.protocol,
    ip: target.ip || "",
    port: target.port || "502",
    frequency: target.frequency,
    points: target.points || "",
    status: target.status,
  };
  adapterModalMessage.value = "";
  showAdapterModal.value = true;
}

function closeAdapterModal() {
  adapterModalMessage.value = "";
  showAdapterModal.value = false;
}

function testAdapterConnection() {
  if (!adapterForm.value.ip.trim() || !adapterForm.value.port.trim()) {
    adapterModalMessage.value = "请先填写设备IP和端口后再测试连接";
    adapterModalMessageType.value = "error";
    return;
  }
  adapterModalMessage.value = "连接测试成功，设备可访问";
  adapterModalMessageType.value = "success";
}

function submitAdapterConfig() {
  const payload = {
    code: adapterForm.value.code.trim(),
    type: adapterForm.value.type.trim(),
    protocol: adapterForm.value.protocol.trim(),
    ip: adapterForm.value.ip.trim(),
    port: adapterForm.value.port.trim(),
    frequency: adapterForm.value.frequency.trim(),
    points: adapterForm.value.points.trim(),
    status: adapterForm.value.status,
  };
  if (
    !payload.code ||
    !payload.type ||
    !payload.protocol ||
    !payload.ip ||
    !payload.port ||
    !payload.frequency
  ) {
    adapterModalMessage.value = "请完整填写设备接入配置";
    adapterModalMessageType.value = "error";
    return;
  }
  const allowedProtocols = deviceTypeProtocolMap[payload.type] || [];
  if (allowedProtocols.length > 0 && !allowedProtocols.includes(payload.protocol)) {
    adapterModalMessage.value = "当前设备类型与所选通信协议不匹配，请重新选择";
    adapterModalMessageType.value = "error";
    return;
  }
  const duplicated = adapterDevices.value.some(
    (item) => item.code === payload.code && item.code !== editingAdapterCode.value
  );
  if (duplicated) {
    adapterModalMessage.value = "设备编号已存在，请使用其他编号";
    adapterModalMessageType.value = "error";
    return;
  }
  if (adapterModalMode.value === "add") {
    const record = {
      ...payload,
      monitor: {
        onlineCount: 20,
        abnormalCount: 1,
        todayAlerts: 0,
        trend: [
          { time: "00:00", online: 18, abnormal: 1 },
          { time: "04:00", online: 19, abnormal: 1 },
          { time: "08:00", online: 20, abnormal: 1 },
          { time: "12:00", online: 20, abnormal: 1 },
          { time: "16:00", online: 20, abnormal: 1 },
          { time: "20:00", online: 20, abnormal: 1 },
        ],
      },
    };
    adapterDevices.value.unshift(record);
    selectedAdapterCode.value = record.code;
    window.alert("新增设备接入成功");
  } else {
    const index = adapterDevices.value.findIndex((item) => item.code === editingAdapterCode.value);
    if (index >= 0) {
      const existingMonitor = adapterDevices.value[index].monitor;
      adapterDevices.value[index] = { ...payload, monitor: existingMonitor };
    }
    selectedAdapterCode.value = payload.code;
    window.alert(`设备 ${payload.code} 已更新`);
  }
  adapterPagination.value.page = 1;
  showAdapterModal.value = false;
  adapterModalMessage.value = "";
}

function onAdapterTypeChange() {
  const allowedProtocols = deviceTypeProtocolMap[adapterForm.value.type] || [];
  if (!allowedProtocols.includes(adapterForm.value.protocol)) {
    adapterForm.value.protocol = "";
  }
}

function deleteAdapterDevice(code) {
  const confirmed = window.confirm(`确认删除设备 ${code} 吗？`);
  if (!confirmed) return;
  adapterDevices.value = adapterDevices.value.filter((item) => item.code !== code);
  if (selectedAdapterCode.value === code) {
    selectedAdapterCode.value = adapterDevices.value[0]?.code || "";
  }
  if (adapterPagination.value.page > adapterTotalPages.value) {
    adapterPagination.value.page = adapterTotalPages.value;
  }
  window.alert(`设备 ${code} 已删除`);
}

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
  return (
    localStorage.getItem(CURRENT_USER_KEY) ||
    sessionStorage.getItem(CURRENT_USER_KEY) ||
    ""
  );
}

let appMessageTimer = null;

function showMessage(text, type = "success") {
  if (appMessageTimer) {
    clearTimeout(appMessageTimer);
    appMessageTimer = null;
  }
  message.value = text;
  messageType.value = type;
  if (isLoggedIn.value) {
    appMessageTimer = window.setTimeout(() => {
      message.value = "";
      appMessageTimer = null;
    }, 3200);
  }
}

function resetMessage() {
  if (appMessageTimer) {
    clearTimeout(appMessageTimer);
    appMessageTimer = null;
  }
  message.value = "";
}

function switchMode(mode) {
  authMode.value = mode;
  resetMessage();
}

function openModule(moduleName) {
  const item = sidebarItems.value.find((i) => i.label === moduleName);
  if (item) {
    if (item.key === "monitoring") {
      expandedMenus.value.monitoring = true;
      expandedMenus.value["monitoring-data"] = true;
      goToPage("monitoring-data-adapter");
      return;
    }
    if (item.key === "risk") {
      expandedMenus.value.risk = true;
      expandedMenus.value["risk-dynamic"] = true;
      goToPage("risk-dynamic-history-mining");
      return;
    }
    if (item.key === "equipment-health") {
      expandedMenus.value["equipment-health"] = true;
      expandedMenus.value["equipment-awareness"] = true;
      goToPage("equipment-awareness-ledger");
      return;
    }
    if (item.key === "personnel-safety") {
      expandedMenus.value["personnel-safety"] = true;
      expandedMenus.value["personnel-location"] = true;
      goToPage("personnel-location-access");
      return;
    }
    goNav(item);
  }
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

  if (loginForm.value.remember) {
    localStorage.setItem(CURRENT_USER_KEY, matched.username);
    sessionStorage.removeItem(CURRENT_USER_KEY);
  } else {
    sessionStorage.setItem(CURRENT_USER_KEY, matched.username);
    localStorage.removeItem(CURRENT_USER_KEY);
  }
  currentUser.value = matched.username;
  loginForm.value = { username: "", password: "", remember: true };
}

function handleLogout() {
  resetMessage();
  riskReportNavModalOpen.value = false;
  riskReportExportModalOpen.value = false;
  riskReportHistoryModalOpen.value = false;
  riskRealtimeDetailOpen.value = false;
  riskRealtimeDetailRow.value = null;
  localStorage.removeItem(CURRENT_USER_KEY);
  sessionStorage.removeItem(CURRENT_USER_KEY);
  currentUser.value = "";
  authMode.value = "login";
  goToPage("home", true);
  expandedMenus.value.monitoring = true;
  expandedMenus.value["monitoring-data"] = true;
}

function goToPage(page, replace = false) {
  const normalizedPage = pageHashMap[page] ? page : "home";
  currentPage.value = normalizedPage;
  const targetHash = `#${pageHashMap[normalizedPage]}`;
  if (window.location.hash === targetHash) return;
  if (replace) {
    const clean = `${window.location.pathname}${window.location.search}${targetHash}`;
    window.history.replaceState(null, "", clean);
    return;
  }
  window.location.hash = pageHashMap[normalizedPage];
}

function handleHashRouteChange() {
  const targetPage = getPageFromLocationHash();
  currentPage.value = targetPage;
  if (targetPage.startsWith("monitoring")) {
    expandedMenus.value.monitoring = true;
    expandedMenus.value["monitoring-data"] = true;
  }
  if (targetPage.startsWith("risk")) {
    expandedMenus.value.risk = true;
    expandedMenus.value["risk-dynamic"] = true;
    expandedMenus.value["risk-alert"] = true;
  }
  if (targetPage.startsWith("equipment-")) {
    expandedMenus.value["equipment-health"] = true;
    if (targetPage.startsWith("equipment-awareness")) {
      expandedMenus.value["equipment-awareness"] = true;
    }
    if (targetPage.startsWith("equipment-predictive")) {
      expandedMenus.value["equipment-predictive"] = true;
    }
  }
  if (targetPage.startsWith("personnel-")) {
    expandedMenus.value["personnel-safety"] = true;
    if (targetPage.startsWith("personnel-location")) {
      expandedMenus.value["personnel-location"] = true;
    }
    if (targetPage.startsWith("personnel-compliance")) {
      expandedMenus.value["personnel-compliance"] = true;
    }
  }
}

/** ---------- 视频检索与回放 ---------- */
const PLAYBACK_LOG_STORAGE_KEY = "safety-system-playback-logs";
const PLAYBACK_LOG_FLAG_KEY = "safety-system-playback-log-enabled";
const PLAYBACK_SEARCH_PRESETS_KEY = "safety-system-playback-search-presets";
const PLAYBACK_DURATION_SEC = 4845;

function padTimePart(n) {
  return String(n).padStart(2, "0");
}
function toDatetimeLocalValue(d) {
  return `${d.getFullYear()}-${padTimePart(d.getMonth() + 1)}-${padTimePart(d.getDate())}T${padTimePart(d.getHours())}:${padTimePart(d.getMinutes())}:${padTimePart(d.getSeconds())}`;
}
function formatPlaybackClock(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${padTimePart(h)}:${padTimePart(m)}:${padTimePart(sec)}`;
}
function formatPlaybackDurationCn(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m <= 0) return `${sec}秒`;
  return `${m}分${sec}秒`;
}
function parseEventTimeToDate(str) {
  const m = str.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/);
  if (!m) return new Date();
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

const playbackFiltersInitialized = ref(false);
const playbackFilters = ref({
  startLocal: "",
  endLocal: "",
  area: "",
  cameraCode: "",
  eventType: "",
  alarmKeyword: "",
});
const playbackQuickRange = ref(null);
const playbackSearchHitCount = ref(0);
const playbackDurationSec = PLAYBACK_DURATION_SEC;
const playbackCurrentSec = ref(920);
const playbackPlaying = ref(false);
const playbackSpeed = ref(1);
const playbackSpeedOptions = [0.5, 1, 1.5, 2, 4];
let playbackTickId = null;
const playbackSimPtz = ref({ pan: 0, tilt: 0, zoom: 1 });
const playbackPreviewWorldStyle = computed(() => {
  const { pan, tilt, zoom } = playbackSimPtz.value;
  return {
    transform: `translate(${pan}px, ${tilt}px) scale(${zoom})`,
    transformOrigin: "center center",
  };
});
const playbackFullscreen = ref(false);
const playbackClipStartSec = ref(null);
const playbackClipEndSec = ref(null);
const playbackSessionStartAt = ref(null);
const playbackLogEnabled = ref(
  localStorage.getItem(PLAYBACK_LOG_FLAG_KEY) !== "0"
);
const playbackLogs = ref([]);
const playbackLogQuery = ref({ operator: "", cameraCode: "" });

const playbackAreaOptions = computed(() => {
  const set = new Set(cameraDevices.value.map((c) => c.group).filter(Boolean));
  return ["", ...Array.from(set)];
});

const playbackEventSeed = [
  {
    id: "EV-202603300001",
    type: "设备故障",
    typeKey: "fault",
    time: "2026-03-30 10:25:30",
    cameraCode: "CAM-2026001",
    cameraName: "车间一号摄像头",
    desc: "冲压机主轴温度异常，超过阈值 85℃，已触发设备保护停机建议。",
  },
  {
    id: "EV-202603300002",
    type: "安全预警",
    typeKey: "safety",
    time: "2026-03-30 09:12:18",
    cameraCode: "CAM-2026008",
    cameraName: "高危区域监测",
    desc: "检测到作业人员未佩戴安全帽进入高危区域，声光告警已联动。",
  },
  {
    id: "EV-202603300003",
    type: "生产异常",
    typeKey: "production",
    time: "2026-03-29 16:40:05",
    cameraCode: "CAM-2026019",
    cameraName: "装卸平台监控",
    desc: "装卸区滞留超时，影响物流节拍，请调度现场确认。",
  },
  {
    id: "EV-202603290004",
    type: "设备故障",
    typeKey: "fault",
    time: "2026-03-29 14:08:44",
    cameraCode: "CAM-2026022",
    cameraName: "动力间热成像",
    desc: "配电柜红外温升偏高，超过预警线，建议安排巡检。",
  },
  {
    id: "EV-202603280005",
    type: "安全预警",
    typeKey: "safety",
    time: "2026-03-28 11:03:22",
    cameraCode: "CAM-2026002",
    cameraName: "车间二号摄像头",
    desc: "通道堆放物侵占消防间距，已推送整改工单。",
  },
];

const playbackEvents = ref([...playbackEventSeed]);

function loadPlaybackLogsFromStorage() {
  try {
    const raw = localStorage.getItem(PLAYBACK_LOG_STORAGE_KEY);
    if (raw) {
      playbackLogs.value = JSON.parse(raw);
      return;
    }
  } catch {
    /* ignore */
  }
  playbackLogs.value = [
    {
      operator: "周建明",
      opAt: "2026-03-30 09:15:22",
      cameraCode: "CAM-2026001",
      rangeLabel: "09:00:00 — 09:45:00",
      durationSec: 920,
      terminal: "PC-001 (192.168.1.101)",
      opType: "回放",
    },
    {
      operator: "刘晓红",
      opAt: "2026-03-29 16:22:01",
      cameraCode: "CAM-2026008",
      rangeLabel: "15:50:00 — 16:30:00",
      durationSec: 480,
      terminal: "PC-002 (192.168.1.112)",
      opType: "抓拍",
    },
    {
      operator: "韩志勇",
      opAt: "2026-03-29 10:05:33",
      cameraCode: "CAM-2026019",
      rangeLabel: "09:30:00 — 10:10:00",
      durationSec: 2100,
      terminal: "PC-003 (192.168.1.108)",
      opType: "剪辑",
    },
  ];
}

function persistPlaybackLogs() {
  try {
    localStorage.setItem(PLAYBACK_LOG_STORAGE_KEY, JSON.stringify(playbackLogs.value.slice(0, 300)));
  } catch {
    /* ignore */
  }
}

function playbackTerminalLabel() {
  return "PC-001 (192.168.1.101)";
}

function appendPlaybackLog(payload) {
  const row = {
    operator: currentUser.value || "访客",
    opAt: formatPlaybackLogNow(),
    cameraCode: payload.cameraCode || playbackFilters.value.cameraCode || "—",
    rangeLabel: payload.rangeLabel || playbackRangeLabel(),
    durationSec: payload.durationSec ?? 0,
    terminal: playbackTerminalLabel(),
    opType: payload.opType || "回放",
  };
  playbackLogs.value.unshift(row);
  persistPlaybackLogs();
}

function formatPlaybackLogNow() {
  const d = new Date();
  return `${d.getFullYear()}-${padTimePart(d.getMonth() + 1)}-${padTimePart(d.getDate())} ${padTimePart(d.getHours())}:${padTimePart(d.getMinutes())}:${padTimePart(d.getSeconds())}`;
}

function playbackRangeLabel() {
  const a = playbackFilters.value.startLocal.replace("T", " ");
  const b = playbackFilters.value.endLocal.replace("T", " ");
  if (!playbackFilters.value.startLocal || !playbackFilters.value.endLocal) return "—";
  return `${a.slice(11)} — ${b.slice(11)}`;
}

function initPlaybackFiltersDefaults() {
  const end = new Date();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  playbackFilters.value.endLocal = toDatetimeLocalValue(end);
  playbackFilters.value.startLocal = toDatetimeLocalValue(start);
}

function applyPlaybackQuickRange(key) {
  playbackQuickRange.value = key;
  const now = new Date();
  const end = new Date(now);
  let start = new Date(now);
  if (key === "today") {
    start.setHours(0, 0, 0, 0);
  } else if (key === "yesterday") {
    start.setDate(start.getDate() - 1);
    start.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() - 1);
    end.setHours(23, 59, 59, 0);
  } else if (key === "d7") {
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
  } else if (key === "d30") {
    start.setDate(start.getDate() - 30);
    start.setHours(0, 0, 0, 0);
  }
  playbackFilters.value.startLocal = toDatetimeLocalValue(start);
  playbackFilters.value.endLocal = toDatetimeLocalValue(end);
}

function filteredPlaybackEvents() {
  const f = playbackFilters.value;
  return playbackEvents.value.filter((ev) => {
    if (f.area) {
      const cam = cameraDevices.value.find((c) => c.code === ev.cameraCode);
      if (!cam || cam.group !== f.area) return false;
    }
    if (f.cameraCode && ev.cameraCode !== f.cameraCode) return false;
    if (f.eventType) {
      if (f.eventType === "安全预警" && ev.typeKey !== "safety") return false;
      if (f.eventType === "设备故障" && ev.typeKey !== "fault") return false;
      if (f.eventType === "生产异常" && ev.typeKey !== "production") return false;
    }
    if (f.alarmKeyword.trim()) {
      const k = f.alarmKeyword.trim();
      if (!ev.desc.includes(k) && !ev.id.includes(k)) return false;
    }
    const t = parseEventTimeToDate(ev.time).getTime();
    if (f.startLocal) {
      const st = new Date(f.startLocal).getTime();
      if (t < st) return false;
    }
    if (f.endLocal) {
      const et = new Date(f.endLocal).getTime();
      if (t > et) return false;
    }
    return true;
  });
}

function searchPlaybackVideos() {
  playbackSearchHitCount.value = filteredPlaybackEvents().length;
  showMessage(`检索完成，共匹配 ${playbackSearchHitCount.value} 条关联事件`);
  if (playbackLogEnabled.value) {
    appendPlaybackLog({
      opType: "回放",
      durationSec: 0,
      rangeLabel: `${playbackRangeLabel()} · 检索`,
    });
  }
}

function stopPlaybackTick() {
  if (playbackTickId != null) {
    clearInterval(playbackTickId);
    playbackTickId = null;
  }
}

function playbackTickStep() {
  if (!playbackPlaying.value) return;
  const step = 0.25 * playbackSpeed.value;
  let next = playbackCurrentSec.value + step;
  if (next >= playbackDurationSec) {
    next = playbackDurationSec;
    playbackCurrentSec.value = next;
    playbackPlaying.value = false;
    stopPlaybackTick();
    return;
  }
  playbackCurrentSec.value = next;
  playbackSimPtz.value = {
    pan: Math.sin(next / 80) * 18,
    tilt: Math.cos(next / 100) * 12,
    zoom: 1 + Math.sin(next / 200) * 0.04,
  };
}

function startPlaybackTick() {
  stopPlaybackTick();
  playbackTickId = window.setInterval(playbackTickStep, 250);
}

watch(playbackPlaying, (on) => {
  if (on) {
    if (playbackSessionStartAt.value == null) playbackSessionStartAt.value = Date.now();
    startPlaybackTick();
  } else {
    stopPlaybackTick();
    if (playbackSessionStartAt.value != null) {
      if (playbackLogEnabled.value) {
        const dur = Math.max(0, (Date.now() - playbackSessionStartAt.value) / 1000);
        if (dur > 2) {
          appendPlaybackLog({
            opType: "回放",
            durationSec: Math.round(dur),
          });
        }
      }
      playbackSessionStartAt.value = null;
    }
  }
});

watch(playbackLogEnabled, (v) => {
  localStorage.setItem(PLAYBACK_LOG_FLAG_KEY, v ? "1" : "0");
});

watch(
  () => currentPage.value,
  (p) => {
    if (p === "monitoring-video-search-playback") {
      if (!playbackFiltersInitialized.value) {
        initPlaybackFiltersDefaults();
        playbackFiltersInitialized.value = true;
      }
      loadPlaybackLogsFromStorage();
    } else {
      playbackPlaying.value = false;
    }
    if (p === "monitoring-video-mobile-alert") {
      readMotionAlertStore();
      readMotionHistory();
      loadMotionAlarmEvents();
      applyCameraMotionToForm(motionAlertSelectedCamera.value);
    }
    if (p === "risk-dynamic-history-mining") {
      loadRiskHistoryRecords();
      loadRiskEquipmentPredictPref();
    }
    if (p === "risk-dynamic-data-ingest") {
      loadRiskIngestConfig();
    }
    if (p === "risk-dynamic-report") {
      loadRiskReportPageConfig();
    }
  }
);

function togglePlaybackPlay() {
  playbackPlaying.value = !playbackPlaying.value;
}

function setPlaybackRate(rate) {
  playbackSpeed.value = rate;
}

function seekPlaybackRatio(ratio) {
  playbackPlaying.value = false;
  const r = Math.min(1, Math.max(0, ratio));
  playbackCurrentSec.value = Math.round(r * playbackDurationSec);
}

function skipPlaybackScene(deltaSec) {
  playbackCurrentSec.value = Math.min(
    playbackDurationSec,
    Math.max(0, playbackCurrentSec.value + deltaSec)
  );
}

function jumpPlaybackEventWindow(ev) {
  const center = parseEventTimeToDate(ev.time);
  const start = new Date(center.getTime() - 30 * 60 * 1000);
  const end = new Date(center.getTime() + 30 * 60 * 1000);
  playbackFilters.value.startLocal = toDatetimeLocalValue(start);
  playbackFilters.value.endLocal = toDatetimeLocalValue(end);
  playbackFilters.value.cameraCode = ev.cameraCode;
  playbackQuickRange.value = null;
  playbackSearchHitCount.value = filteredPlaybackEvents().length;
  playbackCurrentSec.value = Math.min(1800, playbackDurationSec * 0.35);
  playbackPlaying.value = true;
  showMessage(`已定位事件 ${ev.id} 前后 30 分钟录像区间`);
  if (playbackLogEnabled.value) {
    appendPlaybackLog({
      opType: "回放",
      durationSec: 0,
      rangeLabel: `${playbackFilters.value.startLocal.replace("T", " ")} — ${playbackFilters.value.endLocal.replace("T", " ")} · 事件联动`,
      cameraCode: ev.cameraCode,
    });
  }
}

function playbackSnapshot() {
  showMessage("抓拍已保存至本地相册目录（模拟）");
  if (playbackLogEnabled.value) {
    appendPlaybackLog({
      opType: "抓拍",
      durationSec: 0,
      cameraCode: playbackFilters.value.cameraCode || "CAM-2026001",
    });
  }
}

function playbackClip() {
  const a = playbackClipStartSec.value;
  const b = playbackClipEndSec.value ?? playbackCurrentSec.value;
  if (a == null) {
    playbackClipStartSec.value = playbackCurrentSec.value;
    showMessage("已标记入点，请移动进度并再次点击「剪辑」标记出点");
    return;
  }
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  showMessage(
    `片段 ${formatPlaybackClock(start)} — ${formatPlaybackClock(end)} 已生成下载任务`
  );
  if (playbackLogEnabled.value) {
    appendPlaybackLog({
      opType: "剪辑",
      durationSec: Math.round(end - start),
      rangeLabel: `${formatPlaybackClock(start)} — ${formatPlaybackClock(end)}`,
    });
  }
  playbackClipStartSec.value = null;
  playbackClipEndSec.value = null;
}

function togglePlaybackFullscreen() {
  playbackFullscreen.value = !playbackFullscreen.value;
}

function downloadPlaybackVideoDemo() {
  showMessage("录像下载任务已加入队列，完成后将推送站内通知");
}

function exportPlaybackLogsCsv() {
  const rows = filteredPlaybackLogsTable.value;
  const header = ["操作人", "操作时间", "摄像头编号", "回放时间段", "回放时长", "操作终端", "操作类型"];
  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [
        r.operator,
        r.opAt,
        r.cameraCode,
        r.rangeLabel,
        formatPlaybackDurationCn(r.durationSec),
        r.terminal,
        r.opType,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",")
    ),
  ];
  const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `playback-log-${formatPlaybackLogNow().replace(/[: ]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showMessage("回放日志已导出");
}

const filteredPlaybackLogsTable = computed(() => {
  const q = playbackLogQuery.value;
  return playbackLogs.value.filter((r) => {
    if (q.operator.trim() && !r.operator.includes(q.operator.trim())) return false;
    if (q.cameraCode.trim() && !r.cameraCode.includes(q.cameraCode.trim())) return false;
    return true;
  });
});

function savePlaybackSearchPreset() {
  try {
    localStorage.setItem(PLAYBACK_SEARCH_PRESETS_KEY, JSON.stringify(playbackFilters.value));
    showMessage("当前检索条件已保存");
  } catch {
    showMessage("保存失败", "error");
  }
}

function resetPlaybackFilters() {
  playbackQuickRange.value = null;
  initPlaybackFiltersDefaults();
  playbackFilters.value.area = "";
  playbackFilters.value.cameraCode = "";
  playbackFilters.value.eventType = "";
  playbackFilters.value.alarmKeyword = "";
}

function exportPlaybackSegmentDemo() {
  showMessage("所选片段导出任务已创建");
}

/** ---------- 移动侦测与告警联动 ---------- */
const MOTION_ALERT_STORE_KEY = "safety-motion-alert-config";
const MOTION_ALERT_HISTORY_KEY = "safety-motion-alert-history";
const MOTION_ALARM_EVENTS_KEY = "safety-motion-alarm-events-v3";
const motionForestPreviewUrl =
  "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1600&q=80";

const motionAlertTab = ref("detect");
const motionAlertSelectedCamera = ref("CAM-2026001");
const motionAlertEnabled = ref(true);
const motionAlertSensitivity = ref(6);
const motionAlertTriggerDelay = ref(2);
const motionAlertZones = ref([]);
const motionSelectedZoneId = ref(null);
const motionDraftRect = ref(null);
const motionPanContext = ref(null);
const motionAlertStore = ref({});
const motionHistoryList = ref([]);
const showMotionHistoryModal = ref(false);
const motionHistoryModalTab = ref("stats");
const motionAlarmEvents = ref([]);
const motionHistoryModalFilters = ref({
  startLocal: "",
  endLocal: "",
  area: "",
  cameraCode: "",
});
const motionHistoryQuickRange = ref(null);
/** 告警统计分析：近7天 / 近30天 */
const motionStatsRange = ref("d30");
const motionLinkageVoice = ref(true);
const motionLinkagePush = ref(true);
const motionLinkageRecord = ref(true);
const motionLinkageSms = ref(false);
/** 多级联动扩展字段（按摄像头持久化在 linkage 中） */
const motionLinkageWechatEnabled = ref(true);
const motionLinkageWechatIds = ref("");
const motionLinkageSmsPhones = ref("");
const motionLinkageSoundDevice = ref("alarm-01");
const motionLinkageCameraFocusEnabled = ref(true);
const motionLinkageDesktopPopup = ref(true);
const motionLinkageVideoDuration = ref("pre1post1");
const motionLinkageFocusedCard = ref("wechat");
const motionSoundDeviceOptions = [
  { value: "alarm-01", label: "现场声光报警器-01" },
  { value: "alarm-02", label: "现场声光报警器-02" },
  { value: "alarm-hall", label: "车间入口声光柱-03" },
];
const motionVideoDurationOptions = [
  { value: "pre1post1", label: "前1分钟+后1分钟" },
  { value: "pre30post30", label: "前30秒+后30秒" },
  { value: "pre2post2", label: "前2分钟+后2分钟" },
];
let motionGlobalPointerCleanup = null;

function motionNewZoneId() {
  return `zone-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function readMotionAlertStore() {
  try {
    const raw = localStorage.getItem(MOTION_ALERT_STORE_KEY);
    motionAlertStore.value = raw ? JSON.parse(raw) : {};
  } catch {
    motionAlertStore.value = {};
  }
}

function readMotionHistory() {
  try {
    const raw = localStorage.getItem(MOTION_ALERT_HISTORY_KEY);
    motionHistoryList.value = raw ? JSON.parse(raw) : [];
  } catch {
    motionHistoryList.value = [];
  }
}

function cameraRegionByCode(code) {
  const c = cameraDevices.value.find((x) => x.code === code);
  return c?.group || "未分区";
}

function cameraNameByCode(code) {
  return cameraDevices.value.find((x) => x.code === code)?.name || code;
}

function buildMotionAlarmSeedEvents() {
  let codes = cameraDevices.value.map((c) => c.code).filter(Boolean);
  if (!codes.length) {
    codes = ["CAM-2026001", "CAM-2026002", "CAM-2026008", "CAM-2026015", "CAM-2026019", "CAM-2026022"];
  }
  const rows = [];
  let seq = 0;
  const now = new Date();
  for (let d = 0; d < 34; d += 1) {
    const perDay = 10 + (d % 8);
    for (let k = 0; k < perDay; k += 1) {
      const hour = 5 + ((seq + k * 2 + d * 3) % 18);
      const minute = (seq * 13 + k * 7 + d * 5) % 60;
      const date = new Date(now);
      date.setDate(date.getDate() - d);
      date.setHours(hour, minute, 0, 0);
      const at = `${date.getFullYear()}-${padTimePart(date.getMonth() + 1)}-${padTimePart(date.getDate())} ${padTimePart(date.getHours())}:${padTimePart(date.getMinutes())}:00`;
      const code = codes[(seq + d + k) % codes.length];
      const falsePositive = seq % 5 !== 0 && seq % 11 !== 0;
      seq += 1;
      rows.push({
        id: `ALM-${String(seq).padStart(6, "0")}`,
        at,
        cameraCode: code,
        region: cameraRegionByCode(code),
        cameraName: cameraNameByCode(code),
        falsePositive,
      });
    }
  }
  return rows;
}

function persistMotionAlarmEvents() {
  try {
    localStorage.setItem(MOTION_ALARM_EVENTS_KEY, JSON.stringify(motionAlarmEvents.value.slice(0, 2800)));
  } catch {
    /* ignore */
  }
}

/** 保存侦测配置后写入几条告警明细，供统计分析与告警历史共用 */
function appendMotionAlarmsOnConfigSave(cameraCode) {
  if (!motionAlertEnabled.value) return;
  const region = cameraRegionByCode(cameraCode);
  const cameraName = cameraNameByCode(cameraCode);
  const base = Date.now();
  const additions = [];
  for (let i = 0; i < 3; i += 1) {
    const d = new Date(base - i * 38000);
    const at = `${d.getFullYear()}-${padTimePart(d.getMonth() + 1)}-${padTimePart(d.getDate())} ${padTimePart(d.getHours())}:${padTimePart(d.getMinutes())}:${padTimePart(d.getSeconds())}`;
    additions.push({
      id: `ALM-SAVE-${base}-${i}`,
      at,
      cameraCode,
      region,
      cameraName,
      falsePositive: (base + i * 17) % 4 !== 0,
    });
  }
  motionAlarmEvents.value = [...additions, ...motionAlarmEvents.value];
  persistMotionAlarmEvents();
}

function loadMotionAlarmEvents() {
  try {
    const raw = localStorage.getItem(MOTION_ALARM_EVENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        motionAlarmEvents.value = parsed;
        return;
      }
    }
  } catch {
    /* ignore */
  }
  motionAlarmEvents.value = buildMotionAlarmSeedEvents();
  persistMotionAlarmEvents();
}

function initMotionHistoryModalFilters() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  motionHistoryModalFilters.value.endLocal = toDatetimeLocalValue(end);
  motionHistoryModalFilters.value.startLocal = toDatetimeLocalValue(start);
  motionHistoryModalFilters.value.area = "";
  motionHistoryModalFilters.value.cameraCode = "";
  motionHistoryQuickRange.value = "d7";
}

function applyMotionHistoryQuickRange(key) {
  motionHistoryQuickRange.value = key;
  const end = new Date();
  const start = new Date();
  if (key === "today") {
    start.setHours(0, 0, 0, 0);
  } else if (key === "d7") {
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (key === "d14") {
    start.setDate(start.getDate() - 13);
    start.setHours(0, 0, 0, 0);
  }
  motionHistoryModalFilters.value.startLocal = toDatetimeLocalValue(start);
  motionHistoryModalFilters.value.endLocal = toDatetimeLocalValue(end);
}

function alarmEventTs(ev) {
  return new Date(ev.at.replace(" ", "T")).getTime();
}

const filteredMotionAlarmEvents = computed(() => {
  const f = motionHistoryModalFilters.value;
  return motionAlarmEvents.value.filter((ev) => {
    const t = alarmEventTs(ev);
    if (f.startLocal) {
      const st = new Date(f.startLocal).getTime();
      if (t < st) return false;
    }
    if (f.endLocal) {
      const et = new Date(f.endLocal).getTime();
      if (t > et) return false;
    }
    if (f.area && ev.region !== f.area) return false;
    if (f.cameraCode && ev.cameraCode !== f.cameraCode) return false;
    return true;
  });
});

const motionAlarmOverview = computed(() => {
  const list = filteredMotionAlarmEvents.value;
  const total = list.length;
  const fp = list.filter((e) => e.falsePositive).length;
  const valid = total - fp;
  const falseRate = total ? Math.round((fp / total) * 1000) / 10 : 0;
  return { total, falsePositive: fp, valid, falseRate };
});

const motionAlarmByCamera = computed(() => {
  const map = new Map();
  for (const ev of filteredMotionAlarmEvents.value) {
    const k = ev.cameraCode;
    if (!map.has(k)) {
      map.set(k, {
        cameraCode: k,
        cameraName: ev.cameraName || cameraNameByCode(k),
        region: ev.region || cameraRegionByCode(k),
        count: 0,
        falsePositive: 0,
      });
    }
    const row = map.get(k);
    row.count += 1;
    if (ev.falsePositive) row.falsePositive += 1;
  }
  return Array.from(map.values())
    .map((r) => ({
      ...r,
      falseRate: r.count ? Math.round((r.falsePositive / r.count) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count);
});

const motionAlarmByRegion = computed(() => {
  const map = new Map();
  for (const ev of filteredMotionAlarmEvents.value) {
    const k = ev.region || "未分区";
    if (!map.has(k)) map.set(k, { region: k, count: 0, falsePositive: 0 });
    const row = map.get(k);
    row.count += 1;
    if (ev.falsePositive) row.falsePositive += 1;
  }
  return Array.from(map.values())
    .map((r) => ({
      ...r,
      falseRate: r.count ? Math.round((r.falsePositive / r.count) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count);
});

const motionAlarmHourBuckets = computed(() => {
  const buckets = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  for (const ev of filteredMotionAlarmEvents.value) {
    const m = ev.at.match(/\s(\d{2}):/);
    if (m) {
      const h = +m[1];
      if (h >= 0 && h < 24) buckets[h].count += 1;
    }
  }
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return { buckets, max };
});

const motionAlarmHotHours = computed(() => {
  const { buckets } = motionAlarmHourBuckets.value;
  return [...buckets].sort((a, b) => b.count - a.count).slice(0, 3);
});

const motionAlarmHotRegions = computed(() => motionAlarmByRegion.value.slice(0, 3));

const motionHistoryRegionOptions = computed(() => {
  const set = new Set(cameraDevices.value.map((c) => c.group).filter(Boolean));
  return Array.from(set);
});

const motionAlarmOptimizeHints = computed(() => {
  const hints = [];
  const { falseRate, total } = motionAlarmOverview.value;
  const hotH = motionAlarmHotHours.value;
  const hotR = motionAlarmHotRegions.value;
  if (total === 0) {
    hints.push("当前筛选条件下暂无告警数据，可适当放宽时间范围或切换区域。");
    return hints;
  }
  if (falseRate >= 25) {
    hints.push(`整体误报率达 ${falseRate}%：建议适度降低侦测灵敏度、缩短干扰区域或提高触发延时。`);
  } else if (falseRate >= 12) {
    hints.push(`误报率 ${falseRate}% 偏高：建议复查高频时段是否与光照变化重合，并框选排除非关注区域。`);
  }
  if (hotH[0]?.count > 0) {
    hints.push(
      `高频告警时段集中在 ${hotH.map((x) => `${String(x.hour).padStart(2, "0")}:00`).join("、")} 附近，可与排班/班组作业节奏对照，分时调整灵敏度或启用分时段策略。`
    );
  }
  if (hotR[0]?.count > 0) {
    hints.push(
      `「${hotR.map((r) => r.region).join("」「")}」告警密度居前，建议现场踏勘该区域的树木、灯具、幕墙反光等干扰源并收紧侦测框。`
    );
  }
  if (falseRate < 8 && total >= 10) {
    hints.push("误报控制较好：可在低风险时段略提高灵敏度，降低漏报风险。");
  }
  hints.push("调整后请通过「保存配置」落库，并在本页持续关注误报率与时段热力变化。");
  return hints;
});

function sameStatsCalendarDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

const motionStatsWindowEvents = computed(() => {
  const days = motionStatsRange.value === "d7" ? 7 : 30;
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  return motionAlarmEvents.value.filter((ev) => {
    const t = alarmEventTs(ev);
    return t >= start.getTime() && t <= end.getTime();
  });
});

const motionStatsKpis = computed(() => {
  const list = motionStatsWindowEvents.value;
  const total = list.length;
  const fp = list.filter((e) => e.falsePositive).length;
  const valid = total - fp;
  const falseRate = total ? Math.round((fp / total) * 1000) / 10 : 0;
  return { total, valid, falsePositive: fp, falseRate };
});

const motionStatsDailySeries = computed(() => {
  const days = motionStatsRange.value === "d7" ? 7 : 30;
  const now = new Date();
  const series = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    series.push({
      date: d,
      dayLabel: `${d.getDate()}日`,
      total: 0,
      falseCnt: 0,
    });
  }
  for (const ev of motionStatsWindowEvents.value) {
    const t = new Date(ev.at.replace(" ", "T"));
    t.setHours(0, 0, 0, 0);
    const hit = series.find((s) => sameStatsCalendarDay(s.date, t));
    if (hit) {
      hit.total += 1;
      if (ev.falsePositive) hit.falseCnt += 1;
    }
  }
  return series;
});

const motionStatsSvgModel = computed(() => {
  const series = motionStatsDailySeries.value;
  const n = series.length;
  if (!n) return null;
  const maxRaw = Math.max(8, ...series.flatMap((s) => [s.total, s.falseCnt]));
  const maxY = Math.ceil(maxRaw / 5) * 5 || 30;
  const W = 900;
  const H = 280;
  const L = 56;
  const R = 28;
  const T = 36;
  const B = 56;
  const PW = W - L - R;
  const PH = H - T - B;
  const toX = (i) => L + (n <= 1 ? PW / 2 : (i / (n - 1)) * PW);
  const toY = (v) => T + PH - (v / maxY) * PH;
  const totalCoords = series.map((s, i) => [toX(i), toY(s.total)]);
  const falseCoords = series.map((s, i) => [toX(i), toY(s.falseCnt)]);
  const lineTotal = totalCoords.map((p) => p.join(",")).join(" ");
  const lineFalse = falseCoords.map((p) => p.join(",")).join(" ");
  const baseY = T + PH;
  const areaTotal = `M ${totalCoords[0][0]},${baseY} L ${totalCoords.map((p) => `${p[0]},${p[1]}`).join(" ")} L ${totalCoords[n - 1][0]},${baseY} Z`;
  const areaFalse = `M ${falseCoords[0][0]},${baseY} L ${falseCoords.map((p) => `${p[0]},${p[1]}`).join(" ")} L ${falseCoords[n - 1][0]},${baseY} Z`;
  const tickIdx =
    n <= 8 ? [...Array(n).keys()] : [0, 4, 9, 14, 19, 24, n - 1].filter((i) => i < n);
  const yTicks = [0, Math.round(maxY / 2), maxY];
  const gridLines = yTicks.map((v) => ({ y: toY(v), v }));
  const xLabels = tickIdx.map((i) => ({ x: toX(i), text: series[i]?.dayLabel || "" }));
  return {
    W,
    H,
    maxY,
    lineTotal,
    lineFalse,
    areaTotal,
    areaFalse,
    tickIdx,
    series,
    yTicks,
    L,
    R,
    T,
    PH,
    PW,
    baseY,
    gridLines,
    xLabels,
    toX,
    toY,
  };
});

const motionStatsTopCameras = computed(() => {
  const map = new Map();
  for (const ev of motionStatsWindowEvents.value) {
    const key = ev.cameraCode;
    if (!map.has(key)) {
      map.set(key, {
        cameraCode: key,
        cameraName: ev.cameraName || cameraNameByCode(key),
        region: ev.region || cameraRegionByCode(key),
        count: 0,
      });
    }
    map.get(key).count += 1;
  }
  const suggestions = ["降低灵敏度，调整侦测区域", "框选排除设备晃动区域", "增加触发延时至5秒"];
  return Array.from(map.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map((row, i) => ({
      ...row,
      rank: i + 1,
      suggestion: suggestions[i] || "复查侦测规则与联动策略",
    }));
});

function applyMotionStatsSuggestion(row) {
  motionAlertSelectedCamera.value = row.cameraCode;
  motionAlertTab.value = "detect";
  if (row.rank === 1) {
    motionAlertSensitivity.value = Math.max(1, Math.min(10, motionAlertSensitivity.value - 2));
    showMessage(`已切换至 ${row.cameraName}，并已下调灵敏度，请核对后保存配置`);
  } else if (row.rank === 2) {
    showMessage(`已切换至 ${row.cameraName}，请在预览画面上框选排除设备晃动区域后保存`);
  } else {
    motionAlertTriggerDelay.value = 5;
    showMessage(`已切换至 ${row.cameraName}，触发延时已设为 5 秒，请保存配置`);
  }
}

function onMotionHistoryOpenDetectTab() {
  closeMotionHistoryModal();
  motionAlertTab.value = "detect";
}

function resetMotionHistoryModalFilters() {
  motionHistoryQuickRange.value = null;
  initMotionHistoryModalFilters();
}

function exportMotionAlarmEventsCsv() {
  const list = filteredMotionAlarmEvents.value;
  const header = ["告警时间", "区域", "摄像头编号", "摄像头名称", "是否误报"];
  const lines = [
    header.join(","),
    ...list.map((e) =>
      [e.at, e.region, e.cameraCode, e.cameraName, e.falsePositive ? "误报" : "有效"]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",")
    ),
  ];
  const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `alarm-history-${formatPlaybackLogNow().replace(/[: ]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showMessage("告警明细已导出");
}

function defaultMotionZonesForCamera(code) {
  if (code === "CAM-2026001") {
    return [
      { id: motionNewZoneId(), x: 0.14, y: 0.2, w: 0.3, h: 0.36 },
      { id: motionNewZoneId(), x: 0.54, y: 0.38, w: 0.26, h: 0.28 },
    ];
  }
  if (code === "CAM-2026008") {
    return [{ id: motionNewZoneId(), x: 0.2, y: 0.18, w: 0.55, h: 0.52 }];
  }
  return [{ id: motionNewZoneId(), x: 0.25, y: 0.28, w: 0.45, h: 0.4 }];
}

function applyCameraMotionToForm(code) {
  motionSelectedZoneId.value = null;
  motionDraftRect.value = null;
  motionPanContext.value = null;
  removeMotionGlobalListeners();
  const c = motionAlertStore.value[code];
  if (c) {
    motionAlertEnabled.value = !!c.enabled;
    motionAlertSensitivity.value = typeof c.sensitivity === "number" ? c.sensitivity : 6;
    motionAlertTriggerDelay.value =
      typeof c.triggerDelaySec === "number" ? c.triggerDelaySec : typeof c.triggerDelay === "number" ? c.triggerDelay : 2;
    motionAlertZones.value = Array.isArray(c.zones)
      ? JSON.parse(JSON.stringify(c.zones))
      : defaultMotionZonesForCamera(code);
    const lk = c.linkage || {};
    motionLinkageVoice.value = lk.voice !== false;
    motionLinkagePush.value = lk.push !== false;
    motionLinkageRecord.value = lk.record !== false;
    motionLinkageSms.value = lk.smsEnabled !== undefined ? !!lk.smsEnabled : !!lk.sms;
    motionLinkageWechatEnabled.value = lk.wechatEnabled !== false;
    motionLinkageWechatIds.value = typeof lk.wechatTargets === "string" ? lk.wechatTargets : "";
    motionLinkageSmsPhones.value = typeof lk.smsPhones === "string" ? lk.smsPhones : "";
    motionLinkageSoundDevice.value =
      typeof lk.soundDevice === "string" && lk.soundDevice ? lk.soundDevice : "alarm-01";
    motionLinkageCameraFocusEnabled.value = lk.cameraFocus !== false;
    motionLinkageDesktopPopup.value = lk.desktopPopup !== false;
    motionLinkageVideoDuration.value =
      typeof lk.videoDurationKey === "string" && lk.videoDurationKey ? lk.videoDurationKey : "pre1post1";
  } else {
    motionAlertEnabled.value = true;
    motionAlertSensitivity.value = 6;
    motionAlertTriggerDelay.value = 2;
    motionAlertZones.value = defaultMotionZonesForCamera(code);
    motionLinkageVoice.value = true;
    motionLinkagePush.value = true;
    motionLinkageRecord.value = true;
    motionLinkageSms.value = false;
    motionLinkageWechatEnabled.value = true;
    motionLinkageWechatIds.value = "";
    motionLinkageSmsPhones.value = "";
    motionLinkageSoundDevice.value = "alarm-01";
    motionLinkageCameraFocusEnabled.value = true;
    motionLinkageDesktopPopup.value = true;
    motionLinkageVideoDuration.value = "pre1post1";
  }
}

function persistMotionAlertStore() {
  try {
    localStorage.setItem(MOTION_ALERT_STORE_KEY, JSON.stringify(motionAlertStore.value));
  } catch {
    /* ignore */
  }
}

function persistMotionHistory() {
  try {
    localStorage.setItem(MOTION_ALERT_HISTORY_KEY, JSON.stringify(motionHistoryList.value.slice(0, 100)));
  } catch {
    /* ignore */
  }
}

function saveMotionAlertConfig() {
  const code = motionAlertSelectedCamera.value;
  motionAlertStore.value[code] = {
    enabled: motionAlertEnabled.value,
    sensitivity: motionAlertSensitivity.value,
    triggerDelaySec: motionAlertTriggerDelay.value,
    zones: JSON.parse(JSON.stringify(motionAlertZones.value)),
    linkage: {
      voice: motionLinkageVoice.value,
      push: motionLinkagePush.value,
      record: motionLinkageRecord.value,
      sms: motionLinkageSms.value,
      smsEnabled: motionLinkageSms.value,
      wechatEnabled: motionLinkageWechatEnabled.value,
      wechatTargets: motionLinkageWechatIds.value.trim(),
      smsPhones: motionLinkageSmsPhones.value.trim(),
      soundDevice: motionLinkageSoundDevice.value,
      cameraFocus: motionLinkageCameraFocusEnabled.value,
      desktopPopup: motionLinkageDesktopPopup.value,
      videoDurationKey: motionLinkageVideoDuration.value,
    },
    savedAt: formatPlaybackLogNow(),
  };
  persistMotionAlertStore();
  motionHistoryList.value.unshift({
    at: formatPlaybackLogNow(),
    cameraCode: code,
    summary: `灵敏度 ${motionAlertSensitivity.value} · 延时 ${motionAlertTriggerDelay.value}s · 侦测区 ${motionAlertZones.value.length} 个 · 联动 ${motionLinkageWechatEnabled.value ? "企微 " : ""}${motionLinkageSms.value ? "短信 " : ""}${motionLinkageVoice.value ? "声光 " : ""}${motionLinkageRecord.value ? "录像" : ""}`.trim(),
  });
  persistMotionHistory();
  appendMotionAlarmsOnConfigSave(code);
  showMessage("移动侦测配置已保存；已同步写入告警明细（统计分析 / 告警历史联动）");
}

function openMotionHistoryModal() {
  readMotionHistory();
  loadMotionAlarmEvents();
  initMotionHistoryModalFilters();
  motionHistoryModalTab.value = "stats";
  showMotionHistoryModal.value = true;
}

function closeMotionHistoryModal() {
  showMotionHistoryModal.value = false;
}

function removeMotionGlobalListeners() {
  if (motionGlobalPointerCleanup) {
    motionGlobalPointerCleanup();
    motionGlobalPointerCleanup = null;
  }
}

function motionNormFromEvent(el, clientX, clientY) {
  const r = el.getBoundingClientRect();
  const nx = (clientX - r.left) / r.width;
  const ny = (clientY - r.top) / r.height;
  return {
    nx: Math.min(1, Math.max(0, nx)),
    ny: Math.min(1, Math.max(0, ny)),
  };
}

function motionFindZoneAt(nx, ny) {
  for (let i = motionAlertZones.value.length - 1; i >= 0; i -= 1) {
    const z = motionAlertZones.value[i];
    if (nx >= z.x && nx <= z.x + z.w && ny >= z.y && ny <= z.y + z.h) return z;
  }
  return null;
}

function motionOverlayPointerDown(e) {
  if (!motionAlertEnabled.value || motionAlertTab.value !== "detect") return;
  e.preventDefault();
  const el = e.currentTarget;
  if (!(el instanceof HTMLElement)) return;
  const { nx, ny } = motionNormFromEvent(el, e.clientX, e.clientY);
  const hit = motionFindZoneAt(nx, ny);
  if (hit) {
    motionSelectedZoneId.value = hit.id;
    motionPanContext.value = { zoneId: hit.id, grabNx: nx - hit.x, grabNy: ny - hit.y };
    motionDraftRect.value = null;
  } else {
    motionSelectedZoneId.value = null;
    motionPanContext.value = null;
    motionDraftRect.value = { x0: nx, y0: ny, x1: nx, y1: ny };
  }

  const onMove = (ev) => {
    const n = motionNormFromEvent(el, ev.clientX, ev.clientY);
    if (motionPanContext.value) {
      const z = motionAlertZones.value.find((item) => item.id === motionPanContext.value.zoneId);
      if (z) {
        let nx2 = n.nx - motionPanContext.value.grabNx;
        let ny2 = n.ny - motionPanContext.value.grabNy;
        nx2 = Math.min(1 - z.w, Math.max(0, nx2));
        ny2 = Math.min(1 - z.h, Math.max(0, ny2));
        z.x = nx2;
        z.y = ny2;
      }
    } else if (motionDraftRect.value) {
      motionDraftRect.value = {
        ...motionDraftRect.value,
        x1: n.nx,
        y1: n.ny,
      };
    }
  };

  let pointerEnded = false;
  const onUp = () => {
    if (pointerEnded) return;
    pointerEnded = true;
    removeMotionGlobalListeners();
    if (motionDraftRect.value) {
      const d = motionDraftRect.value;
      const x = Math.min(d.x0, d.x1);
      const y = Math.min(d.y0, d.y1);
      const w = Math.abs(d.x1 - d.x0);
      const h = Math.abs(d.y1 - d.y0);
      if (w > 0.03 && h > 0.03) {
        motionAlertZones.value.push({ id: motionNewZoneId(), x, y, w, h });
        motionSelectedZoneId.value = motionAlertZones.value[motionAlertZones.value.length - 1].id;
      }
      motionDraftRect.value = null;
    }
    motionPanContext.value = null;
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp, { once: true });
  window.addEventListener("pointercancel", onUp, { once: true });
  motionGlobalPointerCleanup = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  };
}

function deleteMotionSelectedZone() {
  if (!motionSelectedZoneId.value) return;
  motionAlertZones.value = motionAlertZones.value.filter((z) => z.id !== motionSelectedZoneId.value);
  motionSelectedZoneId.value = null;
}

function clearMotionZones() {
  if (!window.confirm("确定清空当前摄像头的全部侦测区域？")) return;
  motionAlertZones.value = [];
  motionSelectedZoneId.value = null;
}

function motionZoneStyle(z) {
  return {
    left: `${z.x * 100}%`,
    top: `${z.y * 100}%`,
    width: `${z.w * 100}%`,
    height: `${z.h * 100}%`,
  };
}

function motionDraftStyle() {
  const d = motionDraftRect.value;
  if (!d) return null;
  const x = Math.min(d.x0, d.x1);
  const y = Math.min(d.y0, d.y1);
  const w = Math.abs(d.x1 - d.x0);
  const h = Math.abs(d.y1 - d.y0);
  return {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    width: `${w * 100}%`,
    height: `${h * 100}%`,
  };
}

watch(motionAlertSelectedCamera, (code) => {
  applyCameraMotionToForm(code);
});

watch(motionAlertTab, (tab) => {
  if (tab === "stats" && currentPage.value === "monitoring-video-mobile-alert") {
    loadMotionAlarmEvents();
  }
});

onMounted(() => {
  const initialPage = getPageFromLocationHash();
  goToPage(initialPage, true);
  loadCleansingConfig();
  loadCameraDeviceMonitoring();
  loadCameraGroups();
  loadMultiPreviewLayout();
  if (!cleansingConfigLoaded.value) cleansingConfigLoaded.value = true;
  window.addEventListener("hashchange", handleHashRouteChange);
  plrTouchSyncClock();
  plrBroadcastViewMode();
  window.addEventListener("storage", onPlrStorageSync);
});

onBeforeUnmount(() => {
  pltStopTrajectoryPlayback();
  if (plrFenceDrawListenersActive) {
    window.removeEventListener("pointermove", plrFencePointerMove);
    window.removeEventListener("pointerup", plrFencePointerUp);
    plrFenceDrawListenersActive = false;
  }
  window.removeEventListener("hashchange", handleHashRouteChange);
  window.removeEventListener("storage", onPlrStorageSync);
  window.removeEventListener("keydown", onMultiPreviewFullscreenKeydown);
  stopPlaybackTick();
  removeMotionGlobalListeners();
  stopEquipmentPredictiveUpdateInterval();
});
</script>
<template>
  <div :class="['app-container', isLoggedIn ? 'app-container-home' : 'app-container-auth']">
    <div v-if="!isLoggedIn" class="login-layout">
      <section class="brand-panel">
        <div class="brand-content">
          <p class="brand-name">
            <span class="brand-enterprise-logo">
              <img
                src="/inspur-logo.png"
                alt="浪潮 Inspur"
                width="400"
                height="90"
                decoding="async"
              />
            </span>
            <span class="brand-name-product">安生智能</span>
          </p>
          <h1>企业安全生产智能管理系统</h1>
          <p class="brand-desc">全面提升安全管理效能，赋能企业安全生产数字化转型</p>
          <ul class="feature-list">
            <li>人员安全行为智能化管理</li>
            <li>生产安全培训与教育平台</li>
            <li>数据可视化分析与决策支持</li>
            <li>风险预警与实时监控</li>
          </ul>
        </div>
        <p class="brand-footer">© 2026 企业安全生产智能管理系统 版权所有 | 版本号: V3.2.1</p>
      </section>

      <section class="login-panel">
        <button type="button" class="lang-btn">简体中文</button>
        <div class="panel-inner">
          <h2>账户登录</h2>
          <p class="login-subtitle">请输入您的用户名和密码以访问系统</p>

          <form v-if="authMode === 'login'" class="form" @submit.prevent="handleLogin">
            <label>
              用户名 / 工号
              <div class="input-wrap">
                <span class="input-icon">👤</span>
                <input v-model="loginForm.username" type="text" placeholder="请输入用户名 / 工号" />
              </div>
            </label>
            <label>
              密码
              <div class="input-wrap">
                <span class="input-icon">🔒</span>
                <input v-model="loginForm.password" type="password" placeholder="请输入密码" />
              </div>
            </label>
            <div class="login-row">
              <label class="remember-wrap">
                <input v-model="loginForm.remember" type="checkbox" />
                记住登录状态
              </label>
              <a href="#" class="forgot-link">忘记密码?</a>
            </div>
            <button type="submit" class="submit-btn">登录系统</button>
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

          <button class="switch-btn" @click="switchMode(authMode === 'login' ? 'register' : 'login')">
            {{ authMode === "login" ? "没有账号？立即注册" : "已有账号？返回登录" }}
          </button>

          <div class="divider">或使用以下方式登录</div>
          <div class="third-party">
            <button type="button" class="circle-btn" aria-label="微信登录">微</button>
            <button type="button" class="circle-btn" aria-label="证书登录">证</button>
            <button type="button" class="circle-btn" aria-label="企业统一身份">企</button>
          </div>
          <p class="open-account">还没有账户？<a href="#">联系管理员开通账号</a></p>
        </div>
      </section>
    </div>

    <div v-else class="app-shell">
      <div
        v-if="message"
        class="app-shell-toast"
        :class="messageType === 'error' ? 'app-shell-toast--error' : 'app-shell-toast--ok'"
        role="status"
      >
        {{ message }}
      </div>
      <header class="shell-topbar">
        <div class="shell-brand">
          <div class="shell-brand-logo-wrap">
            <img class="shell-brand-logo" src="/inspur-logo.png" alt="浪潮 Inspur" width="220" height="40" />
          </div>
          <div class="shell-system-name">{{ SYSTEM_NAME }}</div>
        </div>
        <div class="shell-top-actions">
          <button
            v-if="currentPage === 'equipment-predictive-plan-opt'"
            type="button"
            class="shell-opt-refresh-btn"
            @click="refreshEpmOptTasksFromNav"
          >
            智能优化
          </button>
          <button type="button" class="notice-btn">消息 3</button>
          <div class="user-info">
            <span>{{ currentUser }}</span>
            <button type="button" class="logout-btn" @click="handleLogout">退出登录</button>
          </div>
        </div>
      </header>

      <div class="shell-body">
        <aside class="shell-sidebar">
          <nav class="shell-nav" aria-label="主导航">
            <div v-for="item in sidebarItems" :key="item.key" class="nav-group">
              <button
                type="button"
                :class="['nav-link', item.children ? 'nav-parent' : '', isNavActive(item) ? 'active' : '']"
                @click="goNav(item)"
              >
                <span>{{ item.label }}</span>
                <span v-if="item.children" :class="['nav-caret', expandedMenus[item.key] ? 'open' : '']">
                  ▾
                </span>
              </button>
              <div v-if="item.children && expandedMenus[item.key]" class="nav-children">
                <template v-for="child in item.children" :key="child.key || child.page">
                  <button
                    type="button"
                    :class="['nav-child-link', child.children ? 'nav-child-parent' : '', currentPage === child.page ? 'active' : '']"
                    @click="goChildNav(child)"
                  >
                    <span>{{ child.label }}</span>
                    <span
                      v-if="child.children"
                      :class="['nav-caret', expandedMenus[child.key] ? 'open' : '']"
                    >
                      ▾
                    </span>
                  </button>
                  <div v-if="child.children && expandedMenus[child.key]" class="nav-grandchildren">
                    <button
                      v-for="leaf in child.children"
                      :key="leaf.page"
                      type="button"
                      :class="['nav-grandchild-link', currentPage === leaf.page ? 'active' : '']"
                      @click="goLeafNav(leaf)"
                    >
                      {{ leaf.label }}
                    </button>
                  </div>
                </template>
              </div>
            </div>
          </nav>
        </aside>

        <main class="shell-main">
          <div class="shell-main-inner">
            <router-view />
          </div>

              <Teleport to="body">
                <div v-if="faultAnalysisShellModalOpen" class="eq-fa-shell-stack">
                  <div class="eq-fa-shell-mask" @click.self="closeFaultAnalysisShellModal">
                    <div class="eq-fa-shell-modal" role="dialog" aria-modal="true" aria-labelledby="eq-fa-shell-title" @click.stop>
                      <header class="eq-fa-shell-head">
                        <div class="eq-fa-page-head-text">
                          <h3 id="eq-fa-shell-title">故障分析</h3>
                          <p class="eq-fa-crumb">{{ EQUIPMENT_HEALTH_MODULE }} &gt; {{ equipmentActiveGroupLabel }} &gt; 故障分析</p>
                        </div>
                        <div class="eq-fa-shell-head-actions">
                          <select v-model="equipmentFaultFeatureDeviceId" class="risk-cl-select eq-ft-device-select">
                            <option v-for="d in equipmentOperationDevices" :key="d.id" :value="d.id">{{ d.label }}</option>
                          </select>
                          <button type="button" class="action-btn" @click="faultAnalysisGoFeaturePage">设备故障特征提取</button>
                          <button type="button" class="modal-close-btn eq-fa-shell-close" aria-label="关闭" @click="closeFaultAnalysisShellModal">
                            ×
                          </button>
                        </div>
                      </header>
                      <div class="eq-fa-shell-body">
                <section class="panel eq-fa-history eq-fa-history--shell-first">
                  <div class="eq-fa-history-bar">
                    <div class="eq-fa-history-title-wrap">
                      <h4 class="eq-fa-history-title">历史故障完整记录</h4>
                      <p class="eq-fa-history-tip">在「操作」列点击<strong>维修建议</strong>，将弹出与该故障匹配的维修方案。</p>
                    </div>
                    <div class="eq-fa-history-actions">
                      <div class="eq-fa-filter-group" role="group" aria-label="维修状态筛选">
                        <button
                          type="button"
                          class="eq-fa-filter-btn"
                          :class="{ 'is-on': faultAnalysisHistoryFilter === 'all' }"
                          @click="faultAnalysisHistoryFilter = 'all'"
                        >
                          全部记录
                        </button>
                        <button
                          type="button"
                          class="eq-fa-filter-btn"
                          :class="{ 'is-on': faultAnalysisHistoryFilter === 'repaired' }"
                          @click="faultAnalysisHistoryFilter = 'repaired'"
                        >
                          已维修
                        </button>
                        <button
                          type="button"
                          class="eq-fa-filter-btn"
                          :class="{ 'is-on': faultAnalysisHistoryFilter === 'pending' }"
                          @click="faultAnalysisHistoryFilter = 'pending'"
                        >
                          待维修
                        </button>
                      </div>
                      <button type="button" class="action-btn" @click="exportFaultAnalysisHistory">导出记录</button>
                    </div>
                  </div>
                  <div class="eq-fa-table-scroll">
                    <table class="priority-config-table eq-fa-table">
                      <thead>
                        <tr>
                          <th>故障编号</th>
                          <th>故障时间</th>
                          <th>故障部位</th>
                          <th>故障类型</th>
                          <th>故障等级</th>
                          <th>维修状态</th>
                          <th>持续时长</th>
                          <th>操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="row in faultAnalysisHistoryFiltered" :key="row.id">
                          <td>{{ row.id }}</td>
                          <td>{{ row.time }}</td>
                          <td>{{ row.location }}</td>
                          <td>{{ row.type }}</td>
                          <td>
                            <span class="eq-fa-pill eq-fa-pill--lvl" :class="`eq-fa-pill--${row.level}`">{{ row.levelLabel }}</span>
                          </td>
                          <td>
                            <span
                              class="eq-fa-pill"
                              :class="row.repairStatus === 'repaired' ? 'eq-fa-pill--ok' : 'eq-fa-pill--pending'"
                              >{{ row.repairStatus === "repaired" ? "已维修" : "待维修" }}</span
                            >
                          </td>
                          <td>{{ row.duration }}</td>
                          <td class="eq-fa-ops">
                            <button type="button" class="eq-fa-link" @click="faultAnalysisHistoryOp(row, 'detail')">
                              查看详情
                            </button>
                            <button type="button" class="eq-fa-link eq-fa-link--plan" @click="openFaultPlanModal(row)">
                              维修建议
                            </button>
                            <button
                              v-if="row.ops === 'repair'"
                              type="button"
                              class="eq-fa-link eq-fa-link--emph"
                              @click="faultAnalysisHistoryOp(row, 'repair')"
                            >
                              维修处理
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>
                      </div>
                    </div>
                  </div>

                <div
                  v-if="faultPlanModalOpen && faultPlanModalPlan"
                  class="adapter-modal-mask eq-fa-plan-overlay"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="eq-fa-plan-modal-title"
                  @click.self="closeFaultPlanModal"
                >
                  <article class="adapter-modal eq-fa-plan-modal">
                    <header class="adapter-modal-head">
                      <div>
                        <h4 id="eq-fa-plan-modal-title">{{ faultPlanModalPlan.title }}</h4>
                        <p v-if="faultPlanModalFaultRow" class="risk-cl-modal-sub">
                          故障编号 {{ faultPlanModalFaultRow.id }} · {{ faultPlanModalFaultRow.location }} ·
                          {{ faultPlanModalFaultRow.type }}
                        </p>
                      </div>
                      <button type="button" class="modal-close-btn" @click="closeFaultPlanModal">×</button>
                    </header>
                    <div class="adapter-modal-body risk-cl-modal-body eq-fa-plan-modal-body">
                      <div class="eq-fa-plan-head eq-fa-plan-head--modal">
                        <span class="eq-fa-pill eq-fa-pill--lvl" :class="`eq-fa-pill--${faultPlanModalPlan.level}`">{{
                          faultPlanModalPlan.levelLabel
                        }}</span>
                      </div>
                      <div class="eq-fa-plan-body">
                        <div class="eq-fa-plan-col">
                          <h6>{{ faultPlanModalPlan.stepsTitle }}</h6>
                          <ol class="eq-fa-plan-steps">
                            <li v-for="(st, si) in faultPlanModalPlan.steps" :key="si">{{ st }}</li>
                          </ol>
                        </div>
                        <div class="eq-fa-plan-col eq-fa-plan-meta">
                          <div class="eq-fa-meta-block">
                            <span class="eq-fa-meta-k">所需物料</span>
                            <ul>
                              <li v-for="(m, mi) in faultPlanModalPlan.materials" :key="mi">{{ m }}</li>
                            </ul>
                          </div>
                          <div class="eq-fa-meta-block">
                            <span class="eq-fa-meta-k">预计工时</span>
                            <p>{{ faultPlanModalPlan.labor }}</p>
                          </div>
                          <div class="eq-fa-meta-block">
                            <span class="eq-fa-meta-k">预计成本</span>
                            <p class="eq-fa-cost">¥ {{ faultPlanModalPlan.cost }}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <footer class="adapter-modal-foot eq-fa-plan-modal-foot">
                      <button type="button" class="action-btn" @click="closeFaultPlanModal">关闭</button>
                      <button type="button" class="action-btn primary" @click="faultAnalysisPlanPrimaryFromModal(faultPlanModalPlan)">
                        {{ faultPlanModalPlan.primaryLabel }}
                      </button>
                      <button type="button" class="action-btn" @click="faultAnalysisPlanSecondaryFromModal(faultPlanModalPlan)">
                        {{ faultPlanModalPlan.secondaryLabel }}
                      </button>
                    </footer>
                  </article>
                </div>
                </div>
              </Teleport>

          <div
            v-if="riskReportNavModalOpen"
            class="adapter-modal-mask risk-report-nav-mask"
            @click.self="closeRiskReportNavModal"
          >
            <article class="adapter-modal risk-report-nav-modal">
              <header class="adapter-modal-head">
                <div>
                  <h4>风险等级判定结果</h4>
                  <p class="risk-rt-report-sub">基于实时多维度数据与智能风险计算引擎的汇总</p>
                </div>
                <button type="button" class="modal-close-btn" @click="closeRiskReportNavModal">×</button>
              </header>
              <div class="adapter-modal-body risk-report-nav-body">
                <div class="risk-rt-table-wrap">
                  <table class="priority-config-table playback-table risk-rt-table">
                    <thead>
                      <tr>
                        <th>风险对象</th>
                        <th>所属区域</th>
                        <th>判定维度</th>
                        <th>自动判定等级</th>
                        <th>人工复核状态</th>
                        <th>判定依据</th>
                        <th>影响范围</th>
                        <th>风险标签</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="row in riskReportNavPagedRows" :key="'nav-' + row.id">
                        <td>{{ row.riskObject }}</td>
                        <td>{{ row.area }}</td>
                        <td>{{ row.dimension }}</td>
                        <td>
                          <span class="risk-rt-level-pill" :class="'risk-rt-level-pill--' + row.level">{{ row.levelLabel }}</span>
                        </td>
                        <td>
                          <span
                            class="risk-rt-review-pill"
                            :class="row.review === 'reviewed' ? 'risk-rt-review-pill--ok' : 'risk-rt-review-pill--wait'"
                            >{{ row.reviewLabel }}</span
                          >
                        </td>
                        <td class="risk-rt-cell-basis">{{ row.basis }}</td>
                        <td>{{ row.scope }}</td>
                        <td><code class="risk-rt-tag-code">{{ row.tag }}</code></td>
                        <td>
                          <button type="button" class="risk-rt-detail-link" @click="openRiskRealtimeDetail(row)">
                            <span class="risk-rt-detail-ic" aria-hidden="true">◎</span>
                            详情
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="risk-report-nav-pagination">
                  <span class="risk-report-nav-page-info"
                    >第 {{ Math.min(riskReportNavListPage, riskReportNavTotalPages) }} / {{ riskReportNavTotalPages }} 页 · 每页
                    {{ RISK_REPORT_NAV_PAGE_SIZE }} 条 · 共 {{ riskRealtimeRows.length }} 条</span
                  >
                  <div class="risk-report-nav-page-btns">
                    <button
                      type="button"
                      class="action-btn"
                      :disabled="riskReportNavListPage <= 1"
                      @click="riskReportNavListPage = Math.max(1, riskReportNavListPage - 1)"
                    >
                      上一页
                    </button>
                    <button
                      type="button"
                      class="action-btn"
                      :disabled="riskReportNavListPage >= riskReportNavTotalPages"
                      @click="riskReportNavListPage = Math.min(riskReportNavTotalPages, riskReportNavListPage + 1)"
                    >
                      下一页
                    </button>
                  </div>
                </div>
              </div>
              <footer class="adapter-modal-foot risk-report-nav-modal-foot">
                <button type="button" class="action-btn primary" @click="exportRiskRealtimeCsv">导出判定报告</button>
                <button type="button" class="action-btn" @click="closeRiskReportNavModal">关闭</button>
              </footer>
            </article>
          </div>

          <div
            v-if="riskRealtimeDetailOpen && riskRealtimeDetailRow"
            class="adapter-modal-mask risk-report-detail-mask"
            @click.self="closeRiskRealtimeDetail"
          >
            <article class="adapter-modal risk-rt-report-modal">
              <header class="adapter-modal-head">
                <div>
                  <h4>自动生成的风险评估报告</h4>
                  <p class="risk-rt-report-sub">{{ riskRealtimeDetailRow.riskObject }} · {{ riskRealtimeDetailRow.tag }}</p>
                </div>
                <button type="button" class="modal-close-btn" @click="closeRiskRealtimeDetail">×</button>
              </header>
              <div class="adapter-modal-body risk-rt-report-body">
                <section class="risk-rt-report-section">
                  <h5 class="risk-rt-report-h">风险等级</h5>
                  <p>
                    <span
                      class="risk-rt-level-pill risk-rt-report-level"
                      :class="'risk-rt-level-pill--' + riskRealtimeDetailRow.level"
                      >{{ riskRealtimeDetailRow.levelLabel }}</span
                    >
                  </p>
                </section>
                <section class="risk-rt-report-section">
                  <h5 class="risk-rt-report-h">判定依据（高亮）</h5>
                  <p class="risk-rt-report-highlight">{{ riskRealtimeDetailRow.basis }}</p>
                </section>
                <section class="risk-rt-report-section">
                  <h5 class="risk-rt-report-h">风险影响范围</h5>
                  <p>{{ riskRealtimeDetailRow.scope }}</p>
                </section>
                <section class="risk-rt-report-section">
                  <h5 class="risk-rt-report-h">潜在危害</h5>
                  <p class="risk-rt-report-highlight risk-rt-report-hazard">{{ riskRealtimeDetailRow.hazard }}</p>
                </section>
                <section class="risk-rt-report-section">
                  <h5 class="risk-rt-report-h">数据库风险标签</h5>
                  <p>
                    对象已绑定标签 <code class="risk-rt-tag-code">{{ riskRealtimeDetailRow.tag }}</code>，支持台账与检索模块快速定位。
                  </p>
                </section>
              </div>
              <footer class="adapter-modal-foot">
                <button type="button" class="action-btn primary" @click="closeRiskRealtimeDetail">关闭</button>
              </footer>
            </article>
          </div>
        </main>
      </div>
    </div>
  </div>
</template>
