<template>
  <view class="official-card" @click="emit('open')">
    <image class="official-card__bg" src="/static/images/official-bg.png" mode="aspectFill" />
    <view class="official-card__mask" />
    <view class="official-card__logo">
      <image class="official-card__logo-img" src="/static/images/logo.png" mode="aspectFit" />
    </view>
    <view class="official-card__content">
      <view class="official-card__heading">
        <text class="official-card__title">关注有来技术</text>
        <text class="official-card__tag">官方社区</text>
      </view>
      <text class="official-card__desc">开源更新、实战内容、交流群入口，统一在这里查看</text>
      <view class="official-card__cta">
        <text>立即查看</text>
        <wd-icon name="right" size="12" color="var(--color-primary)" />
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
/**
 * open：请求进入公众号介绍页，目标地址由父级决定
 */
const emit = defineEmits<{
  open: [];
}>();
</script>

<style lang="scss" scoped>
.official-card {
  position: relative;
  box-sizing: border-box;
  display: flex;
  gap: 20rpx;
  align-items: center;
  padding: 24rpx 28rpx;
  overflow: hidden;
  background: var(--color-bg-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}

.official-card__bg {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: var(--z-base);
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.official-card__mask {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: var(--z-mask);
  background: linear-gradient(
    90deg,
    var(--color-media-mask) 0%,
    var(--color-media-mask) 55%,
    var(--color-media-mask-light) 100%
  );
}

.official-card__logo {
  position: relative;
  z-index: var(--z-content);
  box-sizing: border-box;
  flex-shrink: 0;
  width: 72rpx;
  height: 72rpx;
  padding: 8rpx;
  background: var(--color-bg-card-alpha-95);
  border: 1rpx solid var(--color-border-glass);
  border-radius: 18rpx;
  box-shadow: var(--shadow-sm);
}

.official-card__logo-img {
  width: 100%;
  height: 100%;
}

.official-card__content {
  position: relative;
  z-index: var(--z-content);
  flex: 1;
  min-width: 0;
}

.official-card__heading {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  align-items: center;
  margin-bottom: 6rpx;
}

.official-card__title {
  font-size: 30rpx;
  font-weight: 600;
  line-height: 1.35;
  color: var(--color-text);
}

.official-card__tag {
  flex-shrink: 0;
  padding: 2rpx 10rpx;
  font-size: 20rpx;
  font-weight: 500;
  line-height: 1.4;
  color: var(--color-success);
  background: var(--color-success-light);
  border-radius: 999rpx;
}

.official-card__desc {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  font-size: 22rpx;
  line-height: 1.45;
  color: var(--color-text-secondary);
  -webkit-box-orient: vertical;
}

.official-card__cta {
  display: inline-flex;
  gap: 4rpx;
  align-items: center;
  margin-top: 8rpx;
  font-size: 22rpx;
  font-weight: 600;
  line-height: 1.3;
  color: var(--color-primary);
}
</style>
