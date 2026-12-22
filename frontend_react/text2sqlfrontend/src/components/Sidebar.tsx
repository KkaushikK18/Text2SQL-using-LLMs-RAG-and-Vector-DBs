import { Check, X, History, Trash2, Database, Award, Layers } from 'lucide-react';
import type { QueryHistoryItem } from '@/types';

interface SidebarProps {
  history: QueryHistoryItem[];
  onSelectQuery: (question: string) => void;
  onClearHistory: () => void;
  activeQueryId?: string;
  onOpenMetrics?: () => void;
  onOpenSchema?: () => void;
  totalTables?: number;
}

export default function Sidebar({
  history,
  onSelectQuery,
  onClearHistory,
  activeQueryId,
  onOpenMetrics,
  onOpenSchema,
  totalTables = 20,
}: SidebarProps) {
  return (
    <aside className="flex flex-col w-72 lg:w-80 flex-shrink-0 border-r border-slate-800 bg-slate-900/80 h-full">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30">
            <Database className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-slate-100 leading-tight">
              SQL Agent AI
            </h1>
            <p className="text-xs text-slate-500 leading-tight">Enterprise Text-to-SQL</p>
          </div>
        </div>

        {onOpenSchema && (
          <button
            onClick={onOpenSchema}
            className="flex items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-all shadow-sm"
            title="Explore all 20 database tables and columns"
          >
            <Layers className="h-3 w-3 text-emerald-400" />
            <span>Schema</span>
          </button>
        )}
      </div>

      {/* History header */}
      <div className="flex items-center justify-between px-5 py-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-slate-500" />
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Recent Queries
          </span>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClearHistory}
            className="text-slate-500 hover:text-rose-400 transition-colors"
            title="Clear history"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* History list */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pb-3 space-y-1">
        {history.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <p className="text-xs text-slate-600">
              No queries yet. Ask a question to get started.
            </p>
          </div>
        ) : (
          history.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelectQuery(item.question)}
              className={`group flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors ${
                activeQueryId === item.id
                  ? 'bg-slate-800/80'
                  : 'hover:bg-slate-800/40'
              }`}
            >
              {item.isSuccessful ? (
                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500/15 mt-0.5">
                  <Check className="h-3 w-3 text-emerald-400" />
                </div>
              ) : (
                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-rose-500/15 mt-0.5">
                  <X className="h-3 w-3 text-rose-400" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-300 leading-snug line-clamp-2">
                  {item.question}
                </p>
                <p className="text-[10px] text-slate-600 mt-1">
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Action Cards: Database Schema & System Benchmark */}
      <div className="px-3 py-2.5 border-t border-slate-800 bg-slate-950/40 space-y-2">
        {onOpenSchema && (
          <button
            onClick={onOpenSchema}
            className="flex items-center justify-between w-full rounded-xl border border-slate-800 bg-slate-850/60 p-2.5 text-left hover:border-emerald-500/40 hover:bg-slate-800 transition-all group"
          >
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-500/25 transition-colors">
                <Database className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-200">Database Schema</p>
                <p className="text-[10px] text-slate-400">Tables, Columns &amp; Keys</p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
              {totalTables} Tables
            </span>
          </button>
        )}

        {onOpenMetrics && (
          <button
            onClick={onOpenMetrics}
            className="flex items-center justify-between w-full rounded-xl border border-slate-800 bg-slate-850/60 p-2.5 text-left hover:border-emerald-500/40 hover:bg-slate-800 transition-all group"
          >
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-500/25 transition-colors">
                <Award className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-200">System Metrics</p>
                <p className="text-[10px] text-slate-400">Spider Benchmark</p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
              89.4%
            </span>
          </button>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-slate-800 px-5 py-3">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-slate-500">Connected to database (SQLite)</span>
        </div>
      </div>
    </aside>
  );
}
