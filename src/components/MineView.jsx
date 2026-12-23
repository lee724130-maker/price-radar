import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { BorderBeam } from 'border-beam';
import { num } from '../utils.js';

export default function MineView({
  state, onSelectList, onNewList, onDeleteList, onExport, onImport,
  openSettings, cloudReady, applicationId, onGoCompare
}) {
  const fileRef = useRef(null);
  const all = state.lists.reduce((acc, l) => acc.concat(l.candidates), []);
  const confirmed = all.filter((c) => c.confirmed && num(c.price) > 0);

  return (
    <motion.div className="view-panel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="view-title">
        <h1>我的</h1>
        <p>管理清单、数据与偏好，全部保存在这台设备上。</p>
      </div>

      <div className="mine-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>比价清单</h2>
              <p className="sub">共 {state.lists.length} 个清单 · 点击切换当前清单</p>
            </div>
            <button className="btn primary" onClick={onNewList}>＋ 新建清单</button>
          </div>
          <div className="list-manager">
            {state.lists.map((l) => (
              <div key={l.id} className={`list-item ${l.id === state.activeListId ? 'active' : ''}`}>
                <button className="list-select" onClick={() => onSelectList(l.id)}>
                  <strong>{l.title}</strong>
                  <span>{l.candidates.length} 个候选 · 更新于 {l.updatedAt ? new Date(l.updatedAt).toLocaleDateString('zh-CN') : '—'}</span>
                </button>
                <button className="list-del" title="删除清单" aria-label={`删除清单「${l.title}」`} onClick={() => onDeleteList(l.id)}>×</button>
              </div>
            ))}
          </div>
          <button className="btn" onClick={onGoCompare}>管理当前清单候选 →</button>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div><h2>数据管理</h2><p className="sub">本地模式下，数据只存在本机浏览器</p></div>
          </div>
          <BorderBeam size="line" colorVariant="sunset" theme="light" active={false}>
            <div className="mine-data-stats">
              <div><strong>{state.lists.length}</strong><span>清单</span></div>
              <div><strong>{all.length}</strong><span>候选</span></div>
              <div><strong>{confirmed.length}</strong><span>已确认</span></div>
            </div>
          </BorderBeam>
          <div className="mine-actions">
            <button className="btn" onClick={onExport}>导出数据（JSON）</button>
            <button className="btn" onClick={() => fileRef.current && fileRef.current.click()}>导入数据</button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={onImport} />
            <button className="btn" onClick={openSettings}>自定义模型设置</button>
          </div>
          <div className="notice">
            <strong>运行状态：</strong>{cloudReady ? '云服务已连接，数据可跨设备保存。' : '本地模式，数据仅存本机浏览器。'} 应用 ID：{applicationId}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
