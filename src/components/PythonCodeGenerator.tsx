/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { PythonCodeTemplates } from './pythonCodeTemplates';
import { Copy, Check, FileText, Blocks, Terminal, Shield, Cpu } from 'lucide-react';

export default function PythonCodeGenerator() {
  const [activeFileIndex, setActiveFileIndex] = useState<number>(0);
  const [copiedMap, setCopiedMap] = useState<Record<string, boolean>>({});

  const activeTemplate = PythonCodeTemplates[activeFileIndex];

  const handleCopyCode = async (filename: string, codeText: string) => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopiedMap((prev) => ({ ...prev, [filename]: true }));
      setTimeout(() => {
        setCopiedMap((prev) => ({ ...prev, [filename]: false }));
      }, 2000);
    } catch (err) {
      console.error("Failed to copy text into clipboard: ", err);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="code-generator-wrapper">
      {/* File Sidebar list */}
      <div className="lg:col-span-4 space-y-6" id="code-left-rail">
        <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-800 shadow-sm">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#10b981] font-mono mb-4 flex items-center gap-2">
            <Blocks className="h-4 w-4 text-emerald-400" />
            System Blueprint Modules
          </h3>
          
          <div className="space-y-2">
            {PythonCodeTemplates.map((file, idx) => (
              <button
                key={file.filename}
                onClick={() => setActiveFileIndex(idx)}
                className={`w-full text-left p-3.5 rounded-lg transition-all border flex flex-col gap-1 items-start ${
                  activeFileIndex === idx
                    ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.15)] font-semibold'
                    : 'bg-slate-950 border-slate-850 hover:bg-slate-900 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-mono text-xs">
                  <FileText className={`h-4 w-4 ${activeFileIndex === idx ? 'text-emerald-400' : 'text-slate-500'}`} />
                  {file.filename}
                </div>
                <span className="text-[10px] text-slate-400 font-sans font-normal line-clamp-1">{file.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Laws Enforced check-block */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-slate-250 p-5 rounded-xl border border-slate-850 space-y-4 shadow-sm">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-1.5 font-mono">
            <Shield className="h-4 w-4 text-emerald-400" />
            Strict Quant Enforcements
          </h4>
          
          <ul className="space-y-3.5 text-xs text-slate-300 font-sans leading-relaxed">
            <li className="flex gap-2.5 items-start">
              <span className="text-emerald-400 font-bold font-mono">✔</span>
              <div>
                <strong className="text-white block font-medium font-mono text-xs">Safe Exception Frameworks</strong>
                <span className="text-slate-400 text-[11px] leading-relaxed">Live trade execution logic wrapped inside robust MT5 response checks and try/except handlers.</span>
              </div>
            </li>
            <li className="flex gap-2.5 items-start">
              <span className="text-emerald-400 font-bold font-mono">✔</span>
              <div>
                <strong className="text-white block font-medium font-mono text-xs">No Code Placeholders</strong>
                <span className="text-slate-400 text-[11px] leading-relaxed">All operations, technical indicators, and bracket setups are fully completed. No mock blocks.</span>
              </div>
            </li>
            <li className="flex gap-2.5 items-start">
              <span className="text-emerald-400 font-bold font-mono">✔</span>
              <div>
                <strong className="text-white block font-medium font-mono text-xs">Zero-Division Safeguards</strong>
                <span className="text-slate-400 text-[11px] leading-relaxed">Indication variables (like Stochastic oscillations and ATR calculations) auto-manage zero high-low dividers.</span>
              </div>
            </li>
            <li className="flex gap-2.5 items-start">
              <span className="text-emerald-400 font-bold font-mono">✔</span>
              <div>
                <strong className="text-white block font-medium font-mono text-xs">True OOP Architecture</strong>
                <span className="text-slate-400 text-[11px] leading-relaxed">Indicators, risk managers, and execution pipelines are cleanly structured into robust reusable modules.</span>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Code Viewer Area */}
      <div className="lg:col-span-8 flex flex-col bg-slate-950 rounded-xl border border-slate-850 overflow-hidden shadow-md h-[680px]" id="code-viewer-panel">
        {/* Code header bar */}
        <div className="bg-slate-900 border-b border-slate-805 px-5 py-3.5 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 bg-rose-500 rounded-full inline-block" />
              <span className="w-2.5 h-2.5 bg-amber-500 rounded-full inline-block" />
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block" />
            </div>
            <span className="text-slate-400 font-mono text-xs">/workspace/{activeTemplate.filename}</span>
          </div>

          <button
            onClick={() => handleCopyCode(activeTemplate.filename, activeTemplate.code)}
            className="flex items-center gap-1.5 text-xs bg-slate-900 hover:bg-slate-850 text-slate-250 hover:text-white px-3.5 py-1.5 rounded-lg border border-slate-800 transition font-mono cursor-pointer"
            id={`btn-copy-${activeTemplate.filename}`}
          >
            {copiedMap[activeTemplate.filename] ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Module
              </>
            )}
          </button>
        </div>

        {/* Detailed block info */}
        <div className="bg-slate-900/30 border-b border-slate-900 px-5 py-3 text-xs text-emerald-400 font-mono leading-relaxed shrink-0">
          <span className="font-semibold text-slate-400 mr-2 uppercase tracking-wider">Module Role:</span>
          {activeTemplate.description}
        </div>

        {/* Real-time Code viewer syntax display */}
        <div className="flex-1 overflow-y-auto p-5 font-mono text-xs text-slate-300 leading-6 whitespace-pre select-all bg-slate-950" id="code-raw-display">
          {activeTemplate.code}
        </div>

        {/* Code Footer bar */}
        <div className="bg-slate-900 px-5 py-3 border-t border-slate-855 flex justify-between items-center text-slate-500 text-[10px] font-mono shrink-0">
          <span className="flex items-center gap-1">
            <Cpu className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            MetaTrader 5 & Backtrader Native SDK Standard
          </span>
          <span className="text-slate-400 font-medium">UTF-8 | Python 3.10+</span>
        </div>
      </div>
    </div>
  );
}
