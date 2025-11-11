// 类型定义文件
export interface ReadingModeSettings {
  enabled: boolean;
  theme: 'light' | 'dark' | 'sepia';
  fontSize: 'small' | 'medium' | 'large' | 'xlarge';
  fontFamily: 'serif' | 'sans-serif' | 'monospace';
  lineHeight: 'tight' | 'normal' | 'relaxed';
  maxWidth: 'narrow' | 'medium' | 'wide';
}

export interface ExtractedContent {
  title: string;
  content: string;
  author?: string;
  publishDate?: string;
  url: string;
}

export interface AdvancedSettings {
  autoDetect: boolean;
  keyboardShortcuts: boolean;
  readingProgress: boolean;
  textHighlighting: boolean;
  annotations: boolean;
  exportOptions: boolean;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  action: () => void;
  submenu?: MenuItem[];
}

export interface ToolbarConfig {
  showToolbar: boolean;
  position: 'top' | 'bottom';
  items: MenuItem[];
}
