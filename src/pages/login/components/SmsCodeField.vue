<template>
  <view class="w-full">
    <LoginField
      v-model="code"
      icon="lock"
      type="number"
      placeholder="请输入验证码"
      :maxlength="6"
      @confirm="emit('confirm')"
    >
      <wd-button
        size="small"
        variant="soft"
        :loading="sending"
        :disabled="remainingSeconds > 0"
        @click="emit('send')"
      >
        {{ remainingSeconds > 0 ? remainingSeconds + "s" : "获取验证码" }}
      </wd-button>
    </LoginField>
    <view v-if="isDemo" class="sms-hint">演示环境验证码：123456</view>
  </view>
</template>

<script setup lang="ts">
import LoginField from "./LoginField.vue";

// 发送状态由父页持有，切换登录方式后冷却时间仍然有效
const code = defineModel<string>({ required: true });
defineProps<{ remainingSeconds: number; sending: boolean }>();
const emit = defineEmits<{ send: []; confirm: [] }>();
const isDemo = import.meta.env.VITE_DEMO_MODE === "true";
</script>

<style lang="scss" scoped>
.sms-hint {
  padding: 8rpx 24rpx;
  margin-top: 24rpx;
  font-size: 24rpx;
  color: var(--color-warning);
  text-align: center;
  background: var(--color-warning-light);
  border-radius: 8rpx;
}
</style>
