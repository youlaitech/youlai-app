<template>
  <view class="work">
    <view class="work__heading">工作台</view>
    <view v-if="!userStore.isAuthenticated" class="work__welcome">
      <image src="/static/images/landscape.svg" mode="aspectFit" class="work__landscape" />
      <view class="work__title">欢迎使用有来</view>
      <view class="work__hint">登录后查看你的管理工具</view>
      <wd-button @click="ensureAuthenticated">立即登录</wd-button>
    </view>
    <view v-for="group in visibleGroups" :key="group.title" class="work-group">
      <view class="work-group__title">{{ group.title }}</view>
      <work-grid :items="group.children" />
    </view>
  </view>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { useUserStore } from "@/store";
import { ensureAuthenticated } from "@/utils/auth";
import { workMenuGroups } from "@/config/work-menu";
import { isMenuAllowed } from "@/utils/permission";

definePage({
  name: "work",
  style: { navigationStyle: "custom" },
  layout: "tabbar",
});

const userStore = useUserStore();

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

<style scoped lang="scss">
.work {
  padding: calc(var(--status-bar-height, 0px) + 64rpx) var(--page-gutter) 40rpx;
}
.work__heading {
  margin-bottom: 32rpx;
  font-size: 48rpx;
  font-weight: 700;
}
.work__welcome {
  position: relative;
  padding: 40rpx 32rpx;
  overflow: hidden;
  background: linear-gradient(120deg, var(--color-bg-card), var(--color-primary-soft));
  border-radius: var(--radius-card);
}
.work__landscape {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 360rpx;
  height: 180rpx;
}
.work__title {
  font-size: 36rpx;
  font-weight: 600;
}
.work__hint {
  margin: 8rpx 0 28rpx;
  font-size: 26rpx;
  color: var(--color-text-secondary);
}
.work-group {
  padding: 28rpx 12rpx 18rpx;
  margin-top: var(--section-gap);
  overflow: hidden;
  background: var(--color-bg-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}
.work-group__title {
  margin: 0 20rpx 12rpx;
  font-size: 32rpx;
  font-weight: 600;
}
</style>
