import { useState, useRef, useEffect } from 'react';
import { Sparkles, MessageSquare, BarChart3, Database } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import ChatInput from '@/components/ChatInput';
import AIAssistantMessage from '@/components/AIAssistantMessage';
import MetricsModal from '@/components/MetricsModal';
import SchemaModal from '@/components/SchemaModal';
import { sendQueryToBackend, fetchSystemMetrics, fetchDatabaseSchema } from '@/lib/mockApi';
import type { ChatMessage, QueryHistoryItem, SystemMetrics, DatabaseSchemaResponse } from '@/types';

const SUGGESTED_QUESTIONS = [
  'What are the top 5 suppliers by revenue?',
  'Show me monthly order trends over the last 6 months',
  'Which product categories have the most products?',
  'Who are our top 5 customers by lifetime value?',
];

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeQueryId, setActiveQueryId] = useState<string | undefined>(undefined);
  const [isMetricsOpen, setIsMetricsOpen] = useState(false);
  const [isSchemaOpen, setIsSchemaOpen] = useState(false);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [schema, setSchema] = useState<DatabaseSchemaResponse | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSystemMetrics().then(setMetrics);
    fetchDatabaseSchema().then(setSchema);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendQuery = async (question: string) => {
    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: question,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setActiveQueryId(undefined);

    try {
      const response = await sendQueryToBackend(question);

      const assistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: '',
        response,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      const historyItem: QueryHistoryItem = {
        id: userMessage.id,
        question,
        isSuccessful: response.is_successful,
        timestamp: Date.now(),
      };
      setHistory((prev) => [historyItem, ...prev]);
    } catch (err) {
      const errorMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: '',
        response: {
          sql_query: '',
          execution_time_ms: 0,
          is_successful: false,
          columns: [],
          data: [],
          error_message:
            err instanceof Error
              ? err.message
              : 'An unexpected error occurred while contacting the backend.',
          natural_language_summary:
            'Failed to reach the backend service. Please ensure the API server is running.',
        },
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectQuery = (question: string) => {
    handleSendQuery(question);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <Sidebar
        history={history}
        onSelectQuery={handleSelectQuery}
        onClearHistory={handleClearHistory}
        activeQueryId={activeQueryId}
        onOpenMetrics={() => setIsMetricsOpen(true)}
        onOpenSchema={() => setIsSchemaOpen(true)}
        totalTables={schema?.total_tables || 20}
      />

      {/* Main chat area */}
      <main className="flex flex-1 flex-col min-w-0">
        {/* Top bar */}
        <header className="flex items-center justify-between border-b border-slate-800 px-6 py-3 bg-slate-900/50">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-medium text-slate-300">AI SQL Assistant</span>
          </div>
          <div className="flex items-center gap-3">
            {/* Database Schema Explorer Button */}
            <button
              onClick={() => setIsSchemaOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-400 hover:bg-sky-500/20 hover:border-sky-500/50 transition-all shadow-sm"
              title="Explore all 20 database tables, columns, constraints and ER relationships"
            >
              <Database className="h-3.5 w-3.5" />
              <span>Database Schema</span>
              <span className="ml-0.5 rounded bg-sky-400/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                {schema?.total_tables || 20} Tables
              </span>
            </button>

            {/* System Benchmarks Button */}
            <button
              onClick={() => setIsMetricsOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50 transition-all shadow-sm"
              title="View benchmark evaluation results and accuracy metrics"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>System Benchmarks</span>
              <span className="ml-0.5 rounded bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                89.4%
              </span>
            </button>

            <div className="h-4 w-px bg-slate-800" />
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-xs text-slate-500">Ready</span>
            </div>
          </div>
        </header>

        {/* Messages scroll area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {messages.length === 0 ? (
            <div className="flex h-full items-center justify-center px-6">
              <div className="w-full max-w-2xl text-center">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                  <Sparkles className="h-8 w-8 text-emerald-400" />
                </div>
                <h2 className="text-2xl font-semibold text-slate-100 mb-2">
                  Ask anything about your database
                </h2>
                <p className="text-sm text-slate-400 mb-6">
                  I'll analyze your schema across 20 tables, write optimized SQL, and visualize the results.
                </p>
                <div className="mb-8 flex justify-center">
                  <button
                    onClick={() => setIsSchemaOpen(true)}
                    className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-850 px-4 py-2 text-xs font-medium text-slate-300 hover:border-sky-500/50 hover:text-sky-300 transition-all shadow-sm"
                  >
                    <Database className="h-4 w-4 text-sky-400" />
                    <span>View full 20-table database schema &amp; ER relationships</span>
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => handleSendQuery(q)}
                      className="group flex items-start gap-3 rounded-xl border border-slate-700/60 bg-slate-800/30 px-4 py-3.5 text-left hover:border-emerald-500/40 hover:bg-slate-800/60 transition-all"
                    >
                      <MessageSquare className="h-4 w-4 flex-shrink-0 text-slate-500 group-hover:text-emerald-400 mt-0.5 transition-colors" />
                      <span className="text-sm text-slate-300 group-hover:text-slate-100 transition-colors">
                        {q}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl px-6 py-6 space-y-6">
              {messages.map((msg) => (
                <div key={msg.id}>
                  {msg.role === 'user' ? (
                    <div className="flex justify-end">
                      <div className="rounded-2xl rounded-tr-sm bg-emerald-600 px-4 py-2.5 text-sm text-white max-w-lg shadow-sm">
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    msg.response && <AIAssistantMessage response={msg.response} />
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30">
                    <Sparkles className="h-4 w-4 text-emerald-400 animate-spin" />
                  </div>
                  <div className="flex-1 rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900/60 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        <div
                          className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce"
                          style={{ animationDelay: '0ms' }}
                        />
                        <div
                          className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce"
                          style={{ animationDelay: '150ms' }}
                        />
                        <div
                          className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce"
                          style={{ animationDelay: '300ms' }}
                        />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-300 font-medium">
                          Agentic Pipeline Executing...
                        </span>
                        <span className="text-[10px] text-slate-500">
                          Retrieving relevant schema &bull; Synthesizing SQL &bull; AST Validating &bull; Executing &bull; Visualizing
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <ChatInput onSubmit={handleSendQuery} isLoading={isLoading} />
      </main>

      {/* Database Schema Explorer Modal */}
      <SchemaModal
        isOpen={isSchemaOpen}
        onClose={() => setIsSchemaOpen(false)}
        schema={schema}
        onSelectSampleQuery={handleSendQuery}
      />

      {/* Evaluation Metrics Modal */}
      <MetricsModal
        isOpen={isMetricsOpen}
        onClose={() => setIsMetricsOpen(false)}
        metrics={metrics}
      />
    </div>
  );
}
