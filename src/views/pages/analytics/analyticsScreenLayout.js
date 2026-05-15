export const SCREEN_LAYOUT_STORAGE_KEY = "safety-analytics-screen-layout-v1";

export function createDefaultScreenWidgets() {
  return [
    {
      id: "w-kpi",
      type: "kpi",
      title: "关键设备运行状态",
      x: 2,
      y: 5,
      w: 22,
      h: 24,
    },
    {
      id: "w-bar",
      type: "bar",
      title: "事故统计分析",
      x: 26,
      y: 5,
      w: 38,
      h: 30,
    },
    {
      id: "w-risk",
      type: "risk",
      title: "安全风险分布",
      x: 66,
      y: 5,
      w: 32,
      h: 50,
      mapLinked: true,
      mapW: 88,
      mapH: 72,
    },
    {
      id: "w-alarm",
      type: "alarm",
      title: "实时报警信息",
      x: 2,
      y: 31,
      w: 62,
      h: 22,
    },
    {
      id: "w-line",
      type: "line",
      title: "综合统计报表",
      x: 2,
      y: 55,
      w: 96,
      h: 40,
    },
  ];
}

export function loadScreenWidgetsFromStorage() {
  const defaults = createDefaultScreenWidgets();
  try {
    const raw = localStorage.getItem(SCREEN_LAYOUT_STORAGE_KEY);
    if (!raw) return defaults.map((w) => ({ ...w }));
    const data = JSON.parse(raw);
    if (!Array.isArray(data.widgets) || !data.widgets.length) {
      return defaults.map((w) => ({ ...w }));
    }
    return data.widgets.map((w) => {
      const def = defaults.find((d) => d.id === w.id);
      return def ? { ...def, ...w } : w;
    });
  } catch {
    return defaults.map((w) => ({ ...w }));
  }
}

export function saveScreenWidgetsToStorage(widgets) {
  localStorage.setItem(SCREEN_LAYOUT_STORAGE_KEY, JSON.stringify({ widgets }));
}
