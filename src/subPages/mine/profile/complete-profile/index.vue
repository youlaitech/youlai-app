<template>
  <view>
    <view class="mb-60rpx text-center">
      <view class="complete-profile__hero-title">完善个人信息</view>
      <view class="complete-profile__hero-subtitle">为了给您提供更好的服务，请完善以下信息</view>
    </view>

    <view class="profile-form">
      <wd-form ref="profileFormRef" :model="profileForm" :schema="formRules">
        <view class="profile-form__section">
          <view class="profile-form__label">头像</view>
          <view class="avatar-picker">
            <!-- #ifdef MP-WEIXIN -->
            <button
              :disabled="isSubmitting || isUploading"
              class="avatar-picker__trigger"
              open-type="chooseAvatar"
              @chooseavatar="uploadAvatar($event.detail.avatarUrl)"
            >
              <image
                v-if="profileForm.avatar"
                :src="profileForm.avatar"
                class="avatar-picker__img"
                mode="aspectFill"
              />
              <view v-else class="avatar-picker__placeholder">
                <wd-icon name="camera" size="40" color="var(--color-text-placeholder)" />
                <text class="avatar-picker__hint">选择头像</text>
              </view>
            </button>
            <!-- #endif -->

            <!-- #ifndef MP-WEIXIN -->
            <view class="avatar-picker__trigger" @click="!isSubmitting && chooseAvatar()">
              <image
                v-if="profileForm.avatar"
                :src="profileForm.avatar"
                class="avatar-picker__img"
                mode="aspectFill"
              />
              <view v-else class="avatar-picker__placeholder">
                <wd-icon name="camera" size="40" color="var(--color-text-placeholder)" />
                <text class="avatar-picker__hint">选择头像</text>
              </view>
            </view>
            <!-- #endif -->
          </view>
        </view>

        <view class="profile-form__section">
          <view class="profile-form__label">
            昵称
            <text class="profile-form__required">*</text>
          </view>
          <!-- #ifdef MP-WEIXIN -->
          <input
            v-model="profileForm.nickname"
            type="nickname"
            class="profile-form__input"
            placeholder="请输入昵称"
            :maxlength="20"
          />
          <!-- #endif -->
          <!-- #ifndef MP-WEIXIN -->
          <wd-input
            v-model="profileForm.nickname"
            placeholder="请输入昵称"
            custom-style="background:var(--color-fill-1);border-radius:16rpx;padding:20rpx"
          />
          <!-- #endif -->
        </view>

        <view class="profile-form__section">
          <view class="profile-form__label">性别</view>
          <wd-radio-group v-model="profileForm.gender" type="button" class="gender-group">
            <wd-radio :value="1" custom-style="flex:1;justify-content:center">男</wd-radio>
            <wd-radio :value="2" custom-style="flex:1;justify-content:center">女</wd-radio>
          </wd-radio-group>
        </view>

        <view class="profile-form__section">
          <view class="profile-form__label">
            手机号
            <text class="profile-form__required">*</text>
          </view>
          <wd-input
            v-model="profileForm.mobile"
            placeholder="请输入手机号"
            custom-style="background:var(--color-fill-1);border-radius:16rpx;padding:20rpx"
          />
        </view>
      </wd-form>
    </view>

    <view class="profile-footer">
      <wd-button
        class="profile-footer__submit"
        size="large"
        block
        :disabled="!canComplete || isUploading || isSubmitting"
        :loading="isSubmitting"
        @click="handleComplete"
      >
        完成
      </wd-button>
      <view class="profile-footer__skip" @click="handleSkip">
        <text>暂时跳过</text>
      </view>
    </view>

    <wd-img-cropper
      v-model="isCropperVisible"
      :img-src="originalImageSrc"
      @confirm="uploadAvatar($event.tempFilePath)"
    />
  </view>
</template>

<script lang="ts" setup>
import { ref, reactive, computed } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useDialog, useToast } from "@wot-ui/ui";
import { useUserStore } from "@/store";
import { getErrorMessage } from "@/utils/error";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";
import UserAPI, { type UserProfileForm } from "@/api/user";
import { useAvatarPicker } from "../useAvatarPicker";

definePage({
  name: "complete-profile",
  style: { navigationBarTitleText: "完善信息" },
});

const toast = useToast();
const { confirm } = useDialog();
const userStore = useUserStore();

const redirect = ref("/pages/index/index");

