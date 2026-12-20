<template>
  <view class="mine">
    <view class="mine__hero" :style="{ paddingTop: `${heroTopPaddingPx}px` }">
      <profile-card
        :is-authenticated="isAuthenticated"
        :avatar="avatar"
        :display-name="displayName"
        :username="username"
        :dept-name="deptName"
        @profile="navigateToProfile"
        @login="navigateToLogin"
        @scan="scanForLogin"
      />
    </view>

    <view class="mine__body">
      <quick-actions
        v-if="isAuthenticated"
        @profile="navigateToProfile"
        @account="navigateToAccountSecurity"
      />

      <view class="mine__menu">
        <menu-section :sections="menuSections" @select="handleMenuSelect" />
        <view class="mine__about" @click="navigateToAbout">
          <text>关于系统</text>
          <text>v{{ appVersion }}</text>
        </view>
      </view>

      <wd-button
        v-if="isAuthenticated"
        class="mine__logout"
        type="danger"
        variant="plain"
        size="large"
        block
        :disabled="isLoggingOut"
        @click="requestLogout"
      >
        退出登录
      </wd-button>
    </view>

    <view v-if="isClearing" class="mine__cache-loading">
      <wd-loading text="正在清理..." inherit-color />
    </view>
  </view>
</template>

<script lang="ts" setup>
import { computed, ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { storeToRefs } from "pinia";
import { useUserStore } from "@/store";
import { useNavbarMetrics } from "@/composables/useNavbarMetrics";
import { useScanLogin } from "@/composables/useScanLogin";
import { useLogout } from "@/composables/useLogout";
import { useCacheCleaner } from "@/composables/useCacheCleaner";
import ProfileCard from "./components/ProfileCard.vue";
import QuickActions from "./components/QuickActions.vue";
import MenuSection, { type SettingsMenuItem } from "./components/MenuSection.vue";

definePage({
  name: "mine",
  style: { navigationStyle: "custom" },
  layout: "tabbar",
});

// 菜单项：route 跳转页面，action 执行本地动作
type SettingsMenuEntry = SettingsMenuItem &
  ({ kind: "route"; target: string; requiresAuth?: boolean } | { kind: "action" });

const userStore = useUserStore();

const navbar = useNavbarMetrics();
const { scanForLogin } = useScanLogin();
const { isLoggingOut, requestLogout } = useLogout();

// 顶部内容从微信胶囊底边下方开始，避免资料卡被胶囊遮挡
const heroTopPaddingPx = computed(() => {
  const capsuleBottom = navbar.capsuleBottomPx.value;
  return capsuleBottom > 0 ? capsuleBottom : navbar.statusBarHeight.value + 44;
});

const { isAuthenticated } = storeToRefs(userStore);
const userInfo = computed(() => userStore.userInfo);
const defaultAvatar = "/static/images/default-avatar.png";

const avatar = computed(() =>
  isAuthenticated.value && userInfo.value?.avatar ? userInfo.value.avatar : defaultAvatar,
);
const displayName = computed(() =>
  isAuthenticated.value ? userInfo.value?.nickname || "匿名用户" : "欢迎使用",
);
const username = computed(() => userInfo.value?.username || "未设置账号");
const deptName = computed(() => (isAuthenticated.value ? userInfo.value?.deptName || "" : ""));

// 版本号：构建时注入，小程序端会被发布版本覆盖
const appVersion = ref(import.meta.env.VITE_APP_VERSION);
const { usageText: storageUsageText, isClearing, loadUsage, clearCache } = useCacheCleaner();

// 常用功能在前，维护操作在后
const toolMenuItems = computed<SettingsMenuEntry[]>(() => [
  {
    id: "notice",
    kind: "route",
    target: "/subPages/work/notice/index",
    requiresAuth: true,
    icon: "notification",
    title: "消息通知",
    desc: "查看系统通知与公告",
  },
  {
    id: "theme",
    kind: "route",
    target: "/subPages/mine/settings/theme/index",
    icon: "settings",
    title: "主题设置",
    desc: "主题色与明暗模式",
  },
  {
    id: "network",
    kind: "route",
    target: "/subPages/mine/settings/network/index",
    icon: "wifi",
    title: "网络检测",
    desc: "检测网络与服务器连接",
  },
  {
    id: "clear-cache",
    kind: "action",
    icon: "delete",
    danger: true,
    title: "清理缓存",
    desc: "释放本地存储空间",
    value: storageUsageText.value,
  },
]);

const helpMenuItems = computed<SettingsMenuEntry[]>(() => [
  {
    id: "official",
    kind: "route",
    target: "/subPages/mine/official/index",
    icon: "logo",
    image: "/static/images/logo.png",
    title: "有来技术社区",
    desc: "开源动态、实战文章与交流群",
  },
  {
    id: "agreement",
    kind: "route",
    target: "/subPages/mine/settings/agreement/index",
    icon: "file",
    title: "用户协议",
    desc: "了解产品使用规则",
  },
]);

const menuSections = computed(() => [
  { title: "系统工具", items: toolMenuItems.value },
  { title: "帮助与支持", items: helpMenuItems.value },
]);

/**
 * 菜单分发：先按 id 找到配置，再按 kind 走跳转或本地动作
 */
function handleMenuSelect(id: string) {
  const entry = [...toolMenuItems.value, ...helpMenuItems.value].find((item) => item.id === id);
  if (!entry) return;

  if (entry.kind === "action") {
    clearCache();
    return;
  }
  if (entry.requiresAuth && !isAuthenticated.value) {
    navigateToLogin();
    return;
  }
  uni.navigateTo({ url: entry.target });
}

/**
 * 登录页带回跳地址，登录成功后原路返回
 */
function navigateToLogin() {
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const currentPagePath = `/${currentPage.route}`;
  uni.navigateTo({
    url: `/pages/login/index?redirect=${encodeURIComponent(currentPagePath)}`,
  });
}

/**
 * 资料页要求登录，未登录先跳登录页
 */
function navigateToProfile() {
  if (!isAuthenticated.value) {
    navigateToLogin();
    return;
  }
  uni.navigateTo({ url: "/subPages/mine/profile/index" });
}

/**
 * 账号安全页要求登录，未登录先跳登录页
 */
function navigateToAccountSecurity() {
  if (!isAuthenticated.value) {
    navigateToLogin();
    return;
  }
  uni.navigateTo({ url: "/subPages/mine/account/index" });
}

/**
 * 关于页对游客开放，不需要登录
 */
function navigateToAbout() {
  uni.navigateTo({
    url: "/subPages/mine/about/index",
  });
}

// 已登录但资料为空：token 在、userInfo 缺失的断档态由补拉修复
const hasUserProfile = computed(() => {
  const info = userInfo.value;
  return !!(info && (info.userId || info.username || info.nickname));
});

/**
 * 资料未加载时补拉一次，失败不阻塞页面渲染
 */
async function ensureUserInfoLoaded() {
  if (!isAuthenticated.value || hasUserProfile.value) return;
  try {
    await userStore.loadUserInfo();
  } catch {
    // 补拉失败保持空态，下次 onShow 再试
  }
}

/**
 * 小程序端版本号以发布版本为准，其他端取构建时注入的包版本
 */
function syncAppVersion() {
  // #ifdef MP-WEIXIN
  appVersion.value = uni.getAccountInfoSync().miniProgram.version || appVersion.value;
  // #endif
}

onShow(async () => {
  await ensureUserInfoLoaded();
  await loadUsage();
  syncAppVersion();
});
</script>

<style lang="scss" scoped>
.mine__hero {
  padding: 0 var(--page-gutter) 56rpx;
  background: linear-gradient(150deg, var(--color-primary-alpha-15), transparent 85%);
}
.mine__body {
  display: flex;
  flex-direction: column;
  gap: 32rpx;
  padding: 0 var(--page-gutter) 64rpx;
}
.mine__menu {
  overflow: hidden;
  background: var(--color-bg-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}
.mine__about {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 36rpx 28rpx;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: var(--color-text-secondary);
  border-top: 1rpx solid var(--color-border-light);
}
.mine__logout {
  margin-top: 16rpx;
}
.mine__cache-loading {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: var(--z-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-inverse);
  background: var(--color-overlay);
}
</style>
