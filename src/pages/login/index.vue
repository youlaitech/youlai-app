<template>
  <view class="login">
    <app-navbar background="transparent" placeholder />
    <view class="login__body">
      <view class="login__brand">
        <image class="login__logo" src="/static/images/logo.png" mode="aspectFit" />
        <text>youlai-app</text>
      </view>
      <image class="login__landscape" src="/static/images/landscape.svg" mode="aspectFit" />
      <view class="login__card">
        <view class="login__card-head">
          <text class="login__card-title">欢迎登录</text>
          <text class="login__card-subtitle">{{ loginModeText[loginMode] }}</text>
        </view>

        <wd-form
          v-if="loginMode !== 'WECHAT'"
          ref="loginFormRef"
          :model="formData"
          :schema="isPasswordLogin ? passwordSchema : smsSchema"
          error-type="message"
          hide-asterisk
        >
          <wd-form-item prop="username" layout="vertical" :border="false">
            <LoginField
              v-model="formData.username"
              icon="user"
              :type="isPasswordLogin ? 'text' : 'number'"
              :placeholder="isPasswordLogin ? '请输入用户名' : '请输入手机号'"
              :maxlength="isPasswordLogin ? 50 : 11"
            />
          </wd-form-item>

          <wd-form-item v-if="isPasswordLogin" prop="password" layout="vertical" :border="false">
            <LoginField
              v-model="formData.password"
              icon="lock"
              placeholder="请输入密码"
              :maxlength="50"
              :password="!isPasswordVisible"
              @confirm="handleLogin"
            >
              <wd-icon
                :name="isPasswordVisible ? 'eye' : 'eye-invisible'"
                size="20"
                color="var(--color-text-placeholder)"
                class="pl-20rpx"
                @click="isPasswordVisible = !isPasswordVisible"
              />
            </LoginField>
          </wd-form-item>

          <wd-form-item v-if="isPasswordLogin" prop="captchaCode" layout="vertical" :border="false">
            <LoginField
              v-model="formData.captchaCode"
              icon="code-square"
              placeholder="请输入验证码"
              :maxlength="6"
              @confirm="handleLogin"
            >
              <image
                v-if="captchaBase64"
                class="login__captcha-img"
                :src="captchaBase64"
                mode="aspectFit"
                aria-label="更换验证码"
                @click="loadCaptcha"
              />
              <wd-loading v-else-if="isCaptchaLoading" size="20px" />
              <wd-button v-else variant="text" size="small" @click="loadCaptcha">
                重新获取
              </wd-button>
            </LoginField>
          </wd-form-item>

          <wd-form-item v-if="loginMode === 'SMS'" prop="code" layout="vertical" :border="false">
            <SmsCodeField
              v-model="formData.code"
              :remaining-seconds="remainingSeconds"
              :sending="isSending"
              @send="sendCode(formData.username)"
              @confirm="handleLogin"
            />
          </wd-form-item>

          <view class="login__form-item">
            <wd-button size="large" block :loading="isLoggingIn" @click="handleLogin">
              登录
            </wd-button>
          </view>

          <view class="login__mode-switch">
            <wd-button
              variant="text"
              @click="switchLoginMode(isPasswordLogin ? 'SMS' : 'PASSWORD')"
            >
              {{ isPasswordLogin ? "使用短信验证码登录" : "使用账号密码登录" }}
            </wd-button>
          </view>
        </wd-form>

        <!-- #ifdef MP-WEIXIN -->
        <view v-else class="login__form">
          <view class="login__form-item">
            <button
              class="login__wx-btn"
              open-type="getPhoneNumber"
              @getphonenumber="handleWechatPhoneLogin"
            >
              <image class="login__wx-btn-icon" src="/static/icons/weixin.png" mode="aspectFit" />
              微信一键登录
            </button>
          </view>

          <view class="login__form-item login__mode-switch" @click="switchLoginMode('PASSWORD')">
            <text class="login__mode-switch-text">其他登录方式</text>
            <text class="login__mode-switch-link">账号登录</text>
          </view>
        </view>
        <view v-if="loginMode !== 'WECHAT'" class="login__divider">
          <view class="login__divider-line" />
          <text class="login__divider-text">其他登录方式</text>
          <view class="login__divider-line" />
        </view>

        <view v-if="loginMode !== 'WECHAT'" class="login__oauth-row">
          <image
            class="login__wx-icon"
            src="/static/icons/weixin.png"
            mode="aspectFit"
            @click="switchLoginMode('WECHAT')"
          />
        </view>

        <!-- #endif -->

        <view class="login__policy">
          <wd-checkbox v-model="hasAcceptedPolicy" type="square" size="32rpx">
            <text class="login__policy-text">
              我已阅读并同意
              <text class="login__policy-link" @click.stop="navigateToAgreement('user')">
                《用户协议》
              </text>
              与
              <text class="login__policy-link" @click.stop="navigateToAgreement('privacy')">
                《隐私政策》
              </text>
            </text>
          </wd-checkbox>
        </view>
      </view>
    </view>

    <BindMobilePopup ref="bindMobilePopupRef" @success="redirectAfterLogin" />

    <wd-dialog selector="policy-box" root-portal />
  </view>
