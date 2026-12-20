<template>
  <view>
    <wd-search
      v-model="queryParams.title"
      placeholder="搜索通知标题"
      hide-cancel
      @search="reload"
    />

    <!-- 通知列表 -->
    <view class="mt-16rpx">
      <wd-card v-for="item in notices" :key="item.id" @click="openNoticeDetail(item)">
        <view class="flex-start">
          <view class="flex-1 min-w-0">
            <view class="flex-start mt-12rpx">
              <text class="text-32rpx font-bold">{{ item.title }}</text>
            </view>
            <text class="text-24rpx color-text-secondary">
              {{ item.publisherName || "系统管理员" }}
            </text>
          </view>
          <wd-tag :type="getPublishStatus(item.publishStatus).type">
            {{ getPublishStatus(item.publishStatus).label }}
          </wd-tag>
        </view>

        <view class="flex gap-24rpx mt-12rpx">
          <view class="flex items-start min-w-0">
            <wd-icon name="user" size="16" class="color-text-secondary" />
            <text class="ml-8rpx text-24rpx color-text-secondary">
              {{ item.targetType === 1 ? "全体" : "指定用户" }}
            </text>
          </view>
          <view class="flex items-start min-w-0">
            <wd-icon name="info-circle" size="16" class="color-text-secondary" />
            <text class="ml-8rpx text-24rpx color-text-secondary">
              {{ item.level ? (NOTICE_LEVELS[item.level] ?? item.level) : "-" }}
            </text>
          </view>
        </view>

        <view class="flex-between mt-16rpx">
          <text class="text-24rpx color-text-placeholder">{{ formatPublishTime(item) }}</text>
          <WorkCardAction @select="openNoticeActions(item)" />
        </view>
      </wd-card>

      <WorkListState :state="loadMoreState" :total="total" @retry="retry" />
    </view>

    <!-- 详情弹窗 -->
    <wd-popup
      v-model="isDetailVisible"
      position="bottom"
      custom-class="popup-bottom"
      @close="closeNoticeDetail"
    >
      <view class="p-32rpx">
        <view class="popup-title">通知详情</view>
        <wd-cell-group border>
          <wd-cell title="标题" :value="noticeDetail.title" />
          <wd-cell title="发布状态">
            <template #default>
              <wd-tag :type="getPublishStatus(noticeDetail.publishStatus).type" size="small">
                {{ getPublishStatus(noticeDetail.publishStatus).label }}
              </wd-tag>
            </template>
          </wd-cell>
          <wd-cell title="发布人" :value="noticeDetail.publisherName" />
          <wd-cell title="发布时间" :value="String(noticeDetail.publishTime || '-')" />
        </wd-cell-group>
        <view class="mt-32rpx p-32rpx bg-[var(--color-fill-1)] rounded-lg">
          <rich-text :nodes="noticeDetail.content" class="text-28rpx" />
        </view>
        <view class="popup-actions">
          <wd-button type="info" variant="plain" block @click="closeNoticeDetail">关闭</wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 新增/编辑弹窗 -->
    <WorkFormSheet
      :visible="editor.visible"
      :title="formData.id != null ? '编辑通知' : '新增通知'"
      :loading="editor.isLoading"
      :submitting="editor.isSubmitting"
      @close="editor.close"
      @submit="editor.submit"
    >
      <wd-form ref="formRef" :model="formData" :schema="rules">
        <wd-form-item prop="title" title="标题" required>
          <wd-input v-model="formData.title" placeholder="请输入通知标题" />
        </wd-form-item>
        <wd-form-item prop="level" title="优先级">
          <wd-radio-group v-model="formData.level" type="button">
            <wd-radio v-for="(label, value) in NOTICE_LEVELS" :key="value" :value="value">
              {{ label }}
            </wd-radio>
          </wd-radio-group>
        </wd-form-item>
        <wd-form-item prop="targetType" title="目标类型">
          <wd-radio-group v-model="formData.targetType" type="button">
            <wd-radio :value="1">全体</wd-radio>
            <wd-radio :value="2">指定用户</wd-radio>
          </wd-radio-group>
        </wd-form-item>
        <wd-form-item prop="content" title="内容">
          <wd-textarea
            v-model="formData.content"
            placeholder="请输入通知内容"
            :maxlength="500"
            show-word-limit
          />
        </wd-form-item>
      </wd-form>
    </WorkFormSheet>

    <ActionSheet ref="actionSheetRef" />
    <WorkCreateFab
      v-if="editor.canCreate && !editor.visible && !isDetailVisible && !actionSheetRef?.visible"
      @create="editor.open()"
    />
  </view>
</template>

