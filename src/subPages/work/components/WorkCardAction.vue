<template>
  <view
    class="card-action"
    hover-class="card-action--hover"
    role="button"
    :aria-label="icon === 'eye' ? '查看详情' : '更多操作'"
    @click.stop="emit('select')"
  >
    <wd-icon :name="icon" size="18" class="color-text-secondary" />
  </view>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ icon?: "more" | "eye" }>(), { icon: "more" });
const emit = defineEmits<{ select: [] }>();
</script>

<style scoped lang="scss">
.card-action {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
}

.card-action--hover {
  background: rgba(var(--color-text-placeholder-rgb), 0.16);
}
</style>
