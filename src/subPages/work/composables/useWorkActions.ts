import { ref } from "vue";
import { useDialog, useToast } from "@wot-ui/ui";
import { getErrorMessage } from "@/utils/error";
import type { default as ActionSheet, ActionSheetCommand } from "../components/ActionSheet.vue";

interface ConfirmedAction {
  label: string;
  message: string;
  color?: string;
  request: () => Promise<unknown>;
}

/**
 * 页面决定可用操作及提示内容，确认后才发请求，成功后刷新列表
 */
export function useWorkActions(refresh: () => void) {
  const actionSheetRef = ref<InstanceType<typeof ActionSheet>>();
  const { confirm } = useDialog();
  const toast = useToast();

  function createConfirmedAction({
    label,
    message,
    color,
    request,
  }: ConfirmedAction): ActionSheetCommand {
    return {
      label,
      color,
      async execute() {
        try {
          await confirm({ title: "确认" + label, msg: message, headerImage: "warning" });
        } catch {
          // 用户取消，不触发请求或错误提示
          return;
        }

        try {
          await request();
        } catch (error) {
          toast.error(getErrorMessage(error, label + "失败"));
          return;
        }
        toast.success(label + "成功");
        refresh();
      },
    };
  }

  function createDeleteAction(message: string, request: ConfirmedAction["request"]) {
    return createConfirmedAction({ label: "删除", color: "var(--color-danger)", message, request });
  }

  return { actionSheetRef, createDeleteAction, createConfirmedAction };
}
