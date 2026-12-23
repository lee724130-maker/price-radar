import test from 'node:test';
import assert from 'node:assert/strict';
import {
  num, optionalNum, landedPrice, discountRate, shopTypeLabel, scoreOf,
  detectPlatform, parseLine, filterAndSortCandidates, bestPrice,
  DEFAULT_FILTERS, OFFICIAL_TYPES
} from '../src/utils.js';
import { validateImportedState, defaultState } from '../src/services/dataStore.js';

const make = (over = {}) => ({
  id: 'x', platform: '淘宝/天猫', shop: '测试店', title: '测试商品',
  shopType: 'normal', price: 100, coupon: 0, promotion: 0, subsidy: 0,
  shipping: 0, rating: 4.5, confirmed: true, ...over
});

test('num: 非数字/负数归零，正常数字保留', () => {
  assert.equal(num(12.5), 12.5);
  assert.equal(num('89.9'), 89.9);
  assert.equal(num(-3), 0);
  assert.equal(num('abc'), 0);
  assert.equal(num(null), 0);
  assert.equal(num(undefined), 0);
  assert.equal(num(Infinity), 0);
});

test('optionalNum: 空值返回 null，数字保留（含负数/小数）', () => {
  assert.equal(optionalNum(''), null);
  assert.equal(optionalNum(null), null);
  assert.equal(optionalNum(undefined), null);
  assert.equal(optionalNum('4.8'), 4.8);
  assert.equal(optionalNum(-1), -1);
  assert.equal(optionalNum('bad'), null);
});

test('landedPrice: 页面价 - 券 - 满减 - 补贴 + 运费，且不低于 0', () => {
  assert.equal(landedPrice(make({ price: 100, coupon: 10, promotion: 20, subsidy: 5, shipping: 8 })), 73);
  assert.equal(landedPrice(make({ price: 99.99, coupon: 0, shipping: 0 })), 99.99);
  assert.equal(landedPrice(make({ price: 10, coupon: 50 })), 0, '优惠超过页面价时到手价不应为负');
  assert.equal(landedPrice(make({ price: '', coupon: '', shipping: '' })), 0);
});

test('discountRate: 按页面价计算优惠占比，无页面价返回 0', () => {
  assert.equal(discountRate(make({ price: 100, coupon: 20 })), 0.2);
  assert.equal(discountRate(make({ price: 0, coupon: 20 })), 0);
  assert.equal(discountRate(make({ price: 100, shipping: 10 })), 0, '加运费不产生优惠');
});

test('shopTypeLabel: 已知类型映射，未知回退普通店铺', () => {
  assert.equal(shopTypeLabel('official'), '官方旗舰店');
  assert.equal(shopTypeLabel('authorized'), '品牌授权');
  assert.equal(shopTypeLabel('platform-guaranteed'), '平台正品保障');
  assert.equal(shopTypeLabel('verified'), '已鉴定');
  assert.equal(shopTypeLabel('unknown'), '普通店铺');
});

test('scoreOf: 最低价 + 高评分 + 官方店综合分高于高价普通店', () => {
  const cheapOfficial = make({ price: 100, rating: 5, shopType: 'official' });
  const expensiveNormal = make({ price: 200, rating: 3, shopType: 'normal' });
  const all = [cheapOfficial, expensiveNormal];
  assert.ok(scoreOf(cheapOfficial, all) > scoreOf(expensiveNormal, all));
  assert.ok(scoreOf(cheapOfficial, all) <= 100);
  assert.ok(scoreOf(cheapOfficial, all) >= 0);
});

test('scoreOf: 空列表或全 0 价格不崩溃，返回合理分值', () => {
  const c = make({ price: 0, rating: null, shopType: 'normal' });
  const s = scoreOf(c, [c]);
  assert.ok(Number.isInteger(s) && s >= 0 && s <= 100);
});

test('detectPlatform: 识别主流平台并回退其他', () => {
  assert.equal(detectPlatform('https://detail.tmall.com/item.htm'), '淘宝/天猫');
  assert.equal(detectPlatform('淘宝 HR 围巾'), '淘宝/天猫');
  assert.equal(detectPlatform('item.jd.com/123.html'), '京东');
  assert.equal(detectPlatform('mobile.yangkeduo.com'), '拼多多');
  assert.equal(detectPlatform('vip.com 特卖'), '唯品会');
  assert.equal(detectPlatform('得物鉴定'), '得物');
  assert.equal(detectPlatform('抖音商城'), '抖音商城');
  assert.equal(detectPlatform('某品牌官网'), '其他');
  assert.equal(detectPlatform(''), '其他');
});

test('parseLine: 解析价格/券/满减/评分/店铺/渠道类型/平台', () => {
  const c = parseLine('HR赫莲娜围巾 官方旗舰店 ¥1280 券100 满200减30 评分4.9 天猫');
  assert.equal(c.platform, '淘宝/天猫');
  assert.equal(c.shopType, 'official');
  assert.equal(c.price, 1280);
  assert.equal(c.coupon, 100);
  assert.equal(c.promotion, 30);
  assert.equal(c.rating, 4.9);
  assert.equal(c.confirmed, false, '规则解析的候选默认待确认');
  assert.equal(c.note, '本地规则解析，未核实');
  assert.ok(c.id);
});

