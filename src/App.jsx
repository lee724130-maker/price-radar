import React, { useEffect, useMemo, useRef, useState } from 'react';
import { uid, defaultState, loadState, saveState, validateImportedState } from './services/dataStore.js';
import { getAdvice } from './services/adviceProvider.js';
import { cloudConfig, isCloudReady } from './services/cloudConfig.js';
import {
  num, optionalNum, landedPrice, discountRate, detectPlatform, parseLine, initialForm,
  DEFAULT_FILTERS, filterAndSortCandidates, bestPrice
} from './utils.js';
import Discover from './components/Discover.jsx';
import CompareView from './components/CompareView.jsx';
import GuideView from './components/GuideView.jsx';
import SavingsView from './components/SavingsView.jsx';
import MineView from './components/MineView.jsx';

const VIEWS = [
  { id: 'discover', label: '发现' },
  { id: 'guide', label: '导购' },
  { id: 'compare', label: '智能对比' },
  { id: 'savings', label: '省钱中心' },
  { id: 'mine', label: '我的' }
];

export default function App() {
  const [view, setView] = useState('discover');
  const [state, setState] = useState(loadState);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [pendingSource, setPendingSource] = useState('manual');
  const [formHint, setFormHint] = useState('所有价格单位均为人民币');
  const [query, setQuery] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [advice, setAdvice] = useState([]);
  const [adviceSource, setAdviceSource] = useState('未生成');
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsForm, setSettingsForm] = useState(state.settings);
  const modalRef = useRef(null);
  const returnFocusRef = useRef(null);

  const list = state.lists.find((l) => l.id === state.activeListId) || state.lists[0];

  useEffect(() => { saveState(state); }, [state]);
  useEffect(() => { setQuery(list.query || ''); }, [state.activeListId]);
  useEffect(() => { setSettingsForm(state.settings); }, [state.settings]);

  // 设置弹窗：焦点陷阱、Esc 关闭、关闭后恢复焦点
  useEffect(() => {
    if (!settingsOpen) return;
    returnFocusRef.current = document.activeElement;
    const card = modalRef.current;
    const focusable = () => Array.from(card.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.disabled);
    (focusable().find((el) => el.tagName === 'INPUT') || focusable()[0])?.focus();
    function onKeyDown(e) {
      if (e.key === 'Escape') { e.preventDefault(); setSettingsOpen(false); return; }
      if (e.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      returnFocusRef.current?.focus?.();
    };
  }, [settingsOpen]);

  function updateList(fn) {
    setState((prev) => ({
      ...prev,
      lists: prev.lists.map((l) => (l.id === prev.activeListId ? fn(l) : l))
    }));
  }

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
    setPendingSource('manual');
    setFormHint('所有价格单位均为人民币');
  }

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (num(form.price) <= 0) {
      setFormHint('请填写大于 0 的页面价；无法确认价格时不要加入比价。');
      return;
    }
    const data = {
      platform: form.platform,
      shop: form.shop.trim(),
      title: form.title.trim(),
      shopType: form.shopType,
      price: num(form.price),
      coupon: num(form.coupon),
      promotion: num(form.promotion),
      subsidy: num(form.subsidy),
      shipping: num(form.shipping),
      rating: optionalNum(form.rating),
      url: form.url.trim(),
      note: form.note.trim()
    };
    updateList((l) => {
      const candidates = l.candidates.slice();
      if (editingId) {
        const idx = candidates.findIndex((c) => c.id === editingId);
        if (idx >= 0) candidates[idx] = { ...candidates[idx], ...data };
      } else {
        candidates.push({
          id: uid(),
          createdAt: new Date().toISOString(),
          ...data,
          source: pendingSource === 'link' ? '链接识别' : '手动填写',
          confirmed: pendingSource === 'manual'
        });
      }
      return { ...l, candidates, updatedAt: new Date().toISOString() };
    });
    resetForm();
  }

  function handleTableAction(act, id) {
    if (act === 'open') {
      const target = list.candidates.find((c) => c.id === id);
      if (target && target.url) window.open(target.url, '_blank', 'noopener');
      return;
    }
    if (act === 'delete' && !confirm('确定删除这个候选？')) return;
    if (act === 'edit') {
      const c = list.candidates.find((item) => item.id === id);
      if (!c) return;
      setForm({
        platform: c.platform, shop: c.shop || '', title: c.title || '', shopType: c.shopType,
        price: String(c.price), coupon: String(c.coupon), promotion: String(c.promotion),
        subsidy: String(c.subsidy || 0), shipping: String(c.shipping),
        rating: c.rating == null ? '' : String(c.rating), url: c.url || '', note: c.note || ''
      });
      setEditingId(id);
      setPendingSource('manual');
      setFormHint('正在编辑候选');
      return;
    }
    updateList((l) => ({
      ...l,
      candidates: l.candidates.map((c) => {
        if (c.id !== id) return c;
        if (act === 'toggle') return { ...c, confirmed: !c.confirmed };
        if (act === 'delete') return null;
        return c;
      }).filter(Boolean)
    }));
  }

  function handleParse() {
    const lines = pasteText.split(/\n+/).filter((l) => l.trim());
    if (!lines.length) { alert('请先粘贴商品文本。'); return; }
    const parsed = lines.map(parseLine).filter(Boolean);
    updateList((l) => ({ ...l, candidates: l.candidates.concat(parsed) }));
    setFormHint(`已解析 ${parsed.length} 个待确认候选，请核对价格后点「确认」。`);
  }

  function handleLink() {
    const url = linkInput.trim();
    if (!url) { alert('请先粘贴商品链接。'); return; }
    const platform = detectPlatform(url);
    setForm((f) => ({ ...f, platform, url }));
    setPendingSource('link');
    setFormHint(`已识别平台：${platform}。价格需要你从商品页填入，确认后才会参与排名。`);
  }

  function handleNewList() {
    const name = prompt('新清单名称', `新清单 ${state.lists.length + 1}`);
    if (!name || !name.trim()) return;
    const id = uid();
    setState((prev) => ({
      ...prev,
      lists: prev.lists.concat([{ id, title: name.trim(), query: '', candidates: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }]),
      activeListId: id
    }));
    setQuery('');
  }

  function handleDeleteList(targetId) {
    const id = targetId || state.activeListId;
    const target = state.lists.find((l) => l.id === id);
    if (!confirm(`确定删除清单「${target ? target.title : ''}」及其所有候选？此操作不可撤销。`)) return;
    setState((prev) => {
      if (prev.lists.length === 1) return defaultState();
      const lists = prev.lists.filter((l) => l.id !== id);
      return { ...prev, lists, activeListId: prev.activeListId === id ? lists[0].id : prev.activeListId };
    });
    setQuery('');
  }

  function selectList(id) {
    setState((prev) => ({ ...prev, activeListId: id }));
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `省钱雷达数据-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function handleImport(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = validateImportedState(JSON.parse(reader.result));
        if (!confirm('导入会覆盖当前所有清单，继续？')) return;
        setState(parsed);
        alert('导入成功');
      } catch (err) {
        alert('文件格式不正确：' + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function handleAdvice(overrideQuery) {
    const finalQuery = (overrideQuery || query || '').trim();
    if (!finalQuery) { alert('先输入想买的商品或需求。'); return; }
    setView('guide');
    setAdviceLoading(true);
    setAdvice([]);
    setAdviceSource('生成中');
    const result = await getAdvice({ query: finalQuery, candidates: list.candidates, settings: state.settings });
    setAdvice(result.items);
    setAdviceSource(result.source);
    setAdviceLoading(false);
  }

  function handleDiscoverAdvice(q) {
    const target = (typeof q === 'string' ? q : (query || '')).trim();
    if (!target) { alert('先输入想买的商品或需求。'); return; }
    handleAdvice(target);
  }

  function saveSettings() {
    setState((prev) => ({ ...prev, settings: settingsForm }));
    setSettingsOpen(false);
    alert('设置已保存在本机。');
  }

  function clearSettings() {
    const empty = { endpoint: '', model: '', key: '' };
    setSettingsForm(empty);
    setState((prev) => ({ ...prev, settings: empty }));
    alert('已清除本机模型设置。');
  }

  const visible = useMemo(
    () => filterAndSortCandidates(list.candidates, filters),
    [list.candidates, filters]
  );

  const best = useMemo(() => bestPrice(visible), [visible]);

  const stats = useMemo(() => {
    const all = state.lists.reduce((acc, l) => acc.concat(l.candidates), []);
    const confirmed = all.filter((c) => c.confirmed && num(c.price) > 0);
    const deals = confirmed.filter((c) => discountRate(c) > 0);
    const savedAmount = deals.reduce((sum, c) => sum + (num(c.price) - landedPrice(c)), 0);
    return {
      lists: state.lists.length,
      candidates: all.length,
      confirmed: confirmed.length,
      deals: deals.length,
      savedAmount
    };
  }, [state.lists]);

  const goCompare = () => setView('compare');
  const openSettings = () => setSettingsOpen(true);

  return (
    <div className="app">
      <a href="#main-content" className="skip-link">跳到主要内容</a>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">省</span>
          <div>
            <h1>省钱雷达</h1>
            <p>看清到手价，再决定在哪里买</p>
          </div>
        </div>
        <nav className="main-nav" aria-label="主导航">
          {VIEWS.map((v) => (
            <button key={v.id} className={view === v.id ? 'active' : ''} aria-current={view === v.id ? 'page' : undefined} onClick={() => setView(v.id)}>{v.label}</button>
          ))}
        </nav>
        <div className="topbar-actions">
          <span className="mode-badge" title={`应用：${cloudConfig.applicationId}`}>{isCloudReady() ? '云服务已连接' : '本地模式 · 数据仅存本机'}</span>
          <button className="btn ghost" onClick={openSettings}>模型设置</button>
        </div>
      </header>

      <main id="main-content" className="layout view-layout" tabIndex={-1}>
        {view === 'discover' && (
          <div className="full discover-wrap">
            <Discover
              query={query}
              setQuery={setQuery}
              onSearch={goCompare}
              onAdvice={handleDiscoverAdvice}
              stats={stats}
            />
          </div>
        )}

        {view === 'compare' && (
          <CompareView
            list={list}
            form={form}
            setForm={setForm}
            editingId={editingId}
            formHint={formHint}
            pasteText={pasteText}
            setPasteText={setPasteText}
            linkInput={linkInput}
            setLinkInput={setLinkInput}
            filters={filters}
            setFilters={setFilters}
            visible={visible}
            allCandidates={list.candidates}
            best={best}
            onResetForm={resetForm}
            onSubmit={handleSubmit}
            onField={setField}
            onTableAction={handleTableAction}
            onParse={handleParse}
            onLink={handleLink}
            openSettings={openSettings}
          />
        )}

        {view === 'guide' && (
          <GuideView
            query={query}
            setQuery={setQuery}
            advice={advice}
            adviceSource={adviceSource}
            adviceLoading={adviceLoading}
            onAdvice={handleAdvice}
            onGoCompare={goCompare}
            openSettings={openSettings}
          />
        )}

        {view === 'savings' && (
          <SavingsView state={state} onGoCompare={goCompare} />
        )}

        {view === 'mine' && (
          <MineView
            state={state}
            onSelectList={selectList}
            onNewList={handleNewList}
            onDeleteList={handleDeleteList}
            onExport={handleExport}
            onImport={handleImport}
            openSettings={openSettings}
            cloudReady={isCloudReady()}
            applicationId={cloudConfig.applicationId}
            onGoCompare={goCompare}
          />
        )}
      </main>

      {settingsOpen && (
        <div className="modal" onClick={(e) => { if (e.target.className === 'modal') setSettingsOpen(false); }}>
          <div className="modal-card" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="settings-title">
            <div className="modal-head">
              <h3 id="settings-title">自定义模型（可选）</h3>
              <button className="btn ghost" onClick={() => setSettingsOpen(false)}>关闭</button>
            </div>
            <p className="sub">不填写也能正常使用本地规则建议。填写后，浏览器会直接向你指定的 OpenAI 兼容接口发起请求，密钥只保存在本机。</p>
            <label>接口地址（不含 /chat/completions）
              <input type="text" value={settingsForm.endpoint} onChange={(e) => setSettingsForm((s) => ({ ...s, endpoint: e.target.value }))} placeholder="https://api.example.com/v1" />
            </label>
            <label>模型名
              <input type="text" value={settingsForm.model} onChange={(e) => setSettingsForm((s) => ({ ...s, model: e.target.value }))} placeholder="例如 gpt-4o-mini" />
            </label>
            <label>API Key
              <input type="password" value={settingsForm.key} onChange={(e) => setSettingsForm((s) => ({ ...s, key: e.target.value }))} placeholder="仅存本机，不上传" />
            </label>
            <div className="modal-actions">
              <button className="btn primary" onClick={saveSettings}>保存</button>
              <button className="btn ghost" onClick={clearSettings}>清除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
