<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索字典名称/编码"
      hide-cancel
      @search="reload"
    />

    <view class="mt-16rpx">
      <wd-card v-for="item in dicts" :key="item.id" @click="navigateToDictItem(item)">
        <view class="flex-start">
          <view class="flex-1">
            <view class="flex-start">
              <text class="text-32rpx font-semibold">{{ item.name }}</text>
            </view>
            <text class="text-24rpx color-text-secondary">字典编码：{{ item.dictCode }}</text>
          </view>
          <wd-tag :type="item.status === 1 ? 'success' : 'danger'">
            {{ item.status === 1 ? "启用" : "禁用" }}
          </wd-tag>
        </view>

        <view class="flex-between mt-16rpx">
          <text class="text-24rpx color-text-placeholder">{{ item.remark || "暂无备注" }}</text>
          <WorkCardAction @select="openDictActions(item)" />
        </view>
      </wd-card>

      <WorkListState :state="loadMoreState" :total="total" @retry="retry" />
    </view>

    <WorkFormSheet
      :visible="editor.visible"
      :title="formData.id != null ? '编辑字典' : '新增字典'"
      :loading="editor.isLoading"
      :submitting="editor.isSubmitting"
      @close="editor.close"
      @submit="editor.submit"
    >
      <wd-form ref="formRef" :model="formData" :schema="rules">
        <wd-form-item prop="name" title="字典名称" required>
          <wd-input v-model="formData.name" placeholder="请输入字典名称" />
        </wd-form-item>
        <wd-form-item prop="dictCode" title="字典编码" required>
          <wd-input v-model="formData.dictCode" placeholder="请输入字典编码" />
        </wd-form-item>
        <wd-form-item prop="status" title="状态">
          <wd-switch v-model="formData.status" :active-value="1" :inactive-value="0" />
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
import DictAPI, { type DictTypeForm, type DictTypeQuery, type DictTypeItem } from "@/api/dict";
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
  name: "dict",
  style: { navigationBarTitleText: "字典管理", enablePullDownRefresh: true },
});

const formRef = ref<WdFormRef>();

const queryParams = reactive<DictTypeQuery>({ pageNum: 1, pageSize: 10, keywords: "" });

const {
  items: dicts,
  total,
  loadMoreState,
  reload,
  retry,
} = usePagedList(DictAPI.getPage, queryParams);

const { actionSheetRef, createDeleteAction } = useWorkActions(reload);

const initialFormData: DictTypeForm = {
  id: undefined,
  name: undefined,
  dictCode: undefined,
  status: 1,
  remark: undefined,
};

const formData = reactive<DictTypeForm>({ ...initialFormData });

const editor = useFormDialog({
  permissions: PERM.dict,
  formRef,
  formData,
  initialFormData,
  loadDetail: (id) => DictAPI.getFormData(id),
  create: (data) => DictAPI.create(data),
  update: (id, data) => DictAPI.update(id, data),
  onSubmitted: reload,
});

const rules = toFormSchema({
  name: [{ required: true, message: "请输入字典名称" }],
  dictCode: [{ required: true, message: "请输入字典编码" }],
});

/**
 * 跳转字典数据页
 */
function navigateToDictItem(item: DictTypeItem) {
  if (!item.dictCode) return;
  uni.navigateTo({
    url: `/subPages/work/dict/item/index?dictCode=${item.dictCode}&title=${encodeURIComponent(
      `【${item.name}】字典数据`,
    )}`,
  });
}

function openDictActions(item: DictTypeItem) {
  const commands: ActionSheetCommand[] = [
    { label: "字典数据", execute: () => navigateToDictItem(item) },
  ];

  if (editor.canEdit) {
    commands.push({ label: "编辑", execute: () => editor.open(item.id) });
  }

  if (item.id && hasPermission(PERM.dict.delete)) {
    commands.push(
      createDeleteAction(`删除字典「${item.name}」会同时删除其字典数据，确定继续吗？`, () =>
        DictAPI.deleteByIds(item.id),
      ),
    );
  }

  actionSheetRef.value?.open(commands);
}

onLoad(reload);
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>
