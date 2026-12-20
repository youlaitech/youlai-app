<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索字典标签/字典值"
      hide-cancel
      @search="reload"
    />

    <view class="mt-16rpx">
      <wd-card
        v-for="item in dictItems"
        :key="item.id"
        @click="editor.canEdit && editor.open(item.id)"
      >
        <view class="flex-start">
          <view class="flex-1">
            <view class="flex-start">
              <wd-tag v-if="tagComponentType(item.tagType)" :type="tagComponentType(item.tagType)">
                {{ item.label }}
              </wd-tag>
              <text v-else class="text-32rpx font-semibold">{{ item.label }}</text>
            </view>
            <text class="text-24rpx color-text-secondary">
              字典值：{{ item.value }} · 排序：{{ item.sort }}
            </text>
          </view>
          <wd-tag :type="item.status === 1 ? 'success' : 'danger'">
            {{ item.status === 1 ? "启用" : "禁用" }}
          </wd-tag>
        </view>

        <view class="flex-between mt-16rpx">
          <text class="text-24rpx color-text-placeholder">{{ item.remark || "暂无备注" }}</text>
          <WorkCardAction
            v-if="editor.canEdit || hasPermission(PERM.dictItem.delete)"
            @select="openItemActions(item)"
          />
        </view>
      </wd-card>

      <WorkListState :state="loadMoreState" :total="total" @retry="retry" />
    </view>

    <WorkFormSheet
      :visible="editor.visible"
      :title="formData.id != null ? '编辑字典数据' : '新增字典数据'"
      :loading="editor.isLoading"
      :submitting="editor.isSubmitting"
      @close="editor.close"
      @submit="editor.submit"
    >
      <wd-form ref="formRef" :model="formData" :schema="rules">
        <wd-form-item prop="label" title="字典项标签" required>
          <wd-input v-model="formData.label" placeholder="请输入字典项标签" />
        </wd-form-item>
        <wd-form-item prop="value" title="字典项值" required>
          <wd-input v-model="formData.value" placeholder="请输入字典项值" />
        </wd-form-item>
        <wd-form-item prop="tagType" title="标签类型">
          <wd-radio-group v-model="formData.tagType" type="button">
            <wd-radio value="">无</wd-radio>
            <wd-radio v-for="option in TAG_TYPE_OPTIONS" :key="option.value" :value="option.value">
              {{ option.label }}
            </wd-radio>
          </wd-radio-group>
        </wd-form-item>
        <wd-form-item prop="status" title="状态">
          <wd-switch v-model="formData.status" :active-value="1" :inactive-value="0" />
        </wd-form-item>
        <wd-form-item prop="sort" title="排序">
          <wd-input-number v-model="formData.sort!" :min="0" />
        </wd-form-item>
        <wd-form-item prop="remark" title="备注">
          <wd-textarea
            v-model="formData.remark"
            placeholder="请输入备注"
            :maxlength="100"
            show-word-limit
          />
        </wd-form-item>
      </wd-form>
    </WorkFormSheet>

    <ActionSheet ref="actionSheetRef" />
    <WorkCreateFab
      v-if="editor.canCreate && !editor.visible && !actionSheetRef?.visible"
      @create="editor.open()"
    />
  </view>
</template>

<script lang="ts" setup>
import { reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useToast } from "@wot-ui/ui";
import type { TagType } from "@wot-ui/ui/components/wd-tag/types";
import DictAPI, { type DictItemForm, type DictItemQuery, type DictItem } from "@/api/dict";
import { useFormDialog } from "@/composables/useFormDialog";
import { usePagedList } from "@/composables/usePagedList";
import { PERM } from "@/constants/permissions";
import { useWorkActions } from "@/subPages/work/composables/useWorkActions";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";
import { hasPermission } from "@/utils/permission";
import ActionSheet, { type ActionSheetCommand } from "@/subPages/work/components/ActionSheet.vue";
import WorkCardAction from "@/subPages/work/components/WorkCardAction.vue";
import WorkCreateFab from "@/subPages/work/components/WorkCreateFab.vue";
import WorkFormSheet from "@/subPages/work/components/WorkFormSheet.vue";
import WorkListState from "@/subPages/work/components/WorkListState.vue";