</template>

<script lang="ts" setup>
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useToast, useDialog } from "@wot-ui/ui";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";

import { useUserStore } from "@/store/modules/user";
import { useSmsLoginCode, isValidMobile } from "@/composables/useSmsLoginCode";
import { getErrorMessage } from "@/utils/error";
import AuthAPI from "@/api/auth";
import LoginField from "./components/LoginField.vue";
import SmsCodeField from "./components/SmsCodeField.vue";
import BindMobilePopup from "./components/BindMobilePopup.vue";

definePage({
  name: "login",
  style: { navigationStyle: "custom", navigationBarTitleText: "" },
  layout: "blank",
});

const toast = useToast();
const dialog = useDialog("policy-box");
const userStore = useUserStore();
const loginFormRef = ref<WdFormRef>();
const bindMobilePopupRef = ref<InstanceType<typeof BindMobilePopup>>();

// 表单状态
const isLoggingIn = ref(false);
const isPasswordVisible = ref(false);
const hasAcceptedPolicy = ref(false);
type LoginMode = "PASSWORD" | "SMS" | "WECHAT";
const loginMode = ref<LoginMode>("PASSWORD");
const isPasswordLogin = computed(() => loginMode.value === "PASSWORD");
const { remainingSeconds, isSending, sendCode } = useSmsLoginCode();

const isDemo = import.meta.env.VITE_DEMO_MODE === "true";
function createLoginForm() {
  return {
    username: isPasswordLogin.value ? "youlai" : isDemo ? "18888888888" : "",
    password: isPasswordLogin.value ? "123456" : "",
    code: "",
    captchaCode: "",
  };
}
const formData = ref(createLoginForm());

// 图形验证码
const captchaId = ref("");
const captchaBase64 = ref("");
const isCaptchaLoading = ref(false);

const redirect = ref("/pages/index/index");

const loginModeText = {
  PASSWORD: "使用账号密码登录",
  SMS: "使用手机验证码登录",
  WECHAT: "使用微信快捷登录",
};

const passwordSchema = toFormSchema({
  username: [{ required: true, message: "请输入用户名" }],
  password: [{ required: true, message: "请输入密码" }],
  captchaCode: [{ required: true, message: "请输入验证码" }],
});
const smsSchema = toFormSchema({
  username: [
    { required: true, message: "请输入手机号" },
    {
      validator: (value) => typeof value === "string" && isValidMobile(value),
      message: "请输入正确的手机号",
    },
  ],
  code: [{ required: true, message: "请输入验证码" }],
});

async function loadCaptcha() {
  if (isCaptchaLoading.value) return;
  try {
    isCaptchaLoading.value = true;
    captchaBase64.value = "";
    captchaId.value = "";
    formData.value.captchaCode = "";
    const captcha = await AuthAPI.getCaptcha();
    captchaId.value = captcha.captchaId;
    captchaBase64.value = captcha.captchaBase64;
  } catch {
    toast.error("验证码加载失败，请重新获取");
  } finally {
    isCaptchaLoading.value = false;
  }
}

function switchLoginMode(mode: LoginMode) {
  if (isLoggingIn.value) return;
  loginFormRef.value?.reset();
  loginMode.value = mode;
  formData.value = createLoginForm();
  isPasswordVisible.value = false;
  if (isPasswordLogin.value) loadCaptcha();
}

async function ensurePolicyAccepted() {
  if (hasAcceptedPolicy.value) return true;
  try {
    await dialog.confirm({ title: "提示", msg: "请阅读并同意《用户协议》与《隐私政策》" });
    hasAcceptedPolicy.value = true;
    return true;
  } catch {
    return false;
  }
}

async function handleLogin() {
  if (isLoggingIn.value) return;
  if (isPasswordLogin.value && !captchaId.value) {
    await loadCaptcha();
    return;
  }
  isLoggingIn.value = true;
  try {
    const result = await loginFormRef.value?.validate();
    if (!result?.valid || !(await ensurePolicyAccepted())) return;
    const { username, password, captchaCode, code } = formData.value;
    if (isPasswordLogin.value) {
      await userStore.loginByPassword({
        username,
        password,
        captchaId: captchaId.value,
        captchaCode,
      });
    } else {
      await userStore.loginBySms({ mobile: username.trim(), code });
    }
    await completeLogin();
  } catch (error) {
    toast.error(getErrorMessage(error, "登录失败"));
    if (isPasswordLogin.value) loadCaptcha();
  } finally {
    isLoggingIn.value = false;
  }
}

