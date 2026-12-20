<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索菜单名称"
      hide-cancel
      @search="loadMenuList"
    />

    <!-- 菜单树形列表 -->
    <view class="mt-16rpx">
      <TreeView
        :data="treeData"
        :default-expand-all="true"
        :show-action="true"
        @action="openNodeActions"
      >
        <template #content="{ node }">
          <view class="flex-1 flex-start gap-16rpx">
            <text class="w-120rpx text-24rpx color-text-secondary">{{ node.id }}</text>
            <wd-icon v-if="node.icon" :name="node.icon" size="16" class="color-primary" />
            <text class="flex-1 truncate">{{ node.label }}</text>
            <wd-tag class="flex-shrink-0" :type="MENU_TYPES[node.type ?? 'M'].tag" size="small">
              {{ MENU_TYPES[node.type ?? "M"].label }}
            </wd-tag>
            <wd-tag
              class="flex-shrink-0"
              :type="node.visible === 1 ? 'success' : 'primary'"
              size="small"
            >
              {{ node.visible === 1 ? "显示" : "隐藏" }}
            </wd-tag>
          </view>
        </template>
      </TreeView>

      <wd-empty v-if="menuList.length === 0" icon="search-line" tip="暂无数据" />
    </view>

    <WorkFormSheet
      :visible="editor.visible"
      :title="formData.id != null ? '编辑菜单' : '新增菜单'"
      :loading="editor.isLoading"
      :submitting="editor.isSubmitting"
      @close="editor.close"
      @submit="editor.submit"
    >
      <wd-form ref="formRef" :model="formData" :schema="rules">
        <wd-form-item
          title="上级菜单"
          prop="parentId"
          required
          is-link
          :value="parentLabel"
          placeholder="请选择上级菜单"
          @click="showParentPicker = true"
        />
        <wd-cascader
          v-model:visible="showParentPicker"
          :model-value="formData.parentId"
          :options="parentCascaderOptions"
          text-key="label"
          @confirm="handleParentConfirm"
        />
        <wd-form-item prop="name" title="菜单名称" required>
          <wd-input v-model="formData.name" placeholder="请输入菜单名称" />
        </wd-form-item>
        <wd-form-item prop="type" title="菜单类型" required>
          <wd-radio-group v-model="formData.type" type="button">
            <wd-radio
              v-for="option in typeOptions"
              :key="option.value"
              :value="option.value"
              :disabled="option.disabled"
            >
              {{ option.label }}
            </wd-radio>
          </wd-radio-group>
        </wd-form-item>
        <wd-form-item
          v-if="formData.type === 'C' || formData.type === 'M'"
          prop="routePath"
          title="路由路径"
        >
          <wd-input v-model="formData.routePath" placeholder="system 或 /system" />
        </wd-form-item>
        <wd-form-item v-if="formData.type === 'E'" prop="externalUrl" title="外链地址">
          <wd-input v-model="formData.externalUrl" placeholder="https://example.com" />
        </wd-form-item>
        <wd-form-item v-if="formData.type === 'M'" prop="component" title="组件路径">
          <wd-input v-model="formData.component" placeholder="system/menu/index" />
        </wd-form-item>
        <wd-form-item v-if="formData.type === 'B'" prop="perm" title="权限标识">
          <wd-input v-model="formData.perm" placeholder="sys:menu:create" />
        </wd-form-item>
        <wd-form-item prop="icon" title="图标">
          <wd-input v-model="formData.icon" placeholder="请输入图标名" />
        </wd-form-item>
        <wd-form-item prop="sort" title="排序">
          <wd-input-number v-model="formData.sort!" :min="0" />
        </wd-form-item>
        <wd-form-item prop="visible" title="状态">
          <wd-switch v-model="formData.visible" :active-value="1" :inactive-value="0" />
        </wd-form-item>
        <wd-form-item
          v-if="formData.type === 'M' && !formData.id"
          prop="buttonPermPrefix"
          title="按钮权限"
        >
          <view class="w-full">
            <wd-checkbox v-model="formData.generateCrudButtons" type="square">
              生成增删改查按钮
            </wd-checkbox>
            <wd-input
              v-if="formData.generateCrudButtons"
              v-model="formData.buttonPermPrefix"
              placeholder="权限前缀，如 sys:user"
              class="mt-8rpx"
            />
          </view>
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
import { computed, reactive, ref, watch } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useToast } from "@wot-ui/ui";
import type { CascaderOption } from "@wot-ui/ui/components/wd-cascader/types";
import { MENU_TYPES, toMenuTree, type MenuTreeOption } from "./menu-tree";
import MenuAPI, { type MenuQuery, type MenuItem, type MenuForm, type MenuType } from "@/api/menu";
import { useFormDialog } from "@/composables/useFormDialog";
import { PERM } from "@/constants/permissions";
import { useWorkActions } from "@/subPages/work/composables/useWorkActions";
import { getErrorMessage } from "@/utils/error";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";
import { hasPermission } from "@/utils/permission";
import { getOptionPath } from "@/utils/tree";
import ActionSheet, { type ActionSheetCommand } from "@/subPages/work/components/ActionSheet.vue";
import TreeView from "@/subPages/work/components/TreeView.vue";
import WorkCreateFab from "@/subPages/work/components/WorkCreateFab.vue";
import WorkFormSheet from "@/subPages/work/components/WorkFormSheet.vue";

