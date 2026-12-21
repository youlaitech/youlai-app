<template>
  <view class="home">
    <view class="home__hero">
      <image class="home__landscape" src="/static/images/landscape.svg" mode="aspectFit" />
      <view class="home__title">今日概览</view>
      <view class="home__date">{{ today }}</view>
    </view>
    <view class="home__body">
      <view class="overview">
        <view v-if="summaryFailed" class="overview__state">
          <wd-button variant="text" @click="loadSummary">概览加载失败，点击重试</wd-button>
        </view>
        <view v-else-if="!summary" class="overview__state"><wd-loading /></view>
        <template v-else>
          <view v-for="metric in metrics" :key="metric.label" class="metric">
            <view class="metric__label">
              <image class="metric__icon" :src="metric.icon" mode="aspectFit" />
              {{ metric.label }}
            </view>
            <view class="metric__value">{{ metric.value }}</view>
            <view class="metric__change">
              <text v-if="metric.rate != null" class="mr-8rpx">较昨日</text>
              <text :class="growthTone(metric.rate)">
                {{ formatGrowthRate(metric.rate, metric.yesterday) }}
              </text>
            </view>
          </view>
        </template>
      </view>
      <view class="home__shortcuts">
        <work-grid :items="quickNavList" />
        <view
          class="notice"
          @click="navigate({ kind: 'route', url: '/subPages/work/notice/index' })"
        >
          <wd-icon name="notification" size="18" color="var(--color-primary)" />
          <text class="notice__text">{{ isAuthenticated ? noticeText : "登录查看通知公告" }}</text>
          <wd-icon name="right" size="14" color="var(--color-text-secondary)" />
        </view>
      </view>
      <view class="trend">
        <view class="trend__header">
          <text class="trend__title">访问趋势</text>
          <view class="range">
            <view
              v-for="days in [7, 15]"
              :key="days"
              class="range__item"
              :class="{ 'range__item--active': trendDays === days }"
              @click="trendDays !== days && loadTrend(days)"
            >
              近{{ days }}天
            </view>
          </view>
        </view>
        <view class="trend__chart">
          <view v-if="trendState !== 'ready'" class="trend__state">
            <wd-loading v-if="trendState === 'loading'" />
            <wd-button v-else-if="trendState === 'error'" variant="text" @click="loadTrend()">
              趋势加载失败，点击重试
            </wd-button>
            <text v-else>暂无访问数据</text>
          </view>
          <qiun-data-charts
            v-else
            type="area"
            :chart-data="chartData"
            :opts="chartOpts"
            background="transparent"
            :canvas2d="true"
          />
        </view>
        <view class="trend__legend">
          <view v-for="item in legendItems" :key="item.name" class="trend__legend-item">
            <view class="trend__legend-mark" :style="{ backgroundColor: item.color }" />
            <text>{{ item.name }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onScopeDispose, ref } from "vue";
import dayjs from "dayjs";
import QiunDataCharts from "@/components/qiun-data-charts/qiun-data-charts.vue";
import { onHide, onShow } from "@dcloudio/uni-app";
import { useRealtime } from "@/composables/useRealtime";
import { useThemeStore, useUserStore } from "@/store";
import { useNavigation } from "@/composables/useNavigation";
import { workMenuGroups } from "@/config/work-menu";
import { isMenuAllowed } from "@/utils/permission";
import { useVisitStats } from "@/composables/useVisitStats";
import NoticeAPI, { type NoticeItem } from "@/api/notice";

definePage({
  name: "home",
  style: { navigationStyle: "custom" },
  layout: "tabbar",
});

const userStore = useUserStore();
const realtime = useRealtime();
let pageVisible = false;
let noticeRequest: Promise<void> | null = null;
let noticeDirty = false;
let disposed = false;
const themeStore = useThemeStore();
const { navigate } = useNavigation();

const { summary, summaryFailed, trendState, chartData, trendDays, loadSummary, loadTrend } =
  useVisitStats();
