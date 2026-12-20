<template>
  <view class="quick-actions">
    <view class="quick-card" @click="emit('profile')">
      <view class="quick-card__icon quick-card__icon--primary">
        <wd-icon name="user" size="22" color="var(--color-primary)" />
      </view>
      <text class="quick-card__title">我的资料</text>
    </view>
    <view class="quick-card" @click="emit('account')">
      <view class="quick-card__icon quick-card__icon--success">
        <wd-icon name="safe" size="22" color="var(--color-success)" />
      </view>
      <text class="quick-card__title">账号安全</text>
    </view>
  </view>
</template>

<script lang="ts" setup>
/**
 * 上报点击事件，登录校验与跳转由父组件处理
 */
const emit = defineEmits<{
  profile: [];
  account: [];
}>();
</script>

<style lang="scss" scoped>
.quick-actions {
  position: relative;
  z-index: var(--z-sticky);
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--section-gap);
}

.quick-card {
  display: flex;
  gap: 16rpx;
  align-items: center;
  padding: 24rpx 20rpx;
  background: var(--color-bg-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}

.quick-card:active {
  box-shadow: var(--shadow-sm);
  transform: scale(0.96);
}

.quick-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72rpx;
  height: 72rpx;
  border-radius: var(--radius-tile);

  &--primary {
    background: var(--color-primary-soft);
  }

  &--success {
    background: var(--color-success-light);
  }
}

.quick-card__title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 28rpx;
  font-weight: 600;
  line-height: 1.35;
  color: var(--color-text);
  white-space: nowrap;
}
</style>
