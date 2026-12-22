import { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Sparkles,
  AlertCircle,
  ChevronDown,
  Database,
  Table2,
  BarChart3,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  TrendingUp,
  Clock,
  Copy,
  Check,
  Download,
  Hash,
  Activity,
  Layers,
} from 'lucide-react';
import type { BackendResponse } from '@/types';

interface AIAssistantMessageProps {
  response: BackendResponse;
}

type ChartType = 'bar' | 'line' | 'area' | 'pie';

// Minimal SQL syntax highlighter — wraps keywords, strings, numbers in spans
function highlightSQL(sql: string): { text: string; type: 'keyword' | 'string' | 'number' | 'plain' }[] {
  const keywords = new Set([
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'OUTER', 'ON',
    'GROUP', 'BY', 'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'AS', 'AND', 'OR',
    'NOT', 'IN', 'LIKE', 'BETWEEN', 'IS', 'NULL', 'COUNT', 'SUM', 'AVG', 'MIN',
    'MAX', 'DISTINCT', 'HAVING', 'UNION', 'ALL', 'INSERT', 'UPDATE', 'DELETE',
    'INTO', 'VALUES', 'SET', 'CREATE', 'TABLE', 'DATE_TRUNC', 'INTERVAL', 'NOW',
  ]);

  const tokens = sql.split(/(\s+|[(),;])/);
  const result: { text: string; type: 'keyword' | 'string' | 'number' | 'plain' }[] = [];

  let inString = false;
  let stringBuffer = '';

  for (const token of tokens) {
    if (!token) continue;

    if (token.includes("'")) {
      if (!inString) {
        inString = true;
        stringBuffer = token;
      } else {
        stringBuffer += token;
        inString = false;
        result.push({ text: stringBuffer, type: 'string' });
        stringBuffer = '';
      }
      continue;
    }

    if (inString) {
      stringBuffer += token;
      continue;
    }

    const upper = token.toUpperCase().replace(/[(),;]/g, '');
    if (keywords.has(upper)) {
      result.push({ text: token, type: 'keyword' });
    } else if (/^\d+\.?\d*$/.test(token)) {
      result.push({ text: token, type: 'number' });
    } else {
      result.push({ text: token, type: 'plain' });
    }
  }

  if (stringBuffer) {
    result.push({ text: stringBuffer, type: 'string' });
  }

  return result;
}

const keywordClass = 'text-emerald-400 font-semibold';
const stringClass = 'text-amber-400';
const numberClass = 'text-sky-400';
const plainClass = 'text-slate-300';

const CHART_COLORS = [
  '#10b981', // emerald
  '#6366f1', // indigo
  '#f59e0b', // amber
  '#06b6d4', // cyan
  '#ec4899', // pink
  '#8b5cf6', // purple
  '#3b82f6', // blue
  '#14b8a6', // teal
];