definePage({
  name: "menu",
  style: { navigationBarTitleText: "菜单管理" },
});

const toast = useToast();
const formRef = ref<WdFormRef>();

const queryParams = reactive<MenuQuery>({ keywords: "" });
const menuList = ref<MenuItem[]>([]);

const { actionSheetRef, createDeleteAction } = useWorkActions(loadMenuList);

const initialFormData: MenuForm = {
  id: undefined,
  parentId: "0",
  name: undefined,
  type: "M",
  routePath: undefined,
  component: undefined,
  externalUrl: undefined,
  perm: undefined,
  icon: undefined,
  sort: 1,
  visible: 1,
  generateCrudButtons: false,
  buttonPermPrefix: undefined,
};

const formData = reactive<MenuForm>({ ...initialFormData });

const treeData = computed(() => toMenuTree(menuList.value));

// 上级菜单选择器
const showParentPicker = ref(false);
const parentOptions = ref<OptionType[]>([]);
const parentLabel = computed(() => getOptionPath(parentOptions.value, formData.parentId));

// 菜单 ID 索引，供上级类型判断和同级排序使用
const menuMap = computed(() => {
  const map = new Map<string, MenuItem>();
  const walk = (menus: MenuItem[]) => {
    menus.forEach((menu) => {
      if (menu.id) map.set(String(menu.id), menu);
      if (menu.children?.length) walk(menu.children);
    });
  };
  walk(menuList.value);
  return map;
});

// 已选上级是否为菜单：菜单下只能挂按钮，顶级或目录下只能挂目录/菜单/外链
const parentIsMenu = computed(() => menuMap.value.get(String(formData.parentId))?.type === "M");

// 按钮只能挂在菜单下，其余类型只能挂在顶级或目录下
const typeOptions = computed(() =>
  (Object.keys(MENU_TYPES) as MenuType[]).map((value) => ({
    value,
    label: MENU_TYPES[value].label,
    disabled: value === "B" ? !parentIsMenu.value : parentIsMenu.value,
  })),
);

// 编辑菜单的下级 ID，避免把菜单挂到自己的子级下
const descendantIds = computed(() => {
  const ids = new Set<string>();
  const walk = (menus: MenuItem[]) => {
    menus.forEach((menu) => {
      if (menu.id) ids.add(String(menu.id));
      if (menu.children?.length) walk(menu.children);
    });
  };
  walk(menuMap.value.get(String(formData.id))?.children ?? []);
  return ids;
});

// 上级选项：按当前类型禁用不兼容的层级
const parentCascaderOptions = computed(() => markParentDisabled(parentOptions.value));

/**
 * 递归标记上级选项：禁用项在级联选择器里不可选，但仍会展示层级
 */
function markParentDisabled(options: OptionType[]): CascaderOption[] {
  return options.map((option) => ({
    ...option,
    disabled: isDisabledParent(option),
    children: option.children?.length ? markParentDisabled(option.children) : undefined,
  }));
}

function isDisabledParent(option: OptionType): boolean {
  const value = String(option.value);
  if (formData.id && (value === String(formData.id) || descendantIds.value.has(value))) return true;

  const optionIsMenu = menuMap.value.get(value)?.type === "M";
  return formData.type === "B" ? !optionIsMenu : optionIsMenu;
}

function getChildMenus(parentId?: string) {
  return !parentId || parentId === "0"
    ? menuList.value
    : (menuMap.value.get(parentId)?.children ?? []);
}

/**
 * 同级菜单的下一个排序值，新增菜单默认排在末尾
 */
function resolveNextSort(parentId?: string): number {
  const siblings = getChildMenus(parentId);
  return siblings.reduce((max, menu) => Math.max(max, menu.sort ?? 0), 0) + 1;
}

