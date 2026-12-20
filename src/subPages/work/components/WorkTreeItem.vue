<template>
  <view class="tree-item">
    <wd-icon v-if="icon" :name="icon" size="16" class="color-primary" />
    <view class="tree-item__body">
      <text class="tree-item__name">{{ label }}</text>
      <text class="tree-item__meta">{{ meta }}</text>
    </view>
    <slot />
  </view>
</template>

<script setup lang="ts">
defineProps<{ label: string; meta: string; icon?: string }>();
</script>

<style scoped lang="scss">
.tree-item {
  display: flex;
  flex: 1;
  gap: 12rpx;
  align-items: center;
  min-width: 0;
  padding: 18rpx 0;

  &__body {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  &__name {
    display: block;
    font-size: 30rpx;
    font-weight: 500;
    color: var(--color-text);
  }

  &__meta {
    display: block;
    margin-top: 4rpx;
    font-size: 24rpx;
    color: var(--color-text-secondary);
  }
}
</style>
