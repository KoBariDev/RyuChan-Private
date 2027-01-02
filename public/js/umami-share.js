(function (global) {
  // 缓存前缀，后面会拼接 shareId
  const cacheKeyPrefix = 'umami-share-cache-';
  const cacheTTL = 3600_000; // 1h
  const fetchTimeout = 8000; // 请求超时 8 秒，走现有失败路径

  // 带超时的 fetch，超时抛错
  function fetchWithTimeout(url, options) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), fetchTimeout);
    return fetch(url, { ...options, signal: controller.signal }).finally(() =>
      clearTimeout(timer)
    );
  }

  async function fetchShareData(baseUrl, shareId) {
    const key = cacheKeyPrefix + shareId;
    const cached = localStorage.getItem(key);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.timestamp < cacheTTL) {
          return parsed.value;
        }
      } catch {
        localStorage.removeItem(key);
      }
    }
    const res = await fetchWithTimeout(`${baseUrl}/api/share/${shareId}`);
    if (!res.ok) {
      throw new Error('获取 Umami 分享信息失败');
    }
    const data = await res.json();
    localStorage.setItem(key, JSON.stringify({ timestamp: Date.now(), value: data }));
    return data;
  }

  /**
   * 获取 Umami 分享数据（websiteId、token）
   * @param {string} baseUrl
   * @param {string} shareId
   * @returns {Promise<{websiteId: string, token: string}>}
   */
  global.getUmamiShareData = function (baseUrl, shareId) {
    if (!global.__umamiSharePromise) {
      global.__umamiSharePromise = fetchShareData(baseUrl, shareId).catch((err) => {
        delete global.__umamiSharePromise;
        throw err;
      });
    }
    return global.__umamiSharePromise;
  };

  global.clearUmamiShareCache = function (shareId) {
    const key = cacheKeyPrefix + shareId;
    localStorage.removeItem(key);
    // 兼容旧的 key
    localStorage.removeItem('umami-share-cache');
    delete global.__umamiSharePromise;
  };

  // 带分享鉴权的 GET，401 时清 token 缓存重试一次
  async function shareFetch(baseUrl, shareId, pathAndQuery, isRetry = false) {
    const { websiteId, token } = await global.getUmamiShareData(baseUrl, shareId);
    const res = await fetchWithTimeout(`${baseUrl}/api/websites/${websiteId}${pathAndQuery}`, {
      headers: {
        'x-umami-share-token': token,
        // Umami v3 分享上下文头，缺了会 401
        'x-umami-share-context': '1'
      }
    });
    if (!res.ok) {
      if (res.status === 401 && !isRetry) {
        console.warn('[Umami] Token expired or invalid, retrying...');
        global.clearUmamiShareCache(shareId);
        return shareFetch(baseUrl, shareId, pathAndQuery, true);
      }
      throw new Error('获取统计数据失败: ' + res.status);
    }
    return res.json();
  }

  /**
   * 获取 Umami 统计数据
   * @param {string} baseUrl
   * @param {string} shareId
   * @param {object} queryParams
   * @returns {Promise<any>}
   */
  global.fetchUmamiStats = async function (baseUrl, shareId, queryParams) {
    // Umami v3 的 compare 只接受 prev|yoy，传 false 会 400；仅透传合法值
    const { compare, ...restParams } = queryParams || {};
    const params = new URLSearchParams({
      startAt: 0,
      endAt: Date.now(),
      timezone: 'Asia/Shanghai',
      ...restParams
    });
    if (compare === 'prev' || compare === 'yoy') {
      params.set('compare', compare);
    }
    return shareFetch(baseUrl, shareId, `/stats?${params.toString()}`);
  };

  /**
   * 一次请求拿全部路径的浏览量与访客数（metrics/expanded）
   * @returns {Promise<Map<string, {pageViews: number, visitors: number}>>}
   *          key 为去掉尾斜杠的路径，如 /blog/ash3
   */
  global.fetchUmamiPathMetrics = function (baseUrl, shareId, queryParams) {
    if (!global.__umamiPathMetricsPromise) {
      const params = new URLSearchParams({
        type: 'path',
        startAt: 0,
        endAt: Date.now(),
        timezone: (queryParams && queryParams.timezone) || 'Asia/Shanghai',
        limit: 1000
      });
      global.__umamiPathMetricsPromise = shareFetch(
        baseUrl,
        shareId,
        `/metrics/expanded?${params.toString()}`
      )
        .then((rows) => {
          const map = new Map();
          for (const row of Array.isArray(rows) ? rows : []) {
            // 同一路径带/不带尾斜杠是两行：浏览量相加（一次访问只记一条，不重复）；
            // 访客数只取主路径（不带尾斜杠的规范 URL）那行，相加会把同一人算两次。
            // 若只有带斜杠行，则用那行的访客数。
            const raw = String(row.name || '');
            const path = raw.replace(/\/+$/, '') || '/';
            const prev = map.get(path) || { pageViews: 0, visitors: 0, hasMain: false };
            prev.pageViews += Number(row.pageviews) || 0;
            if (!raw.endsWith('/') || path === '/') {
              prev.visitors = Number(row.visitors) || 0;
              prev.hasMain = true;
            } else if (!prev.hasMain) {
              prev.visitors = Number(row.visitors) || 0;
            }
            map.set(path, prev);
          }
          return map;
        })
        .catch((err) => {
          delete global.__umamiPathMetricsPromise;
          throw err;
        });
    }
    return global.__umamiPathMetricsPromise;
  };

  // 就绪通知：组件监听 ryuchan:umami-ready，或查 __ryuchanUmamiReady 标志
  global.__ryuchanUmamiReady = true;
  document.dispatchEvent(new CustomEvent('ryuchan:umami-ready'));
})(window);
