<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索用户名/昵称/手机号"
      hide-cancel
      @search="reload"
      @clear="reload"
    />

    <view class="user-filter" @click="closeOutside">
      <view class="flex-1">
        <wd-drop-menu>
          <wd-drop-menu-item
            v-model="sortValue"
            title="排序"
            :options="sortOptions"
            @change="handleSortChange"
          />
        </wd-drop-menu>
      </view>
      <wd-divider vertical />
      <view class="flex-1">
        <wd-drop-menu>
          <wd-drop-menu-item title="筛选">
            <view class="p-32rpx">
              <wd-input v-model="queryParams.keywords" placeholder="用户名/昵称/手机号" />
              <wd-cell
                title="创建时间"
                :value="createTimeLabel"
                placeholder="请选择时间范围"
                is-link
                @click="showCreateTimePicker = true"
              />
              <wd-calendar
                v-model="createTimeRange"
                v-model:visible="showCreateTimePicker"
                type="daterange"
                allow-same-day
              />
              <view class="popup-actions">
                <wd-button type="info" variant="plain" block @click="resetUserFilter">
                  重置
                </wd-button>
                <wd-button block @click="applyUserFilter">查询</wd-button>
              </view>
            </view>
          </wd-drop-menu-item>
        </wd-drop-menu>
      </view>
    </view>

    <view class="flex flex-col gap-20rpx mt-16rpx pb-144rpx">
      <WorkRecord
        v-for="item in users"
        :key="item.id"
        :name="item.nickname || item.username || '未命名用户'"
        :subtitle="formatAffiliation(item)"
        :status="item.status"
        :created-at="item.createTime"
        :show-actions="canShowActions"
        @open="canEdit && openUserDialog(item)"
        @actions="openUserActions(item)"
      >
        <template #avatar>
          <image
            v-if="item.avatar"
            class="user-avatar"
            :src="item.avatar"
            mode="aspectFill"
            lazy-load
          />
          <view v-else class="user-avatar">{{ avatarInitial(item) }}</view>
        </template>
        <template #suffix>
          <wd-icon v-if="item.gender === 1" name="man" color="var(--color-primary)" />
          <wd-icon v-else-if="item.gender === 2" name="woman" color="var(--color-danger)" />
        </template>
        <view v-if="item.mobile || item.email" class="user-contacts">
          <view v-if="item.mobile" class="user-contact">
            <wd-icon name="mobile" size="15" />
            {{ item.mobile }}
          </view>
          <view v-if="item.email" class="user-contact">
            <wd-icon name="email" size="15" />
            {{ item.email }}
          </view>
        </view>
      </WorkRecord>

      <WorkListState :state="loadMoreState" :total="total" @retry="retry" />
    </view>

    <UserEditor
      v-if="isEditorVisible"
      :user="selectedUser"
      @close="isEditorVisible = false"
      @saved="handleUserSaved"
    />

    <WorkCreateFab
      v-if="
        hasPermission(PERM.user.create) &&
        !isEditorVisible &&
        !resetPasswordDialog.visible &&
        !actionSheetRef?.visible
      "
      @create="openUserDialog()"
    />

    <ActionSheet ref="actionSheetRef" />

    <!-- 重置密码弹窗 -->
    <wd-popup
      v-model="resetPasswordDialog.visible"
      :close-on-click-modal="!resetPasswordDialog.isSubmitting"
      position="bottom"
      custom-class="popup-bottom"
    >
      <view class="p-32rpx">
        <view class="popup-title">重置密码</view>
        <wd-form ref="resetPasswordFormRef" :model="resetPasswordForm" :schema="resetPasswordRules">
          <wd-form-item prop="password" title="新密码" required>
            <wd-input
              v-model="resetPasswordForm.password"
              show-password
              placeholder="请输入新密码（至少6位）"
            />
          </wd-form-item>
        </wd-form>
        <view class="popup-actions">
          <wd-button
            type="info"
            variant="plain"
            block
            :disabled="resetPasswordDialog.isSubmitting"
            @click="resetPasswordDialog.visible = false"
          >
            取消
          </wd-button>
          <wd-button :loading="resetPasswordDialog.isSubmitting" block @click="handleResetPassword">
            确认
          </wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script lang="ts" setup>
import { computed, nextTick, reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useQueue, useToast } from "@wot-ui/ui";
import dayjs from "dayjs";
import UserAPI, { type UserQuery, type UserItem } from "@/api/user";
import { usePagedList } from "@/composables/usePagedList";
import { PERM } from "@/constants/permissions";
import { useWorkActions } from "@/subPages/work/composables/useWorkActions";
import { getErrorMessage } from "@/utils/error";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";
import { hasPermission } from "@/utils/permission";
import UserEditor from "./components/UserEditor.vue";
import ActionSheet, { type ActionSheetCommand } from "@/subPages/work/components/ActionSheet.vue";
import WorkRecord from "@/subPages/work/components/WorkRecord.vue";
import WorkCreateFab from "@/subPages/work/components/WorkCreateFab.vue";
import WorkListState from "@/subPages/work/components/WorkListState.vue";

definePage({
  name: "user",
  style: { navigationBarTitleText: "用户管理", enablePullDownRefresh: true },
});

