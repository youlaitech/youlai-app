import { effectScope, nextTick } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import FileAPI from "@/api/file";
import { useAvatarPicker } from "@/subPages/mine/profile/useAvatarPicker";

vi.mock("@/api/file", () => ({ default: { upload: vi.fn() } }));
vi.mock("@wot-ui/ui", () => ({
  useToast: () => ({ loading: vi.fn(), success: vi.fn(), error: vi.fn() }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("上传期间忽略重复点击，失败后允许重新上传", async () => {
  const onUploaded = vi.fn();
  const { uploadAvatar, isUploading } = useAvatarPicker(onUploaded);
  vi.mocked(FileAPI.upload)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ name: "头像", url: "/avatar.png" });
  await Promise.all([uploadAvatar("first"), uploadAvatar("duplicate")]);
  expect(isUploading.value).toBe(false);
  expect(onUploaded).not.toHaveBeenCalled();
  await uploadAvatar("retry");
  expect(FileAPI.upload).toHaveBeenCalledTimes(2);
  expect(onUploaded).toHaveBeenCalledWith("/avatar.png");
});

it("仅在裁剪期间拦截手势，关闭和卸载均解除监听", async () => {
  const addEventListener = vi.fn();
  const removeEventListener = vi.fn();
  vi.stubGlobal("document", { addEventListener, removeEventListener });
  const scope = effectScope();
  const { isCropperVisible } = scope.run(() => useAvatarPicker(vi.fn()))!;
  expect(addEventListener).not.toHaveBeenCalled();
  isCropperVisible.value = true;
  await nextTick();
  expect(addEventListener).toHaveBeenCalledTimes(2);
  isCropperVisible.value = false;
  await nextTick();
  expect(removeEventListener.mock.calls).toEqual(
    addEventListener.mock.calls.map(([event, listener]) => [event, listener]),
  );
  isCropperVisible.value = true;
  await nextTick();
  scope.stop();
  expect(removeEventListener).toHaveBeenCalledTimes(4);
});
