import { ref, type Ref } from "vue";
import { onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";

export type LoadMoreState = "loading" | "error" | "finished" | "idle";
type LoadMode = "reload" | "refresh" | "append";

/**
 * 新查询失败时清空旧结果，刷新和翻页失败时保留当前列表
 */
export function usePagedList<T, Q extends PageQuery>(
  fetcher: (query: Q) => Promise<PageResult<T>>,
  queryParams: Q,
) {
  const total = ref(0);
  const items = ref<T[]>([]) as Ref<T[]>;
  const loadMoreState = ref<LoadMoreState>("loading");

  // 搜索框仍可继续输入，翻页和重试必须沿用最后一次提交的查询
  let appliedQuery = { ...queryParams };
  let currentPage = 0;
  let requestId = 0;
  let failedMode: LoadMode | undefined;

  async function loadPage(mode: LoadMode) {
    const id = ++requestId;
    const pageNum = mode === "append" ? currentPage + 1 : 1;
    loadMoreState.value = "loading";
    failedMode = undefined;
    try {
      const data = await fetcher({ ...appliedQuery, pageNum });
      if (id !== requestId) return;
      items.value = mode === "append" ? [...items.value, ...data.list] : data.list;
      total.value = data.total;
      currentPage = pageNum;
      const finished = items.value.length > 0 && items.value.length >= total.value;
      loadMoreState.value = finished ? "finished" : "idle";
    } catch {
      if (id !== requestId) return;
      if (mode === "reload") {
        items.value = [];
        total.value = 0;
      }
      failedMode = mode;
      loadMoreState.value = "error";
    }
  }

  function reload() {
    appliedQuery = { ...queryParams };
    currentPage = 0;
    return loadPage("reload");
  }

  function retry() {
    // 只有成功才推进页码，翻页失败时可直接重试同一页
    if (failedMode) return loadPage(failedMode);
  }

  onReachBottom(() => {
    if (loadMoreState.value === "idle" && items.value.length < total.value)
      return loadPage("append");
  });

  onPullDownRefresh(async () => {
    try {
      await loadPage("refresh");
    } finally {
      uni.stopPullDownRefresh();
    }
  });

  return { items, total, loadMoreState, reload, retry };
}
