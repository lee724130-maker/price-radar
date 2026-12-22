export const STORAGE_KEY = 'priceradar.v1';

export const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

export function defaultState() {
  const id = uid();
  return {
    lists: [{
      id,
      title: '默认清单',
      query: '',
      candidates: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }],
    activeListId: id,
    settings: { endpoint: '', model: '', key: '' }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.lists) || parsed.lists.length === 0) return defaultState();
    parsed.settings = parsed.settings || { endpoint: '', model: '', key: '' };
    // 迁移：旧版本会把导购提问误写进 list.query，导致搜索框被钉死。
    // 现在 query 不再持久化，这里统一清空历史残留。
    parsed.lists = parsed.lists.map((l) => ({ ...l, query: '' }));
    if (!parsed.lists.some((l) => l.id === parsed.activeListId)) parsed.activeListId = parsed.lists[0].id;
    return parsed;
  } catch (err) {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    alert('本机存储写入失败，可能空间不足或浏览器禁用了本地存储。');
  }
}

export function validateImportedState(parsed) {
  if (!parsed || !Array.isArray(parsed.lists) || parsed.lists.length === 0) {
    throw new Error('缺少 lists 数据');
  }
  const normalized = {
    lists: parsed.lists.map((l) => ({
      id: l.id || uid(),
      title: l.title || '未命名清单',
      query: l.query || '',
      candidates: Array.isArray(l.candidates) ? l.candidates : [],
      createdAt: l.createdAt || new Date().toISOString(),
      updatedAt: l.updatedAt || new Date().toISOString()
    })),
    activeListId: parsed.activeListId || parsed.lists[0].id,
    settings: parsed.settings || { endpoint: '', model: '', key: '' }
  };
  if (!normalized.lists.some((l) => l.id === normalized.activeListId)) {
    normalized.activeListId = normalized.lists[0].id;
  }
  return normalized;
}
