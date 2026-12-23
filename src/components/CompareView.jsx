import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BorderBeam } from 'border-beam';
import { num, landedPrice, discountRate, scoreOf, shopTypeLabel, parseLine, initialForm, OFFICIAL_TYPES } from '../utils.js';

const TABS = [
  { id: 'input', label: '商品录入' },
  { id: 'table', label: '对比表' }
];

export default function CompareView({
  list, form, setForm, editingId, formHint, pasteText, setPasteText, linkInput, setLinkInput,
  filters, setFilters, visible, allCandidates, best,
  onResetForm, onSubmit, onField, onTableAction, onParse, onLink,
  openSettings
}) {
  const [tab, setTab] = useState('input');

  return (
    <motion.div className="view-panel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="view-title">
        <h1>智能对比</h1>
        <p>比较同款的规格、优惠与到手价，看清真实成本。</p>
      </div>

      <div className="sub-tabs" role="tablist" aria-label="智能对比视图">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {tab === 'input' ? (
        <div className="compare-grid">
          <div className="panel">
            <div className="panel-head">
              <div>
                <h2>添加候选商品</h2>
                <p className="sub">手动填写，或粘贴商品页文本自动识别后确认。</p>
              </div>
              <button className="btn ghost" onClick={onResetForm}>清空</button>
            </div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>平台
                <select value={form.platform} onChange={(e) => onField('platform', e.target.value)}>
                  {['淘宝/天猫', '京东', '拼多多', '唯品会', '得物', '抖音商城', '品牌官网', '线下门店', '其他'].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <label>店铺名称
                <input type="text" value={form.shop} onChange={(e) => onField('shop', e.target.value)} placeholder="例如：HR 赫莲娜官方旗舰店" />
              </label>
              <label>商品标题 / 型号
                <input type="text" value={form.title} onChange={(e) => onField('title', e.target.value)} placeholder="尽量写清货号、颜色、规格" />
              </label>
              <label>渠道类型
                <select value={form.shopType} onChange={(e) => onField('shopType', e.target.value)}>
                  <option value="normal">普通店铺</option>
                  <option value="official">官方旗舰店</option>
                  <option value="authorized">品牌授权</option>
                  <option value="platform-guaranteed">平台正品保障</option>
                  <option value="verified">已鉴定（得物/识货等）</option>
                </select>
              </label>
              <label>页面价 ¥
                <input type="number" min="0" step="0.01" value={form.price} onChange={(e) => onField('price', e.target.value)} placeholder="0.00" />
              </label>
              <label>店铺券 ¥
                <input type="number" min="0" step="0.01" value={form.coupon} onChange={(e) => onField('coupon', e.target.value)} />
              </label>
              <label>平台满减 ¥
                <input type="number" min="0" step="0.01" value={form.promotion} onChange={(e) => onField('promotion', e.target.value)} />
              </label>
              <label>补贴/会员优惠 ¥
                <input type="number" min="0" step="0.01" value={form.subsidy} onChange={(e) => onField('subsidy', e.target.value)} />
              </label>
              <label>运费 ¥
                <input type="number" min="0" step="0.01" value={form.shipping} onChange={(e) => onField('shipping', e.target.value)} />
              </label>
              <label>店铺/商品评分（0-5）
                <input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={(e) => onField('rating', e.target.value)} placeholder="如 4.8" />
              </label>
              <label className="wide">商品链接
                <input type="text" value={form.url} onChange={(e) => onField('url', e.target.value)} placeholder="粘贴商品链接，自动识别平台" />
              </label>
              <label className="wide">备注（规格、成色、保修等）
                <input type="text" value={form.note} onChange={(e) => onField('note', e.target.value)} placeholder="选填" />
              </label>
              <div className="form-actions wide">
                <button className="btn primary" type="submit">{editingId ? '更新候选' : '加入候选'}</button>
                {editingId && <button className="btn ghost" type="button" onClick={onResetForm}>取消编辑</button>}
                <span className="hint">{formHint}</span>
              </div>
            </form>
          </div>

          <div className="panel quick-input">
            <div className="panel-head">
              <div><h2>快速录入</h2><p className="sub">粘贴文本或链接，自动识别为候选</p></div>
            </div>
            <div className="paste-box">
              <label htmlFor="paste-text">批量粘贴商品文本</label>
              <textarea id="paste-text" rows="6" value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder={'示例：HR赫莲娜围巾 官方旗舰店 ¥1280 券100 评分4.9\n京东 HR围巾 899元 自营 评分4.7'} />
              <div className="paste-actions"><button className="btn" onClick={onParse}>解析为候选</button></div>
            </div>
            <div className="paste-box">
              <label htmlFor="link-input">从链接识别平台</label>
              <div className="query-row compact">
                <input id="link-input" type="text" value={linkInput} onChange={(e) => setLinkInput(e.target.value)} placeholder="粘贴商品链接" />
                <button className="btn" onClick={onLink}>识别</button>
              </div>
            </div>
            <div className="notice">
              <strong>边界：</strong>不覆盖所有线下门店；不存在「正品百分比」，改用官方/授权/保障/鉴定标识；未确认价格不参与排名。
            </div>
          </div>
        </div>
      ) : (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>比价结果</h2>
              <p className="sub">清单「{list.title}」· 共 {list.candidates.length} 个候选，当前显示 {visible.length} 个</p>
            </div>
            <label className="toggle">
              <input type="checkbox" checked={filters.includeUnconfirmed} onChange={(e) => setFilters((f) => ({ ...f, includeUnconfirmed: e.target.checked }))} />
              包含未确认
            </label>
          </div>
          <div className="filters">
            <label className="check"><input type="checkbox" checked={filters.discount} onChange={(e) => setFilters((f) => ({ ...f, discount: e.target.checked }))} /> 优惠力度最大</label>
            <label className="check"><input type="checkbox" checked={filters.rating} onChange={(e) => setFilters((f) => ({ ...f, rating: e.target.checked }))} /> 评价高（≥ <input className="mini-input" type="number" min="0" max="5" step="0.1" aria-label="评分阈值" value={filters.threshold} onChange={(e) => setFilters((f) => ({ ...f, threshold: e.target.value }))} />）</label>
            <label className="check"><input type="checkbox" checked={filters.official} onChange={(e) => setFilters((f) => ({ ...f, official: e.target.checked }))} /> 仅官方/授权渠道</label>
            <select aria-label="排序方式" value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}>
              <option value="landedAsc">到手价从低到高</option>
              <option value="scoreDesc">性价比评分从高到低</option>
              <option value="discountDesc">优惠力度从高到低</option>
              <option value="ratingDesc">评分从高到低</option>
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>平台 / 店铺</th><th>到手价</th><th>优惠</th><th>评分</th><th>渠道</th><th>性价比</th><th>状态</th><th>操作</th></tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan="8" className="empty-cell">暂无符合条件的候选，切换到「商品录入」添加，或调整筛选。</td></tr>
                ) : visible.map((c) => {
                  const isBest = best != null && c.confirmed && landedPrice(c) === best;
                  const typeClass = OFFICIAL_TYPES.includes(c.shopType) ? 'official' : 'muted';
                  return (
                    <tr key={c.id} className={isBest ? 'best' : ''}>
                      <td className="shop-cell"><strong>{c.shop || '未填店铺'}</strong><span>{c.platform} · {c.title || '未填标题'}</span></td>
                      <td><span className="price">¥{landedPrice(c).toFixed(2)}</span><br /><span className="hint">页面 ¥{num(c.price).toFixed(2)}</span></td>
                      <td><span className="discount">{(discountRate(c) * 100).toFixed(1)}%</span><br /><span className="hint">券¥{num(c.coupon).toFixed(0)} 满减¥{num(c.promotion).toFixed(0)}</span></td>
                      <td>{c.rating == null ? '—' : c.rating}</td>
                      <td><span className={`tag ${typeClass}`}>{shopTypeLabel(c.shopType)}</span></td>
                      <td><strong>{scoreOf(c, allCandidates)}</strong><br /><span className="hint">满分100</span></td>
                      <td><span className={`tag ${c.confirmed ? '' : 'warn'}`}>{c.confirmed ? '已确认' : '待确认'}</span><br /><span className="hint">{c.source}</span></td>
                      <td>
                        <div className="row-actions">
                          <button className="btn small ghost" onClick={() => onTableAction('toggle', c.id)}>{c.confirmed ? '取消确认' : '确认'}</button>
                          <button className="btn small ghost" onClick={() => onTableAction('edit', c.id)}>编辑</button>
                          <button className="btn small ghost" disabled={!c.url} onClick={() => onTableAction('open', c.id)}>打开</button>
                          <button className="btn small ghost" onClick={() => onTableAction('delete', c.id)}>删除</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="summary">
            {best != null ? (
              <>当前最低到手价：<strong>¥{best.toFixed(2)}</strong>（{visible.find((c) => c.confirmed && landedPrice(c) === best)?.shop || '未填店铺'}）。性价比评分仅用于排序，不代表正品保障。</>
            ) : '还没有已确认且填写了价格的候选。'}
          </div>
        </div>
      )}
    </motion.div>
  );
}