const profileForm = reactive<UserProfileForm>({
  nickname: "",
  avatar: "",
  gender: 1,
  mobile: "",
});

// 本页面为自定义布局（无 wd-form-item），校验结果以 toast 呈现
const formRules = toFormSchema({
  nickname: [
    { required: true, message: "请输入昵称" },
    { min: 2, max: 20, message: "昵称长度为2-20个字符" },
  ],
  mobile: [{ required: true, pattern: /^1[3-9]\d{9}$/, message: "请填写正确的手机号" }],
});

const isSubmitting = ref(false);
const { isCropperVisible, originalImageSrc, isUploading, chooseAvatar, uploadAvatar } =
  useAvatarPicker((url) => {
    profileForm.avatar = url;
  });
const profileFormRef = ref<WdFormRef>();

const canComplete = computed(() =>
  Boolean(profileForm.nickname?.trim() && profileForm.mobile?.trim()),
);

onLoad((options) => {
  if (options?.redirect) {
    redirect.value = decodeURIComponent(options.redirect);
  }
  const userInfo = userStore.userInfo;
  if (userInfo) {
    profileForm.nickname = userInfo.nickname || "";
    profileForm.avatar = userInfo.avatar || "";
    profileForm.gender = userInfo.gender || 1;
  }
});

// 先保存资料再绑定手机号，两个请求都成功后才回跳
async function handleComplete() {
  if (isSubmitting.value || isUploading.value || !profileFormRef.value) return;
  isSubmitting.value = true;
  try {
    const { valid, errors } = await profileFormRef.value.validate();
    if (!valid) {
      toast.error(errors[0]?.message || "请完善表单信息");
      return;
    }

    await UserAPI.updateProfile({
      nickname: profileForm.nickname,
      avatar: profileForm.avatar,
      gender: profileForm.gender,
    });

    await UserAPI.bindMobile({ mobile: profileForm.mobile });

    await userStore.loadUserInfo();
    toast.success("信息完善成功");

    setTimeout(() => {
      uni.reLaunch({ url: redirect.value });
    }, 1000);
  } catch (error) {
    toast.error(getErrorMessage(error, "完善信息失败"));
  } finally {
    isSubmitting.value = false;
  }
}

async function handleSkip() {
  if (isSubmitting.value || isUploading.value) return;
  try {
    await confirm({
      title: "提示",
      msg: "跳过信息完善可能会影响部分功能使用，确定要跳过吗？",
      headerImage: "warning",
    });
    uni.reLaunch({ url: redirect.value });
  } catch {
    // 用户取消
  }
}
</script>

<style lang="scss" scoped>
.complete-profile__hero-title {
  margin-bottom: 20rpx;
  font-size: 48rpx;
  font-weight: bold;
  color: var(--color-text-inverse);
}

.complete-profile__hero-subtitle {
  font-size: 28rpx;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.8);
}

.profile-form {
  padding: 40rpx;
  margin-bottom: 40rpx;
  background: var(--color-bg-card);
  border-radius: 24rpx;
  box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.1);

  &__section {
    margin-bottom: 40rpx;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__label {
    margin-bottom: 20rpx;
    font-size: 32rpx;
    font-weight: 600;
    color: var(--color-text);
  }

  &__required {
    color: var(--color-danger);
  }

  &__input {
    padding: 20rpx;
    background: var(--color-fill-1);
    border-radius: 16rpx;
  }
}

.avatar-picker {
  display: flex;
  justify-content: center;

  &__trigger {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 160rpx;
    height: 160rpx;
    padding: 0;
    margin: 0 auto;
    overflow: hidden;
    background: transparent;
    border: none;
    border-radius: 50%;

    &::after {
      border: none;
    }
  }

  &__img {
    width: 100%;
    height: 100%;
    border: 4rpx solid var(--color-border-light);
    border-radius: 50%;
  }

  &__placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 160rpx;
    height: 160rpx;
    background: var(--color-fill-1);
    border: 2rpx dashed var(--color-border);
    border-radius: 50%;
  }

  &__hint {
    margin-top: 10rpx;
    font-size: 24rpx;
    color: var(--color-text-placeholder);
  }
}

.gender-group {
  display: flex;
  gap: 20rpx;
}

.profile-footer {
  &__submit {
    margin-bottom: 30rpx;
  }
  &__skip {
    text-align: center;

    text {
      font-size: 28rpx;
      color: rgba(255, 255, 255, 0.8);
      text-decoration: underline;
    }
  }
}
</style>
