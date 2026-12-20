<template>
  <wd-action-sheet v-model="visible" :actions="options" cancel-text="取消" @select="handleSelect" />
</template>

<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { useToast } from "@wot-ui/ui";
import { getErrorMessage } from "@/utils/error";

export interface ActionSheetCommand {
  label: string;
  color?: string;
  /** 选中后执行的动作，返回的 Promise 会被分发处捕获 */
  execute: () => void | Promise<void>;
}

const toast = useToast();

const visible = ref(false);
const commands = shallowRef<ActionSheetCommand[]>([]);
// 只把展示字段传给 Wot，回调留在逻辑层，按选中索引取回
const options = computed(() => commands.value.map(({ label, color }) => ({ name: label, color })));

function open(actions: ActionSheetCommand[]) {
  if (!actions.length) {
    toast.warning("暂无操作权限");
    return;
  }
  commands.value = actions;
  visible.value = true;
}

async function handleSelect({ index }: { index: number }) {
  try {
    await commands.value[index]?.execute();
  } catch (error) {
    toast.error(getErrorMessage(error, "操作失败"));
  }
}

defineExpose({ open, visible });
</script>
