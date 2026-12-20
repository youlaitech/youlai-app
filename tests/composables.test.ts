import { ref } from "vue";
import { beforeEach, expect, it, vi } from "vitest";
import { onPullDownRefresh, onReachBottom } from "@dcloudio/uni-app";
import AnalyticsAPI, { type VisitTrend } from "@/api/analytics";
import { hasPermission } from "@/utils/permission";
import { useFormDialog } from "@/composables/useFormDialog";
import { usePagedList } from "@/composables/usePagedList";
import { useVisitStats } from "@/composables/useVisitStats";

vi.mock("@dcloudio/uni-app", () => ({ onPullDownRefresh: vi.fn(), onReachBottom: vi.fn() }));
vi.mock("@wot-ui/ui", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/utils/permission", () => ({ hasPermission: vi.fn() }));
vi.mock("@/api/analytics", () => ({ default: { getVisitTrend: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(hasPermission).mockReturnValue(true);
  vi.stubGlobal("uni", { stopPullDownRefresh: vi.fn() });
});

function createList() {
  const query = { keywords: "A", pageNum: 1, pageSize: 1 };
  const fetchPage = vi.fn().mockResolvedValue({ list: ["A1"], total: 2 });
  return { query, fetchPage, ...usePagedList(fetchPage, query) };
}

it("翻页沿用已提交的搜索条件", async () => {
  const list = createList();
  await list.reload();
  list.query.keywords = "B";
  vi.mocked(onReachBottom).mock.calls[0][0]();
  expect(list.fetchPage).toHaveBeenLastCalledWith({ ...list.query, keywords: "A", pageNum: 2 });
});

it("刷新及重试连续失败后仍保留旧列表", async () => {
  const list = createList();
  await list.reload();
  list.fetchPage.mockRejectedValue(new Error());
  await vi.mocked(onPullDownRefresh).mock.calls[0][0]();
  await list.retry();
  expect(list.items.value).toEqual(["A1"]);
  expect(list.loadMoreState.value).toBe("error");
  expect(uni.stopPullDownRefresh).toHaveBeenCalledOnce();
});

it("翻页失败重试同一页且只追加一次", async () => {
  const list = createList();
  await list.reload();
  list.fetchPage
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ list: ["A2"], total: 2 });
  await vi.mocked(onReachBottom).mock.calls[0][0]();
  expect(list.items.value).toEqual(["A1"]);
  expect(list.loadMoreState.value).toBe("error");
  await Promise.all([list.retry(), list.retry()]);
  expect(list.fetchPage.mock.calls.map(([query]) => query.pageNum)).toEqual([1, 2, 2]);
  expect(list.items.value).toEqual(["A1", "A2"]);
  expect(list.loadMoreState.value).toBe("finished");
});

it("新搜索失败后清空旧列表，重试仍使用已提交的关键词", async () => {
  const list = createList();
  await list.reload();
  list.query.keywords = "B";
  list.fetchPage
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ list: ["B1"], total: 1 });
  await list.reload();
  expect(list.items.value).toEqual([]);
  list.query.keywords = "C";
  await list.retry();
  expect(list.fetchPage).toHaveBeenLastCalledWith({ ...list.query, keywords: "B" });
  expect(list.items.value).toEqual(["B1"]);
});

function createEditor() {
  const formData: { id?: number; name: string } = { name: "" };
  const create = vi.fn();
  const loadDetail = vi.fn().mockResolvedValue({ name: "新记录" });
  const editor = useFormDialog({
    formRef: ref({
      validate: vi.fn().mockResolvedValue({ valid: true, errors: [] }),
      reset: vi.fn(),
    }),
    formData,
    initialFormData: { ...formData },
    permissions: { create: "add", update: "edit" },
    loadDetail,
    create,
    update: vi.fn(),
    onSubmitted: vi.fn(),
  });
  return { editor, formData, create, loadDetail };
}

it("上一个弹窗的失败响应不会关闭当前弹窗", async () => {
  const { editor, formData, loadDetail } = createEditor();
  const first = Promise.withResolvers<never>();
  loadDetail.mockReturnValueOnce(first.promise);
  const previous = editor.open(1);
  await editor.open(2);
  first.reject(new Error());
  await previous;
  expect(editor.visible).toBe(true);
  expect(formData).toEqual({ id: 2, name: "新记录" });
});

it("异步校验期间重复提交只保存一次", async () => {
  const { editor, create } = createEditor();
  await editor.open();
  await Promise.all([editor.submit(), editor.submit()]);
  expect(create).toHaveBeenCalledOnce();
});

it("无编辑权限时不请求详情", async () => {
  vi.mocked(hasPermission).mockReturnValue(false);
  const { editor, loadDetail } = createEditor();
  await editor.open(1);
  expect(loadDetail).not.toHaveBeenCalled();
  expect(editor.visible).toBe(false);
});

it("切换日期后丢弃迟到的趋势数据，并允许失败后重试", async () => {
  const stats = useVisitStats();
  const first = Promise.withResolvers<VisitTrend>();
  const data = {
    startDate: "2026-01-01",
    endDate: "2026-01-15",
    points: [{ date: "2026-01-15", uv: 3, pv: 5 }],
  };
  vi.mocked(AnalyticsAPI.getVisitTrend)
    .mockReturnValueOnce(first.promise)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue(data);
  const previous = stats.loadTrend(7);
  await stats.loadTrend(15);
  expect(stats.trendState.value).toBe("error");
  await stats.loadTrend();
  first.resolve({ ...data, points: [] });
  await previous;
  expect(stats.trendDays.value).toBe(15);
  expect(stats.trendState.value).toBe("ready");
  expect(stats.chartData.value.series[0].data).toEqual([3]);
});
