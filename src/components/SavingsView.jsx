import React from 'react';
import { motion } from 'framer-motion';
import { BorderBeam } from 'border-beam';
import { num, landedPrice, discountRate } from '../utils.js';

export default function SavingsView({ state, onGoCompare }) {
  const all = state.lists.reduce((acc, l) => acc.concat(l.candidates), []);
  const confirmed = all.filter((c) => c.confirmed && num(c.price) > 0);
  const deals = confirmed.filter((c) => discountRate(c) > 0).sort((a, b) => discountRate(b) - discountRate(a));
  const saved = deals.reduce((sum, c) => sum + (num(c.price) - landedPrice(c)), 0);

  return (
    <motion.div className="view-panel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="view-title">
        <h1>省钱中心</h1>
        <p>看清每笔候选的优惠力度与累计节省。</p>
      </div>

      <div className="savings-stats">
        <div className="panel stat-card"><span>累计记录节省</span><strong>¥{saved.toFixed(0)}</strong></div>
        <div className="panel stat-card"><span>发现好价</span><strong>{deals.length}</strong></div>
        <div className="panel stat-card"><span>已确认候选</span><strong>{confirmed.length}</strong></div>
        <div className="panel stat-card"><span>比价清单</span><strong>{state.lists.length}</strong></div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><h2>好价排行</h2><p className="sub">按优惠力度排序，仅统计已确认候选。</p></div>
        </div>
        {deals.length === 0 ? (
          <div className="advice-box empty">还没有好价记录。到「智能对比」添加候选并确认价格后，这里会自动统计。</div>
        ) : (
          <BorderBeam size="line" colorVariant="sunset" theme="light" active={false}>
            <div className="deal-list">
              {deals.map((c, i) => (
                <div key={c.id} className="deal-row">
                  <span className="deal-rank">{i + 1}</span>
                  <div className="deal-info">
                    <strong>{c.shop || c.platform}</strong>
                    <span>{c.title || '未填标题'}</span>
                  </div>
                  <span className="deal-discount">-{(discountRate(c) * 100).toFixed(1)}%</span>
                  <span className="deal-price">¥{landedPrice(c).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </BorderBeam>
        )}
      </div>

      <div className="notice">
        <strong>关于降价提醒：</strong>本地模式下不提供自动后台监控。云服务开通后，这里会接入目标价监控与到价提醒。
      </div>
      <button className="btn primary" onClick={onGoCompare}>去添加候选</button>
    </motion.div>
  );
}
