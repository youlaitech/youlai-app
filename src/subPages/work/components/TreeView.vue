<template>
  <view class="tree-view">
    <view v-for="item in flatNodes" :key="item.value" class="tree-node">
      <view
        class="tree-node__content"
        :style="{ paddingLeft: item.level * 32 + 24 + 'rpx' }"
        @click="emit('click', item.raw)"
      >
        <view class="tree-node__expand" @click.stop="handleExpand(item)">
          <wd-icon
            v-if="item.hasChildren"
            :name="expandedKeys.has(item.value) ? 'arrow-down' : 'arrow-right'"
            size="14"
            color="var(--color-text-secondary)"
          />
        </view>

        <view v-if="checkable" class="tree-node__checkbox" @click.stop="handleCheck(item)">
          <wd-checkbox
            :model-value="checkedKeysSet.has(item.value)"
            :indeterminate="halfCheckedKeys.has(item.value)"
            :disabled="item.disabled"
            type="square"
          />
        </view>

        <slot
          name="content"
          :node="item.raw"
          :level="item.level"
          :expanded="expandedKeys.has(item.value)"
          :checked="checkedKeysSet.has(item.value)"
          :indeterminate="halfCheckedKeys.has(item.value)"
        >
          <view class="tree-node__label-wrapper">
            <wd-icon
              v-if="item.hasChildren"
              name="folder"
              size="18"
              :color="
                expandedKeys.has(item.value)
                  ? 'var(--color-primary)'
                  : 'var(--color-text-secondary)'
              "
            />
            <wd-icon v-else name="file" size="16" class="color-text-secondary" />
            <text class="tree-node__label">{{ item.label }}</text>
          </view>
        </slot>

        <slot name="action" :node="item.raw" :level="item.level">
          <view v-if="showAction" class="tree-node__action" @click.stop="emit('action', item.raw)">
            <wd-icon name="more" size="16" class="color-text-secondary" />
          </view>
        </slot>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup generic="T extends TreeOption">
import { ref, computed, watch } from "vue";

import {
  getTreeKeys,
  getHalfCheckedKeys,
  toggleTreeCheck,
  type TreeOption,
} from "./tree-selection";

interface FlatNode {
  value: string;
  label: string;
  disabled?: boolean;
  level: number;
  hasChildren: boolean;
  raw: T;
}

interface Props {
  /** 树形数据源 */
  data?: T[];
  /** 默认展开的节点 key 数组 */
  defaultExpandedKeys?: string[];
  /** 是否默认展开所有节点 */
  defaultExpandAll?: boolean;
  /** 是否显示操作按钮区域 */
  showAction?: boolean;
  /** 是否开启多选 */
  checkable?: boolean;
  /** 选中的节点 key 数组（多选模式） */
  checkedKeys?: string[];
  /** 父子节点是否不联动（默认联动） */
  checkStrictly?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  data: () => [],
  defaultExpandedKeys: () => [],
  defaultExpandAll: false,
  showAction: false,
  checkable: false,
  checkedKeys: () => [],
  checkStrictly: false,
});

const emit = defineEmits<{
  click: [node: T];
  expand: [node: T, expanded: boolean];
  action: [node: T];
  check: [checkedKeys: string[], info: { checked: boolean; node: T }];
}>();

defineSlots<{
  content(_props: {
    node: T;
    level: number;
    expanded: boolean;
    checked: boolean;
    indeterminate: boolean;
  }): unknown;
  action(_props: { node: T; level: number }): unknown;
}>();

const expandedKeys = ref(new Set(props.defaultExpandedKeys));
const checkedKeysSet = computed(() => new Set(props.checkedKeys));
const halfCheckedKeys = computed(() =>
  props.checkable && !props.checkStrictly
    ? getHalfCheckedKeys(props.data, checkedKeysSet.value)
    : new Set<string>(),
);

watch(
  () => props.data,
  (data) => {
    if (props.defaultExpandAll) expandedKeys.value = new Set(getTreeKeys(data));
  },
  { immediate: true },
);

// 只渲染展开的分支，选中状态仍以完整的树为准
const flatNodes = computed(() => {
  const rows: FlatNode[] = [];
  function visit(nodes: T[], level: number) {
    for (const node of nodes) {
      const { value, label, disabled, children } = node;
      rows.push({
        value,
        label,
        disabled,
        level,
        hasChildren: Boolean(children?.length),
        raw: node,
      });
      if (children?.length && expandedKeys.value.has(value)) visit(children as T[], level + 1);
    }
  }
  visit(props.data, 0);
  return rows;
});

function handleExpand({ value, raw, hasChildren }: FlatNode) {
  if (!hasChildren) return;
  const keys = expandedKeys.value;
  if (keys.has(value)) keys.delete(value);
  else keys.add(value);
  emit("expand", raw, keys.has(value));
}

function handleCheck({ value, raw, disabled }: FlatNode) {
  if (disabled) return;
  const next = toggleTreeCheck(props.data, value, checkedKeysSet.value, props.checkStrictly);
  emit("check", [...next], { checked: next.has(value), node: raw });
}
</script>

<style lang="scss" scoped>
.tree-view {
  background: var(--color-bg-card);
}

.tree-node {
  &__content {
    display: flex;
    align-items: center;
    min-height: 88rpx;
    padding-right: 24rpx;
    background: var(--color-bg-card);
    border-bottom: 2rpx solid var(--color-border-light);

    &:active {
      background: var(--color-fill-2);
    }
  }

  &__expand {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 48rpx;
    height: 48rpx;
  }

  &__checkbox {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    margin-right: 8rpx;
  }

  &__label-wrapper {
    display: flex;
    flex: 1;
    gap: 16rpx;
    align-items: center;
    min-width: 0;
  }

  &__label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 28rpx;
    color: var(--color-text);
    white-space: nowrap;
  }

  &__action {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64rpx;
    height: 64rpx;
    border-radius: 50%;
  }
}
</style>
