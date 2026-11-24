import request from "@/utils/request";

const LOG_BASE_URL = "/api/v1/logs";

const LogAPI = {
  /**
   * 获取日志分页列表
   */
  getPage(queryParams?: LogQuery) {
    return request<PageResult<LogItem>>({
      url: `${LOG_BASE_URL}`,
      method: "GET",
      data: queryParams,
    });
  },
};

export default LogAPI;

/**
 * 日志分页查询对象
 */
export interface LogQuery extends PageQuery {
  keywords?: string;
  createTime?: [string, string] | string;
}

/**
 * 系统日志列表项
 */
export interface LogItem {
  /** 日志ID，列表数据由后端返回，必填 */
  id: number;
  module?: number;
  actionType?: number;
  title?: string;
  content?: string;
  operatorId?: number;
  operatorName?: string;
  requestUri?: string;
  requestMethod?: string;
  ip?: string;
  region?: string;
  browser?: string;
  os?: string;
  /** 状态：0失败 1成功 */
  status?: number;
  errorMsg?: string;
  /** 执行时间(毫秒) */
  executionTime?: number;
  createTime?: string;
}