/**
 * 同级按钮权限里出现次数最多的模块名，用作新增页面的按钮前缀
 */
function deriveButtonPermPrefix(parentId: string): string {
  const siblings = getChildMenus(parentId);
  const prefixCounts = new Map<string, number>();
  siblings.forEach((menu) => {
    if (menu.type !== "B" || !menu.perm) return;
    const prefix = menu.perm.split(":").slice(0, -1).join(":");
    if (prefix) prefixCounts.set(prefix, (prefixCounts.get(prefix) ?? 0) + 1);
  });

  let mostCommonPrefix = "";
  let maxCount = 0;
  prefixCounts.forEach((count, candidate) => {
    if (count > maxCount) {
      maxCount = count;
      mostCommonPrefix = candidate;
    }
  });
  return mostCommonPrefix;
}

function handleParentConfirm({ value }: { value: string | number }) {
  formData.parentId = String(value) || "0";
  // 菜单下只能挂按钮，离开菜单时恢复为页面类型
  if (parentIsMenu.value) {
    formData.type = "B";
  } else if (formData.type === "B") {
    formData.type = "M";
  }
}

// 勾选生成按钮时用同级已有按钮补全前缀，已填内容不覆盖
watch(
  () => formData.generateCrudButtons,
  (checked) => {
    if (!checked || formData.buttonPermPrefix?.trim()) return;
    formData.buttonPermPrefix = deriveButtonPermPrefix(formData.parentId);
  },
);

const rules = toFormSchema({
  name: [{ required: true, message: "请输入菜单名称" }],
  type: [{ required: true, message: "请选择菜单类型" }],
  parentId: [{ required: true, message: "请选择上级菜单" }],
});

async function loadMenuList() {
  try {
    menuList.value = await MenuAPI.getList(queryParams);
  } catch (error) {
    toast.error(getErrorMessage(error, "加载失败"));
  }
}

/**
 * 节点操作菜单：按钮节点不提供新增子菜单，其余命令按权限拼装
 */
function openNodeActions(node: MenuTreeOption) {
  const commands: ActionSheetCommand[] = [];

  if (editor.canCreate && node.type !== "B") {
    commands.push({
      label: "新增子菜单",
      execute: () => openChildMenuDialog(node),
    });
  }

  if (editor.canEdit) {
    commands.push({ label: "编辑", execute: () => editor.open(node.id) });
  }

  if (hasPermission(PERM.menu.delete)) {
    commands.push(
      createDeleteAction(`确定要删除菜单「${node.label}」吗？`, () => MenuAPI.deleteByIds(node.id)),
    );
  }

  actionSheetRef.value?.open(commands);
}

const editor = useFormDialog({
  formRef,
  formData,
  initialFormData,
  permissions: PERM.menu,
  loadDetail: MenuAPI.getFormData,
  loadOptions: MenuAPI.getParentOptions,
  onOpen: () => {
    showParentPicker.value = false;
  },
  onOptionsLoaded: (options) => {
    parentOptions.value = [{ value: "0", label: "顶级菜单" }, ...options];
    // 新增菜单默认排在同级末尾
    if (formData.id == null) formData.sort = resolveNextSort(formData.parentId);
  },
  beforeSubmit: () => {
    if (!formData.generateCrudButtons || formData.buttonPermPrefix?.trim()) return true;
    toast.error("请填写按钮权限前缀");
    return false;
  },
  create: () => MenuAPI.create(buildMenuPayload()),
  update: (id) => MenuAPI.update(id, buildMenuPayload()),
  onSubmitted: loadMenuList,
});

function openChildMenuDialog(menu: MenuTreeOption) {
  editor.open();
  formData.parentId = menu.id;
  formData.type = menu.type === "M" ? "B" : "M";
}

/**
 * 组装提交数据：按类型丢弃无关字段，避免把上次输入或不需要的字段提交给后端
 */
function buildMenuPayload() {
  const payload: MenuForm = { ...formData };

  if (payload.type === "E") {
    payload.routePath = undefined;
    payload.component = undefined;
    payload.perm = undefined;
  } else {
    payload.externalUrl = undefined;
  }

  if (payload.type === "B") {
    payload.routePath = undefined;
    payload.component = undefined;
    payload.icon = undefined;
  }

  // 只有新增页面菜单才生成按钮权限
  if (payload.type !== "M" || payload.id) {
    payload.generateCrudButtons = undefined;
    payload.buttonPermPrefix = undefined;
  }

  return payload;
}

onLoad(loadMenuList);
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>
