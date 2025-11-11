// 插件管理器
import { IPlugin, PluginConfig } from './IPlugin';
import { ExtractedContent } from '../types';
import { pluginLoader } from './PluginLoader';

export class PluginManager {
  private plugins: Map<string, IPlugin> = new Map();
  private pluginConfigs: Map<string, PluginConfig> = new Map();

  // 注册插件
  register(plugin: IPlugin, config?: PluginConfig): void {
    this.plugins.set(plugin.name, plugin);
    this.pluginConfigs.set(plugin.name, config || { enabled: true });
  }

  // 动态加载并注册插件
  async loadAndRegisterPlugin(url: string, config?: PluginConfig): Promise<IPlugin> {
    const plugin = await pluginLoader.loadPluginFromURL(url, config);
    this.register(plugin, config);
    return plugin;
  }

  // 从存储加载并注册插件
  async loadAndRegisterPluginFromStorage(key: string, config?: PluginConfig): Promise<IPlugin> {
    const plugin = await pluginLoader.loadPluginFromStorage(key, config);
    this.register(plugin, config);
    return plugin;
  }

  // 取消注册插件
  unregister(name: string): void {
    this.plugins.delete(name);
    this.pluginConfigs.delete(name);
  }

  // 获取所有插件
  getAllPlugins(): IPlugin[] {
    return Array.from(this.plugins.values());
  }

  // 获取已启用的插件
  getEnabledPlugins(): IPlugin[] {
    return this.getAllPlugins().filter(plugin => {
      const config = this.pluginConfigs.get(plugin.name);
      return config?.enabled !== false;
    });
  }

  // 获取插件
  getPlugin(name: string): IPlugin | undefined {
    return this.plugins.get(name);
  }

  // 获取插件配置
  getPluginConfig(name: string): PluginConfig | undefined {
    return this.pluginConfigs.get(name);
  }

  // 更新插件配置
  updatePluginConfig(name: string, config: Partial<PluginConfig>): void {
    const currentConfig = this.pluginConfigs.get(name) || { enabled: true };
    this.pluginConfigs.set(name, { ...currentConfig, ...config });
  }

  // 启用/禁用插件
  setPluginEnabled(name: string, enabled: boolean): void {
    this.updatePluginConfig(name, { enabled });
  }

  // 执行插件
  async executePlugin(name: string, context: ExtractedContent): Promise<void> {
    const plugin = this.plugins.get(name);
    if (!plugin) {
      throw new Error(`Plugin "${name}" not found`);
    }

    const config = this.pluginConfigs.get(name);
    if (config?.enabled === false) {
      throw new Error(`Plugin "${name}" is disabled`);
    }

    await plugin.execute(context);
  }

  // 批量执行插件
  async executeAll(context: ExtractedContent): Promise<void> {
    const enabledPlugins = this.getEnabledPlugins();
    for (const plugin of enabledPlugins) {
      try {
        await plugin.execute(context);
      } catch (error) {
        console.error(`Error executing plugin "${plugin.name}":`, error);
      }
    }
  }
 
  // 动态加载所有已安装的插件
  async loadInstalledPlugins(): Promise<void> {
    try {
      const installedPlugins = await pluginLoader.getInstalledPlugins();
      for (const pluginInfo of installedPlugins) {
        try {
          await this.loadAndRegisterPluginFromStorage(pluginInfo.key);
        } catch (error) {
          // 如果是 CSP 相关错误，给出更友好的提示
          const errorMessage = error instanceof Error ? error.message : String(error);
          if (errorMessage.includes('CSP') || errorMessage.includes('Content Security Policy') || errorMessage.includes('unsafe-eval')) {
            console.warn(
              `[PluginManager] Plugin "${pluginInfo.name}" cannot be loaded due to CSP restrictions. ` +
              `Please reinstall it with a URL reference instead of code string.`
            );
          } else {
            console.error(`[PluginManager] Failed to load installed plugin "${pluginInfo.name}":`, error);
          }
        }
      }
    } catch (error) {
      console.error('[PluginManager] Failed to load installed plugins:', error);
    }
  }
}

// 全局插件管理器实例
export const pluginManager = new PluginManager();
