import { ref, watch } from "vue";
import { useToast } from "@wot-ui/ui";
import FileAPI from "@/api/file";
import { getErrorMessage } from "@/utils/error";

/**
 * 资料页立即保存头像，首次完善资料时只回填表单
 */
export function useAvatarPicker(onUploaded: (url: string) => void | Promise<void>) {
  const toast = useToast();
  const originalImageSrc = ref("");
  const isCropperVisible = ref(false);
  const isUploading = ref(false);

  function chooseAvatar() {
    if (isUploading.value) return;
    uni.chooseImage({
      count: 1,
      success: ({ tempFilePaths }) => {
        originalImageSrc.value = tempFilePaths[0];
        isCropperVisible.value = true;
      },
      fail: ({ errMsg }) => {
        if (!errMsg.includes("cancel")) toast.error("选择图片失败");
      },
    });
  }

  async function uploadAvatar(path?: string) {
    if (!path || isUploading.value) return;
    isUploading.value = true;
    try {
      toast.loading("上传中...");
      const { url } = await FileAPI.upload(path);
      await onUploaded(url);
      toast.success("头像上传成功");
    } catch (error) {
      toast.error(getErrorMessage(error, "头像上传失败"));
    } finally {
      isUploading.value = false;
    }
  }

  // #ifdef H5
  // 只在裁剪期间接管缩放和拖动，关闭或卸载时恢复浏览器滚动
  watch(isCropperVisible, (visible, _, onCleanup) => {
    if (!visible) return;
    function preventGesture(event: TouchEvent) {
      if (event.type === "touchmove" || event.touches.length > 1) event.preventDefault();
    }
    document.addEventListener("touchstart", preventGesture, { passive: false });
    document.addEventListener("touchmove", preventGesture, { passive: false });
    onCleanup(() => {
      document.removeEventListener("touchstart", preventGesture);
      document.removeEventListener("touchmove", preventGesture);
    });
  });
  // #endif

  return { originalImageSrc, isCropperVisible, isUploading, chooseAvatar, uploadAvatar };
}
