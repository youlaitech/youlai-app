<template>
  <wd-loadmore v-if="state !== 'idle'" :state="state" @reload="emit('retry')" />
  <wd-empty v-else-if="total === 0" icon="search-line" tip="暂无数据" />
</template>
<script setup lang="ts">
import type { LoadMoreState } from "@/composables/usePagedList";

defineProps<{ state: LoadMoreState; total: number }>();
const emit = defineEmits<{ retry: [] }>();
</script>
