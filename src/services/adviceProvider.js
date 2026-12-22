function localAdvice(query, candidates) {
  const confirmed = candidates.filter((c) => c.confirmed && Number(c.price) > 0);
  const items = [];
  const isLuxury = /围巾|丝巾|赫莲娜|hr|奢侈|腕表|包|皮具/i.test(query);
  if (isLuxury) {
    items.push({ type: 'risk', text: '这类配饰属于非标品：先确认货号、材质和款式年份，再用具体型号去比价；只搜品牌词容易混入仿品和不同款式。' });
    items.push({ type: 'good', text: '正品优先级：品牌官网/专柜 > 官方旗舰店 > 平台正品保障 > 已鉴定渠道。所谓「正品百分比」没有权威来源，不要相信这类数字。' });
  } else {
    items.push({ type: '', text: '先确认具体型号、容量、版本和成色，再比较不同渠道；标题相似不代表同一件商品。' });
  }
  items.push({ type: '', text: '到手价 = 页面价 − 店铺券 − 平台满减 − 补贴/会员优惠 + 运费。把每项优惠的来源写进候选，别只看页面标价。' });
  items.push({ type: '', text: '建议再用「什么值得买」或「慢慢买」查历史价，确认当前价格是不是真的低；低价若来自非授权渠道，要额外核对售后与保修。' });
  if (confirmed.length) {
    const prices = confirmed.map((c) => {
      const landed = Number(c.price) - Number(c.coupon || 0) - Number(c.promotion || 0) - Number(c.subsidy || 0) + Number(c.shipping || 0);
      return Math.max(0, Math.round(landed * 100) / 100);
    });
    const min = Math.min.apply(null, prices);
    const max = Math.max.apply(null, prices);
    const lowest = confirmed.find((c) => {
      const landed = Number(c.price) - Number(c.coupon || 0) - Number(c.promotion || 0) - Number(c.subsidy || 0) + Number(c.shipping || 0);
      return Math.max(0, Math.round(landed * 100) / 100) === min;
    });
    items.push({ type: 'good', text: `当前清单有 ${confirmed.length} 个已确认候选；最低到手价 ¥${min.toFixed(2)}（${lowest.shop || lowest.platform}）。与最高价相差 ¥${(max - min).toFixed(2)}，但价差大时请先确认是否同规格、同渠道。` });
  } else {
    items.push({ type: 'risk', text: '当前没有已确认且填了价格的候选，因此无法给出真正的低价结论。先添加至少两个候选并确认。' });
  }
  return items;
}

export async function getAdvice({ query, candidates, settings }) {
  if (settings.endpoint && settings.model && settings.key) {
    const summary = candidates.filter((c) => c.confirmed).map((c) => {
      const landed = Number(c.price) - Number(c.coupon || 0) - Number(c.promotion || 0) - Number(c.subsidy || 0) + Number(c.shipping || 0);
      return `${c.platform} / ${c.shop || '未填店铺'} / 到手价¥${Math.max(0, landed).toFixed(2)} / 评分${c.rating == null ? '无' : c.rating}`;
    }).join('；');
    const prompt = `你是购物决策助手。用户需求：${query}。已知候选（均由用户提供，可能不完整）：${summary || '暂无'}。请给出选购要点、渠道优先级和避坑提示。不要编造任何价格、店铺或正品百分比；不确定时明确说不知道。用简体中文，分点输出，每点不超过80字。`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(settings.endpoint.replace(/\/$/, '') + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + settings.key },
        body: JSON.stringify({ model: settings.model, messages: [{ role: 'user', content: prompt }], temperature: 0.4 }),
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!text) throw new Error('返回内容为空');
      const lines = String(text).split(/\n+/).map((s) => s.replace(/^\s*[-*•\d.、)]+\s*/, '').trim()).filter(Boolean);
      return { items: lines.slice(0, 10).map((t) => ({ type: '', text: t })), source: '自定义模型' };
    } catch (err) {
      clearTimeout(timer);
      const fallback = localAdvice(query, candidates);
      fallback.unshift({ type: 'risk', text: `模型调用失败（${err.name === 'AbortError' ? '超时' : '网络或接口错误'}），已回退本地规则建议。` });
      return { items: fallback, source: '本地规则（模型失败）' };
    }
  }
  return { items: localAdvice(query, candidates), source: '本地规则' };
}

export { localAdvice };