test('parseLine: 空行返回 null，无价格时 price 为 0', () => {
  assert.equal(parseLine('   '), null);
  const c = parseLine('京东 HR围巾 自营 评分4.7');
  assert.equal(c.platform, '京东');
  assert.equal(c.price, 0);
  assert.equal(c.rating, 4.7);
});

test('filterAndSortCandidates: 默认隐藏未确认候选，按到手价升序', () => {
  const a = make({ id: 'a', price: 150, confirmed: true });
  const b = make({ id: 'b', price: 90, confirmed: true });
  const c = make({ id: 'c', price: 10, confirmed: false });
  const out = filterAndSortCandidates([a, b, c]);
  assert.deepEqual(out.map((x) => x.id), ['b', 'a']);
});

test('filterAndSortCandidates: includeUnconfirmed 可显示待确认候选', () => {
  const a = make({ id: 'a', price: 150, confirmed: true });
  const c = make({ id: 'c', price: 10, confirmed: false });
  const out = filterAndSortCandidates([a, c], { includeUnconfirmed: true });
  assert.deepEqual(out.map((x) => x.id), ['c', 'a']);
});

test('filterAndSortCandidates: discount / rating / official 组合筛选', () => {
  const items = [
    make({ id: 'deal', price: 100, coupon: 20, rating: 4.9, shopType: 'official' }),
    make({ id: 'nodiscount', price: 100, rating: 4.9, shopType: 'official' }),
    make({ id: 'lowrating', price: 100, coupon: 20, rating: 3.0, shopType: 'official' }),
    make({ id: 'normal', price: 100, coupon: 20, rating: 4.9, shopType: 'normal' })
  ];
  const out = filterAndSortCandidates(items, { discount: true, rating: true, threshold: 4.5, official: true });
  assert.deepEqual(out.map((x) => x.id), ['deal']);
});

test('filterAndSortCandidates: 四种排序方式', () => {
  const low = make({ id: 'low', price: 100, rating: 4.0, shopType: 'normal' });
  const highDiscount = make({ id: 'highDiscount', price: 200, coupon: 100, rating: 5.0, shopType: 'official' });
  const items = [low, highDiscount];

  assert.deepEqual(filterAndSortCandidates(items, { sort: 'landedAsc' }).map((x) => x.id), ['low', 'highDiscount']);
  assert.deepEqual(filterAndSortCandidates(items, { sort: 'discountDesc' }).map((x) => x.id), ['highDiscount', 'low']);
  assert.deepEqual(filterAndSortCandidates(items, { sort: 'ratingDesc' }).map((x) => x.id), ['highDiscount', 'low']);
  assert.deepEqual(filterAndSortCandidates(items, { sort: 'scoreDesc' }).map((x) => x.id), ['highDiscount', 'low']);
});

test('filterAndSortCandidates: 不修改传入数组，空筛选返回默认排序', () => {
  const items = [make({ id: 'a', price: 200 }), make({ id: 'b', price: 100 })];
  const snapshot = items.map((x) => x.id);
  const out = filterAndSortCandidates(items);
  assert.deepEqual(items.map((x) => x.id), snapshot, '原数组顺序不应被改动');
  assert.deepEqual(out.map((x) => x.id), ['b', 'a']);
  assert.equal(DEFAULT_FILTERS.sort, 'landedAsc');
  assert.equal(OFFICIAL_TYPES.length, 4);
});

test('bestPrice: 只取已确认且到手价 > 0 的最低值', () => {
  const items = [
    make({ price: 150, confirmed: true }),
    make({ price: 90, confirmed: true }),
    make({ price: 10, confirmed: false }),
    make({ price: 0, confirmed: true })
  ];
  assert.equal(bestPrice(items), 90);
  assert.equal(bestPrice([make({ confirmed: false })]), null);
  assert.equal(bestPrice([]), null);
});

test('validateImportedState: 补全字段并修正非法 activeListId', () => {
  const state = validateImportedState({
    lists: [{ id: 'l1', title: '清单1', candidates: [{ id: 'c1' }] }],
    activeListId: 'missing'
  });
  assert.equal(state.lists.length, 1);
  assert.equal(state.activeListId, 'l1');
  assert.equal(state.lists[0].query, '');
  assert.equal(state.lists[0].candidates.length, 1);
  assert.ok(state.settings);
});

test('validateImportedState: 非法结构抛错', () => {
  assert.throws(() => validateImportedState(null), /缺少 lists/);
  assert.throws(() => validateImportedState({ lists: [] }), /缺少 lists/);
});

test('defaultState: 生成单清单且默认 query 为空', () => {
  const s = defaultState();
  assert.equal(s.lists.length, 1);
  assert.equal(s.lists[0].query, '');
  assert.equal(s.activeListId, s.lists[0].id);
});
