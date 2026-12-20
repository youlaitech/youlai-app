<template>
  <WorkFormSheet
    :visible="true"
    :title="user ? '编辑用户' : '新增用户'"
    :loading="isLoading"
    :submitting="isSubmitting"
    @close="emit('close')"
    @submit="submitUserForm"
  >
    <wd-form ref="formRef" :model="formData" :schema="rules">
      <wd-form-item prop="username" title="用户名" required>
        <wd-input v-model="formData.username" placeholder="请输入用户名" :readonly="!!user" />
      </wd-form-item>
      <wd-form-item prop="nickname" title="昵称" required>
        <wd-input v-model="formData.nickname" placeholder="请输入昵称" />
      </wd-form-item>
      <wd-form-item
        title="部门"
        prop="deptId"
        required
        is-link
        :value="deptLabel"
        placeholder="请选择部门"
        @click="showDeptPicker = true"
      />
      <wd-cascader
        v-model:visible="showDeptPicker"
        :model-value="formData.deptId ?? ''"
        :options="deptOptions"
        text-key="label"
        @confirm="handleDeptConfirm"
      />
      <wd-form-item
        title="角色"
        prop="roleIds"
        required
        is-link
        :value="roleLabel"
        placeholder="请选择角色"
        @click="showRolePicker = true"
      />
      <wd-select-picker
        v-model="formData.roleIds"
        v-model:visible="showRolePicker"
        :columns="roleOptions"
      />
      <wd-form-item prop="mobile" title="手机号">
        <wd-input v-model="formData.mobile" placeholder="请输入手机号" />
      </wd-form-item>
      <wd-form-item prop="email" title="邮箱">
        <wd-input v-model="formData.email" placeholder="请输入邮箱" />
      </wd-form-item>
      <wd-form-item prop="status" title="状态">
        <wd-switch v-model="formData.status" :active-value="1" :inactive-value="0" />
      </wd-form-item>
    </wd-form>
  </WorkFormSheet>
</template>
<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { useToast } from "@wot-ui/ui";
import WorkFormSheet from "@/subPages/work/components/WorkFormSheet.vue";
import { toFormSchema, type WdFormRef } from "@/utils/form-schema";
import { getOptionPath } from "@/utils/tree";
import { getErrorMessage } from "@/utils/error";
import { hasPermission } from "@/utils/permission";
import { PERM } from "@/constants/permissions";
import UserAPI, { type UserItem, type UserForm } from "@/api/user";
import DeptAPI from "@/api/dept";
import RoleAPI from "@/api/role";

const props = defineProps<{ user?: UserItem }>();
const emit = defineEmits<{ close: []; saved: [] }>();
const toast = useToast();
const isLoading = ref(true);
const isSubmitting = ref(false);
const formRef = ref<WdFormRef>();
const formData = reactive<UserForm>({ roleIds: [], status: 1 });
const roleOptions = ref<OptionType[]>([]);
const deptOptions = ref<OptionType[]>([]);
const showDeptPicker = ref(false);
const showRolePicker = ref(false);
const deptLabel = computed(
  () => getOptionPath(deptOptions.value, formData.deptId ?? "") || props.user?.deptName || "",
);
const roleLabel = computed(() => {
  const ids = new Set(formData.roleIds?.map(String));
  return roleOptions.value
    .filter((role) => ids.has(String(role.value)))
    .map((role) => role.label)
    .join("、");
});

function handleDeptConfirm({ value }: { value: string | number }) {
  formData.deptId = Number(value);
}

const rules = toFormSchema({
  username: [{ required: true, message: "请输入用户名" }],
  nickname: [{ required: true, message: "请输入昵称" }],
  roleIds: [{ required: true, message: "请选择角色" }],
  deptId: [{ required: true, message: "请选择部门" }],
});

// 每次打开单独挂载一个实例，关闭后迟到的响应不能影响下一张表单
let disposed = false;
onUnmounted(() => {
  disposed = true;
});
onMounted(async () => {
  try {
    const [roles, depts, detail] = await Promise.all([
      RoleAPI.getOptions(),
      DeptAPI.getOptions(),
      props.user ? UserAPI.getFormData(props.user.id) : undefined,
    ]);
    if (disposed) return;
    roleOptions.value = roles;
    deptOptions.value = depts;
    if (detail) {
      Object.assign(formData, detail);
    }
    isLoading.value = false;
  } catch (error) {
    if (disposed) return;
    toast.error(getErrorMessage(error, "加载用户失败"));
    emit("close");
  }
});

async function submitUserForm() {
  if (isLoading.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    if (!(await formRef.value?.validate())?.valid || disposed) return;
    const { user } = props;
    if (!hasPermission(user ? PERM.user.update : PERM.user.create)) return;
    if (user) await UserAPI.update(user.id, formData);
    else await UserAPI.create(formData);
    if (disposed) return;
    toast.success("保存成功");
    emit("saved");
  } catch (error) {
    if (!disposed) toast.error(getErrorMessage(error, "保存失败"));
  } finally {
    isSubmitting.value = false;
  }
}
</script>
