import { inject } from "vue";
import { SafeMindAppKey } from "../injection/safeMindKeys.js";

/**
 * 仅在 App.vue provide 之后，于子页面 / 拆出的视图组件中使用。
 * 新拆分的页面请通过该上下文读取状态与方法，避免层层 props。
 */
export function useSafeMindApp() {
  const ctx = inject(SafeMindAppKey);
  if (!ctx) {
    throw new Error("[useSafeMindApp] 必须在 App 根组件树内使用");
  }
  return ctx;
}
