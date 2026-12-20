<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索角色名称/编码"
      hide-cancel
      @search="reload"
      @clear="reload"
    />

    <view class="flex flex-col gap-20rpx mt-16rpx pb-144rpx">
      <WorkRecord
        v-for="item in roles"
        :key="item.id"
        :name="item.name || '未命名角色'"
        :subtitle="item.code"
        :status="item.status"
        :created-at="item.createTime"
        :show-actions="editor.canEdit || hasPermission([PERM.role.delete, PERM.role.assign])"
        @open="editor.canEdit && editor.open(item.id)"
        @actions="openRoleActions(item)"
      >
        <template #avatar>
          <view class="role-icon">
            <image class="w-44rpx h-44rpx" src="/static/icons/role.svg" />
          </view>
        </template>
        <view class="flex-between gap-16rpx">
          <text>数据范围 · {{ item.dataScopeLabel || "未设置" }}</text>
          <text class="color-text-secondary shrink-0">排序 {{ item.sort ?? "—" }}</text>
        </view>
      </WorkRecord>

      <WorkListState :state="loadMoreState" :total="total" @retry="retry" />
    </view>

    <WorkFormSheet
      :visible="editor.visible"
      :title="formData.id != null ? '编辑角色' : '新增角色'"
      :loading="editor.isLoading"
      :submitting="editor.isSubmitting"
      @close="editor.close"
      @submit="editor.submit"
    >
      <wd-form ref="formRef" :model="formData" :schema="rules">
        <wd-form-item prop="name" title="角色名称" required>
          <wd-input v-model="formData.name" placeholder="请输入角色名称" />
        </wd-form-item>
        <wd-form-item prop="code" title="角色编码" required>
          <wd-input v-model="formData.code" placeholder="请输入角色编码" />
        </wd-form-item>

        <wd-form-item
          title="数据权限"
          prop="dataScope"
          required
          is-link
          :value="dataScopeLabel"
          placeholder="请选择数据权限"
          @click="showDataScopePicker = true"
        />
        <wd-select-picker
          v-model="formData.dataScope"
          v-model:visible="showDataScopePicker"
          :columns="dataScopeOptions"
        />
        <wd-form-item prop="status" title="状态">
          <wd-switch v-model="formData.status" :active-value="1" :inactive-value="0" />
        </wd-form-item>
        <wd-form-item prop="sort" title="排序">
          <wd-input-number v-model="formData.sort" :min="0" />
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
import { computed, reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import RoleAPI, { type RoleQuery, type RoleItem, type RoleForm } from "@/api/role";
import { useFormDialog } from "@/composables/useFormDialog";
import { usePagedList } from "@/composables/usePagedList";
import { PERM } from "@/constants/permissions";
import { useWorkActions } from "@/subPages/work/composables/useWorkActions";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";
import { hasPermission } from "@/utils/permission";
import ActionSheet, { type ActionSheetCommand } from "@/subPages/work/components/ActionSheet.vue";
import WorkRecord from "@/subPages/work/components/WorkRecord.vue";
import WorkCreateFab from "@/subPages/work/components/WorkCreateFab.vue";
import WorkFormSheet from "@/subPages/work/components/WorkFormSheet.vue";
import WorkListState from "@/subPages/work/components/WorkListState.vue";

definePage({
  name: "role",
  style: { navigationBarTitleText: "角色管理", enablePullDownRefresh: true },
});

const formRef = ref<WdFormRef>();

const queryParams = reactive<RoleQuery>({ pageNum: 1, pageSize: 10, keywords: "" });

const {
  items: roles,
  total,
  loadMoreState,
  reload,
  retry,
} = usePagedList(RoleAPI.getPage, queryParams);

const { actionSheetRef, createDeleteAction } = useWorkActions(reload);

const initialFormData: RoleForm = {
  id: undefined,
  name: undefined,
  code: undefined,
  dataScope: 1,
  status: 1,
  sort: 1,
};

const formData = reactive<RoleForm>({ ...initialFormData });
const editor = useFormDialog({
  formRef,
  formData,
  initialFormData,
  permissions: PERM.role,
  loadDetail: RoleAPI.getFormData,
  create: RoleAPI.create,
  update: RoleAPI.update,
  onSubmitted: reload,
});

const showDataScopePicker = ref(false);
const dataScopeOptions: OptionType[] = [
  { label: "全部数据", value: 1 },
  { label: "部门及子部门数据", value: 2 },
  { label: "本部门数据", value: 3 },
  { label: "本人数据", value: 4 },
  { label: "自定义部门数据", value: 5 },
];
const dataScopeLabel = computed(
  () => dataScopeOptions.find((option) => option.value === formData.dataScope)?.label ?? "",
);

const rules = toFormSchema({
  name: [{ required: true, message: "请输入角色名称" }],
  code: [{ required: true, message: "请输入角色编码" }],
  dataScope: [{ required: true, message: "请选择数据权限" }],
});

function openRoleActions(item: RoleItem) {
  const commands: ActionSheetCommand[] = [];

  if (editor.canEdit) {
    commands.push({ label: "编辑", execute: () => editor.open(item.id) });
  }

  if (hasPermission(PERM.role.assign)) {
    commands.push({
      label: "分配权限",
      execute: () => openRolePermissions(item.id),
    });
  }

  if (hasPermission(PERM.role.delete)) {
    commands.push(
      createDeleteAction(`确定要删除角色「${item.name}」吗？`, () =>
        RoleAPI.deleteByIds(String(item.id)),
      ),
    );
  }

  actionSheetRef.value?.open(commands);
}

function openRolePermissions(id: number) {
  uni.navigateTo({
    url: "/subPages/work/role/assign-perm/index?id=" + id,
  });
}

onLoad(reload);
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>

<style lang="scss" scoped>
.role-icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
  background: var(--color-primary-soft);
  border-radius: var(--radius-tile);
}
</style>
