// 插件接口定义
import { ExtractedContent } from '../types';

export interface IPlugin {
  name: string;
  version: string;
  description: string;
  icon?: string;
  
  execute(context: ExtractedContent): Promise<void> | void;
}

export interface PluginConfig {
  enabled: boolean;
  settings?: Record<string, any>;
}

export interface PluginMetadata {
  name: string;
  version: string;
  description: string;
  icon?: string;
  category: 'export' | 'format' | 'tool' | 'other';
  author?: string;
}
