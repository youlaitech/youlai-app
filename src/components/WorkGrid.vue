<template>
  <wd-grid :column="4" clickable>
    <wd-grid-item v-for="item in items" :key="item.url" @click="navigate(item)">
      <view class="work-entry">
        <image class="work-entry__icon" :src="item.icon" mode="aspectFit" />
        <text class="work-entry__label">{{ item.title }}</text>
      </view>
    </wd-grid-item>
  </wd-grid>
</template>
<script lang="ts" setup>
import type { WorkMenuItem } from "@/config/work-menu";
import { useNavigation } from "@/composables/useNavigation";
defineProps<{ items: WorkMenuItem[] }>();
const { navigate } = useNavigation();
</script>
<style scoped lang="scss">
.work-entry {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  align-items: center;
  padding: 16rpx 0;
}
.work-entry__icon {
  width: 88rpx;
  height: 88rpx;
}
.work-entry__label {
  font-size: 26rpx;
  color: var(--color-text);
  white-space: nowrap;
}
</style>
