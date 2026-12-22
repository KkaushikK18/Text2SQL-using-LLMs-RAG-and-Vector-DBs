export interface BackendResponse {
  sql_query: string;
  execution_time_ms: number;
  is_successful: boolean;
  columns: string[];
  data: Record<string, string | number>[];
  error_message: string | null;
  natural_language_summary: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  response?: BackendResponse;
  timestamp: number;
}

export interface QueryHistoryItem {
  id: string;
  question: string;
  isSuccessful: boolean;
  timestamp: number;
}

export interface SystemMetrics {
  total_queries: number;
  success_rate: number;
  avg_execution_time_ms: number;
  benchmark_accuracy: number;
  ast_validity_rate: number;
  self_correction_rate: number;
  schema_recall_at_15: number;
  token_cost_reduction: number;
  security_violations_blocked: number;
  complexity_breakdown: Record<string, number>;
  ablation_benchmarks: {
    architecture: string;
    accuracy: number;
    ast_validity: number;
    hallucination_rate: number;
    self_healing: string;
    security_enforced: string;
  }[];
}

export interface ColumnInfo {
  name: string;
  type: string;
  primary_key: boolean;
  nullable: boolean;
  unique: boolean;
  default?: string | null;
}

export interface ForeignKeyInfo {
  column: string;
  target_table: string;
  target_column: string;
}

export interface TableSchemaInfo {
  table_name: string;
  category: string;
  description?: string;
  row_count: number;
  columns: ColumnInfo[];
  foreign_keys: ForeignKeyInfo[];
}

export interface DatabaseSchemaResponse {
  total_tables: number;
  total_columns: number;
  total_rows: number;
  categories: string[];
  tables: TableSchemaInfo[];
}
