import { useState, useMemo } from 'react';
import {
  Database,
  X,
  Search,
  Key,
  Link2,
  Table2,
  Copy,
  Check,
  Layers,
  Sparkles,
  ChevronRight,
  Code2,
} from 'lucide-react';
import type { DatabaseSchemaResponse, TableSchemaInfo } from '@/types';

interface SchemaModalProps {
  isOpen: boolean;
  onClose: () => void;
  schema: DatabaseSchemaResponse | null;
  onSelectSampleQuery?: (query: string) => void;
}

export default function SchemaModal({
  isOpen,
  onClose,
  schema,
  onSelectSampleQuery,
}: SchemaModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedTableName, setSelectedTableName] = useState<string>('orders');
  const [copiedTable, setCopiedTable] = useState(false);
  const [activeTab, setActiveTab] = useState<'columns' | 'relationships' | 'ddl'>('columns');

  const tables = useMemo(() => schema?.tables || [], [schema]);

  const categories = useMemo(() => {
    return ['All', ...(schema?.categories || [])];
  }, [schema]);

  // Filtered tables based on category and search query
  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      const matchesCategory =
        selectedCategory === 'All' || t.category === selectedCategory;

      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const matchesName = t.table_name.toLowerCase().includes(q);
      const matchesDesc = t.description?.toLowerCase().includes(q);
      const matchesColumn = t.columns.some((c) =>
        c.name.toLowerCase().includes(q) || c.type.toLowerCase().includes(q)
      );

      return matchesName || matchesDesc || matchesColumn;
    });
  }, [tables, selectedCategory, searchQuery]);

  // Ensure selected table is valid
  const currentTable: TableSchemaInfo | undefined = useMemo(() => {
    const found = filteredTables.find((t) => t.table_name === selectedTableName);
    if (found) return found;
    return filteredTables[0] || tables[0];
  }, [filteredTables, selectedTableName, tables]);

  if (!isOpen) return null;

  const handleCopyTableName = (name: string) => {
    navigator.clipboard.writeText(name);
    setCopiedTable(true);
    setTimeout(() => setCopiedTable(false), 2000);
  };

  const generateDDL = (table: TableSchemaInfo) => {
    const cols = table.columns.map((c) => {
      let line = `  ${c.name} ${c.type}`;
      if (c.primary_key) line += ' PRIMARY KEY';
      if (!c.nullable) line += ' NOT NULL';
      if (c.unique && !c.primary_key) line += ' UNIQUE';
      if (c.default) line += ` DEFAULT ${c.default}`;
      return line;
    });

    const fks = table.foreign_keys.map(
      (fk) =>
        `  FOREIGN KEY (${fk.column}) REFERENCES ${fk.target_table}(${fk.target_column})`
    );

    const allLines = [...cols, ...fks].join(',\n');
    return `CREATE TABLE ${table.table_name} (\n${allLines}\n);`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative flex flex-col w-full max-w-6xl h-[88vh] rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden z-10 text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-100">
                  Database Schema Explorer
                </h2>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  SQLite 3
                </span>
              </div>
              <p className="text-xs text-slate-400">
                19 Core Tables + 1 Audit Log &bull; Fully Normalized Relational Architecture
              </p>
            </div>
          </div>

          {/* Quick Metrics Badges */}
          <div className="hidden md:flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/60 border border-slate-700/50">
              <Table2 className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-slate-400">Tables:</span>
              <span className="font-semibold text-slate-200">
                {schema?.total_tables || 20}
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/60 border border-slate-700/50">
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              <span className="text-slate-400">Columns:</span>
              <span className="font-semibold text-slate-200">
                {schema?.total_columns || 149}
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/60 border border-slate-700/50">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-slate-400">Total Rows:</span>
              <span className="font-semibold text-slate-200 font-mono">
                {(schema?.total_rows || 69180).toLocaleString()}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/60 bg-slate-800/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/40 px-6 py-3">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto custom-scrollbar pb-1 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                  selectedCategory === cat
                    ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search tables or columns..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Modal Body: Left Sidebar (Table List) + Right Content (Table Details) */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Left: Table List */}
          <div className="w-64 sm:w-72 lg:w-80 flex-shrink-0 border-r border-slate-800 bg-slate-950/30 overflow-y-auto custom-scrollbar p-3 space-y-1.5">
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Tables ({filteredTables.length})
            </div>

            {filteredTables.map((t) => {
              const isSelected = currentTable?.table_name === t.table_name;
              return (
                <button
                  key={t.table_name}
                  onClick={() => setSelectedTableName(t.table_name)}
                  className={`flex flex-col w-full rounded-xl p-3 text-left transition-all border ${
                    isSelected
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-slate-100 shadow-sm'
                      : 'border-slate-800/60 bg-slate-900/40 text-slate-400 hover:border-slate-700 hover:bg-slate-850 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`font-mono text-xs font-semibold ${
                        isSelected ? 'text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      {t.table_name}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 bg-slate-800/80 px-1.5 py-0.5 rounded">
                      {t.row_count.toLocaleString()} rows
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                    {t.description || t.category}
                  </p>

                  <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
                    <span className="flex items-center gap-0.5">
                      <Layers className="h-2.5 w-2.5 text-sky-400" />
                      {t.columns.length} cols
                    </span>
                    {t.foreign_keys.length > 0 && (
                      <span className="flex items-center gap-0.5 text-amber-400">
                        <Link2 className="h-2.5 w-2.5" />
                        {t.foreign_keys.length} FK
                      </span>
                    )}
                    <span className="ml-auto text-slate-500 text-[9px] uppercase">
                      {t.category.split('&')[0].trim()}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Table Detail Inspector */}
          {currentTable ? (
            <div className="flex-1 flex flex-col min-w-0 overflow-y-auto custom-scrollbar p-6">
              {/* Table Header Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-bold font-mono text-emerald-400">
                      {currentTable.table_name}
                    </h3>
                    <button
                      onClick={() => handleCopyTableName(currentTable.table_name)}
                      className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-700 transition-colors"
                      title="Copy table name"
                    >
                      {copiedTable ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <span className="rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-xs text-slate-300">
                      {currentTable.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {currentTable.description ||
                      'Standard relational table within the enterprise schema.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {onSelectSampleQuery && (
                    <button
                      onClick={() => {
                        onSelectSampleQuery(
                          `Show me 5 sample records from the ${currentTable.table_name} table`
                        );
                        onClose();
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/20 transition-colors shadow-sm"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Ask AI About This Table</span>
                    </button>
                  )}
                </div>
              </div>

              {/* View Mode Tabs: Columns | Relationships | DDL */}
              <div className="flex items-center gap-2 my-4 border-b border-slate-800/80 pb-2">
                <button
                  onClick={() => setActiveTab('columns')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeTab === 'columns'
                      ? 'bg-slate-800 text-emerald-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  <span>Columns ({currentTable.columns.length})</span>
                </button>
                <button
                  onClick={() => setActiveTab('relationships')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeTab === 'relationships'
                      ? 'bg-slate-800 text-sky-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Foreign Keys & Joins ({currentTable.foreign_keys.length})</span>
                </button>
                <button
                  onClick={() => setActiveTab('ddl')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeTab === 'ddl'
                      ? 'bg-slate-800 text-amber-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>SQL DDL Schema</span>
                </button>
              </div>

              {/* Tab 1: Columns Table */}
              {activeTab === 'columns' && (
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/40">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-850/80 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Column Name</th>
                        <th className="px-4 py-3">Data Type</th>
                        <th className="px-4 py-3">Key / Constraint</th>
                        <th className="px-4 py-3">Nullable</th>
                        <th className="px-4 py-3">Foreign Key Mapping</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                      {currentTable.columns.map((col) => {
                        const fk = currentTable.foreign_keys.find(
                          (f) => f.column === col.name
                        );
                        return (
                          <tr
                            key={col.name}
                            className="hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="px-4 py-2.5 font-semibold text-slate-100 flex items-center gap-2">
                              {col.primary_key && (
                                <Key className="h-3.5 w-3.5 text-amber-400 flex-shrink-0" />
                              )}
                              {col.name}
                            </td>
                            <td className="px-4 py-2.5 text-sky-400">
                              <span className="rounded bg-sky-950/60 border border-sky-800/50 px-2 py-0.5 text-[11px]">
                                {col.type}
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-1.5 font-sans">
                                {col.primary_key && (
                                  <span className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                    PK
                                  </span>
                                )}
                                {col.unique && !col.primary_key && (
                                  <span className="rounded bg-purple-500/20 border border-purple-500/40 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                                    UNIQUE
                                  </span>
                                )}
                                {!col.nullable && !col.primary_key && (
                                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                                    NOT NULL
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-2.5 font-sans text-slate-400">
                              {col.nullable ? 'Yes' : 'No'}
                            </td>
                            <td className="px-4 py-2.5">
                              {fk ? (
                                <div className="flex items-center gap-1.5 text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded text-[11px]">
                                  <Link2 className="h-3 w-3" />
                                  <span>
                                    {fk.target_table}.{fk.target_column}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-slate-600 font-sans">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tab 2: Relationships & Visual Joins */}
              {activeTab === 'relationships' && (
                <div className="space-y-4">
                  {currentTable.foreign_keys.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-8 text-center text-slate-400">
                      <Database className="mx-auto h-8 w-8 text-slate-600 mb-2" />
                      <p className="text-xs">
                        This is a root entity table with no outgoing foreign keys.
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Other tables join into this table via its Primary Key (<code>id</code>).
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {currentTable.foreign_keys.map((fk) => (
                        <div
                          key={fk.column}
                          className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                        >
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-500">
                              Source Column
                            </span>
                            <div className="font-mono text-sm font-semibold text-slate-200 mt-0.5">
                              {currentTable.table_name}.{fk.column}
                            </div>
                          </div>

                          <div className="flex items-center px-3 text-emerald-400">
                            <ChevronRight className="h-4 w-4" />
                            <Link2 className="h-4 w-4" />
                            <ChevronRight className="h-4 w-4" />
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-emerald-400">
                              Target Table
                            </span>
                            <div className="font-mono text-sm font-semibold text-emerald-300 mt-0.5">
                              {fk.target_table}.{fk.target_column}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Joined Relationships Guide */}
                  <div className="rounded-xl border border-slate-800 bg-slate-850/40 p-4 text-xs text-slate-300">
                    <h4 className="font-semibold text-slate-100 mb-1 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                      How AI Agents Query This Table
                    </h4>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      The FAISS schema retriever matches entities in the user question
                      to this table schema. When joining across tables, the SQL Coder
                      Agent matches foreign keys automatically without requiring manual schema prompts.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 3: SQL DDL */}
              {activeTab === 'ddl' && (
                <div className="relative rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-400 overflow-x-auto">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generateDDL(currentTable));
                      setCopiedTable(true);
                      setTimeout(() => setCopiedTable(false), 2000);
                    }}
                    className="absolute top-3 right-3 flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] text-slate-300 hover:text-slate-100 hover:bg-slate-700 transition-colors"
                  >
                    {copiedTable ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy DDL</span>
                      </>
                    )}
                  </button>
                  <pre className="text-slate-300 whitespace-pre">
                    {generateDDL(currentTable)}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-slate-500">
              No matching tables found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
