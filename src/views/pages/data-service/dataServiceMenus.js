/** 数据服务侧栏与路由共用配置 */
export const DATA_SERVICE_MODULE = "数据服务";

/** 侧栏「数据质量监控与治理」下的叶子（与路由 page 一致） */
export const DATA_SERVICE_QUALITY_PARENT_LABEL = "数据质量监控与治理";

export const dataServiceQualityChildren = [
  { page: "data-service-quality-monitor", label: "数据质量监控" },
  { page: "data-service-quality-governance", label: "数据治理" },
];

export const dataServiceLeafMenus = [
  { page: "data-service-integration", label: "数据集成与汇聚" },
  ...dataServiceQualityChildren,
  { page: "data-service-storage", label: "数据存储与备份恢复" },
  { page: "data-service-share-security", label: "数据共享与安全防护" },
];

export const dataServiceChildren = [
  { key: "data-service-integration", page: "data-service-integration", label: "数据集成与汇聚" },
  {
    key: "data-service-quality",
    label: DATA_SERVICE_QUALITY_PARENT_LABEL,
    children: dataServiceQualityChildren.map((c) => ({
      key: c.page,
      page: c.page,
      label: c.label,
    })),
  },
  { key: "data-service-storage", page: "data-service-storage", label: "数据存储与备份恢复" },
  {
    key: "data-service-share-security",
    page: "data-service-share-security",
    label: "数据共享与安全防护",
  },
];

export const DATA_SERVICE_LEAF_PAGES = dataServiceLeafMenus.map((item) => item.page);

const INTRO_BY_PAGE = {
  "data-service-integration":
    "集中接入生产、设备、视频与业务系统等多源数据，支持批量与实时汇聚、任务编排与接入监控。",
  "data-service-quality-monitor":
    "全景展示完整性、准确性、一致性、时效性与合法性等指标，自动识别异常并支持告警与处置跟踪。",
  "data-service-quality-governance":
    "按补全、修正、去重与归档闭环推进常态化治理，固化标准与报告机制，保障数据合规可用。",
  "data-service-storage":
    "按类型、重要程度与访问频率分层落库：在线业务走高速库，归档与备份走大容量池；支持实时/定时、全量/增量备份、异地冗余与分级保留年限。",
  "data-service-share-security":
    "按岗位与模块配置共享范围与涉密策略，全程留痕可追溯；启用加密、脱敏、权限与审计四重防护，管控访问与高危操作并支持定期安全审计。",
};

export function getDataServicePageIntro(page) {
  return INTRO_BY_PAGE[page] || "";
}
