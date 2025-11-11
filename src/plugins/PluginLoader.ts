// 插件加载器 - 支持动态加载外部插件
import { IPlugin, PluginConfig } from './IPlugin';

export class PluginLoader {
  private loadedPlugins: Set<string> = new Set();

  /**
   * 从URL动态加载插件
   * 注意：由于 Chrome 扩展的 CSP 限制（script-src 'self'），所有外部 URL 都需要通过 fetch + data URL 方式加载
   */
  async loadPluginFromURL(url: string, config?: PluginConfig): Promise<IPlugin> {
    // 检查是否已加载
    if (this.loadedPlugins.has(url)) {
      throw new Error(`Plugin from ${url} is already loaded`);
    }

    try {
      // 检查是否是扩展内部资源
      const isExtensionResource = url.startsWith('chrome-extension://') || url.startsWith(chrome.runtime.getURL(''));
      
      let moduleUrl = url;
      
      // 如果是外部 URL（非扩展内部资源），需要通过 fetch 获取代码并使用 data URL
      if (!isExtensionResource) {
        console.log(`[PluginLoader] Loading plugin from external URL: ${url}`);
        
        // 使用 fetch 获取代码
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Failed to fetch plugin: ${response.status} ${response.statusText}`);
        }
        
        // 检查 Content-Type
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('javascript') && !contentType.includes('text/plain') && !contentType.includes('application/octet-stream')) {
          console.warn(`[PluginLoader] Unexpected Content-Type: ${contentType}, continuing anyway...`);
        }
        
        const code = await response.text();
        
        // 检查代码格式
        if (!code.trim()) {
          throw new Error('Plugin file is empty');
        }
        
        // 验证代码是否包含 export default
        if (!code.includes('export default') && !code.includes('export default class')) {
          throw new Error('Plugin file must export a default class. Make sure it uses "export default class PluginName"');
        }
        
        // 使用 data URL 方式（base64 编码）
        // 注意：Chrome 扩展的 CSP 可能仍然限制 data URL，但这是唯一可行的方法
        try {
          const base64Code = btoa(unescape(encodeURIComponent(code)));
          moduleUrl = `data:application/javascript;base64,${base64Code}`;
          
          console.log(`[PluginLoader] Created data URL for plugin (code length: ${code.length} chars, base64 length: ${base64Code.length} chars)`);
        } catch (encodeError) {
          throw new Error(`Failed to encode plugin code: ${encodeError instanceof Error ? encodeError.message : String(encodeError)}`);
        }
      }
      
      // 尝试加载插件代码
      let module;
      try {
        module = await import(moduleUrl);
      } catch (importError) {
        // 如果导入失败，提供更详细的错误信息
        const errorMsg = importError instanceof Error ? importError.message : String(importError);
        
        // 检查是否是 CSP 相关错误
        if (errorMsg.includes('CSP') || errorMsg.includes('Content Security Policy') || 
            errorMsg.includes('Cannot find module') || errorMsg.includes('Refused to load')) {
          throw new Error(
            `无法加载插件 "${url}"。\n\n` +
            `原因：Chrome 扩展的 CSP（内容安全策略）限制不允许从外部 URL 动态导入模块。\n\n` +
            `解决方案：\n` +
            `1. 将插件文件添加到扩展内部（推荐用于开发）\n` +
            `   - 复制插件文件到 src/plugins/custom/\n` +
            `   - 在 src/plugins/index.ts 中导入并注册\n` +
            `   - 重新编译项目\n\n` +
            `2. 使用扩展的 web_accessible_resources（需要修改 manifest.json）\n\n` +
            `3. 修改 manifest.json 的 CSP（不推荐，可能不安全）\n\n` +
            `详细错误: ${errorMsg}`
          );
        }
        
        throw new Error(`Failed to import plugin module: ${errorMsg}`);
      }
      
      // 验证插件结构
      if (!module.default) {
        throw new Error('Invalid plugin structure: plugin must export a default class');
      }
      
      if (typeof module.default.execute !== 'function') {
        throw new Error('Invalid plugin structure: plugin class must have an execute method');
      }

      const plugin = new module.default();
      
      // 验证插件属性
      if (!plugin.name || !plugin.version || !plugin.description) {
        throw new Error('Invalid plugin structure: plugin must have name, version, and description properties');
      }
      
      // 标记为已加载
      this.loadedPlugins.add(url);
      
      console.log(`[PluginLoader] Successfully loaded plugin: ${plugin.name} v${plugin.version}`);
      
      return plugin;
    } catch (error) {
      console.error(`[PluginLoader] Failed to load plugin from ${url}:`, error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // 提供更友好的错误信息
      if (errorMessage.includes('CSP') || errorMessage.includes('Content Security Policy') || 
          errorMessage.includes('Cannot find module') || errorMessage.includes('Failed to fetch')) {
        throw new Error(
          `无法加载插件 "${url}"。\n\n` +
          `可能的原因：\n` +
          `1. Chrome 扩展的 CSP 限制（localhost/http URL 无法直接导入）\n` +
          `2. 服务器未设置正确的 CORS 头\n` +
          `3. 插件文件格式不正确\n\n` +
          `建议解决方案：\n` +
          `1. 使用 HTTPS URL（推荐）：将插件托管到 GitHub Pages 或其他 HTTPS 服务\n` +
          `2. 检查插件文件格式：确保使用 ES6 模块格式（export default class）\n` +
          `3. 检查服务器 CORS 设置\n\n` +
          `详细错误: ${errorMessage}`
        );
      }
      
      throw new Error(`Failed to load plugin from ${url}: ${errorMessage}`);
    }
  }

  /**
   * 从本地存储加载插件
   * 注意：由于 CSP 限制，不能使用 new Function() 动态执行代码
   * 此方法已被禁用，建议使用 loadPluginFromURL 或预编译的插件
   */
  async loadPluginFromStorage(key: string, config?: PluginConfig): Promise<IPlugin> {
    try {
      const result = await chrome.storage.local.get([key]);
      const pluginData = result[key];
      
      if (!pluginData) {
        throw new Error(`Plugin with key "${key}" not found in storage`);
      }

      // CSP 不允许使用 new Function() 或 eval()
      // 因此动态代码执行功能已被禁用
      // 如果插件数据包含 URL，尝试从 URL 加载
      if (pluginData.url) {
        console.warn(`[PluginLoader] Plugin "${key}" stored as code string. Loading from URL instead: ${pluginData.url}`);
        return await this.loadPluginFromURL(pluginData.url, config);
      }

      // 如果插件代码是 JSON 序列化的插件配置，尝试解析
      if (pluginData.pluginConfig) {
        try {
          const config = typeof pluginData.pluginConfig === 'string' 
            ? JSON.parse(pluginData.pluginConfig) 
            : pluginData.pluginConfig;
          
          if (config.url) {
            return await this.loadPluginFromURL(config.url, config);
          }
        } catch (e) {
          console.error(`[PluginLoader] Failed to parse plugin config:`, e);
        }
      }

      // 如果无法安全加载，抛出错误
      throw new Error(
        `Cannot load plugin "${key}" from storage due to Content Security Policy restrictions. ` +
        `Dynamic code execution (eval/Function) is not allowed. ` +
        `Please use loadPluginFromURL() with a plugin URL instead, ` +
        `or reinstall the plugin with a URL reference.`
      );
    } catch (error) {
      console.error(`[PluginLoader] Failed to load plugin from storage:`, error);
      throw error;
    }
  }

  /**
   * 从manifest文件加载插件列表
   */
  async loadPluginsFromManifest(manifestUrl: string): Promise<IPlugin[]> {
    try {
      const response = await fetch(manifestUrl);
      const manifest = await response.json();
      
      const plugins: IPlugin[] = [];
      
      for (const pluginConfig of manifest.plugins || []) {
        const plugin = await this.loadPluginFromURL(pluginConfig.url, pluginConfig.config);
        plugins.push(plugin);
      }
      
      return plugins;
    } catch (error) {
      console.error('Failed to load plugins from manifest:', error);
      throw error;
    }
  }

  /**
   * 安装插件到本地存储
   * 注意：由于 CSP 限制，code 参数将被忽略，建议使用 url 参数
   */
  async installPlugin(pluginData: {
    key: string;
    name: string;
    version: string;
    description: string;
    icon?: string;
    code?: string; // 已废弃：由于 CSP 限制无法执行
    url?: string; // 推荐：插件 URL
  }): Promise<void> {
    try {
      const pluginStorageData: any = {
        name: pluginData.name,
        version: pluginData.version,
        description: pluginData.description,
        icon: pluginData.icon,
        installedAt: new Date().toISOString()
      };

      // 优先使用 URL
      if (pluginData.url) {
        pluginStorageData.url = pluginData.url;
      } else if (pluginData.code) {
        // 如果提供了代码但没有 URL，警告用户
        console.warn(
          `[PluginLoader] Plugin "${pluginData.name}" installed with code string, ` +
          `but code execution is disabled due to CSP. ` +
          `Please provide a URL instead for the plugin to work properly.`
        );
        pluginStorageData.code = pluginData.code; // 保留但不执行
      }

      await chrome.storage.local.set({
        [pluginData.key]: pluginStorageData
      });
      
      this.loadedPlugins.add(pluginData.key);
    } catch (error) {
      console.error('[PluginLoader] Failed to install plugin:', error);
      throw error;
    }
  }

  /**
   * 卸载插件
   */
  async uninstallPlugin(key: string): Promise<void> {
    try {
      await chrome.storage.local.remove(key);
      this.loadedPlugins.delete(key);
    } catch (error) {
      console.error(`Failed to uninstall plugin "${key}":`, error);
      throw error;
    }
  }

  /**
   * 获取已安装的插件列表
   */
  async getInstalledPlugins(): Promise<Array<{
    key: string;
    name: string;
    version: string;
    description: string;
    icon?: string;
  }>> {
    try {
      const allData = await chrome.storage.local.get(null);
      const plugins: any[] = [];
      
      for (const [key, value] of Object.entries(allData)) {
        if (value && typeof value === 'object' && 'name' in value && 'code' in value) {
          plugins.push({
            key,
            name: value.name,
            version: value.version,
            description: value.description,
            icon: value.icon
          });
        }
      }
      
      return plugins;
    } catch (error) {
      console.error('Failed to get installed plugins:', error);
      return [];
    }
  }

  /**
   * 检查插件更新
   */
  async checkPluginUpdates(): Promise<Array<{
    key: string;
    currentVersion: string;
    latestVersion: string;
  }>> {
    // 实现检查插件更新的逻辑
    // 可以从远程服务器检查版本信息
    return [];
  }

  /**
   * 更新插件
   */
  async updatePlugin(key: string, updateUrl: string): Promise<void> {
    try {
      const response = await fetch(updateUrl);
      const pluginData = await response.json();
      
      await chrome.storage.local.set({
        [key]: {
          ...pluginData,
          updatedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error(`Failed to update plugin "${key}":`, error);
      throw error;
    }
  }
}

export const pluginLoader = new PluginLoader();
