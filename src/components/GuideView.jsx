import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BorderBeam } from 'border-beam';
import { ThinkingOrb } from 'thinking-orbs';

const QUESTIONS = [
  '相同型号，为什么价格不同？',
  '怎么计算叠券后的到手价？',
  'HR 赫莲娜围巾怎么挑才不踩坑？',
  '预算 2000 以内，哪款更值得买？'
];

const ACTIONS = [
  { id: 'pick', label: '帮我选', desc: '带上当前需求，给出选购建议' },
  { id: 'compare', label: '帮我比', desc: '添加链接，识别是否同款' },
  { id: 'wait', label: '等等再买', desc: '记录目标价，到价再提醒（本地）' }
];

export default function GuideView({ query, advice, adviceSource, adviceLoading, onAdvice, onGoCompare, openSettings }) {
  const [draft, setDraft] = useState(query || '');

  function ask(q) {
    setDraft(q);
    onAdvice(q);
  }

  return (
    <motion.div className="view-panel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="view-title">
        <h1>导购</h1>
        <p>写下用途与预算，把模糊需求变成清晰决策。</p>
      </div>

      <div className="guide-grid">
        <div className="panel guide-compose">
          <label htmlFor="guide-demand">购物需求</label>
          <textarea id="guide-demand" rows="5" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="例如：想买一条 HR 赫莲娜围巾，预算 2000 以内，优先官方渠道" />
          <div className="guide-compose-row">
            <button className="btn ghost" onClick={openSettings}>配置个人 Key</button>
            <button className="btn ghost" onClick={onGoCompare}>添加商品</button>
          </div>
          <button className="btn primary guide-ask" onClick={() => ask(draft)} disabled={adviceLoading}>
            {adviceLoading ? '正在思考…' : '帮我选 · 咨询省钱导购'}
          </button>
          <div className="guide-actions">
            {ACTIONS.map((a) => (
              <button key={a.id} className="guide-action" onClick={() => a.id === 'compare' ? onGoCompare() : ask(draft || query)}>
                <strong>{a.label}</strong><span>{a.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="panel guide-result">
          <div className="panel-head">
            <div><h2>导购回答</h2><p className="sub">来源：{adviceSource}</p></div>
            {adviceLoading && <ThinkingOrb state="searching" size={32} theme="light" color="#e8682a" aria-label="正在思考" />}
          </div>
          {adviceLoading ? (
            <div className="advice-box empty" role="status" aria-live="polite">正在整理建议…</div>
          ) : advice.length === 0 ? (
            <>
              <div className="advice-box empty">在左侧写下需求，点击「帮我选」开始。</div>
              <div className="question-chips">
                <div className="hint">试着问：</div>
                {QUESTIONS.map((q) => <button key={q} onClick={() => ask(q)}>{q}</button>)}
              </div>
            </>
          ) : (
            <BorderBeam size="line" colorVariant="sunset" theme="light" active={false}>
              <div className="advice-box">
                {advice.map((item, idx) => (
                  <div key={idx} className={`advice-item ${item.type || ''}`}>{item.text}</div>
                ))}
              </div>
            </BorderBeam>
          )}
          <div className="disclaimer">建议仅作决策参考，不代替平台页面、鉴定报告或你的最终判断。</div>
        </div>
      </div>
    </motion.div>
  );
}
