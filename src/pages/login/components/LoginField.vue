<template>
  <view class="login-field">
    <wd-icon :name="icon" size="20" color="var(--color-text-placeholder)" />
    <input
      v-model="value"
      class="login-field__input"
      :type="type"
      :password="password"
      :placeholder="placeholder"
      placeholder-style="color:var(--color-text-placeholder)"
      :maxlength="maxlength"
      @confirm="emit('confirm')"
    />
    <slot />
  </view>
</template>

<script setup lang="ts">
const value = defineModel<string>({ required: true });
withDefaults(
  defineProps<{
    icon: string;
    placeholder: string;
    maxlength: number;
    type?: "text" | "number";
    password?: boolean;
  }>(),
  { type: "text" },
);
const emit = defineEmits<{ confirm: [] }>();
</script>

<style lang="scss" scoped>
.login-field {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  width: 100%;
  height: 98rpx;
  padding: 0 24rpx;
  background-color: var(--color-fill-1);
  border-radius: 24rpx;
}

.login-field__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  margin-left: 24rpx;
  font-size: 28rpx;
  color: var(--color-text);
}
</style>
