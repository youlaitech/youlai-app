<template>
  <view class="menu-section">
    <view v-for="section in sections" :key="section.title" class="menu-section__group">
      <text class="menu-section__title">{{ section.title }}</text>
      <view
        v-for="item in section.items"
        :key="item.id"
        class="menu-row"
        @click="emit('select', item.id)"
      >
        <image v-if="item.image" class="menu-row__image" :src="item.image" mode="aspectFit" />
        <view v-else class="menu-row__icon">
          <wd-icon
            :name="item.icon"
            size="18"
            :color="item.danger ? 'var(--color-danger)' : 'var(--color-text-secondary)'"
          />
        </view>
        <text class="menu-row__title">{{ item.title }}</text>
        <text v-if="item.value" class="menu-row__value">{{ item.value }}</text>
        <wd-icon name="right" size="16" color="var(--color-text-placeholder)" />
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
/**
 * 设置菜单项的展示数据
 */
export interface SettingsMenuItem {
  /** 稳定标识，用于分发，不用展示文案 */
  id: string;
  /** 图标名，与 image 二选一 */
  icon: string;
  /** 图片图标，优先于 icon */
  image?: string;
  /** 危险操作使用红色图标 */
  danger?: boolean;
  title: string;
  value?: string;
}

export interface MenuSectionGroup {
  title: string;
  items: SettingsMenuItem[];
}

defineProps<{
  sections: MenuSectionGroup[];
}>();

/**
 * 按菜单项 ID 上报选择事件
 */
const emit = defineEmits<{
  select: [id: string];
}>();
</script>

<style lang="scss" scoped>
.menu-section__group {
  padding: 20rpx var(--card-padding) 4rpx;
  background: var(--color-bg-card);
  border-radius: var(--radius-card);

  & + & {
    margin-top: var(--section-gap);
  }
}

.menu-section__title {
  display: block;
  margin-bottom: 8rpx;
  font-size: 24rpx;
  color: var(--color-text-secondary);
}

.menu-row {
  display: flex;
  gap: 20rpx;
  align-items: center;
  min-height: 96rpx;
}

.menu-row + .menu-row {
  border-top: 1rpx solid var(--color-border-light);
}

.menu-row__icon,
.menu-row__image {
  flex-shrink: 0;
  width: 44rpx;
  height: 44rpx;
}

.menu-row__icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.menu-row__title {
  flex: 1;
  font-size: 30rpx;
  color: var(--color-text);
}

.menu-row__value {
  font-size: 26rpx;
  color: var(--color-text-secondary);
}
</style>
