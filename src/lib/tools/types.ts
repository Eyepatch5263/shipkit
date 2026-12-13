export type CategoryId = 'website-audit' | 'developer-essentials' | 'api-toolkit' | 'devops-toolkit' | 'generators-preview';

export type ProcessingMode = 'browser' | 'network' | 'mixed' | 'ephemeral';

/** Includes legacy IDs so their existing processor implementations stay typed while routes redirect to canonical studios. */
export type ToolId =
  | 'json-studio' | 'encoding-studio' | 'date-time-toolkit' | 'website-audit-studio' | 'docker-toolkit' | 'seo-generator'
  | 'json-formatter' | 'json-validator' | 'json-minifier' | 'json-to-yaml' | 'yaml-to-json' | 'csv-to-json'
  | 'base64-encoder-decoder' | 'url-encoder-decoder' | 'jwt-decoder' | 'hash-generator' | 'uuid-generator' | 'html-entity-encoder-decoder'
  | 'regex-tester' | 'cron-expression-parser' | 'timestamp-converter' | 'unix-time-converter' | 'color-converter' | 'text-diff-checker' | 'markdown-previewer'
  | 'website-inspector' | 'http-header-checker' | 'ssl-certificate-checker' | 'dns-lookup' | 'redirect-checker' | 'open-graph-preview' | 'robots-txt-generator'
  | 'http-request-builder' | 'curl-converter' | 'webhook-tester' | 'json-schema-validator'
  | 'dockerfile-generator' | 'docker-compose-generator' | 'gitignore-generator' | 'env-formatter' | 'nginx-config-generator';

export interface Category {
  id: CategoryId;
  name: string;
  shortName: string;
  slug: string;
  description: string;
  icon: string;
  accent: string;
}

export interface ToolDefinition {
  id: ToolId;
  name: string;
  slug: ToolId;
  description: string;
  category: CategoryId;
  icon: string;
  keywords: readonly string[];
  aliases: readonly string[];
  popular: boolean;
  featured: boolean;
  recentlyAdded?: boolean;
  processingMode: ProcessingMode;
  related: readonly ToolId[];
  seoTitle: string;
  seoDescription: string;
  howTo: readonly string[];
  howItWorks: string;
  privacyNote: string;
}

export type FieldKind = 'textarea' | 'text' | 'number' | 'select' | 'checkbox' | 'color' | 'date';
export interface ToolField {
  name: string;
  label: string;
  kind: FieldKind;
  placeholder?: string;
  rows?: number;
  defaultValue?: string;
  options?: readonly { label: string; value: string }[];
  helper?: string;
}
export type ToolValues = Record<string, string | boolean>;
