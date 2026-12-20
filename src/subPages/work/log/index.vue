<template>
  <view>
    <wd-search
      v-model="queryParams.keywords"
      placeholder="搜索日志内容"
      hide-cancel
      @search="reload"
    />

    <!-- 日志列表 -->
    <view class="mt-16rpx">
      <wd-card v-for="item in logs" :key="item.id" @click="openLogDetail(item)">
        <view class="flex-start">
          <view class="flex-1">
            <view class="flex-start mt-12rpx">
              <text class="text-32rpx font-semibold">{{ item.operatorName }}</text>
              <wd-tag
                variant="plain"
                size="small"
                class="ml-16rpx"
                :type="item.status === 1 ? 'success' : 'danger'"
              >
                {{ item.status === 1 ? "成功" : "失败" }}
              </wd-tag>
            </view>
            <text class="text-24rpx color-text-secondary truncate">{{ item.title }}</text>
          </view>
        </view>

        <view class="flex gap-24rpx mt-12rpx">
          <view class="flex-start min-w-0 flex-1">
            <wd-icon name="location" size="16" class="color-text-secondary" />
            <text class="ml-8rpx text-24rpx color-text-secondary">
              {{ item.ip }} {{ item.region }}
            </text>
          </view>
        </view>

        <view class="flex-between mt-16rpx">
          <text class="text-24rpx color-text-placeholder">{{ item.createTime }}</text>
          <WorkCardAction icon="eye" @select="openLogDetail(item)" />
        </view>
      </wd-card>

      <WorkListState :state="loadMoreState" :total="total" @retry="retry" />
    </view>

    <!-- 详情弹窗 -->
    <wd-popup v-model="isDetailVisible" position="bottom" custom-class="popup-bottom">
      <view class="p-32rpx">
        <view class="popup-title">日志详情</view>
        <wd-cell-group border>
          <wd-cell title="操作标题" :value="logDetail.title" />
          <wd-cell title="操作人" :value="logDetail.operatorName" />
          <wd-cell title="操作时间" :value="logDetail.createTime" />
          <wd-cell title="状态">
            <template #value>
              <wd-tag :type="logDetail.status === 1 ? 'success' : 'danger'" size="small">
                {{ logDetail.status === 1 ? "成功" : "失败" }}
              </wd-tag>
            </template>
          </wd-cell>
          <wd-cell title="自定义内容" :value="logDetail.content || '无'" />
          <wd-cell title="IP" :value="logDetail.ip" />
          <wd-cell title="地区" :value="logDetail.region" />
          <wd-cell title="请求路径" :value="logDetail.requestUri" />
          <wd-cell title="请求方法" :value="logDetail.requestMethod" />
          <wd-cell title="浏览器" :value="logDetail.browser" />
          <wd-cell title="终端系统" :value="logDetail.os" />
          <wd-cell title="耗时(毫秒)" :value="String(logDetail.executionTime || 0)" />
          <wd-cell v-if="logDetail.errorMsg" title="错误信息" :value="logDetail.errorMsg" />
        </wd-cell-group>
        <view class="popup-actions">
          <wd-button type="info" variant="plain" block @click="isDetailVisible = false">
            关闭
          </wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script lang="ts" setup>
import { reactive, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import LogAPI, { type LogQuery, type LogItem } from "@/api/log";
import { usePagedList } from "@/composables/usePagedList";
import WorkCardAction from "@/subPages/work/components/WorkCardAction.vue";
import WorkListState from "@/subPages/work/components/WorkListState.vue";

definePage({
  name: "log",
  style: { navigationBarTitleText: "系统日志", enablePullDownRefresh: true },
});

const queryParams = reactive<LogQuery>({ pageNum: 1, pageSize: 10 });

const {
  items: logs,
  total,
  loadMoreState,
  reload,
  retry,
} = usePagedList(LogAPI.getPage, queryParams);

// 详情未加载时字段为空，展示层按可选字段读取
const logDetail = ref<Partial<LogItem>>({});
const isDetailVisible = ref(false);

function openLogDetail(item: LogItem) {
  logDetail.value = item;
  isDetailVisible.value = true;
}

onLoad(reload);
</script>

<script lang="ts">
export default { options: { styleIsolation: "shared" } };
</script>