const today = ref("");
const metrics = computed(() => {
  const data = summary.value;
  if (!data) return [];
  return [
    {
      label: "访客数",
      value: data.todayUv,
      rate: data.uvGrowthRate,
      yesterday: data.yesterdayUv,
      icon: "/static/icons/uv.svg",
    },
    {
      label: "浏览量",
      value: data.todayPv,
      rate: data.pvGrowthRate,
      yesterday: data.yesterdayPv,
      icon: "/static/icons/pv.svg",
    },
  ];
});

// 公告列表：只取前两条拼成滚动文案
const noticeList = ref<NoticeItem[]>([]);
const noticeText = computed(() => {
  const titles = noticeList.value
    .map((n: NoticeItem) => n.title)
    .filter(Boolean)
    .slice(0, 2);
  return titles.length ? titles.join("    ") : "暂无通知";
});

const isAuthenticated = computed(() => userStore.isAuthenticated);

// 访客保留常用入口，点击后由统一导航处理登录回跳
const quickNavList = computed(() =>
  workMenuGroups
    .flatMap((group) => group.children)
    .filter((item) => !isAuthenticated.value || isMenuAllowed(item.perm))
    .slice(0, 4),
);

const axisColor = computed(() => (themeStore.isDark ? "#b2c0d6" : "#596980"));
const seriesColors = computed(() => [
  themeStore.isDark ? "#4edbb0" : "#0ca789",
  themeStore.palette.primary,
]);
const legendItems = computed(() => [
  { name: "访客数", color: seriesColors.value[0] },
  { name: "浏览量", color: seriesColors.value[1] },
]);
const chartOpts = computed(() => ({
  // canvas 不认 CSS 变量，系列色与轴标签色按选中色/主题取值
  color: seriesColors.value,
  padding: [12, 12, 8, 12],
  fontColor: axisColor.value,
  fontSize: 11,
  dataLabel: false,
  dataPointShape: false,
  legend: { show: false },
  xAxis: {
    fontColor: axisColor.value,
    fontSize: 11,
    labelCount: trendDays.value === 7 ? 7 : 5,
    disableGrid: true,
    axisLine: false,
  },
  yAxis: {
    gridType: "dash",
    dashLength: 4,
    splitNumber: 4,
    gridColor: themeStore.isDark ? "#344358" : "#e3eaf4",
    data: [{ min: 0, tofix: 0 }],
  },
  extra: {
    area: {
      type: "curve",
      opacity: 0.12,
      addLine: true,
      width: 2,
      gradient: true,
      activeType: "hollow",
    },
  },
}));

/**
 * 格式化环比增长率，昨日无数据时回退为昨日值
 */
function formatGrowthRate(rate: number | null, yesterday: number): string {
  if (rate === null || !Number.isFinite(rate)) return `昨日 ${yesterday}`;
  const percent = rate * 100;
  return `${percent >= 0 ? "+" : ""}${percent.toFixed(1)}%`;
}

/**
 * 返回增长率对应的语义样式
 */
function growthTone(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate) || rate === 0) return "is-flat";
  return rate > 0 ? "is-up" : "is-down";
}

/**
 * 仅登录后加载首页通知，忽略旧会话结果
 */
async function fetchNoticeData() {
  // 请求返回前可能切换账号，旧公告不能回填新会话
  const token = userStore.accessToken;
  if (!isAuthenticated.value) {
    noticeList.value = [];
    return;
  }
  try {
    const { list } = await NoticeAPI.getMyNoticePage({ pageNum: 1, pageSize: 2 });
    if (!disposed && token === userStore.accessToken) noticeList.value = list || [];
  } catch {
    if (!disposed && token === userStore.accessToken) noticeList.value = [];
  }
}

/**
 * 在途刷新只记录一次补拉，避免连续提示并发查询同一列表
 */
function loadNoticeData(): void {
  if (disposed || !pageVisible) return;
  if (noticeRequest) {
    noticeDirty = true;
    return;
  }
  noticeRequest = fetchNoticeData().finally(() => {
    noticeRequest = null;
    if (noticeDirty) {
      noticeDirty = false;
      loadNoticeData();
    }
  });
}

