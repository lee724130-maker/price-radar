export const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export const optionalNum = (v) => {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function landedPrice(c) {
  const landed = num(c.price) - num(c.coupon) - num(c.promotion) - num(c.subsidy) + num(c.shipping);
  return Math.max(0, Math.round(landed * 100) / 100);
}

export function discountRate(c) {
  const price = num(c.price);
  if (price <= 0) return 0;
  return Math.max(0, (price - landedPrice(c)) / price);
}

function trustScore(type) {
  const map = { official: 100, authorized: 85, 'platform-guaranteed': 80, verified: 75, normal: 40 };
  return map[type] == null ? 40 : map[type];
}

export function shopTypeLabel(type) {
  const map = { official: '官方旗舰店', authorized: '品牌授权', 'platform-guaranteed': '平台正品保障', verified: '已鉴定', normal: '普通店铺' };
  return map[type] || '普通店铺';
}

export function scoreOf(c, all) {
  const values = all.map(landedPrice).filter((v) => v > 0);
  const min = values.length ? Math.min.apply(null, values) : 0;
  const max = values.length ? Math.max.apply(null, values) : 0;
  let priceScore = 80;
  if (max > min && landedPrice(c) > 0) {
    priceScore = 100 - ((landedPrice(c) - min) / (max - min)) * 100;
  }
  const parts = [{ value: priceScore, weight: 0.55 }];
  if (c.rating != null && c.rating > 0) parts.push({ value: Math.min(100, (c.rating / 5) * 100), weight: 0.25 });
  parts.push({ value: trustScore(c.shopType), weight: 0.2 });
  const totalWeight = parts.reduce((sum, p) => sum + p.weight, 0);
  const total = parts.reduce((sum, p) => sum + p.value * p.weight, 0);
  return Math.round(total / totalWeight);
}

export function detectPlatform(text) {
  const s = String(text || '').toLowerCase();
  if (/tmall|天猫/.test(s)) return '淘宝/天猫';
  if (/taobao|淘宝/.test(s)) return '淘宝/天猫';
  if (/jd\.com|京东/.test(s)) return '京东';
  if (/yangkeduo|pinduoduo|拼多多/.test(s)) return '拼多多';
  if (/vip\.com|唯品会/.test(s)) return '唯品会';
  if (/dewu|得物/.test(s)) return '得物';
  if (/douyin|抖音/.test(s)) return '抖音商城';
  return '其他';
}

function detectShopType(text) {
  if (/官方旗舰店|旗舰店/.test(text)) return 'official';
  if (/品牌授权|授权店/.test(text)) return 'authorized';
  if (/鉴定/.test(text)) return 'verified';
  if (/正品保障/.test(text)) return 'platform-guaranteed';
  return 'normal';
}

import { uid } from './services/dataStore.js';

export function parseLine(line) {
  const text = line.trim();
  if (!text) return null;
  const priceMatch = text.match(/[¥￥]\s*(\d+(?:\.\d{1,2})?)/) ||
    text.match(/(\d+(?:\.\d{1,2})?)\s*元/) ||
    text.match(/(?:到手价|售价|价格)[:：]?\s*(\d+(?:\.\d{1,2})?)/);
  const couponMatch = text.match(/券\s*[¥￥]?\s*(\d+(?:\.\d{1,2})?)/) ||
    text.match(/优惠券[:：]?\s*(\d+(?:\.\d{1,2})?)/);
  const promotionMatch = text.match(/满\s*\d+(?:\.\d+)?\s*减\s*(\d+(?:\.\d{1,2})?)/) ||
    text.match(/满减\s*[¥￥]?\s*(\d+(?:\.\d{1,2})?)/);
  const ratingMatch = text.match(/评分[:：]?\s*(\d(?:\.\d)?)/) || text.match(/(\d(?:\.\d)?)\s*分/);
  const shopMatch = text.match(/([^\s，,。；;]+?(?:官方旗舰店|旗舰店|专卖店|自营店|小店|店))/);
  return {
    id: uid(),
    platform: detectPlatform(text),
    shop: shopMatch ? shopMatch[1] : '',
    title: text,
    shopType: detectShopType(text),
    price: priceMatch ? Number(priceMatch[1]) : 0,
    coupon: couponMatch ? Number(couponMatch[1]) : 0,
    promotion: promotionMatch ? Number(promotionMatch[1]) : 0,
    subsidy: 0,
    shipping: 0,
    rating: ratingMatch ? Number(ratingMatch[1]) : null,
    url: '',
    note: '本地规则解析，未核实',
    source: '本地规则解析',
    confirmed: false,
    createdAt: new Date().toISOString()
  };
}

export const initialForm = {
  platform: '淘宝/天猫', shop: '', title: '', shopType: 'normal',
  price: '', coupon: '0', promotion: '0', subsidy: '0', shipping: '0',
  rating: '', url: '', note: ''
};

export const OFFICIAL_TYPES = ['official', 'authorized', 'platform-guaranteed', 'verified'];

export const DEFAULT_FILTERS = {
  includeUnconfirmed: false,
  discount: false,
  rating: false,
  threshold: 4.5,
  official: false,
  sort: 'landedAsc'
};

export function filterAndSortCandidates(candidates, filters = DEFAULT_FILTERS) {
  const f = { ...DEFAULT_FILTERS, ...filters };
  let items = candidates.slice();
  if (!f.includeUnconfirmed) items = items.filter((c) => c.confirmed);
  if (f.discount) items = items.filter((c) => discountRate(c) > 0);
  if (f.rating) items = items.filter((c) => c.rating != null && c.rating >= num(f.threshold));
  if (f.official) items = items.filter((c) => OFFICIAL_TYPES.includes(c.shopType));
  items.sort((a, b) => {
    if (f.sort === 'scoreDesc') return scoreOf(b, candidates) - scoreOf(a, candidates);
    if (f.sort === 'discountDesc') return discountRate(b) - discountRate(a);
    if (f.sort === 'ratingDesc') return (b.rating || 0) - (a.rating || 0);
    return landedPrice(a) - landedPrice(b);
  });
  return items;
}

export function bestPrice(candidates) {
  const prices = candidates.filter((c) => c.confirmed && landedPrice(c) > 0).map(landedPrice);
  return prices.length ? Math.min.apply(null, prices) : null;
}
