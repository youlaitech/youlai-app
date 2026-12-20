import { ref } from "vue";
import { useToast } from "@wot-ui/ui";
import { useCountdown } from "@/composables/useCountdown";
import { getErrorMessage } from "@/utils/error";
import AuthAPI from "@/api/auth";

export function isValidMobile(mobile: string): boolean {
  return /^1\d{10}$/.test((mobile || "").trim());
}

/**
 * 登录短信验证码发送
 *
 * 含发送锁与 60 秒倒计时：请求返回前阻止重复点击，倒计时在发送成功后才启动
 */
export function useSmsLoginCode() {
  const toast = useToast();
  const { remainingSeconds, start, stop } = useCountdown(60);
  const isSending = ref(false);

  async function sendCode(mobile: string): Promise<boolean> {
    if (isSending.value || remainingSeconds.value > 0) return false;
    if (!isValidMobile(mobile)) {
      toast.error("请输入正确的手机号");
      return false;
    }
    isSending.value = true;
    try {
      await AuthAPI.sendSmsLoginCode(mobile.trim());
      toast.success("验证码已发送");
      start();
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, "发送失败"));
      return false;
    } finally {
      isSending.value = false;
    }
  }

  return { remainingSeconds, isSending, sendCode, resetCountdown: stop };
}
