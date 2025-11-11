// 插件注册中心
import { pluginManager } from './PluginManager';
import { MarkdownExportPlugin } from './export/MarkdownExportPlugin';
import { TxtExportPlugin } from './export/TxtExportPlugin';
import { PrintPlugin } from './tools/PrintPlugin';
import { SharePlugin } from './tools/SharePlugin';
import { CopyToClipboardPlugin } from './tools/CopyToClipboardPlugin';
import { NotificationPlugin } from './custom/NotificationPlugin';

// 注册所有插件（内置插件）
export async function registerPlugins(): Promise<void> {
  // 注册内置插件
  pluginManager.register(new MarkdownExportPlugin());
  pluginManager.register(new TxtExportPlugin());
  pluginManager.register(new PrintPlugin());
  pluginManager.register(new SharePlugin());
  
  // 注册示例插件（Demo）
  pluginManager.register(new CopyToClipboardPlugin());
  
  // 注册自定义插件
  pluginManager.register(new NotificationPlugin());
  
  // 加载已安装的动态插件
  await pluginManager.loadInstalledPlugins();
}

// 导出插件管理器
export { pluginManager } from './PluginManager';
export { IPlugin, PluginConfig, PluginMetadata } from './IPlugin';
