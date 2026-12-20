<template>
  <view class="permissions">
    <view class="permissions__header">
      <view class="role-bar">
        <text class="role-bar__label">角色</text>
        <text class="role-bar__value">{{ roleName || "-" }}</text>
      </view>

      <view class="flex gap-16rpx">
        <wd-button size="small" variant="plain" @click="selectAll">全选</wd-button>
        <wd-button size="small" variant="plain" @click="checkedKeys = []">取消全选</wd-button>
      </view>
    </view>

    <scroll-view class="permissions__tree" scroll-y>
      <TreeView
        :data="menuTree"
        :checkable="true"
        :checked-keys="checkedKeys"
        :default-expand-all="true"
        @check="checkedKeys = $event"
      >
        <template #content="{ node, checked }">
          <view class="permissions__node">
            <view class="permissions__node-info">
              <wd-icon
                :name="node.type ? MENU_TYPES[node.type].icon : 'menu'"
                size="18"
                :color="checked ? 'var(--color-primary)' : 'var(--color-text-secondary)'"
              />
              <text class="permissions__node-label" :class="{ 'is-checked': checked }">
                {{ node.label }}
              </text>
            </view>
            <wd-tag
              v-if="node.type"
              custom-style="margin-left:auto"
              size="small"
              :type="MENU_TYPES[node.type].tag"
              variant="plain"
            >
              {{ MENU_TYPES[node.type].label }}
            </wd-tag>
          </view>
        </template>
      </TreeView>

      <wd-empty v-if="menuTree.length === 0" icon="search-line" tip="暂无菜单数据" />
    </scroll-view>

    <view class="permissions__actions">
      <wd-button type="info" variant="plain" block @click="goBack">取消</wd-button>
      <wd-button :loading="isSubmitting" :disabled="!isReady" block @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>

<script lang="ts" setup>
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import { useToast } from "@wot-ui/ui";
import { getTreeKeys } from "../../components/tree-selection";
import { MENU_TYPES, toMenuTree } from "../../menu/menu-tree";
import MenuAPI, { type MenuItem } from "@/api/menu";
import RoleAPI from "@/api/role";
import { getErrorMessage } from "@/utils/error";
import TreeView from "@/subPages/work/components/TreeView.vue";

definePage({
  name: "role-assign-perm",
  style: { navigationBarTitleText: "分配权限" },
  layout: "blank",
});

const toast = useToast();
const isSubmitting = ref(false);
const roleId = ref<number>(0);
const roleName = ref("");
const menuList = ref<MenuItem[]>([]);
const checkedKeys = ref<string[]>([]);

const menuTree = computed(() => toMenuTree(menuList.value));
const isReady = ref(false);

function goBack() {
  uni.navigateBack();
}

function selectAll() {
  checkedKeys.value = getTreeKeys(menuTree.value);
}

async function handleSubmit() {
  if (!isReady.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    // 树节点统一使用字符串 ID，授权接口接收数字
    await RoleAPI.assignMenus(roleId.value, checkedKeys.value.map(Number));
    toast.success("保存成功");
    goBack();
  } catch (error) {
    toast.error(getErrorMessage(error, "保存失败"));
  } finally {
    isSubmitting.value = false;
  }
}

async function loadRolePermissions() {
  try {
    const [menus, roleMenuIds, roleForm] = await Promise.all([
      MenuAPI.getList(),
      RoleAPI.getMenuIds(roleId.value),
      RoleAPI.getFormData(roleId.value),
    ]);
    menuList.value = menus;
    checkedKeys.value = roleMenuIds.map(String);
    roleName.value = roleForm?.name ?? "";
    isReady.value = true;
  } catch {
    toast.error("加载失败");
  }
}

onLoad((query) => {
  if (query?.id) {
    roleId.value = Number(query.id);
    loadRolePermissions();
  }
});
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>

<style lang="scss" scoped>
.permissions {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--color-bg-card);
}

.permissions__header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  padding: 12rpx 24rpx;
  background: var(--color-bg-card);
  border-bottom: 2rpx solid var(--color-border-light);
}

.role-bar {
  display: flex;
  gap: 16rpx;
  align-items: center;

  &__label {
    font-size: 24rpx;
    color: var(--color-text-secondary);
  }

  &__value {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 28rpx;
    font-weight: 600;
    color: var(--color-text);
    white-space: nowrap;
  }
}

.permissions__tree {
  flex: 1;
  height: 0; // scroll-view 要拿到确定高度，flex 剩余空间才生效
  background: var(--color-bg-card);
}

.permissions__node {
  display: flex;
  flex: 1;
  gap: 16rpx;
  align-items: center;
  justify-content: flex-start;
  min-width: 0;
}

.permissions__node-info {
  display: flex;
  gap: 16rpx;
  min-width: 0;
}

.permissions__node-label {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 28rpx;
  color: var(--color-text);
  white-space: nowrap;

  &.is-checked {
    color: var(--color-primary);
  }
}

.permissions__actions {
  display: flex;
  flex-shrink: 0;
  gap: 24rpx;
  padding: 24rpx 24rpx calc(24rpx + env(safe-area-inset-bottom));
  background: var(--color-bg-card);
  box-shadow: 0 -2rpx 16rpx rgba(0, 0, 0, 0.05);
}
</style>
