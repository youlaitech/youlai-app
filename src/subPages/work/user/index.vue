<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索用户名/手机号"
      hide-cancel
      @search="reload"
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

    <!-- 用户列表：与筛选栏之间留出一段间距 -->
    <view class="mt-16rpx">
      <wd-card v-for="item in users" :key="item.id" @click="canEdit && openUserDialog(item)">
        <!-- 主信息行：头像 + 昵称/角色部门 + 状态 -->
        <view class="user-card__header">
          <image class="user-card__avatar" :src="item.avatar" mode="aspectFill" lazy-load />
          <view class="user-card__main">
            <view class="user-card__name-row">
              <text class="user-card__name">{{ item.nickname }}</text>
              <wd-icon
                v-if="item.gender === 1"
                name="man"
                color="var(--color-primary)"
                class="ml-8rpx"
              />
              <wd-icon
                v-else-if="item.gender === 2"
                name="woman"
                color="var(--color-danger)"
                class="ml-8rpx"
              />
            </view>
            <text class="user-card__role">{{ item.roleNames }} · {{ item.deptName }}</text>
          </view>
          <wd-tag :type="item.status === 1 ? 'success' : 'danger'">
            {{ item.status === 1 ? "正常" : "禁用" }}
          </wd-tag>
        </view>

        <!-- 联系方式 -->
        <view class="user-card__contacts">
          <view v-if="item.mobile" class="user-card__contact">
            <wd-icon name="mobile" size="16" class="color-text-secondary" />
            <text class="user-card__contact-text">{{ item.mobile }}</text>
          </view>
          <view v-if="item.email" class="user-card__contact">
            <wd-icon name="email" size="16" class="color-text-secondary" />
            <text class="user-card__contact-text">{{ item.email }}</text>
          </view>
        </view>

        <!-- 创建时间 + 更多操作 -->
        <view class="user-card__footer">
          <text class="text-24rpx color-text-placeholder">{{ item.createTime }}</text>
          <WorkCardAction v-if="canShowActions" @select="openUserActions(item)" />
        </view>
      </wd-card>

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
import WorkCardAction from "@/subPages/work/components/WorkCardAction.vue";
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
.user-card__header {
  display: flex;
  align-items: center;
}

.user-card__avatar {
  flex-shrink: 0;
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
}

.user-card__main {
  flex: 1;
  min-width: 0;
  margin-left: 16rpx;
}

.user-card__name-row {
  display: flex;
  align-items: center;
  min-width: 0;
}

.user-card__name {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 32rpx;
  font-weight: 700;
  white-space: nowrap;
}

.user-card__role {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 24rpx;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

// 手机号与邮箱：一行放不下自动换行，单个超长时省略号截断
.user-card__contacts {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx 24rpx;
  margin-top: 16rpx;
}

.user-card__contact {
  display: flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
}

.user-card__contact-text {
  margin-left: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 24rpx;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.user-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 8rpx;
  margin-top: 16rpx;
  border-top: 1rpx solid var(--color-border-light);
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
