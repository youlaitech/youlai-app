<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索配置名称/键名"
      hide-cancel
      @search="reload"
    />

    <view class="mt-16rpx">
      <wd-card
        v-for="item in configs"
        :key="item.id"
        @click="editor.canEdit && editor.open(item.id)"
      >
        <view class="flex-between">
          <text class="text-32rpx font-semibold">{{ item.configName }}</text>
          <WorkCardAction
            v-if="editor.canEdit || hasPermission(PERM.config.delete)"
            @select="openConfigActions(item)"
          />
        </view>

        <view class="mt-12rpx">
          <wd-cell-group border>
            <wd-cell title="配置项" :value="item.configKey" ellipsis />
            <wd-cell title="配置值" :value="item.configValue" ellipsis />
            <wd-cell title="描述" :value="item.remark || '暂无描述'" ellipsis />
          </wd-cell-group>
        </view>
      </wd-card>

      <WorkListState :state="loadMoreState" :total="total" @retry="retry" />
    </view>

    <WorkFormSheet
      :visible="editor.visible"
      :title="formData.id != null ? '编辑配置' : '新增配置'"
      :loading="editor.isLoading"
      :submitting="editor.isSubmitting"
      @close="editor.close"
      @submit="editor.submit"
    >
      <wd-form ref="formRef" :model="formData" :schema="rules">
        <wd-form-item prop="configName" title="配置名称" required>
          <wd-input v-model="formData.configName" placeholder="请输入配置名称" />
        </wd-form-item>
        <wd-form-item prop="configKey" title="配置键名" required>
          <wd-input v-model="formData.configKey" placeholder="请输入配置键名" />
        </wd-form-item>
        <wd-form-item prop="configValue" title="配置键值" required>
          <wd-input v-model="formData.configValue" placeholder="请输入配置键值" />
        </wd-form-item>
        <wd-form-item prop="remark" title="描述">
          <wd-textarea
            v-model="formData.remark"
            placeholder="请输入配置描述"
            :maxlength="100"
            show-word-limit
          />
        </wd-form-item>
      </wd-form>
    </WorkFormSheet>

    <WorkCreateFab
      v-if="editor.canCreate && !editor.visible && !actionSheetRef?.visible"
      @create="editor.open()"
    />

    <ActionSheet ref="actionSheetRef" />
  </view>
</template>

<script lang="ts" setup>
import { reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import ConfigAPI, { type ConfigQuery, type ConfigItem, type ConfigForm } from "@/api/config";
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
  name: "config",
  style: { navigationBarTitleText: "系统配置", enablePullDownRefresh: true },
});

const formRef = ref<WdFormRef>();

const queryParams = reactive<ConfigQuery>({ pageNum: 1, pageSize: 10, keywords: "" });

const {
  items: configs,
  total,
  loadMoreState,
  reload,
  retry,
} = usePagedList(ConfigAPI.getPage, queryParams);

const { actionSheetRef, createDeleteAction } = useWorkActions(reload);

const initialFormData: ConfigForm = {
  id: undefined,
  configName: undefined,
  configKey: undefined,
  configValue: undefined,
  remark: undefined,
};

const formData = reactive<ConfigForm>({ ...initialFormData });
const editor = useFormDialog({
  formRef,
  formData,
  initialFormData,
  permissions: PERM.config,
  loadDetail: ConfigAPI.getFormData,
  create: ConfigAPI.create,
  update: ConfigAPI.update,
  onSubmitted: reload,
});

const rules = toFormSchema({
  configName: [{ required: true, message: "请输入配置名称" }],
  configKey: [{ required: true, message: "请输入配置键名" }],
  configValue: [{ required: true, message: "请输入配置键值" }],
});

function openConfigActions(item: ConfigItem) {
  const commands: ActionSheetCommand[] = [];

  if (editor.canEdit) {
    commands.push({ label: "编辑", execute: () => editor.open(item.id) });
  }

  if (hasPermission(PERM.config.delete)) {
    commands.push(
      createDeleteAction(`确定要删除配置「${item.configName}」吗？`, () =>
        ConfigAPI.deleteByIds(String(item.id)),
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
