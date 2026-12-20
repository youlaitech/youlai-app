<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索部门名称"
      hide-cancel
      @search="loadDeptList"
      @clear="loadDeptList"
    />

    <!-- 部门树形列表 -->
    <view class="mt-16rpx pb-144rpx">
      <TreeView
        :data="treeData"
        :default-expand-all="true"
        :show-action="true"
        @action="openNodeActions"
      >
        <template #content="{ node }">
          <WorkTreeItem
            :label="node.label"
            :meta="'ID ' + node.id"
            :icon="node.children?.length ? 'folder' : undefined"
          >
            <wd-tag v-if="node.status === 0" type="danger" size="small">禁用</wd-tag>
          </WorkTreeItem>
        </template>
      </TreeView>

      <wd-empty v-if="deptList.length === 0" icon="search-line" tip="暂无数据" />
    </view>

    <WorkFormSheet
      :visible="editor.visible"
      :title="formData.id != null ? '编辑部门' : '新增部门'"
      :loading="editor.isLoading"
      :submitting="editor.isSubmitting"
      @close="editor.close"
      @submit="editor.submit"
    >
      <wd-form ref="formRef" :model="formData" :schema="rules">
        <wd-form-item
          title="上级部门"
          prop="parentId"
          required
          is-link
          :value="parentLabel"
          placeholder="请选择上级部门"
          @click="showParentPicker = true"
        />
        <wd-cascader
          v-model:visible="showParentPicker"
          :model-value="formData.parentId === 0 ? '0' : formData.parentId"
          :options="parentOptions"
          text-key="label"
          @confirm="handleParentConfirm"
        />
        <wd-form-item prop="name" title="部门名称" required>
          <wd-input v-model="formData.name" placeholder="请输入部门名称" />
        </wd-form-item>
        <wd-form-item prop="code" title="部门编号" required>
          <wd-input v-model="formData.code" placeholder="请输入部门编号" />
        </wd-form-item>
        <wd-form-item prop="sort" title="排序">
          <wd-input-number v-model="formData.sort!" :min="0" />
        </wd-form-item>
        <wd-form-item prop="status" title="状态">
          <wd-switch v-model="formData.status" :active-value="1" :inactive-value="0" />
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
import { useToast } from "@wot-ui/ui";
import type { TreeOption } from "../components/tree-selection";
import DeptAPI, { type DeptQuery, type DeptItem, type DeptForm } from "@/api/dept";
import { useFormDialog } from "@/composables/useFormDialog";
import { PERM } from "@/constants/permissions";
import { useWorkActions } from "@/subPages/work/composables/useWorkActions";
import { getErrorMessage } from "@/utils/error";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";
import { hasPermission } from "@/utils/permission";
import { getOptionPath, toTree } from "@/utils/tree";
import ActionSheet, { type ActionSheetCommand } from "@/subPages/work/components/ActionSheet.vue";
import WorkTreeItem from "@/subPages/work/components/WorkTreeItem.vue";
import TreeView from "@/subPages/work/components/TreeView.vue";
import WorkCreateFab from "@/subPages/work/components/WorkCreateFab.vue";
import WorkFormSheet from "@/subPages/work/components/WorkFormSheet.vue";

definePage({
  name: "dept",
  style: { navigationBarTitleText: "部门管理" },
});

const toast = useToast();
const formRef = ref<WdFormRef>();

const queryParams = reactive<DeptQuery>({ keywords: "" });
const deptList = ref<DeptItem[]>([]);

const { actionSheetRef, createDeleteAction } = useWorkActions(loadDeptList);

const initialFormData: DeptForm = {
  id: undefined,
  parentId: 0,
  name: undefined,
  code: undefined,
  sort: 1,
  status: 1,
};

const formData = reactive<DeptForm>({ ...initialFormData });

// 树组件节点：部门实体字段 + 树节点要求的 value/label
interface DeptTreeOption extends TreeOption {
  id: number;
  status?: number;
  children?: DeptTreeOption[];
}

// 转换为树组件数据格式
const treeData = computed<DeptTreeOption[]>(() =>
  toTree(
    deptList.value,
    (dept) => dept.children,
    (dept, children) => ({
      value: String(dept.id),
      label: dept.name ?? "",
      id: dept.id,
      status: dept.status,
      children,
    }),
  ),
);

// 上级部门选择器
const showParentPicker = ref(false);
const parentOptions = ref<OptionType[]>([]);
const parentLabel = computed(() => getOptionPath(parentOptions.value, formData.parentId));

function handleParentConfirm({ value }: { value: string | number }) {
  formData.parentId = Number(value) || 0;
}

const rules = toFormSchema({
  name: [{ required: true, message: "请输入部门名称" }],
  code: [{ required: true, message: "请输入部门编号" }],
  parentId: [{ required: true, message: "请选择上级部门" }],
});

let requestId = 0;
async function loadDeptList() {
  const id = ++requestId;
  try {
    const list = await DeptAPI.getList({ ...queryParams });
    if (id === requestId) deptList.value = list;
  } catch (error) {
    if (id !== requestId) return;
    toast.error(getErrorMessage(error, "加载失败"));
  }
}

function openNodeActions(node: DeptTreeOption) {
  const commands: ActionSheetCommand[] = [];

  if (editor.canCreate) {
    commands.push({
      label: "新增子部门",
      execute: () => openChildDeptDialog(node.id),
    });
  }

  if (editor.canEdit) {
    commands.push({ label: "编辑", execute: () => editor.open(node.id) });
  }

  if (hasPermission(PERM.dept.delete)) {
    commands.push(
      createDeleteAction(`确定要删除部门「${node.label}」吗？`, () =>
        DeptAPI.deleteByIds(String(node.id)),
      ),
    );
  }

  actionSheetRef.value?.open(commands);
}

const editor = useFormDialog({
  formRef,
  formData,
  initialFormData,
  permissions: PERM.dept,
  loadDetail: DeptAPI.getFormData,
  loadOptions: DeptAPI.getOptions,
  onOpen: () => {
    showParentPicker.value = false;
  },
  onOptionsLoaded: (options) => {
    parentOptions.value = [{ value: "0", label: "顶级部门" }, ...options];
  },
  create: DeptAPI.create,
  update: DeptAPI.update,
  onSubmitted: loadDeptList,
});

function openChildDeptDialog(parentId: number) {
  editor.open();
  formData.parentId = parentId;
}

onLoad(loadDeptList);
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>