function formatCellValue(value: string | number): string {
  if (typeof value === 'number') {
    return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  return String(value);
}

export default function AIAssistantMessage({ response }: AIAssistantMessageProps) {
  const [sqlOpen, setSqlOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeChartType, setActiveChartType] = useState<ChartType | null>(null);

  // 1. Parse & Sanitize Data for Recharts
  const { sanitizedData, labelKey, valueKeys, isSingleValue, singleMetric } = useMemo(() => {
    const cols = response.columns || [];
    const rawData = response.data || [];

    if (cols.length === 0 || rawData.length === 0) {
      return { sanitizedData: [], labelKey: '', valueKeys: [], isSingleValue: false, singleMetric: null };
    }

    // Check if it's a single aggregate value (1 row, 1 col or aggregate count/sum)
    if (rawData.length === 1 && cols.length === 1) {
      const colName = cols[0];
      const rawVal = rawData[0][colName];
      return {
        sanitizedData: rawData,
        labelKey: colName,
        valueKeys: [],
        isSingleValue: true,
        singleMetric: {
          label: colName.replace(/_/g, ' ').toUpperCase(),
          value: rawVal,
        },
      };
    }

    // Find numeric columns and label column
    // Sample first row to inspect types
    const firstRow = rawData[0];
    const detectedNumericCols: string[] = [];
    let detectedLabelCol = cols[0];

    cols.forEach((col) => {
      const val = firstRow[col];
      const num = Number(val);
      if (!isNaN(num) && val !== null && val !== '' && typeof val !== 'boolean') {
        detectedNumericCols.push(col);
      } else {
        // First string/text column becomes label
        if (!detectedLabelCol || detectedNumericCols.includes(detectedLabelCol)) {
          detectedLabelCol = col;
        }
      }
    });

    // If all columns detected numeric (e.g. year, count), treat first as label
    if (detectedNumericCols.length === cols.length && cols.length > 1) {
      detectedLabelCol = cols[0];
      detectedNumericCols.shift();
    }

    // If ID column is present and there are other metrics, don't plot ID
    const cleanValueKeys = detectedNumericCols.filter((c) => c.toLowerCase() !== 'id');
    const finalValueKeys = cleanValueKeys.length > 0 ? cleanValueKeys : detectedNumericCols;

    // Convert values to actual numbers in data copy
    const parsedData = rawData.slice(0, 30).map((row) => {
      const newRow: Record<string, any> = { ...row };
      finalValueKeys.forEach((key) => {
        newRow[key] = Number(row[key]) || 0;
      });
      return newRow;
    });

    return {
      sanitizedData: parsedData,
      labelKey: detectedLabelCol,
      valueKeys: finalValueKeys,
      isSingleValue: false,
      singleMetric: null,
    };
  }, [response.columns, response.data]);

  // 2. Auto-detect default best chart type
  const defaultChartType: ChartType = useMemo(() => {
    const cols = response.columns.map((c) => c.toLowerCase());
    const isTime = cols.some((c) =>
      ['month', 'date', 'day', 'week', 'year', 'time', 'timestamp', 'created_at'].some((kw) => c.includes(kw))
    );
    if (isTime) return 'area';

    // If few categories (3 to 7) and 1 value metric, pie/donut is great
    if (sanitizedData.length >= 2 && sanitizedData.length <= 7 && valueKeys.length === 1) {
      return 'pie';
    }

    return 'bar';
  }, [response.columns, sanitizedData.length, valueKeys.length]);

  const currentChartType = activeChartType || defaultChartType;

  // 3. Quick Summary Stats for the primary value column
  const stats = useMemo(() => {
    if (valueKeys.length === 0 || sanitizedData.length === 0) return null;
    const primaryKey = valueKeys[0];
    const values = sanitizedData.map((d) => Number(d[primaryKey]) || 0);

    const sum = values.reduce((acc, v) => acc + v, 0);
    const avg = sum / values.length;
    const max = Math.max(...values);
    const min = Math.min(...values);

    return {
      key: primaryKey,
      total: sum,
      avg,
      max,
      min,
      count: values.length,
    };
  }, [sanitizedData, valueKeys]);

  const highlightedSQL = useMemo(() => highlightSQL(response.sql_query), [response.sql_query]);

  const handleCopySQL = () => {
    navigator.clipboard.writeText(response.sql_query);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCSV = () => {
    if (!response.data || response.data.length === 0) return;
    const headers = response.columns.join(',');
    const rows = response.data.map((row) =>
      response.columns.map((col) => `"${String(row[col] ?? '').replace(/"/g, '""')}"`).join(',')
    );
    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `query_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!response.is_successful) {
    return (
      <div className="w-full max-w-3xl space-y-3">
        {response.natural_language_summary && (
          <div className="flex items-start gap-3 rounded-xl border border-slate-700/60 bg-slate-800/40 p-4">
            <Sparkles className="h-5 w-5 flex-shrink-0 text-indigo-400 mt-0.5" />
            <p className="text-sm text-slate-300 leading-relaxed">{response.natural_language_summary}</p>
          </div>
        )}

        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-rose-400 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-rose-300 mb-1">Query Execution Blocked or Failed</p>
              <p className="text-sm text-rose-200/80 leading-relaxed">{response.error_message}</p>
            </div>
          </div>
        </div>

        {response.sql_query && (
          <div className="rounded-xl border border-slate-700/60 bg-slate-800/30 overflow-hidden">
            <button
              onClick={() => setSqlOpen((v) => !v)}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
            >
              <Database className="h-3.5 w-3.5" />
              <span>Inspect Generated SQL</span>
              <span className="text-slate-600">·</span>
              <span className="flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="h-3 w-3" />
                {response.execution_time_ms.toFixed(1)} ms
              </span>
              <ChevronDown className={`h-4 w-4 ml-auto transition-transform ${sqlOpen ? 'rotate-180' : ''}`} />
            </button>
            {sqlOpen && (
              <pre className="p-4 overflow-x-auto text-xs leading-relaxed bg-slate-950/80 custom-scrollbar border-t border-slate-700/60">
                <code>
                  {highlightedSQL.map((tok, i) => (
                    <span
                      key={i}
                      className={
                        tok.type === 'keyword'
                          ? keywordClass
                          : tok.type === 'string'
                          ? stringClass
                          : tok.type === 'number'
                          ? numberClass
                          : plainClass
                      }
                    >
                      {tok.text}
                    </span>
                  ))}
                </code>
              </pre>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl space-y-4 animate-in fade-in duration-200">
      {/* 1. Agent Insight Card */}
      {response.natural_language_summary && (
        <div className="flex items-start gap-3 rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-4 shadow-sm">
          <div className="flex-shrink-0 mt-0.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">Agent Insight</span>
              <span className="rounded bg-indigo-500/10 px-1.5 py-0.2 text-[10px] text-indigo-300 font-medium">
                Autonomous Analysis
              </span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{response.natural_language_summary}</p>
          </div>
        </div>
      )}

      {/* 2A. Single Aggregate Stat / KPI Card */}
      {isSingleValue && singleMetric && (
        <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/20 to-slate-900/60 p-6 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              {singleMetric.label}
            </span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-100 font-mono tracking-tight">
              {formatCellValue(singleMetric.value)}
            </span>
            <span className="text-xs text-slate-400 font-medium">Computed result</span>
          </div>
        </div>
      )}

      {/* 2B. Rich Multi-Chart Visualizations */}
      {!isSingleValue && sanitizedData.length > 0 && valueKeys.length > 0 && (
        <div className="rounded-xl border border-slate-700/60 bg-slate-800/30 p-5 shadow-sm space-y-4">
          {/* Chart Header + Switcher Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/60 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                  Interactive Visualization
                </span>
                <p className="text-[10px] text-slate-400">
                  {sanitizedData.length} records · {valueKeys.join(', ')}
                </p>
              </div>
            </div>

            {/* Chart Type Selector Pills */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-900/80 p-1 border border-slate-700/60">
              <button
                onClick={() => setActiveChartType('bar')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  currentChartType === 'bar'
                    ? 'bg-emerald-500/20 text-emerald-400 shadow-sm border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Bar Chart"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Bar</span>
              </button>

              <button
                onClick={() => setActiveChartType('line')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  currentChartType === 'line'
                    ? 'bg-emerald-500/20 text-emerald-400 shadow-sm border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Line Chart"
              >
                <LineChartIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Line</span>
              </button>

              <button
                onClick={() => setActiveChartType('area')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  currentChartType === 'area'
                    ? 'bg-emerald-500/20 text-emerald-400 shadow-sm border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Area Chart"
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Area</span>
              </button>

              <button
                onClick={() => setActiveChartType('pie')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  currentChartType === 'pie'
                    ? 'bg-emerald-500/20 text-emerald-400 shadow-sm border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Donut / Pie Chart"
              >
                <PieChartIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Donut</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics KPI Strip */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 pb-2">
              <div className="rounded-lg bg-slate-900/50 border border-slate-700/40 p-2.5">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Total Sum</span>
                <span className="font-mono text-sm font-bold text-slate-200">{formatCellValue(stats.total)}</span>
              </div>
              <div className="rounded-lg bg-slate-900/50 border border-slate-700/40 p-2.5">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Average</span>
                <span className="font-mono text-sm font-bold text-emerald-400">{formatCellValue(stats.avg)}</span>
              </div>
              <div className="rounded-lg bg-slate-900/50 border border-slate-700/40 p-2.5">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Max Peak</span>
                <span className="font-mono text-sm font-bold text-sky-400">{formatCellValue(stats.max)}</span>
              </div>
              <div className="rounded-lg bg-slate-900/50 border border-slate-700/40 p-2.5">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Min Floor</span>
                <span className="font-mono text-sm font-bold text-amber-400">{formatCellValue(stats.min)}</span>
              </div>
            </div>
          )}

          {/* Recharts Canvas */}
          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              {currentChartType === 'bar' ? (
                <BarChart data={sanitizedData} margin={{ top: 10, right: 16, bottom: 20, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis
                    dataKey={labelKey}
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    angle={sanitizedData.length > 6 ? -25 : 0}
                    textAnchor={sanitizedData.length > 6 ? 'end' : 'middle'}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
                    cursor={{ fill: '#1e293b50' }}
                  />
                  {valueKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />}
                  {valueKeys.map((key, idx) => (
                    <Bar
                      key={key}
                      dataKey={key}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={48}
                    />
                  ))}
                </BarChart>
              ) : currentChartType === 'line' ? (
                <LineChart data={sanitizedData} margin={{ top: 10, right: 16, bottom: 20, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis
                    dataKey={labelKey}
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    angle={sanitizedData.length > 6 ? -25 : 0}
                    textAnchor={sanitizedData.length > 6 ? 'end' : 'middle'}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
                  />
                  {valueKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />}
                  {valueKeys.map((key, idx) => (
                    <Line
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: CHART_COLORS[idx % CHART_COLORS.length] }}
                      activeDot={{ r: 6 }}
                    />
                  ))}
                </LineChart>
              ) : currentChartType === 'area' ? (
                <AreaChart data={sanitizedData} margin={{ top: 10, right: 16, bottom: 20, left: 10 }}>
                  <defs>
                    {valueKeys.map((key, idx) => {
                      const color = CHART_COLORS[idx % CHART_COLORS.length];
                      return (
                        <linearGradient key={key} id={`grad_${key}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={color} stopOpacity={0.4} />
                          <stop offset="95%" stopColor={color} stopOpacity={0.0} />
                        </linearGradient>
                      );
                    })}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis
                    dataKey={labelKey}
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    angle={sanitizedData.length > 6 ? -25 : 0}
                    textAnchor={sanitizedData.length > 6 ? 'end' : 'middle'}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
                  />
                  {valueKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />}
                  {valueKeys.map((key, idx) => {
                    const color = CHART_COLORS[idx % CHART_COLORS.length];
                    return (
                      <Area
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stroke={color}
                        strokeWidth={2}
                        fillOpacity={1}
                        fill={`url(#grad_${key})`}
                      />
                    );
                  })}
                </AreaChart>
              ) : (
                /* Pie / Donut Chart */
                <PieChart>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Pie
                    data={sanitizedData}
                    dataKey={valueKeys[0]}
                    nameKey={labelKey}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {sanitizedData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3. Data Table with CSV Export */}
      {response.data.length > 0 && (
        <div className="rounded-xl border border-slate-700/60 bg-slate-800/30 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-700/60 bg-slate-800/60">
            <div className="flex items-center gap-2">
              <Table2 className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Tabular Results</span>
              <span className="text-xs text-slate-500">
                ({response.data.length} rows · {response.columns.length} columns)
              </span>
            </div>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-colors"
              title="Download CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
          <div className="max-h-72 overflow-auto custom-scrollbar">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/90 sticky top-0 z-10 backdrop-blur">
                <tr>
                  {response.columns.map((col) => (
                    <th
                      key={col}
                      className="px-5 py-2.5 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/40">
                {response.data.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-700/20 transition-colors">
                    {response.columns.map((col) => (
                      <td key={col} className="px-5 py-2.5 text-slate-300 whitespace-nowrap tabular-nums text-xs">
                        {formatCellValue(row[col] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Developer Details (SQL Accordion with Copy Action) */}
      <div className="rounded-xl border border-slate-700/60 bg-slate-800/30 overflow-hidden shadow-sm">
        <div className="flex items-center justify-between px-5 py-3 hover:bg-slate-700/20 transition-colors">
          <button onClick={() => setSqlOpen((v) => !v)} className="flex items-center gap-2 text-left flex-1">
            <Database className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Generated SQL Query</span>
            <span className="flex items-center gap-1 text-[11px] text-slate-500 ml-2">
              <Clock className="h-3 w-3" />
              {response.execution_time_ms.toFixed(1)} ms
            </span>
            <ChevronDown className={`h-4 w-4 text-slate-500 ml-auto transition-transform ${sqlOpen ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={handleCopySQL}
            className="ml-3 flex items-center gap-1 text-[11px] text-slate-400 hover:text-emerald-400 transition-colors px-2 py-1 rounded bg-slate-900/60 border border-slate-700/60"
            title="Copy SQL Query"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        {sqlOpen && (
          <div className="border-t border-slate-700/60">
            <pre className="p-4 overflow-x-auto text-xs leading-relaxed bg-slate-950/80 custom-scrollbar font-mono">
              <code>
                {highlightedSQL.map((tok, i) => (
                  <span
                    key={i}
                    className={
                      tok.type === 'keyword'
                        ? keywordClass
                        : tok.type === 'string'
                        ? stringClass
                        : tok.type === 'number'
                        ? numberClass
                        : plainClass
                    }
                  >
                    {tok.text}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
