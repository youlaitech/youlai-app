<template>
  <wd-popup
    :model-value="visible"
    position="bottom"
    custom-class="popup-bottom"
    safe-area-inset-bottom
    :close-on-click-modal="!submitting"
    @close="emit('close')"
  >
    <view class="form-sheet">
      <view class="popup-title">{{ title }}</view>
      <view v-if="loading" class="flex-center py-48rpx"><wd-loading /></view>
      <scroll-view v-else scroll-y class="form-sheet__body">
        <slot />
      </scroll-view>
      <view class="popup-actions">
        <wd-button type="info" variant="plain" block :disabled="submitting" @click="emit('close')">
          取消
        </wd-button>
        <wd-button block :loading="submitting" :disabled="loading" @click="emit('submit')">
          保存
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
<script lang="ts" setup>
defineProps<{ visible: boolean; title: string; loading: boolean; submitting: boolean }>();
const emit = defineEmits<{ close: []; submit: [] }>();
</script>
<style scoped lang="scss">
.form-sheet {
  padding: 32rpx;
}
.form-sheet__body {
  max-height: 56vh;
}
</style>