definePage({
  name: "dict-item",
  style: { navigationBarTitleText: "字典数据", enablePullDownRefresh: true },
});

const toast = useToast();

const dictCode = ref<string>("");
const pageTitle = ref<string>("字典数据");

const formRef = ref<WdFormRef>();

const queryParams = reactive<DictItemQuery>({ pageNum: 1, pageSize: 10, keywords: "" });

/**
 * dictCode 尚未就绪（onLoad 取参前）时返回空页
 */
const {
  items: dictItems,
  total,
  loadMoreState,
  reload,
  retry,
} = usePagedList(
  (query: DictItemQuery) =>
    dictCode.value
      ? DictAPI.getItemPage(dictCode.value, query)
      : Promise.resolve({ list: [], total: 0 }),
  queryParams,
);

const { actionSheetRef, createDeleteAction } = useWorkActions(reload);

const initialFormData: DictItemForm = {
  id: undefined,
  dictCode: undefined,
  label: undefined,
  value: undefined,
  sort: 1,
  status: 1,
  remark: undefined,
  tagType: "",
};

// 标签类型选项：值用后端存储的语义名，label 仅用于展示
const TAG_TYPE_OPTIONS = [
  { value: "primary", label: "主要" },
  { value: "success", label: "成功" },
  { value: "info", label: "信息" },
  { value: "warning", label: "警告" },
  { value: "danger", label: "危险" },
];

// 语义名与 wd-tag 类型的对应关系：info 没有同名类型，走默认样式
const TAG_COMPONENT_TYPES: Record<string, TagType> = {
  primary: "primary",
  success: "success",
  warning: "warning",
  danger: "danger",
  info: "default",
};

/**
 * 字典项标签在 wd-tag 上的呈现类型，未配置标签类型时返回 undefined 走纯文本
 */
function tagComponentType(tagType?: string): TagType | undefined {
  return TAG_COMPONENT_TYPES[tagType ?? ""];
}

const formData = reactive<DictItemForm>({ ...initialFormData });

const editor = useFormDialog({
  permissions: PERM.dictItem,
  formRef,
  formData,
  initialFormData,
  loadDetail: (id) => DictAPI.getItemFormData(dictCode.value, id),
  create: (data) => DictAPI.createItem(dictCode.value, data),
  update: (id, data) => DictAPI.updateItem(dictCode.value, id, data),
  onOpen: () => {
    formData.dictCode = dictCode.value;
  },
  beforeSubmit: () => {
    if (dictCode.value) return true;
    toast.error("缺少字典编码");
    return false;
  },
  onSubmitted: reload,
});

const rules = toFormSchema({
  label: [{ required: true, message: "请输入字典项标签" }],
  value: [{ required: true, message: "请输入字典项值" }],
});

function openItemActions(item: DictItem) {
  const commands: ActionSheetCommand[] = [];

  if (editor.canEdit) {
    commands.push({ label: "编辑", execute: () => editor.open(item.id) });
  }

  if (item.id && hasPermission(PERM.dictItem.delete)) {
    commands.push(
      createDeleteAction(`确定要删除字典数据「${item.label}」吗？`, () =>
        DictAPI.deleteItems(dictCode.value, item.id),
      ),
    );
  }

  actionSheetRef.value?.open(commands);
}

onLoad((query) => {
  dictCode.value = String(query?.dictCode || "");
  pageTitle.value = String(query?.title ? decodeURIComponent(query.title) : "字典数据");
  if (pageTitle.value) {
    uni.setNavigationBarTitle({ title: pageTitle.value });
  }
  reload();
});
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>
