<template>
  <view class="work">
    <app-navbar title="工作台" :show-back="false" placeholder />
    <view class="work__content">
      <view v-for="(item, index) in visibleGroups" :key="index" class="work-group">
        <view class="work-group__header">
          <text class="work-group__title">{{ item.title }}</text>
        </view>
        <view class="work-group__grid">
          <view
            v-for="(child, childIndex) in item.children"
            :key="childIndex"
            class="work-entry"
            hover-class="work-entry--pressed"
            :hover-stay-time="80"
            @click="navigate(child)"
          >
            <image class="work-entry__icon" :src="child.icon" mode="aspectFit" />
            <text class="work-entry__label">{{ child.title }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { useNavigation } from "@/composables/useNavigation";
import { workMenuGroups } from "@/config/work-menu";
import { isMenuAllowed } from "@/utils/permission";

definePage({
  name: "work",
  style: { navigationStyle: "custom" },
  layout: "tabbar",
});

const { navigate } = useNavigation();

// 根据权限过滤后的菜单分组，未授权分组整体不展示
const visibleGroups = computed(() => {
  return workMenuGroups
    .map((group) => ({
      ...group,
      children: group.children.filter((item) => isMenuAllowed(item.perm)),
    }))
    .filter((group) => group.children.length > 0);
});
</script>

<style lang="scss" scoped>
.work {
  background: var(--color-bg-page);
}

.work__content {
  display: flex;
  flex-direction: column;
  gap: var(--section-gap);
  padding: 24rpx var(--page-gutter) 0;
}

.work-group {
  padding: 28rpx 16rpx 12rpx;
  background: var(--color-bg-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}

.work-group__header {
  padding: 0 12rpx 16rpx;
}

.work-group__title {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  line-height: 1.4;
  color: var(--color-text);
}

.work-group__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  row-gap: 24rpx;
}

.work-entry {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 4rpx 4rpx 16rpx;
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;

  &--pressed {
    opacity: 0.72;
    transform: scale(0.96);
  }
}

.work-entry__icon {
  width: 88rpx;
  height: 88rpx;
  border-radius: var(--radius-tile);
  box-shadow: var(--shadow-sm);
}

.work-entry__label {
  max-width: 100%;
  margin-top: 12rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 26rpx;
  font-weight: 500;
  line-height: 1.35;
  color: var(--color-text);
  white-space: nowrap;
}
</style>
