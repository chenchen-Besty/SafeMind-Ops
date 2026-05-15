import { DEFAULT_PERSONNEL_ACCESS_ROWS } from "../data/personnelDirectorySeed.js";

export const PERSONNEL_DIRECTORY_STORAGE_KEY = "safety-system-personnel-directory";

export function clonePersonnelRows(rows) {
  return JSON.parse(JSON.stringify(rows));
}

export function loadPersonnelDirectoryFromStorage() {
  try {
    const raw = localStorage.getItem(PERSONNEL_DIRECTORY_STORAGE_KEY);
    if (!raw) return clonePersonnelRows([...DEFAULT_PERSONNEL_ACCESS_ROWS]);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return clonePersonnelRows([...DEFAULT_PERSONNEL_ACCESS_ROWS]);
    }
    if (!parsed.every((r) => r && typeof r.id === "string" && typeof r.name === "string")) {
      return clonePersonnelRows([...DEFAULT_PERSONNEL_ACCESS_ROWS]);
    }
    return clonePersonnelRows(parsed);
  } catch {
    return clonePersonnelRows([...DEFAULT_PERSONNEL_ACCESS_ROWS]);
  }
}

export function persistPersonnelDirectory(rows) {
  try {
    localStorage.setItem(PERSONNEL_DIRECTORY_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    /* ignore quota / private mode */
  }
}

/** 体征手环绑定演示数据：姓名与工号与人员主表一致 */
export function buildDefaultLifeSignBindings() {
  const people = loadPersonnelDirectoryFromStorage();
  const areas = ["核心生产区", "高危作业区", "仓储作业区", "巡检通道"];
  const statusPattern = ["已绑定", "已绑定", "已绑定", "待绑定"];
  const n = Math.min(10, people.length);
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      bandCode: `BAND-2026${String(i + 1).padStart(3, "0")}`,
      userName: people[i].name,
      userCode: people[i].id,
      area: areas[i % areas.length],
      status: statusPattern[i % statusPattern.length],
    });
  }
  return out;
}

/**
 * 从人员主表取「姓名」「脱敏手机」轮询池，供预警闭环、设备台账责任人等展示。
 */
export function ownerPhonePoolsFromPersonnel(personnelRows) {
  const list =
    Array.isArray(personnelRows) && personnelRows.length > 0
      ? personnelRows
      : [...DEFAULT_PERSONNEL_ACCESS_ROWS];
  const owners = list.map((r) => r.name);
  const phoneMasks = list.map((r) => (r.phone && String(r.phone).trim()) || "—");
  return { owners, phoneMasks };
}

/** 按索引取当前人员目录（含 localStorage）中的一条，供演示文案与静态种子统一用人名 */
export function personAt(index) {
  const rows = loadPersonnelDirectoryFromStorage();
  if (!rows.length) return { ...DEFAULT_PERSONNEL_ACCESS_ROWS[0] };
  return rows[index % rows.length];
}

export function personLabelId(index) {
  const p = personAt(index);
  return `${p.name} (${p.id})`;
}

export function personOwnerPhone(index) {
  const p = personAt(index);
  const ph = (p.phone && String(p.phone).trim()) || "—";
  return `${p.name} (${ph})`;
}

export function personPushTargets(index) {
  const p = personAt(index);
  return `安全管理员、当事人${p.name}（短信/APP）`;
}

/** 违规/预警摘要一行：人员、时间、地点、违规说明、后续动作 */
export function personnelDemoViolationLine(personIndex, time, place, violationType, tail) {
  const p = personAt(personIndex);
  return `人员：${p.name} (${p.id}) | 时间：${time} | 地点：${place} | 违规类型：${violationType} | ${tail}`;
}

/** 违规闭环演示：审核人署名与人员主表一致（取列表首位为安全管理员演示名） */
export function pcrSafetyReviewerLabel() {
  return `安全管理员-${personAt(0).name}`;
}

/** 设备预测性维护演示：已推送运维人员一行 */
export function personFaultPredictPushLine(personIndex, dateStr, part, probPct) {
  const p = personAt(personIndex);
  const ph = (p.phone && String(p.phone).trim()) || "—";
  return `预测故障发生时间: ${dateStr} | 故障部位: ${part} | 故障概率: ${probPct} | 已推送运维人员: ${p.name} (${ph})`;
}
