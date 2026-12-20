<template>
  <wd-popup
    v-model="visible"
    position="bottom"
    closable
    custom-class="popup-bottom"
    @close="handleClose"
  >
    <view class="p-48rpx">
      <text class="bind-mobile__title">绑定手机号</text>

      <view class="flex flex-col gap-24rpx">
        <LoginField
          v-model="mobile"
          icon="phone"
          type="number"
          placeholder="请输入手机号"
          :maxlength="11"
        />
        <SmsCodeField
          v-model="smsCode"
          :remaining-seconds="remainingSeconds"
          :sending="isSending"
          @send="sendCode(mobile)"
        />
        <wd-button block :loading="isSubmitting" @click="bindMobile">确认绑定</wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts">
export default {
  options: { styleIsolation: "shared" },
};
</script>

<script setup lang="ts">
import { ref } from "vue";
import { useToast } from "@wot-ui/ui";
import { useSmsLoginCode, isValidMobile } from "@/composables/useSmsLoginCode";
import { useUserStore } from "@/store/modules/user";
import { getErrorMessage } from "@/utils/error";

import LoginField from "./LoginField.vue";
import SmsCodeField from "./SmsCodeField.vue";

const visible = ref(false);
const emit = defineEmits<{ success: [] }>();
const toast = useToast();
const userStore = useUserStore();
const { remainingSeconds, isSending, sendCode, resetCountdown } = useSmsLoginCode();

const isDemo = import.meta.env.VITE_DEMO_MODE === "true";
const mobile = ref("");
const smsCode = ref("");
const isSubmitting = ref(false);

function open() {
  mobile.value = isDemo ? "18888888888" : "";
  smsCode.value = "";
  visible.value = true;
}

function handleClose() {
  resetCountdown();
  smsCode.value = "";
}

async function bindMobile() {
  if (isSubmitting.value) return;
  if (!isValidMobile(mobile.value)) {
    toast.error("请输入正确的手机号");
    return;
  }
  if (!smsCode.value.trim()) {
    toast.error("请输入验证码");
    return;
  }
  isSubmitting.value = true;
  try {
    // 静默登录的 code 已消费，绑定时必须重新获取一次
    const { code: loginCode } = await uni.login();
    if (!loginCode) throw new Error("未获取到微信登录凭证，请重试");
    await userStore.bindMobileForWxMa({ loginCode, mobile: mobile.value, smsCode: smsCode.value });
    // 资料加载成功后再通知登录页回跳，失败时仍留在弹窗内提示
    await userStore.loadUserInfo();
    visible.value = false;
    toast.success("绑定成功");
    emit("success");
  } catch (error) {
    toast.error(getErrorMessage(error, "绑定失败"));
  } finally {
    isSubmitting.value = false;
  }
}

defineExpose({ open });
</script>

<style lang="scss" scoped>
.bind-mobile__title {
  display: block;
  margin-bottom: 48rpx;
  font-size: 36rpx;
  font-weight: 600;
  color: var(--color-text);
  text-align: center;
}
</style>
