<template>
  <view>
    <view class="pt-20rpx">
      <wd-card v-if="userProfile">
        <wd-cell-group border>
          <wd-cell title="头像" center is-link @click="chooseAvatar">
            <view class="flex justify-end">
              <image
                v-if="userProfile.avatar"
                class="profile-avatar"
                :src="userProfile.avatar"
                mode="aspectFill"
              />
              <view v-else class="profile-avatar flex-center">
                <wd-icon name="camera-fill" color="var(--color-text-secondary)" />
              </view>
            </view>
          </wd-cell>
          <wd-cell title="昵称" :value="userProfile.nickname" is-link @click="openProfileEditor" />
          <wd-cell
            title="性别"
            :value="userProfile.gender === 1 ? '男' : userProfile.gender === 2 ? '女' : '未知'"
            is-link
            @click="openProfileEditor"
          />
          <wd-cell title="用户名" :value="userProfile.username" />
          <wd-cell title="部门" :value="userProfile.deptName" />
          <wd-cell title="角色" :value="userProfile.roleNames" />
          <wd-cell title="创建日期" :value="userProfile.createTime" />
        </wd-cell-group>
      </wd-card>
    </view>

    <wd-img-cropper
      v-if="isCropperVisible"
      v-model="isCropperVisible"
      :img-src="originalImageSrc"
      @confirm="uploadAvatar($event.tempFilePath)"
    />

    <wd-popup v-if="isEditorVisible" v-model="isEditorVisible" position="bottom">
      <wd-form
        ref="profileFormRef"
        :model="profileForm"
        :schema="rules"
        title-width="160rpx"
        custom-class="pt-40rpx"
      >
        <wd-cell-group border>
          <wd-form-item prop="nickname" title="昵称" required>
            <wd-input v-model="profileForm.nickname" placeholder="请输入昵称" />
          </wd-form-item>
          <wd-form-item prop="gender" title="性别" required center>
            <wd-radio-group
              v-model="profileForm.gender"
              type="button"
              class="leading-none text-left"
            >
              <wd-radio :value="1">男</wd-radio>
              <wd-radio :value="2">女</wd-radio>
            </wd-radio-group>
          </wd-form-item>
        </wd-cell-group>
        <view class="p-24rpx">
          <wd-button size="large" block :loading="isSubmitting" @click="submitProfile">
            提交
          </wd-button>
        </view>
      </wd-form>
    </wd-popup>
  </view>
</template>
<script setup lang="ts">
import { onLoad } from "@dcloudio/uni-app";
import { reactive, ref } from "vue";
import { useToast } from "@wot-ui/ui";
import UserAPI, { type UserProfile, type UserProfileForm } from "@/api/user";
import { useUserStore } from "@/store/modules/user";
import { useAvatarPicker } from "./useAvatarPicker";
import { ensureAuthenticated } from "@/utils/auth";
import { getErrorMessage } from "@/utils/error";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";

definePage({
  name: "profile",
  style: { navigationBarTitleText: "我的资料" },
});

const toast = useToast();
const userStore = useUserStore();
const userProfile = ref<UserProfile>();
const isEditorVisible = ref(false);
const isSubmitting = ref(false);
const profileForm = reactive<UserProfileForm>({});
const profileFormRef = ref<WdFormRef>();
const { originalImageSrc, isCropperVisible, chooseAvatar, uploadAvatar } = useAvatarPicker(
  (avatar) => saveProfile({ avatar }),
);

const rules = toFormSchema({
  nickname: [{ required: true, message: "请填写昵称" }],
  gender: [{ required: true, message: "请选择性别" }],
});

function openProfileEditor() {
  if (!userProfile.value || isSubmitting.value) return;
  const { nickname, gender } = userProfile.value;
  Object.assign(profileForm, { nickname, gender });
  isEditorVisible.value = true;
}

async function saveProfile(changes: UserProfileForm) {
  await UserAPI.updateProfile(changes);
  if (userProfile.value) Object.assign(userProfile.value, changes);
  // “我的”页读取登录缓存，刷新失败时已保存的资料无需重复提交
  userStore.loadUserInfo().catch(() => toast.warning("资料已保存，个人中心暂未同步"));
}

async function submitProfile() {
  if (isSubmitting.value || !profileFormRef.value) return;
  isSubmitting.value = true;
  try {
    const { valid } = await profileFormRef.value.validate();
    if (!valid) return;
    await saveProfile({ ...profileForm });
    isEditorVisible.value = false;
    toast.success("账号资料修改成功");
  } catch (error) {
    toast.error(getErrorMessage(error, "资料保存失败"));
  } finally {
    isSubmitting.value = false;
  }
}

onLoad(async () => {
  if (!ensureAuthenticated()) return;
  try {
    userProfile.value = await UserAPI.getProfile();
  } catch (error) {
    toast.error(getErrorMessage(error, "资料加载失败"));
  }
});
</script>

<style lang="scss" scoped>
.profile-avatar {
  width: 112rpx;
  height: 112rpx;
  background-color: var(--color-fill-1);
  border-radius: 50%;
}
</style>
