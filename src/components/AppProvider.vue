<template>
  <wd-config-provider
    :theme="themeMode"
    :theme-vars="themeVars"
    :custom-style="providerStyle"
    :button="{ type: 'primary' }"
    :tag="{ variant: 'plain' }"
  >
    <slot />
    <wd-notify />
    <wd-toast />
    <wd-dialog />
  </wd-config-provider>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useThemeStore } from "@/store";

/**
 * 应用容器：主题与反馈组件的挂载点
 *
 * 页面内容与全局弹层（notify/toast/dialog）从 wd-config-provider 继承主题，
 * default / tabbar / blank 三类 layout 共用同一份注入逻辑
 * uni-app 的每个页面各自挂载一个实例，不是跨页常驻的单例
 */
const themeStore = useThemeStore();
const { themeMode, themeVars } = storeToRefs(themeStore);

const providerStyle = computed(() => {
  const { primary, rgb } = themeStore.palette;
  return [
    "color: var(--color-text)",
    `--color-primary: ${primary}`,
    `--color-primary-soft: rgba(${rgb}, 0.1)`,
    `--color-primary-alpha-15: rgba(${rgb}, 0.15)`,
    `--color-primary-alpha-20: rgba(${rgb}, 0.2)`,
  ].join("; ");
});
</script>

<script lang="ts">
export default {
  name: "AppProvider",
  options: {
    virtualHost: true,
    styleIsolation: "shared",
  },
};
</script>