<script lang="ts" setup>
import { reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useToast } from "@wot-ui/ui";
import NoticeAPI, {
  type NoticeQuery,
  type NoticeItem,
  type NoticeDetail,
  type NoticeForm,
} from "@/api/notice";
import { useFormDialog } from "@/composables/useFormDialog";
import { usePagedList } from "@/composables/usePagedList";
import { PERM } from "@/constants/permissions";
import { useWorkActions } from "@/subPages/work/composables/useWorkActions";
import { getErrorMessage } from "@/utils/error";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";
import { hasPermission } from "@/utils/permission";
import ActionSheet, { type ActionSheetCommand } from "@/subPages/work/components/ActionSheet.vue";
import WorkCardAction from "@/subPages/work/components/WorkCardAction.vue";
import WorkCreateFab from "@/subPages/work/components/WorkCreateFab.vue";
import WorkFormSheet from "@/subPages/work/components/WorkFormSheet.vue";
import WorkListState from "@/subPages/work/components/WorkListState.vue";

definePage({
  name: "notice",
  style: { navigationBarTitleText: "通知公告", enablePullDownRefresh: true },
});

const toast = useToast();
const formRef = ref<WdFormRef>();

const queryParams = reactive<NoticeQuery>({ pageNum: 1, pageSize: 10 });

const {
  items: notices,
  total,
  loadMoreState,
  reload,
  retry,
} = usePagedList(NoticeAPI.getPage, queryParams);

// 详情未加载时字段为空，展示层按可选字段读取
const noticeDetail = ref<Partial<NoticeDetail>>({});
const isDetailVisible = ref(false);

const { actionSheetRef, createDeleteAction, createConfirmedAction } = useWorkActions(reload);

const initialFormData: NoticeForm = {
  id: undefined,
  title: undefined,
  content: undefined,
  type: undefined,
  level: "M",
  targetType: 1,
  targetUserIds: undefined,
};
const formData = reactive<NoticeForm>({ ...initialFormData });
const editor = useFormDialog({
  formRef,
  formData,
  initialFormData,
  permissions: PERM.notice,
  loadDetail: NoticeAPI.getFormData,
  create: NoticeAPI.create,
  update: NoticeAPI.update,
  onSubmitted: reload,
});

const rules = toFormSchema({
  title: [{ required: true, message: "请输入通知标题" }],
});

const PUBLISH_STATUS = {
  0: { label: "未发布", type: "primary" },
  1: { label: "已发布", type: "success" },
  [-1]: { label: "已撤回", type: "warning" },
} as const;
const NOTICE_LEVELS: Record<string, string> = { L: "低", M: "中", H: "高" };

function getPublishStatus(status?: number) {
  if (status === 0 || status === 1 || status === -1) return PUBLISH_STATUS[status];
  return { label: status === undefined ? "-" : "未知", type: "default" as const };
}

const formatPublishTime = (item: NoticeItem): string => {
  if (item.publishStatus === 1 && item.publishTime) {
    return String(item.publishTime);
  }
  if (item.publishStatus === -1 && item.revokeTime) {
    return String(item.revokeTime);
  }
  return "-";
};

// 快速点开两条通知时，只展示最后一次选择的详情
let previewSeq = 0;
async function openNoticeDetail(item: NoticeItem) {
  const seq = ++previewSeq;
  try {
    const detail = await NoticeAPI.getPreview(item.id);
    if (seq !== previewSeq) return;
    noticeDetail.value = detail;
    isDetailVisible.value = true;
  } catch (error) {
    if (seq === previewSeq) toast.error(getErrorMessage(error, "加载通知失败"));
  }
}

function closeNoticeDetail() {
  previewSeq++;
  isDetailVisible.value = false;
}

function openNoticeActions(item: NoticeItem) {
  const commands: ActionSheetCommand[] = [{ label: "查看", execute: () => openNoticeDetail(item) }];

  if (item.publishStatus !== 1) {
    if (editor.canEdit) {
      commands.push({
        label: "编辑",
        execute: () => editor.open(Number(item.id)),
      });
    }
    if (hasPermission(PERM.notice.delete)) {
      commands.push(
        createDeleteAction(`确定要删除通知「${item.title}」吗？`, () =>
          NoticeAPI.deleteByIds(item.id),
        ),
      );
    }
    if (hasPermission(PERM.notice.publish)) {
      commands.push(
        createConfirmedAction({
          label: "发布",
          message: `确定要发布通知「${item.title}」吗？`,
          request: () => NoticeAPI.publish(Number(item.id)),
        }),
      );
    }
  } else if (hasPermission(PERM.notice.revoke)) {
    commands.push(
      createConfirmedAction({
        label: "撤回",
        message: `确定要撤回通知「${item.title}」吗？`,
        color: "var(--color-warning)",
        request: () => NoticeAPI.revoke(Number(item.id)),
      }),
    );
  }

  actionSheetRef.value?.open(commands);
}

onLoad(reload);
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>
