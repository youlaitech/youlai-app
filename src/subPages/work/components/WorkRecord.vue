<template>
  <view class="record" @click="emit('open')">
    <view class="record__head">
      <slot name="avatar" />
      <view class="record__identity">
        <view class="record__title">
          <text class="record__name">{{ name }}</text>
          <slot name="suffix" />
        </view>
        <text v-if="subtitle" class="record__subtitle">{{ subtitle }}</text>
      </view>
      <text
        v-if="status != null"
        class="record__status"
        :class="{ 'record__status--disabled': status !== 1 }"
      >
        {{ status === 1 ? "正常" : "禁用" }}
      </text>
      <WorkCardAction v-if="showActions" @select="emit('actions')" />
    </view>
    <view class="record__details">
      <slot />
      <text v-if="createdAt" class="record__time">创建于 {{ createdAt }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import WorkCardAction from "./WorkCardAction.vue";

defineProps<{
  name: string;
  subtitle?: string;
  status?: number;
  createdAt?: string;
  showActions: boolean;
}>();
const emit = defineEmits<{ open: []; actions: [] }>();
</script>

<style lang="scss" scoped>
.record {
  padding: 24rpx 28rpx;
  color: var(--color-text);
  background: var(--color-bg-card);
  border-radius: var(--radius-card);

  &__head,
  &__title {
    display: flex;
    gap: 10rpx;
    align-items: center;
  }
  &__head {
    margin-right: -18rpx;
  }
  &__identity {
    flex: 1;
    min-width: 0;
    margin-left: 10rpx;
  }
  &__name {
    font-size: 32rpx;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  &__subtitle,
  &__time {
    display: block;
    margin-top: 4rpx;
    font-size: 24rpx;
    color: var(--color-text-secondary);
    overflow-wrap: anywhere;
  }
  &__status {
    flex-shrink: 0;
    padding: 4rpx 14rpx;
    font-size: 24rpx;
    color: var(--color-success);
    background: var(--color-success-light);
    border-radius: 24rpx;
    &--disabled {
      color: var(--color-danger);
      background: var(--color-danger-light);
    }
  }
  &__details {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    padding-top: 16rpx;
    margin-top: 16rpx;
    font-size: 26rpx;
    overflow-wrap: anywhere;
    border-top: 1px solid var(--color-border-light);
    &:empty {
      display: none;
    }
  }
}
</style>
