import { computed, reactive, ref, type Ref } from "vue";
import { useToast } from "@wot-ui/ui";
import type { WdFormRef } from "@/utils/form-schema";
import { getErrorMessage } from "@/utils/error";
import { hasPermission } from "@/utils/permission";

type FormModel = { id?: string | number };
type FormId<F extends FormModel> = NonNullable<F["id"]>;

interface FormDialogOptions<F extends FormModel> {
  formRef: Ref<WdFormRef | undefined>;
  formData: F;
  initialFormData: F;
  permissions: { create: string; update: string };
  loadDetail: (id: FormId<F>) => Promise<Partial<F>>;
  create: (data: F) => Promise<unknown>;
  update: (id: FormId<F>, data: F) => Promise<unknown>;
  onOpen?: () => void;
  loadOptions?: () => Promise<OptionType[]>;
  onOptionsLoaded?: (options: OptionType[]) => void;
  beforeSubmit?: () => boolean;
  onSubmitted: () => void;
}

/**
 * 编辑权限与提交权限共用同一来源
 * 每次重新打开（包括同一条记录）都废弃旧请求
 */
export function useFormDialog<F extends FormModel>(options: FormDialogOptions<F>) {
  const { formRef, formData, initialFormData, permissions } = options;
  const toast = useToast();
  const visible = ref(false);
  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const canCreate = computed(() => hasPermission(permissions.create));
  const canEdit = computed(() => hasPermission(permissions.update));
  let sessionId = 0;
  let recordId: FormId<F> | undefined;

  function canSave(id?: FormId<F>) {
    return id == null ? canCreate.value : canEdit.value;
  }

  function close() {
    sessionId++;
    visible.value = false;
    isLoading.value = false;
    isSubmitting.value = false;
    formRef.value?.reset();
    Object.assign(formData, initialFormData);
  }

  async function open(id?: FormId<F>) {
    if (!canSave(id)) return;
    close();
    const session = sessionId;
    recordId = id;
    formData.id = id;
    options.onOpen?.();
    visible.value = true;
    if (id == null && !options.loadOptions) return;

    isLoading.value = true;
    try {
      const [detail, choices] = await Promise.all([
        id == null ? undefined : options.loadDetail(id),
        options.loadOptions?.(),
      ]);
      if (session !== sessionId) return;
      if (detail) Object.assign(formData, detail, { id });
      if (choices) options.onOptionsLoaded?.(choices);
    } catch (error) {
      if (session !== sessionId) return;
      toast.error(getErrorMessage(error, "加载失败"));
      close();
    } finally {
      if (session === sessionId) isLoading.value = false;
    }
  }

  async function submit() {
    if (!visible.value || isSubmitting.value || isLoading.value || !formRef.value) return;
    const session = sessionId;
    const id = recordId;
    // 校验也可能异步执行，必须在 validate 之前锁住本次提交
    isSubmitting.value = true;
    try {
      const { valid } = await formRef.value.validate();
      if (session !== sessionId || !valid || !canSave(id)) return;
      if (options.beforeSubmit?.() === false) return;
      if (id == null) await options.create({ ...formData });
      else await options.update(id, { ...formData });
      if (session !== sessionId) return;
      toast.success("操作成功");
      close();
      options.onSubmitted();
    } catch (error) {
      if (session === sessionId) toast.error(getErrorMessage(error, "保存失败"));
    } finally {
      if (session === sessionId) isSubmitting.value = false;
    }
  }

  return reactive({ visible, canCreate, canEdit, isLoading, isSubmitting, open, submit, close });
}
