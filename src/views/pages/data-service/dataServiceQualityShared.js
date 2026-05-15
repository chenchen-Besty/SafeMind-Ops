import { ref } from "vue";

function defaultAnomalies() {
  return [
    { id: "a1", kind: "缺失数据", tone: "danger", desc: "设备台账：3 台设备信息缺失" },
    { id: "a2", kind: "错误数据", tone: "danger", desc: "人员资质：2 人证书编号错误" },
    { id: "a3", kind: "重复数据", tone: "warn", desc: "培训记录：发现 5 条重复记录" },
    { id: "a4", kind: "过期数据", tone: "warn", desc: "历史预警：12 条过期数据未清理" },
  ];
}

/** 监控页与治理页共用的异常列表（演示数据） */
export const qualitySharedAnomalies = ref(defaultAnomalies());
