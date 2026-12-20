<template>
  <view class="menu-section">
    <view v-for="section in sections" :key="section.title" class="menu-section__group">
      <text class="menu-section__title">{{ section.title }}</text>
      <view class="menu-section__list">
        <view
          v-for="item in section.items"
          :key="item.id"
          class="menu-row"
          @click="emit('select', item.id)"
        >
          <image v-if="item.image" class="menu-row__image" :src="item.image" mode="aspectFit" />
          <view v-else class="menu-row__icon" :class="{ 'menu-row__icon--danger': item.danger }">
            <wd-icon
              :name="item.icon"
              size="18"
              :color="item.danger ? 'var(--color-danger)' : 'var(--color-text-secondary)'"
            />
          </view>
          <view class="menu-row__main">
            <text class="menu-row__title">{{ item.title }}</text>
            <text class="menu-row__desc">{{ item.desc }}</text>
          </view>
          <text v-if="item.value" class="menu-row__value">{{ item.value }}</text>
          <wd-icon name="right" size="16" color="var(--color-text-placeholder)" />
        </view>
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
  /** 危险操作，图标与底色用红色 */
  danger?: boolean;
  title: string;
  desc: string;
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
  padding: 28rpx 24rpx 0;

  & + & {
    padding-top: 12rpx;
  }
}

.menu-section__title {
  display: block;
  margin-bottom: 8rpx;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--color-text-secondary);
}

.menu-section__list {
  overflow: hidden;
}

.menu-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  padding: 24rpx 12rpx;
  background: transparent;
}

.menu-row + .menu-row {
  border-top: 1rpx solid var(--color-border-light);
}

.menu-row__icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
  background: var(--color-fill-1);
  border-radius: var(--radius-tile);

  &--danger {
    background: var(--color-danger-light);
  }
}

.menu-row__image {
  flex-shrink: 0;
  width: 64rpx;
  height: 64rpx;
}

.menu-row__main {
  flex: 1;
  min-width: 0;
}

.menu-row__title {
  display: block;
  font-size: 28rpx;
  font-weight: 600;
  color: var(--color-text);
}

.menu-row__desc {
  display: block;
  margin-top: 6rpx;
  font-size: 24rpx;
  color: var(--color-text-secondary);
}

.menu-row__value {
  margin-left: 12rpx;
  font-size: 24rpx;
  color: var(--color-text-placeholder);
}
</style>
