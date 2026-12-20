import { beforeEach, expect, it, vi } from "vitest";
import { useWorkActions } from "@/subPages/work/composables/useWorkActions";

const { confirm, success, error } = vi.hoisted(() => ({
  confirm: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@wot-ui/ui", () => ({
  useDialog: () => ({ confirm }),
  useToast: () => ({ success, error }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

it("用户取消删除后不调用接口、不刷新、不报错", async () => {
  const refresh = vi.fn();
  const remove = vi.fn();
  confirm.mockRejectedValueOnce(new Error("取消"));
  const { createDeleteAction } = useWorkActions(refresh);
  await createDeleteAction("确认删除字典和全部字典项？", remove).execute();
  expect(confirm).toHaveBeenCalledWith(
    expect.objectContaining({ msg: "确认删除字典和全部字典项？" }),
  );
  expect(remove).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
});

it("请求失败保留列表，重试成功只刷新一次", async () => {
  const refresh = vi.fn();
  const request = vi
    .fn()
    .mockRejectedValueOnce(new Error("操作被拒绝"))
    .mockResolvedValueOnce(undefined);
  const { createConfirmedAction } = useWorkActions(refresh);
  const publish = createConfirmedAction({ label: "发布", message: "确认发布？", request });
  await publish.execute();
  expect(error).toHaveBeenCalledWith("操作被拒绝");
  expect(refresh).not.toHaveBeenCalled();
  await publish.execute();
  expect(success).toHaveBeenCalledWith("发布成功");
  expect(refresh).toHaveBeenCalledOnce();
});
