import { computed, ref } from "vue";
import dayjs from "dayjs";
import AnalyticsAPI, { type VisitSummary, type VisitTrendPoint } from "@/api/analytics";

export function useVisitStats() {
  const summary = ref<VisitSummary>();
  const summaryFailed = ref(false);
  const trendDays = ref(7);
  const trendState = ref<"loading" | "ready" | "empty" | "error">("loading");
  const points = ref<VisitTrendPoint[]>([]);
  let summarySeq = 0;
  let trendSeq = 0;

  const chartData = computed(() => ({
    categories: points.value.map((point) => dayjs(point.date).format("MM/DD")),
    series: [
      { name: "访客数", data: points.value.map((point) => point.uv) },
      { name: "浏览量", data: points.value.map((point) => point.pv) },
    ],
  }));

  async function loadSummary() {
    const seq = ++summarySeq;
    summaryFailed.value = false;
    try {
      const data = await AnalyticsAPI.getVisitSummary();
      if (seq === summarySeq) summary.value = data;
    } catch {
      if (seq === summarySeq) summaryFailed.value = true;
    }
  }

  // 同一范围也可能连续刷新，不能只按天数判定响应是否过期
  async function loadTrend(days = trendDays.value) {
    const seq = ++trendSeq;
    const today = dayjs();
    trendDays.value = days;
    trendState.value = "loading";
    try {
      const data = await AnalyticsAPI.getVisitTrend({
        startDate: today.subtract(days - 1, "day").format("YYYY-MM-DD"),
        endDate: today.format("YYYY-MM-DD"),
      });
      if (seq !== trendSeq) return;
      points.value = data.points ?? [];
      trendState.value = points.value.length ? "ready" : "empty";
    } catch {
      if (seq === trendSeq) trendState.value = "error";
    }
  }
  return { summary, summaryFailed, trendDays, trendState, chartData, loadSummary, loadTrend };
}
