import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

const categories = ['服饰配饰', '手机通讯', '电脑办公', '影音耳机', '摄影器材', '厨房家电', '家居日用'];

const scenarios = [
  { title: '围巾配饰', desc: '货号、材质与渠道，一起看清', query: '围巾 配饰' },
  { title: '数码家电', desc: '型号、版本与到手价，一起考虑', query: '数码 家电' },
  { title: '家居咖啡角', desc: '设备、耗材与长期使用成本', query: '咖啡机' }
];

const guideQuestions = [
  '相同型号，为什么价格不同？',
  '怎么计算叠券后的到手价？'
];

export default function Discover({ query, setQuery, onSearch, onAdvice, stats }) {
  const inputRef = useRef(null);
  const [mode, setMode] = useState('search');

  function pick(value) {
    setQuery(value);
    if (inputRef.current) inputRef.current.focus();
  }

  function submitSearch() {
    if (mode === 'advice') {
      onAdvice();
      return;
    }
    onSearch();
  }

  return (
    <motion.section
      className="discover"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div className="update-banner" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
        <span className="update-pill">本地模式</span>
        <strong>省钱雷达 · 当前版本</strong>
        <span>数据保存在本机浏览器；云服务开通后可切换为跨设备保存。</span>
      </motion.div>

      <div className="discover-head">
        <h1>购物发现</h1>
        <div className="search-area">
          <div className="search-tabs" role="group" aria-label="搜索模式">
            <button className={mode === 'search' ? 'active' : ''} aria-pressed={mode === 'search'} onClick={() => setMode('search')}>搜商品</button>
            <button className={mode === 'advice' ? 'active' : ''} aria-pressed={mode === 'advice'} onClick={() => setMode('advice')}>问导购</button>
          </div>
          <div className="search-box">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input
              ref={inputRef}
              type="text"
              aria-label="搜索商品或输入购物需求"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submitSearch(); }}
              placeholder="搜索商品，例如：降噪耳机、27 英寸显示器、HR 赫莲娜围巾"
            />
            <button className="search-btn" onClick={submitSearch}>{mode === 'advice' ? '问导购' : '搜索商品'}</button>
          </div>
        </div>
        <button className="my-list-btn" onClick={onSearch}>我的对比清单 <span>›</span></button>
      </div>

      <div className="discover-grid">
        <aside className="category-rail">
          <h2>商品分类</h2>
          {categories.map((cat) => (
            <button key={cat} onClick={() => pick(cat)}>
              <span>{cat}</span><span className="chev">›</span>
            </button>
          ))}
        </aside>

        <motion.div
          className="hero-card"
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.12, duration: 0.5 }}
        >
          <div className="lens lens-a" />
          <div className="lens lens-b" />
          <div className="hero-content">
            <h2>想买什么，<br />先比一比？</h2>
            <p>到手价、评价与渠道，一起考虑。</p>
            <button onClick={onAdvice}>问省钱导购 ↗</button>
          </div>
        </motion.div>

        <motion.aside
          className="guide-card"
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.18, duration: 0.45 }}
        >
          <div className="guide-head">
            <span className="guide-avatar">省</span>
            <div><strong>省钱助手</strong><span>选购问题，随时问我</span></div>
          </div>
          {guideQuestions.map((q) => (
            <button key={q} onClick={() => onAdvice(q)}>{q} <span>›</span></button>
          ))}
          <button className="guide-primary" onClick={onAdvice}>进入导购对话 →</button>
        </motion.aside>
      </div>

      <div className="scenario-section">
        <h2>按使用场景挑</h2>
        <div className="scenario-grid">
          {scenarios.map((s, i) => (
            <motion.button
              key={s.title}
              className="scenario-card"
              onClick={() => pick(s.query)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.06, duration: 0.4 }}
              whileHover={{ y: -3 }}
            >
              <span className="scenario-badge">{i + 1}</span>
              <strong>{s.title}</strong>
              <span>{s.desc}</span>
              <span className="scenario-arrow">↗</span>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="record-section">
        <h2>我的购物记录</h2>
        <div className="stat-grid">
          <div><strong>{stats.lists}</strong><span>比价清单</span></div>
          <div><strong>{stats.candidates}</strong><span>候选商品</span></div>
          <div><strong>{stats.confirmed}</strong><span>已确认</span></div>
          <div><strong>{stats.deals}</strong><span>发现好价</span></div>
        </div>
        <div className="saved-line">累计记录节省 <strong>¥{stats.savedAmount.toFixed(0)}</strong></div>
      </div>
    </motion.section>
  );
}
