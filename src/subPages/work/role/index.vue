<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索角色名称/编码"
      hide-cancel
      @search="reload"
    />

    <!-- 角色列表 -->
    <view class="mt-16rpx">
      <wd-card v-for="item in roles" :key="item.id" @click="editor.canEdit && editor.open(item.id)">
        <view class="flex-start">
          <view class="flex-1 min-w-0">
            <view class="flex-start mt-12rpx">
              <text class="text-32rpx font-bold">{{ item.name }}</text>
            </view>
            <text class="text-24rpx color-text-secondary">{{ item.code }}</text>
          </view>
          <wd-tag :type="item.status === 1 ? 'success' : 'danger'">
            {{ item.status === 1 ? "正常" : "禁用" }}
          </wd-tag>
        </view>

        <view class="flex gap-24rpx mt-12rpx">
          <view class="flex items-start min-w-0">
            <wd-icon name="eye" size="16" class="color-text-secondary" />
            <text class="ml-8rpx text-24rpx color-text-secondary">{{ item.dataScopeLabel }}</text>
          </view>
          <view class="flex items-start min-w-0">
            <wd-icon name="sort" size="16" class="color-text-secondary" />
            <text class="ml-8rpx text-24rpx color-text-secondary">排序: {{ item.sort }}</text>
          </view>
        </view>

        <view class="flex-between mt-16rpx">
          <text class="text-24rpx color-text-placeholder">{{ item.createTime }}</text>
          <WorkCardAction
            v-if="editor.canEdit || hasPermission([PERM.role.delete, PERM.role.assign])"
            @select="openRoleActions(item)"
          />
        </view>
      </wd-card>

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
import WorkCardAction from "@/subPages/work/components/WorkCardAction.vue";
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
