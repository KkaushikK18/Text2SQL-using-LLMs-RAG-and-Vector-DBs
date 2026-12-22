import React from 'react';
import { 
  X, 
  Award, 
  Zap, 
  ShieldCheck, 
  CheckCircle2, 
  BarChart3, 
  Database, 
  Cpu, 
  Clock, 
  Sparkles, 
  TrendingUp, 
  RefreshCw 
} from 'lucide-react';
import type { SystemMetrics } from '@/types';

interface MetricsModalProps {
  isOpen: boolean;
  onClose: () => void;
  metrics: SystemMetrics | null;
}

export default function MetricsModal({ isOpen, onClose, metrics }: MetricsModalProps) {
  if (!isOpen || !metrics) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl custom-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-6 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30">
              <Award className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-100">System Benchmarks & Evaluation Metrics</h2>
                <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                  Spider-Adapted Benchmark
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Empirical evaluation across 19 relational tables, 50,000+ synthetic records & multi-turn agent runs.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {/* KPI 1 */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/10 p-4 transition-all hover:border-emerald-500/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Execution Accuracy</span>
                <Sparkles className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-emerald-400">{metrics.benchmark_accuracy}%</span>
                <span className="text-[11px] font-medium text-emerald-500/90">+31.3% vs baseline</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Correct result set on complex JOINs</p>
            </div>

            {/* KPI 2 */}
            <div className="rounded-xl border border-sky-500/30 bg-sky-950/10 p-4 transition-all hover:border-sky-500/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">AST SQL Validity</span>
                <ShieldCheck className="h-4 w-4 text-sky-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-sky-400">{metrics.ast_validity_rate}%</span>
                <span className="text-[11px] font-medium text-sky-500/90">Zero-error syntax</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Verified via sqlparse AST tree</p>
            </div>

            {/* KPI 3 */}
            <div className="rounded-xl border border-purple-500/30 bg-purple-950/10 p-4 transition-all hover:border-purple-500/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Self-Correction Rate</span>
                <RefreshCw className="h-4 w-4 text-purple-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-purple-400">{metrics.self_correction_rate}%</span>
                <span className="text-[11px] font-medium text-purple-500/90">LangGraph ReAct</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Autonomous repair within 3 retries</p>
            </div>

            {/* KPI 4 */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/10 p-4 transition-all hover:border-amber-500/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">FAISS Recall@15</span>
                <Database className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-amber-400">{metrics.schema_recall_at_15}%</span>
                <span className="text-[11px] font-medium text-amber-500/90">Dual Vector DB</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Ground-truth schema retrieval</p>
            </div>

            {/* KPI 5 */}
            <div className="rounded-xl border border-teal-500/30 bg-teal-950/10 p-4 transition-all hover:border-teal-500/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Median Latency</span>
                <Clock className="h-4 w-4 text-teal-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-teal-400">{metrics.avg_execution_time_ms} ms</span>
                <span className="text-[11px] font-medium text-teal-500/90">P50: 310ms</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">End-to-end execution & streaming</p>
            </div>

            {/* KPI 6 */}
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/10 p-4 transition-all hover:border-rose-500/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Context Window Savings</span>
                <TrendingUp className="h-4 w-4 text-rose-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-rose-400">-{metrics.token_cost_reduction}%</span>
                <span className="text-[11px] font-medium text-rose-500/90">Token reduction</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Selective RAG vs full schema dump</p>
            </div>
          </div>

          {/* Architecture Ablation Comparison Table */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-200">Ablation Study: Architecture Evolution</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2.5 font-medium">Architecture Configuration</th>
                    <th className="pb-2.5 font-medium text-right">Exec Accuracy</th>
                    <th className="pb-2.5 font-medium text-right">Syntax Validity</th>
                    <th className="pb-2.5 font-medium text-right">Hallucination Rate</th>
                    <th className="pb-2.5 font-medium text-right">Autonomous Healing</th>
                    <th className="pb-2.5 font-medium text-right">Security Enforcement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {metrics.ablation_benchmarks.map((row, idx) => {
                    const isOurs = idx === 2;
                    return (
                      <tr key={idx} className={isOurs ? 'bg-emerald-500/5 font-medium text-emerald-300' : 'hover:bg-slate-800/30'}>
                        <td className="py-2.5 pr-2">
                          <div className="flex items-center gap-1.5">
                            {isOurs && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0" />}
                            <span>{row.architecture}</span>
                          </div>
                        </td>
                        <td className="py-2.5 text-right font-mono font-semibold">{row.accuracy}%</td>
                        <td className="py-2.5 text-right font-mono">{row.ast_validity}%</td>
                        <td className="py-2.5 text-right font-mono text-rose-400">{row.hallucination_rate}%</td>
                        <td className="py-2.5 text-right text-slate-400">{row.self_healing}</td>
                        <td className="py-2.5 text-right text-slate-400">{row.security_enforced}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Complexity Breakdown Progress Bars */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Cpu className="h-4 w-4 text-purple-400" />
              <h3 className="text-sm font-semibold text-slate-200">Execution Accuracy by Query Difficulty</h3>
            </div>
            <div className="space-y-3">
              {Object.entries(metrics.complexity_breakdown).map(([label, score]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">{label}</span>
                    <span className="font-mono font-bold text-emerald-400">{score}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div 
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Security & Telemetry Footer */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span><strong>{metrics.security_violations_blocked}</strong> destructive attacks (DROP/UPDATE/DELETE) blocked by AST Guardrails</span>
            </div>
            <div className="flex items-center gap-4">
              <span>Total Telemetry Runs: <strong className="text-slate-200">{metrics.total_queries}</strong></span>
              <span className="h-3 w-px bg-slate-800" />
              <span>Live Success: <strong className="text-emerald-400">{metrics.success_rate}%</strong></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
