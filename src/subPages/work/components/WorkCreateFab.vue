<template>
  <wd-fab :expandable="false" :gap="{ bottom: 32 }">
    <template #trigger>
      <view class="work-fab" role="button" aria-label="新增" @click="emit('create')">
        <wd-icon name="plus" size="20" color="var(--color-text-inverse)" />
      </view>
    </template>
  </wd-fab>
</template>
<script setup lang="ts">
const emit = defineEmits<{ create: [] }>();
</script>
<style lang="scss" scoped>
.work-fab {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  color: var(--color-text-inverse);
  background: var(--wot-button-primary-bg);
  border-radius: 50%;
  box-shadow: var(--shadow-lg);

  &:active {
    opacity: 0.9;
    transform: scale(0.96);
  }
}
</style>