realtime.onNoticeChange(loadNoticeData);
onScopeDispose(() => {
  disposed = true;
});

// onShow 首次进入同样触发，统一在此加载统计数据（切回 tab 时自动刷新）
onShow(() => {
  // #ifdef H5
  // uni-app 切换标签时会恢复默认标题，仅演示站首页沿用分享标题。
  const title = document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.content;
  if (title) {
    requestAnimationFrame(() => {
      if (pageVisible) document.title = title;
    });
  }
  // #endif
  const date = dayjs();
  today.value = date.format("M月D日") + "  星期" + "日一二三四五六"[date.day()];
  pageVisible = true;
  loadNoticeData();
  loadSummary();
  loadTrend();
});
onHide(() => {
  pageVisible = false;
});
</script>

<style lang="scss" scoped>
.home {
  padding-bottom: 32rpx;
}
.home__hero {
  position: relative;
  padding: calc(var(--status-bar-height, 0px) + 72rpx) var(--page-gutter) 86rpx;
  background: linear-gradient(115deg, var(--color-primary-soft), var(--color-primary-alpha-20));
}
.home__landscape {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 440rpx;
  height: 220rpx;
  opacity: 0.86;
}
.home__title {
  font-size: 48rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
}
.home__date {
  font-size: 26rpx;
  color: var(--color-text-secondary);
}
.home__body {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--section-gap);
  margin: -48rpx var(--page-gutter) 0;
}
.overview,
.home__shortcuts,
.trend {
  overflow: hidden;
  background: var(--color-bg-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}
.overview {
  display: flex;
  align-items: center;
  min-height: 242rpx;
  box-shadow: var(--shadow-md);
}
.overview__state,
.trend__state {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--color-text-secondary);
}
.metric {
  flex: 1;
  min-width: 0;
  padding: 0 36rpx;
}
.metric + .metric {
  border-left: 1px solid var(--color-border-light);
}
.metric__label {
  display: flex;
  gap: 12rpx;
  align-items: center;
  font-size: 26rpx;
  color: var(--color-text-secondary);
}
.metric__icon {
  width: 36rpx;
  height: 36rpx;
}
.metric__value {
  font-size: 56rpx;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  letter-spacing: -1rpx;
  overflow-wrap: anywhere;
}
.metric__change {
  margin-top: 6rpx;
  font-size: 24rpx;
  color: var(--color-text-secondary);
}
.is-up {
  color: var(--color-success);
}
.is-down {
  color: var(--color-danger);
}
.home__shortcuts {
  padding: 12rpx 12rpx 0;
  --wot-grid-item-bg: transparent;
}
.notice {
  display: flex;
  gap: 16rpx;
  align-items: center;
  padding: 24rpx 0;
  margin: 10rpx 20rpx 0;
  border-top: 1px solid var(--color-border-light);
}
.notice__text {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 26rpx;
  color: var(--color-text-secondary);
  white-space: nowrap;
}
.trend {
  padding: 26rpx 12rpx 24rpx;
}
.trend__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18rpx;
}
.trend__title {
  font-size: 34rpx;
  font-weight: 600;
}
.range {
  display: flex;
  padding: 6rpx;
  background: var(--color-fill-1);
  border-radius: 20rpx;
}
.range__item {
  padding: 10rpx 22rpx;
  font-size: 24rpx;
  color: var(--color-text-secondary);
  border-radius: 15rpx;
}
.range__item--active {
  font-weight: 600;
  color: var(--color-primary);
  background: var(--color-bg-card);
  box-shadow: var(--shadow-sm);
}
.trend__legend {
  display: flex;
  gap: 36rpx;
  align-items: center;
  justify-content: center;
  padding: 16rpx 18rpx 0;
  font-size: 24rpx;
  line-height: 1;
  color: var(--color-text-secondary);
}
.trend__legend-item {
  display: flex;
  gap: 12rpx;
  align-items: center;
}
.trend__legend-mark {
  width: 20rpx;
  height: 6rpx;
  border-radius: 3rpx;
}
.trend__chart {
  height: 352rpx;
}
</style>
