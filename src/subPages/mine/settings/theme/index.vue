<template>
  <view class="theme">
    <view class="theme__preview">
      <view class="theme__caption">当前主题</view>
      <view class="theme__name">{{ selectedThemeColor.name }}</view>
      <view class="theme__value">{{ currentPrimaryColor }}</view>
      <image class="theme__art" src="/static/images/landscape.svg" mode="aspectFit" />
    </view>
    <view class="theme__panel">
      <wd-cell title="深色模式" center>
        <wd-switch :model-value="isDark" @change="toggleThemeMode" />
      </wd-cell>
    </view>
    <view class="theme__panel">
      <view class="theme__title">主题色</view>
      <view class="theme__grid">
        <view
          v-for="color in themeColorOptions"
          :key="color.value"
          class="swatch"
          :class="{ 'swatch--active': selectedThemeColor.value === color.value }"
          @click="setThemeColor(color)"
        >
          <view class="swatch__color" :style="{ backgroundColor: color.primary }">
            <wd-icon
              v-if="selectedThemeColor.value === color.value"
              name="check"
              size="18"
              color="#fff"
            />
          </view>
          <text>{{ color.name }}</text>
        </view>
      </view>
      <wd-cell title="自定义颜色" is-link @click="openCustomColorInput" />
    </view>
    <wd-button variant="plain" size="large" block @click="handleResetTheme">恢复默认主题</wd-button>

    <!-- 自定义颜色输入弹窗 -->
    <wd-popup v-model="customColorInputVisible" position="bottom" custom-class="popup-bottom">
      <view class="popup-content">
        <view class="popup-header">
          <text class="popup-header__title">自定义主题色</text>
          <view
            class="w-64rpx h-64rpx flex-center rounded-full"
            hover-class="bg-[var(--color-text-placeholder)]/16"
            @click="customColorInputVisible = false"
          >
            <wd-icon name="close" size="18" class="color-text-secondary" />
          </view>
        </view>

        <view class="p-4">
          <text class="text-28rpx color-text-secondary">请输入十六进制颜色值</text>
          <view class="flex items-center gap-16rpx mt-16rpx">
            <view
              class="flex-shrink-0 w-48rpx h-48rpx rounded-8rpx"
              :style="{ backgroundColor: customColor || currentPrimaryColor }"
            />
            <wd-input
              v-model="customColor"
              placeholder="例如: #F53F3F"
              :maxlength="7"
              custom-style="flex:1"
            />
          </view>
          <text class="text-24rpx color-text-placeholder mt-12rpx">支持格式：#RGB 或 #RRGGBB</text>
        </view>

        <view class="popup-footer">
          <wd-button block type="info" variant="plain" @click="customColorInputVisible = false">
            取消
          </wd-button>
          <wd-button block @click="applyCustomColor">应用</wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script lang="ts" setup>
import { computed, ref } from "vue";
import { useTheme } from "@/composables/useTheme";
import { useToast, useDialog } from "@wot-ui/ui";

definePage({
  name: "theme",
  style: { navigationBarTitleText: "主题设置" },
});

const {
  isDark,
  themeColorOptions,
  setThemeMode,
  toggleThemeMode,
  setThemeColor,
  selectedThemeColor,
} = useTheme();

const toast = useToast();
const { confirm } = useDialog();

// 自定义颜色输入
const customColor = ref("");
const customColorInputVisible = ref(false);

// 当前生效的主题色主色
const currentPrimaryColor = computed(() => selectedThemeColor.value.primary);

// 打开自定义颜色输入
const openCustomColorInput = () => {
  customColorInputVisible.value = true;
  customColor.value = currentPrimaryColor.value;
};

// 应用自定义颜色
const applyCustomColor = () => {
  // 验证颜色格式
  const colorRegex = /^#([0-9A-F]{6}|[0-9A-F]{3})$/i;
  if (!colorRegex.test(customColor.value)) {
    toast.error("请输入有效的颜色值");
    return;
  }

  // 3 位色值展开为 6 位（#ABC → #AABBCC）
  let color = customColor.value;
  if (color.length === 4) {
    color = `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`;
  }

  setThemeColor({ name: "自定义", value: "custom", primary: color });
  customColorInputVisible.value = false;
  toast.success("自定义主题色已应用");
};

// 重置为默认主题
const handleResetTheme = async () => {
  try {
    await confirm({ title: "确认重置", msg: "确定要重置为默认主题吗？", headerImage: "warning" });
    setThemeMode("light");
    setThemeColor(themeColorOptions[0]);
    customColor.value = themeColorOptions[0].primary;
    toast.success("已重置为默认主题");
  } catch {
    // 用户取消
  }
};
</script>
<style scoped lang="scss">
.theme {
  display: flex;
  flex-direction: column;
  gap: var(--section-gap);
  padding: 12rpx 0 48rpx;
}
.theme__preview,
.theme__panel {
  overflow: hidden;
  background: var(--color-bg-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}
.theme__preview {
  position: relative;
  padding: 36rpx;
  background: linear-gradient(120deg, var(--color-primary-soft), var(--color-primary-alpha-20));
}
.theme__art {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 380rpx;
  height: 190rpx;
}
.theme__caption,
.theme__value {
  font-size: 26rpx;
  color: var(--color-text-secondary);
}
.theme__name {
  font-size: 44rpx;
  font-weight: 700;
  color: var(--color-primary);
}
.theme__title {
  padding: 32rpx 32rpx 0;
  font-size: 32rpx;
  font-weight: 600;
}
.theme__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18rpx;
  padding: 24rpx 32rpx;
}
.swatch {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  align-items: center;
  padding: 24rpx 0;
  font-size: 26rpx;
  background: var(--color-fill-1);
  border: 1px solid transparent;
  border-radius: 24rpx;
}
.swatch--active {
  color: var(--color-primary);
  background: var(--color-primary-soft);
  border-color: currentColor;
}
.swatch__color {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 60rpx;
  height: 60rpx;
  border-radius: 50%;
}
.popup-content {
  padding-bottom: env(safe-area-inset-bottom);
}

.popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 32rpx;
  border-bottom: 1rpx solid var(--color-border);
}

.popup-header__title {
  font-size: 32rpx;
  font-weight: 600;
  color: var(--color-text);
}

.popup-footer {
  display: flex;
  gap: 24rpx;
  padding: 24rpx 32rpx;
  border-top: 1rpx solid var(--color-border);
}
</style>
