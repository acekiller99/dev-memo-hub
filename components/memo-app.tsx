'use client';

import React, { useState, useEffect } from 'react';
import { 
  Wand2, Save, Download, Search, LayoutDashboard, Plus, 
  Lightbulb, Bug, BookOpen, Users, CircleDashed, CheckCircle, 
  Link, X, Clock, Settings, Tag, Cpu, Globe, Database, Copy, RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Memo = {
  id: string;
  rawNote: string;
  suggestedTitle: string;
  summary: string;
  memoType: string;
  status: string;
  moduleName: string;
  customerName: string;
  environmentName: string;
  reproSteps: string[];
  keyPoints: string[];
  actionItems: string[];
  risks: string[];
  tags: string[];
  keywords: string[];
  confluencePageId?: string;
  confluencePageTitle?: string;
  confluencePageUrl?: string;
  createdAt: string;
  updatedAt: string;
};

const defaultMemo: Memo = {
  id: '',
  rawNote: '',
  suggestedTitle: '',
  summary: '',
  memoType: 'Task',
  status: 'Draft',
  moduleName: '',
  customerName: '',
  environmentName: '',
  reproSteps: [],
  keyPoints: [],
  actionItems: [],
  risks: [],
  tags: [],
  keywords: [],
  createdAt: '',
  updatedAt: ''
};

const filters = [
  { label: 'All', icon: LayoutDashboard },
  { label: 'Draft', icon: CircleDashed },
  { label: 'Unfinished', icon: Clock },
  { label: 'Ready', icon: CheckCircle },
  { label: 'Bug', icon: Bug },
  { label: 'Meeting', icon: Users },
  { label: 'Investigation', icon: Search },
  { label: 'Knowledge', icon: BookOpen }
];

export default function MemoHub() {
  const [memos, setMemos] = useState<Memo[]>([]);
  const [currentMemo, setCurrentMemo] = useState<Memo>({ ...defaultMemo, id: Date.now().toString() });
  const [activeFilter, setActiveFilter] = useState('All');
  const [isOrganizing, setIsOrganizing] = useState(false);
  const [isSearchingConfluence, setIsSearchingConfluence] = useState(false);
  const [showConfluenceModal, setShowConfluenceModal] = useState(false);
  const [confluenceResults, setConfluenceResults] = useState<any[]>([]);
  
  useEffect(() => {
    const saved = localStorage.getItem('dev_memo_hub');
    if (saved) {
      try {
        setMemos(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const saveMemos = (newMemos: Memo[]) => {
    setMemos(newMemos);
    localStorage.setItem('dev_memo_hub', JSON.stringify(newMemos));
  };

  const handleNewMemo = () => {
    setCurrentMemo({ ...defaultMemo, id: Date.now().toString(), createdAt: new Date().toISOString() });
  };

  const handleSaveMemo = () => {
    const isExisting = memos.find(m => m.id === currentMemo.id);
    let updated;
    const now = new Date().toISOString();
    
    if (isExisting) {
      updated = memos.map(m => m.id === currentMemo.id ? { ...currentMemo, updatedAt: now } : m);
    } else {
      updated = [{ ...currentMemo, createdAt: currentMemo.createdAt || now, updatedAt: now }, ...memos];
    }
    
    saveMemos(updated);
    alert('Memo saved successfully!');
  };

  const handleOrganize = async () => {
    if (!currentMemo.rawNote.trim()) {
      alert("Please enter some raw notes first.");
      return;
    }

    setIsOrganizing(true);
    try {
      const res = await fetch('/api/organize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawNote: currentMemo.rawNote })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to organize');
      
      setCurrentMemo(prev => ({
        ...prev,
        suggestedTitle: data.suggestedTitle || prev.suggestedTitle,
        summary: data.summary || prev.summary,
        memoType: data.memoType || prev.memoType,
        status: data.status || prev.status,
        reproSteps: data.reproSteps || prev.reproSteps,
        keyPoints: data.keyPoints || prev.keyPoints,
        actionItems: data.actionItems || prev.actionItems,
        risks: data.risks || prev.risks,
        tags: data.tags || prev.tags,
        keywords: data.keywords || prev.keywords,
      }));
    } catch (err: any) {
      alert('Error organizing note: ' + err.message);
    } finally {
      setIsOrganizing(false);
    }
  };

  const handleSearchConfluence = () => {
    setShowConfluenceModal(true);
    setIsSearchingConfluence(true);
    
    // Mocking an API call to Confluence
    setTimeout(() => {
      const query = (currentMemo.suggestedTitle + " " + currentMemo.keywords.join(" ")).trim();
      setConfluenceResults([
        { id: '1', title: 'Service Interruption Runbook', space: 'Engineering (ENG)', snippet: 'Steps to debug and resolve service down situations.' },
        { id: '2', title: 'Q3 Product Roadmap Settings', space: 'Product (PROD)', snippet: 'Details on upcoming features for Q3.' },
        { id: '3', title: 'User Authentication Module Docs', space: 'Engineering (ENG)', snippet: 'Architecture of the new auth system.' },
        { id: '4', title: 'Customer Onboarding Steps', space: 'Support (SUP)', snippet: 'How to onboard enterprise customers.' },
        { id: '5', title: 'Database Migration Strategy', space: 'DevOps (OPS)', snippet: 'Zero downtime migration process.' },
      ]);
      setIsSearchingConfluence(false);
    }, 1000);
  };

  const attachConfluencePage = (page: any) => {
    setCurrentMemo(prev => ({
      ...prev,
      confluencePageId: page.id,
      confluencePageTitle: page.title,
      confluencePageUrl: `https://company.atlassian.net/wiki/spaces/${page.space.split(' ')[0]}/pages/${page.id}`
    }));
    setShowConfluenceModal(false);
  };

  const updateField = (field: keyof Memo, value: any) => {
    setCurrentMemo(prev => ({ ...prev, [field]: value }));
  };

  const handleExport = () => {
    const textBlob = new Blob([JSON.stringify(currentMemo, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(textBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Memo-${currentMemo.suggestedTitle || currentMemo.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredMemos = memos.filter(m => {
    if (activeFilter === 'All') return true;
    if (['Draft', 'Unfinished', 'Ready'].includes(activeFilter)) return m.status === activeFilter;
    if (['Bug', 'Meeting', 'Investigation', 'Knowledge'].includes(activeFilter)) return m.memoType === activeFilter;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#f3f2f1] text-[#323130] font-sans flex flex-col overflow-hidden">
      {/* Top Header */}
      <header className="h-12 bg-[#0078d4] flex items-center justify-between px-4 text-white shadow-sm shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="font-semibold text-lg flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"/></svg>
            Dev Memo Hub
          </h1>
          <div className="flex gap-1 ml-4">
            <button onClick={handleNewMemo} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-sm transition-colors flex items-center gap-2">
              <span className="text-lg">+</span> New Memo
            </button>
            <button onClick={handleOrganize} disabled={isOrganizing} className="px-3 py-1 bg-[#107c10] hover:bg-[#0b5a0b] rounded text-sm transition-colors flex items-center gap-2 disabled:opacity-50">
              {isOrganizing ? <RefreshCw className="w-4 h-4 animate-spin" /> : null} AI Organize
            </button>
            <button onClick={handleSaveMemo} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-sm transition-colors flex items-center gap-2">
              Save Draft
            </button>
            <button onClick={handleSearchConfluence} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-sm transition-colors flex items-center gap-2">
              Search Confluence
            </button>
            <button onClick={handleExport} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-sm transition-colors flex items-center gap-2">
              Export Draft
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <div className="w-8 h-8 rounded-full bg-[#edebe9] text-[#0078d4] flex items-center justify-center font-bold">
            US
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-48 bg-white border-r border-[#edebe9] py-4 px-2 flex flex-col gap-1 overflow-y-auto shrink-0">
          <div className="px-3 text-[11px] font-semibold text-[#605e5d] uppercase tracking-wider mb-2">Filters</div>
          {filters.map(filter => {
            let count = 0;
            if (filter.label === 'All') count = memos.length;
            else if (['Draft', 'Unfinished', 'Ready'].includes(filter.label)) {
              count = memos.filter(m => m.status === filter.label).length;
            } else {
              count = memos.filter(m => m.memoType === filter.label).length;
            }
            return (
              <button
                key={filter.label}
                onClick={() => setActiveFilter(filter.label)}
                className={`flex w-full items-center justify-between px-3 py-2 rounded-md text-sm transition-colors ${activeFilter === filter.label ? 'bg-[#f3f2f1] text-[#0078d4] font-medium' : 'hover:bg-[#f3f2f1] text-[#323130] font-normal'}`}
              >
                <div className="flex items-center gap-3">
                  <filter.icon className="w-4 h-4" />
                  <span>{filter.label}</span>
                </div>
                {count > 0 && (
                  <span className={`text-xs px-1.5 rounded font-medium ${filter.label === 'Unfinished' ? 'bg-[#fed9cc] text-[#a4262c]' : 'bg-[#edebe9] text-[#605e5d]'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
          
          {/* Workspace two columns */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 flex-1 overflow-hidden min-h-0">
            {/* Left Column: Raw Input & Metadata */}
            <section className="flex flex-col bg-white rounded-lg shadow-sm border border-[#edebe9] overflow-hidden">
              <div className="p-3 border-b border-[#edebe9] bg-[#faf9f8] flex justify-between items-center">
                <h2 className="font-semibold text-sm">Raw Note Editor</h2>
                <span className="text-[10px] text-[#605e5d] uppercase tracking-wider">Unstructured Input</span>
              </div>
              <div className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#605e5d]">Date</label>
                    <input type="date" value={currentMemo.createdAt ? new Date(currentMemo.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]} onChange={(e) => updateField('createdAt', e.target.value)} className="border border-[#edebe9] rounded px-2 py-1 text-xs outline-none focus:border-[#0078d4]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#605e5d]">Type</label>
                    <select value={currentMemo.memoType} onChange={(e) => updateField('memoType', e.target.value)} className="border border-[#edebe9] rounded px-2 py-1 text-xs outline-none focus:border-[#0078d4]">
                      {['Bug', 'Meeting', 'Investigation', 'Setup', 'Knowledge', 'Task'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#605e5d]">Status</label>
                    <select value={currentMemo.status} onChange={(e) => updateField('status', e.target.value)} className="border border-[#edebe9] rounded px-2 py-1 text-xs outline-none focus:border-[#0078d4]">
                      {['Draft', 'Unfinished', 'Action Needed', 'Ready', 'Resolved'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#605e5d]">Module</label>
                    <input type="text" placeholder="e.g. Auth Service" value={currentMemo.moduleName} onChange={(e) => updateField('moduleName', e.target.value)} className="border border-[#edebe9] rounded px-2 py-1 text-xs outline-none focus:border-[#0078d4]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#605e5d]">Customer</label>
                    <input type="text" placeholder="Internal/External" value={currentMemo.customerName} onChange={(e) => updateField('customerName', e.target.value)} className="border border-[#edebe9] rounded px-2 py-1 text-xs outline-none focus:border-[#0078d4]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-medium text-[#605e5d]">Environment</label>
                    <input type="text" placeholder="Prod/Staging/Dev" value={currentMemo.environmentName} onChange={(e) => updateField('environmentName', e.target.value)} className="border border-[#edebe9] rounded px-2 py-1 text-xs outline-none focus:border-[#0078d4]" />
                  </div>
                </div>
                <textarea 
                  value={currentMemo.rawNote}
                  onChange={(e) => updateField('rawNote', e.target.value)}
                  className="flex-1 w-full border border-[#edebe9] rounded p-3 text-sm font-mono leading-relaxed resize-none outline-none focus:border-[#0078d4]"
                  placeholder="e.g. debugging session: db timeout around 4pm. user said they clicked 'export'. checked logs, saw exception in report builder. probably missing index on transactions table. action: add index tomorrow and run tests. risk: might lock table."
                />
              </div>
            </section>

            {/* Right Column: AI Structured Result */}
            <section className="flex flex-col bg-white rounded-lg shadow-sm border border-[#edebe9] overflow-hidden">
               <div className="p-3 border-b border-[#edebe9] bg-[#faf9f8] flex justify-between items-center">
                 <h2 className="font-semibold text-sm text-[#0078d4]">AI Structured Result</h2>
                 <div className="flex gap-2">
                   <span className="text-[10px] border border-[#dff6dd] bg-[#dff6dd] text-[#107c10] px-2 py-0.5 rounded font-medium">Editable</span>
                 </div>
               </div>
               
               <div className="p-4 flex-1 overflow-y-auto space-y-4">
                 
                 <div>
                   <div className="flex items-center justify-between mb-1">
                     <label className="text-[11px] font-semibold text-[#605e5d] uppercase tracking-tighter mb-1 block">Suggested Title</label>
                   </div>
                   <input type="text" value={currentMemo.suggestedTitle} onChange={(e) => updateField('suggestedTitle', e.target.value)} className="w-full font-medium border-b border-dashed border-[#edebe9] text-sm py-1 outline-none" placeholder="Untitled Memo" />
                 </div>

                 <div>
                   <label className="text-[11px] font-semibold text-[#605e5d] uppercase tracking-tighter mb-1 block">Summary</label>
                   <textarea value={currentMemo.summary} onChange={(e) => updateField('summary', e.target.value)} className="w-full text-xs text-[#323130] leading-relaxed border border-transparent hover:border-[#edebe9] focus:border-[#0078d4] rounded px-2 py-1 outline-none resize-none min-h-[60px]" placeholder="AI will generate a summary." />
                 </div>

                 {currentMemo.confluencePageId && (
                    <div className="bg-[#f3f2f1] rounded border border-[#edebe9] p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-semibold text-[#323130] uppercase tracking-tighter block">Linked Confluence Docs</span>
                        <button onClick={() => updateField('confluencePageId', '')} className="text-[#605e5d] hover:text-[#a4262c]"><X className="w-3 h-3"/></button>
                      </div>
                      <a href={currentMemo.confluencePageUrl} target="_blank" rel="noreferrer" className="text-xs text-[#0078d4] underline block">
                        {currentMemo.confluencePageTitle}
                      </a>
                    </div>
                 )}

                 <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-semibold text-[#605e5d] uppercase tracking-tighter mb-1 block">Key Points</label>
                    <ul className="text-xs list-disc list-inside space-y-1 text-[#323130]">
                      {currentMemo.keyPoints.length === 0 && <li className="text-[#605e5d] italic !list-none">No key points.</li>}
                      {currentMemo.keyPoints.map((point, idx) => (
                        <li key={idx} className="flex gap-2 group">
                          <input className="flex-1 border-none bg-transparent outline-none p-0 focus:ring-0" value={point} onChange={(e) => {
                            const newArr = [...currentMemo.keyPoints];
                            newArr[idx] = e.target.value;
                            updateField('keyPoints', newArr);
                          }}/>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-[#605e5d] uppercase tracking-tighter mb-1 block">Action Items</label>
                    <ul className="text-xs space-y-1">
                      {currentMemo.actionItems.length === 0 && <li className="text-[#605e5d] italic">No action items.</li>}
                      {currentMemo.actionItems.map((item, idx) => (
                        <li key={idx} className="flex gap-2 text-[#323130]">
                          <input type="checkbox" className="mt-0.5" />
                          <input className="flex-1 border-none bg-transparent outline-none p-0 focus:ring-0" value={item} onChange={(e) => {
                            const newArr = [...currentMemo.actionItems];
                            newArr[idx] = e.target.value;
                            updateField('actionItems', newArr);
                          }}/>
                        </li>
                      ))}
                    </ul>
                  </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-semibold text-[#605e5d] uppercase tracking-tighter mb-1 block">Reproducible Steps</label>
                    <ol className="text-xs list-decimal list-inside space-y-1 text-[#323130]">
                      {currentMemo.reproSteps.length === 0 && <li className="text-[#605e5d] italic list-none">No steps available.</li>}
                      {currentMemo.reproSteps.map((step, idx) => (
                         <li key={idx}>
                          <input className="inline-block w-[calc(100%-1.5rem)] ml-1 border-none bg-transparent outline-none p-0 focus:ring-0" value={step} onChange={(e) => {
                            const newArr = [...currentMemo.reproSteps];
                            newArr[idx] = e.target.value;
                            updateField('reproSteps', newArr);
                          }}/>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="p-2 bg-[#fff4ce] border-l-4 border-[#ffb900] rounded">
                    <label className="text-[11px] font-semibold text-[#323130] uppercase tracking-tighter mb-1 block">Risks / Gotchas</label>
                    <ul className="space-y-1 text-xs text-[#323130]">
                      {currentMemo.risks.length === 0 && <li className="text-[#605e5d] italic">No risks identified.</li>}
                      {currentMemo.risks.map((item, idx) => (
                        <li key={idx} className="flex gap-2">
                           <input className="flex-1 border-none bg-transparent outline-none p-0 focus:ring-0" value={item} onChange={(e) => {
                            const newArr = [...currentMemo.risks];
                            newArr[idx] = e.target.value;
                            updateField('risks', newArr);
                          }}/>
                        </li>
                      ))}
                    </ul>
                  </div>
                 </div>

                 <div className="pt-2">
                   <label className="text-[11px] font-semibold text-[#605e5d] uppercase tracking-tighter mb-1 block">Related Keywords & Tags</label>
                   <div className="flex flex-wrap gap-1">
                     {currentMemo.tags.map(tag => (
                       <span key={tag} className="bg-[#f3f2f1] text-[10px] px-2 py-0.5 rounded-full border border-[#edebe9]">
                         {tag}
                       </span>
                     ))}
                     {currentMemo.keywords.map(kw => (
                       <span key={kw} className="bg-[#f3f2f1] text-[10px] px-2 py-0.5 rounded-full border border-[#edebe9] border-dashed">
                         {kw}
                       </span>
                     ))}
                     {currentMemo.tags.length === 0 && currentMemo.keywords.length === 0 && <span className="text-[10px] text-[#605e5d] italic">None</span>}
                   </div>
                 </div>

               </div>
            </section>
          </div>

          {/* Memo History Table */}
          <section className="h-48 bg-white rounded-lg shadow-sm border border-[#edebe9] flex flex-col shrink-0 overflow-hidden">
            <div className="p-2 border-b border-[#edebe9] bg-[#faf9f8] flex justify-between items-center">
              <h2 className="font-semibold text-xs px-2">Recent Memo History</h2>
              <div className="flex gap-2">
                <input type="text" placeholder="Search history..." className="text-xs border border-[#edebe9] px-2 py-1 rounded w-48 outline-none focus:border-[#0078d4]" />
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#faf9f8] text-[#605e5d] sticky top-0">
                  <tr>
                    <th className="p-2 font-medium border-b border-[#edebe9]">Title</th>
                    <th className="p-2 font-medium border-b border-[#edebe9]">Type</th>
                    <th className="p-2 font-medium border-b border-[#edebe9]">Status</th>
                    <th className="p-2 font-medium border-b border-[#edebe9]">Updated Date</th>
                    <th className="p-2 font-medium border-b border-[#edebe9]">Confluence Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edebe9]">
                  {filteredMemos.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-[#605e5d]">
                        <div className="flex flex-col items-center gap-2">
                          <p>No memos found matching this filter.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredMemos.map(memo => (
                      <tr 
                        key={memo.id} 
                        onClick={() => setCurrentMemo(memo)}
                        className={`hover:bg-[#f3f2f1] cursor-pointer transition-colors ${currentMemo.id === memo.id ? 'bg-[#f3f2f1]' : ''}`}
                      >
                        <td className="p-2 font-medium text-[#0078d4]">{memo.suggestedTitle || 'Untitled Memo'}</td>
                        <td className="p-2">{memo.memoType}</td>
                        <td className="p-2">
                          <span className={`px-1.5 rounded ${
                            memo.status === 'Ready' ? 'bg-[#dff6dd] text-[#107c10]' :
                            memo.status === 'Action Needed' ? 'bg-[#fff4ce] text-[#323130]' :
                            memo.status === 'Unfinished' ? 'bg-[#fde7e9] text-[#a4262c]' :
                            'bg-[#edebe9] text-[#323130]'
                          }`}>
                            {memo.status}
                          </span>
                        </td>
                        <td className="p-2 text-[#605e5d]">{new Date(memo.updatedAt || memo.createdAt).toLocaleDateString()}</td>
                        <td className="p-2 text-[#0078d4] underline">
                          {memo.confluencePageTitle ? memo.confluencePageTitle : <span className="text-[#605e5d] no-underline">—</span>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

        </main>
      </div>

      {/* Confluence Search Modal */}
      <AnimatePresence>
        {showConfluenceModal && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center p-8 z-50">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-lg shadow-2xl w-[500px] flex flex-col border border-[#edebe9] max-h-[85vh]"
            >
              <div className="p-4 border-b border-[#edebe9] flex justify-between items-center bg-[#faf9f8] rounded-t-lg">
                <h3 className="font-bold text-[#323130]">Link to Confluence Page</h3>
                <button onClick={() => setShowConfluenceModal(false)} className="text-[#605e5d] text-lg hover:text-black transition-colors">
                  &times;
                </button>
              </div>
              
              <div className="p-4 flex flex-col gap-4 overflow-y-auto">
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    defaultValue={(currentMemo.suggestedTitle + " " + currentMemo.keywords.join(" ")).trim()}
                    className="flex-1 border border-[#edebe9] rounded px-3 py-2 text-sm outline-none focus:border-[#0078d4]"
                    placeholder="Search docs..."
                  />
                  <button className="bg-[#0078d4] hover:bg-[#005a9e] transition-colors text-white px-4 py-2 rounded text-sm font-medium">Search</button>
                </div>

                {isSearchingConfluence ? (
                  <div className="py-12 flex flex-col items-center justify-center text-[#605e5d]">
                    <RefreshCw className="w-8 h-8 animate-spin text-[#0078d4] mb-4" />
                    <p className="text-sm">Querying Confluence APIs...</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {confluenceResults.map(res => (
                      <div key={res.id} className="p-3 border border-[#edebe9] rounded hover:border-[#0078d4] cursor-pointer group" onClick={() => attachConfluencePage(res)}>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="text-sm font-semibold text-[#0078d4]">{res.title} <span className="text-[10px] text-[#605e5d] ml-1 font-normal bg-[#f3f2f1] px-1 rounded">{res.space}</span></div>
                            <div className="text-[11px] text-[#605e5d] mt-1">{res.snippet}</div>
                          </div>
                          <button className="text-[11px] bg-[#f3f2f1] px-2 py-1 rounded group-hover:bg-[#0078d4] group-hover:text-white transition-colors">Link</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-4 bg-[#faf9f8] border-t border-[#edebe9] text-right rounded-b-lg shrink-0">
                <button onClick={() => setShowConfluenceModal(false)} className="px-4 py-2 text-sm font-medium text-[#605e5d] hover:bg-[#edebe9] rounded transition-colors">Cancel</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