// 手机号授权被取消或兑换失败时，使用新的微信凭证继续静默登录
async function handleWechatPhoneLogin(event: { detail: { code?: string } }) {
  if (isLoggingIn.value) return;
  isLoggingIn.value = true;
  try {
    if (!(await ensurePolicyAccepted())) return;
    const phoneCode = event.detail.code;
    if (phoneCode && (await loginWithWechatPhone(phoneCode))) {
      await completeLogin();
      return;
    }
    const { code } = await uni.login();
    const result = await userStore.loginByWxMa(code);
    if (result.needBindMobile) bindMobilePopupRef.value?.open();
    else if (result.accessToken) await completeLogin();
  } catch (error) {
    toast.error(getErrorMessage(error, "微信登录失败"));
  } finally {
    isLoggingIn.value = false;
  }
}

async function loginWithWechatPhone(phoneCode: string) {
  try {
    const { code: loginCode } = await uni.login();
    await userStore.loginByWxMaPhone({ loginCode, phoneCode });
    return true;
  } catch {
    toast.info("正在尝试其他登录方式...");
    return false;
  }
}

async function completeLogin() {
  await userStore.loadUserInfo();
  toast.success("登录成功");
  redirectAfterLogin();
}

function redirectAfterLogin() {
  setTimeout(() => uni.reLaunch({ url: redirect.value }), 800);
}

function navigateToAgreement(type: "user" | "privacy") {
  const url =
    type === "user"
      ? "/subPages/mine/settings/agreement/index"
      : "/subPages/mine/settings/privacy/index";
  uni.navigateTo({ url });
}

onLoad((options) => {
  const fromQuery = options?.redirect ? decodeURIComponent(options.redirect) : "";
  if (fromQuery && fromQuery !== "/pages/login/index") redirect.value = fromQuery;
  loadCaptcha();
});
</script>

<style lang="scss" scoped>
.login {
  min-height: 100vh;
  background:
    linear-gradient(165deg, var(--color-primary-alpha-15), transparent 55%), var(--color-bg-page);
}
.login__body {
  position: relative;
  max-width: 460px;
  padding: 80rpx var(--page-gutter) 48rpx;
  margin: auto;
}
.login__landscape {
  position: absolute;
  top: 0;
  right: 0;
  width: 420rpx;
  height: 210rpx;
}
.login__brand {
  display: flex;
  gap: 16rpx;
  align-items: center;
  margin: 0 0 56rpx 16rpx;
  font-size: 34rpx;
  font-weight: 600;
}
.login__logo {
  width: 68rpx;
  height: 68rpx;
}
.login__card {
  position: relative;
  padding: 52rpx 40rpx 36rpx;
  background: var(--color-bg-card);
  border-radius: 40rpx;
  box-shadow: var(--shadow-md);
  --wot-cell-padding: 6rpx 0;
}
.login__card-head {
  margin-bottom: 20rpx;
}
.login__card-title {
  font-size: 48rpx;
  font-weight: 700;
}
.login__card-subtitle {
  display: block;
  margin-top: 4rpx;
  font-size: 28rpx;
  color: var(--color-text-secondary);
}
.login__form-item {
  margin-top: 32rpx;
}
// 图形验证码图片
.login__captcha-img {
  flex-shrink: 0;
  width: 172rpx;
  height: 72rpx;
  border-radius: 12rpx;
}

.login__wx-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 88rpx;
  font-size: 32rpx;
  font-weight: 600;
  color: var(--color-text-inverse);
  background-color: var(--color-wx-green);
  border-radius: 24rpx;
  box-shadow: 0 20rpx 30rpx -6rpx rgba(34, 197, 94, 0.3);

  &:active {
    transform: scale(0.98);
  }
}

.login__wx-btn-icon {
  width: 40rpx;
  height: 40rpx;
  margin-right: 16rpx;
}

.login__mode-switch {
  display: flex;
  justify-content: center;
  margin-top: 12rpx;
}

.login__mode-switch-text {
  font-size: 28rpx;
  color: var(--color-text-secondary);
}

.login__mode-switch-link {
  margin-left: 8rpx;
  font-size: 28rpx;
  font-weight: 500;
  color: var(--color-primary);
}

.login__divider {
  display: flex;
  align-items: center;
  margin: 32rpx 0;
}

.login__divider-line {
  flex: 1;
  height: 2rpx;
  background-color: var(--color-border);
}

.login__divider-text {
  padding: 0 32rpx;
  font-size: 24rpx;
  color: var(--color-text-placeholder);
}

.login__oauth-row {
  display: flex;
  gap: 64rpx;
  justify-content: center;
}

.login__wx-icon {
  width: 72rpx;
  height: 72rpx;

  &:active {
    transform: scale(0.95);
  }
}

.login__policy {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 24rpx;
  margin-top: 20rpx;
  border-top: 2rpx solid var(--color-border-light);
}

.login__policy-text {
  font-size: 24rpx;
  line-height: 1.5;
  color: var(--color-text-secondary);
}

.login__policy-link {
  color: var(--color-primary);
}
</style>