const toast = useToast();
const { closeOutside } = useQueue();

const sortValue = ref(0);
const sortOptions = [
  { label: "默认排序", value: 0, field: "" },
  { label: "最近创建", value: 1, field: "create_time" },
  { label: "最近更新", value: 2, field: "update_time" },
];

const queryParams = reactive<UserQuery>({ pageNum: 1, pageSize: 10, keywords: "" });
const isEditorVisible = ref(false);
const selectedUser = ref<UserItem>();
const canEdit = computed(() => hasPermission(PERM.user.update));
const canShowActions = computed(
  () => canEdit.value || hasPermission([PERM.user.resetPassword, PERM.user.delete]),
);

// 创建时间筛选：日历弹层只维护时间戳，点击「查询」时才写入查询参数
const showCreateTimePicker = ref(false);
const createTimeRange = ref<number[]>([]);
const formatDay = (ts: number) => dayjs(ts).format("YYYY-MM-DD");
const createTimeLabel = computed(() =>
  createTimeRange.value.length === 2 ? createTimeRange.value.map(formatDay).join(" ~ ") : "",
);

function handleSortChange({ value }: { value: string | number }) {
  queryParams.field = sortOptions.find((option) => option.value === Number(value))?.field ?? "";
  queryParams.direction = queryParams.field ? "desc" : "";
  reload();
}

const {
  items: users,
  total,
  loadMoreState,
  reload,
  retry,
} = usePagedList(UserAPI.getPage, queryParams);

const { actionSheetRef, createDeleteAction } = useWorkActions(reload);

function applyUserFilter() {
  if (createTimeRange.value.length === 2) {
    queryParams.createTime = createTimeRange.value.map(formatDay).join(",");
  } else {
    delete queryParams.createTime;
  }
  closeOutside();
  reload();
}

function resetUserFilter() {
  queryParams.keywords = "";
  createTimeRange.value = [];
  queryParams.field = "";
  queryParams.direction = "";
  sortValue.value = 0;
  applyUserFilter();
}

function avatarInitial({ nickname, username }: UserItem) {
  return Array.from(nickname?.trim() || username?.trim() || "?")[0].toUpperCase();
}

function formatAffiliation({ roleNames, deptName }: UserItem) {
  return [roleNames, deptName].filter(Boolean).join(" · ");
}

function openUserDialog(user?: UserItem) {
  if (user ? !canEdit.value : !hasPermission(PERM.user.create)) return;
  selectedUser.value = user;
  isEditorVisible.value = true;
}

function handleUserSaved() {
  isEditorVisible.value = false;
  reload();
}

const resetPasswordDialog = reactive({
  visible: false,
  isSubmitting: false,
  userId: undefined as number | undefined,
});
const resetPasswordForm = reactive({ password: "" });
const resetPasswordFormRef = ref<WdFormRef>();

const resetPasswordRules = toFormSchema({
  password: [
    { required: true, message: "请输入新密码" },
    { min: 6, message: "新密码不少于 6 位" },
  ],
});

function openUserActions(item: UserItem) {
  const commands: ActionSheetCommand[] = [];

  if (hasPermission(PERM.user.resetPassword)) {
    commands.push({
      label: "重置密码",
      execute: () => openResetPasswordDialog(item),
    });
  }

  if (canEdit.value) {
    commands.push({ label: "编辑", execute: () => openUserDialog(item) });
  }

  if (hasPermission(PERM.user.delete)) {
    commands.push(
      createDeleteAction(`确定要删除用户「${item.nickname}」吗？`, () =>
        UserAPI.deleteByIds(String(item.id)),
      ),
    );
  }

  actionSheetRef.value?.open(commands);
}

function openResetPasswordDialog(item: UserItem) {
  resetPasswordForm.password = "";
  resetPasswordDialog.userId = item.id;
  resetPasswordDialog.visible = true;
  nextTick(() => {
    resetPasswordFormRef.value?.reset();
  });
}

async function handleResetPassword() {
  if (
    resetPasswordDialog.isSubmitting ||
    !resetPasswordDialog.userId ||
    !hasPermission(PERM.user.resetPassword)
  ) {
    return;
  }
  resetPasswordDialog.isSubmitting = true;
  try {
    if (!(await resetPasswordFormRef.value?.validate())?.valid) return;
    await UserAPI.resetPassword(resetPasswordDialog.userId, resetPasswordForm.password);
    toast.success("密码重置成功");
    resetPasswordDialog.visible = false;
  } catch (error) {
    toast.error(getErrorMessage(error, "密码重置失败"));
  } finally {
    resetPasswordDialog.isSubmitting = false;
  }
}

onLoad(reload);
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>

<style lang="scss" scoped>
.user-avatar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
  font-size: 34rpx;
  font-weight: 600;
  color: var(--color-primary);
  background: var(--color-primary-soft);
  border-radius: 50%;
}

.user-contacts {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx 24rpx;
}
.user-contact {
  display: flex;
  gap: 8rpx;
  align-items: center;
  min-width: 0;
}

// 筛选栏
.user-filter {
  display: flex;
  align-items: center;
  height: 72rpx;
  margin-top: 16rpx;
  overflow: hidden;
  background: var(--color-bg-card);
  border-radius: 16rpx;
}
</style>
