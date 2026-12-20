import { computed, nextTick, ref } from "vue";
import { defineStore } from "pinia";
import { Storage } from "@/utils/storage";
import { THEME_MODE_KEY, THEME_COLOR_KEY } from "@/constants";
import { createPalette } from "@/utils/theme";
import type { ConfigProviderThemeVars } from "@wot-ui/ui";

/**
 * 主题色选项
 */
export interface ThemeColorOption {
  name: string;
  value: string;
  primary: string;
}

/**
 * 主题类型
 */
export type ThemeMode = "light" | "dark";

/**
 * 预定义的主题色选项
 */
export const themeColorOptions: ThemeColorOption[] = [
  { name: "默认蓝", value: "blue", primary: "#305DDD" },
  { name: "活力橙", value: "orange", primary: "#FF7D00" },
  { name: "薄荷绿", value: "green", primary: "#07C160" },
  { name: "樱花粉", value: "pink", primary: "#FF69B4" },
  { name: "紫罗兰", value: "purple", primary: "#8A2BE2" },
  { name: "朱砂红", value: "red", primary: "#FF4757" },
];

/**
 * 主题状态管理 Store
 */
export const useThemeStore = defineStore("theme", () => {
  const themeMode = ref<ThemeMode>(Storage.get<ThemeMode>(THEME_MODE_KEY, "light"));
  const selectedThemeColor = ref<ThemeColorOption>(
    Storage.get<ThemeColorOption>(THEME_COLOR_KEY, themeColorOptions[0]),
  );
  const isDark = computed(() => themeMode.value === "dark");
  const palette = computed(() => createPalette(selectedThemeColor.value.primary, isDark.value));
  const themeVars = computed<ConfigProviderThemeVars>(() => ({
    primary1: "var(--color-primary-soft)",
    primary2: "var(--color-primary-alpha-20)",
    primary5: palette.value.primary,
    primary6: palette.value.primary,
    primary7: palette.value.button,
    filledOppo: "var(--color-bg-card)",
    textMain: "var(--color-text)",
    textSecondary: "var(--color-text-secondary)",
    buttonPrimaryBg: palette.value.button,
    buttonRadiusMain: "22rpx",
    cellBgActive: "var(--color-fill-2)",
    cellBorderColor: "var(--color-border-light)",
    tabbarHeight: "56px",
    tabbarItemTitleFontSize: "12px",
    tabbarItemColorInactive: "var(--color-text-secondary)",
    searchInputRadius: "20rpx",
    searchInputHeight: "80rpx",
    searchPlaceholderColor: "var(--color-text-placeholder)",
    fabZIndex: "6",
  }));

  /**
   * 按当前主题状态同步导航栏颜色
   */
  const syncNavigationBarTheme = () => {
    uni.setNavigationBarColor({
      frontColor: themeMode.value === "light" ? "#000000" : "#ffffff",
      backgroundColor: themeMode.value === "light" ? "#ffffff" : "#1c283c",
      fail: () => {},
    });
  };

  /**
   * 设置主题模式
   * @param mode 目标主题模式
   */
  const setThemeMode = (mode: ThemeMode) => {
    themeMode.value = mode;
    Storage.set(THEME_MODE_KEY, mode);
    syncNavigationBarTheme();
  };

  /**
   * 在明暗两种模式间切换
   */
  const toggleThemeMode = () => {
    setThemeMode(themeMode.value === "light" ? "dark" : "light");
  };

  /**
   * 设置主题色
   * @param color 主题色选项
   */
  const setThemeColor = (color: ThemeColorOption) => {
    selectedThemeColor.value = color;
    Storage.set(THEME_COLOR_KEY, color);
  };

  /**
   * 初始化主题：同步导航栏（需等首个页面渲染完成，nextTick 保证时序）
   */
  const initTheme = () => {
    nextTick(() => {
      syncNavigationBarTheme();
    });
  };

  // 导出

  return {
    // 状态
    themeMode,
    selectedThemeColor,
    themeVars,
    palette,

    // 计算属性
    isDark,

    // 方法
    setThemeMode,
    toggleThemeMode,
    setThemeColor,
    syncNavigationBarTheme,
    initTheme,
  };
});
