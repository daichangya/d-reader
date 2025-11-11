// Plugin Manager page script
import { pluginLoader } from './plugins/PluginLoader';
import { pluginManager } from './plugins';
import { registerPlugins } from './plugins';

interface PluginDisplayInfo {
  key: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  builtIn: boolean;
}

class PluginManagerPage {
  private currentTab: string = 'installed';
  private allPlugins: PluginDisplayInfo[] = [];
  private filteredPlugins: PluginDisplayInfo[] = [];
  private executingPlugins: Set<string> = new Set();

  constructor() {
    this.initialize();
  }

  private async initialize(): Promise<void> {
    // 注册内置插件
    try {
      await registerPlugins();
    } catch (error) {
      console.error('Failed to register plugins:', error);
      this.showNotification('Failed to register some plugins. Check console for details.', 'error');
    }
    
    this.initializeTabs();
    this.initializeSearch();
    this.initializeKeyboardShortcuts();
    await this.loadInstalledPlugins();
  }

  private initializeKeyboardShortcuts(): void {
    // ESC 键关闭所有通知
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const notifications = document.querySelectorAll('.notification');
        notifications.forEach(notification => {
          this.removeNotification(notification as HTMLElement);
        });
      }
      
      // Ctrl+F 或 Cmd+F 聚焦搜索框
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        const searchInput = document.getElementById('search-input') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
    });
  }

  private initializeSearch(): void {
    const searchInput = document.getElementById('search-input') as HTMLInputElement;
    if (!searchInput) return;

    // 使用防抖优化搜索性能
    let searchTimeout: number;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      const query = (e.target as HTMLInputElement).value.trim().toLowerCase();
      
      searchTimeout = window.setTimeout(() => {
        this.filterPlugins(query);
      }, 300);
    });
  }

  private initializeTabs(): void {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const tabId = tab.getAttribute('data-tab');
        if (tabId) {
          this.switchTab(tabId);
        }
      });
    });
  }

  private switchTab(tabId: string): void {
    this.currentTab = tabId;

    // Update tab buttons
    document.querySelectorAll('.tab').forEach(tab => {
      tab.classList.remove('active');
      if (tab.getAttribute('data-tab') === tabId) {
        tab.classList.add('active');
      }
    });

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
      if (content.id === `tab-${tabId}`) {
        content.classList.add('active');
      }
    });
  }

  private async loadInstalledPlugins(): Promise<void> {
    const container = document.getElementById('installed-plugins');
    if (!container) return;

    try {
      // 获取内置插件
      const builtInPlugins: PluginDisplayInfo[] = pluginManager.getAllPlugins().map(plugin => ({
        key: plugin.name.toLowerCase().replace(/\s+/g, '-'),
        name: plugin.name,
        version: plugin.version || '1.0.0',
        description: plugin.description || '',
        icon: plugin.icon || '🔧',
        builtIn: true
      }));

      // 获取已安装的自定义插件
      const installedPlugins: PluginDisplayInfo[] = (await pluginLoader.getInstalledPlugins()).map(plugin => ({
        key: plugin.key,
        name: plugin.name,
        version: plugin.version || '1.0.0',
        description: plugin.description || '',
        icon: plugin.icon || '🔧',
        builtIn: false
      }));

      this.allPlugins = [...builtInPlugins, ...installedPlugins];
      this.filteredPlugins = [...this.allPlugins];

      // 更新统计信息
      this.updateStats();

      // 应用当前搜索过滤
      const searchInput = document.getElementById('search-input') as HTMLInputElement;
      if (searchInput) {
        this.filterPlugins(searchInput.value.trim().toLowerCase());
      } else {
        this.renderPlugins();
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      container.innerHTML = `
        <div class="empty-state">
          <h3>❌ Error loading plugins</h3>
          <p>${this.escapeHtml(errorMessage)}</p>
          <button class="btn btn-primary" style="margin-top: 15px;" onclick="location.reload()">Retry</button>
        </div>
      `;
      console.error('[PluginManagerPage] Error loading plugins:', error);
      this.showNotification('Failed to load plugins. Check console for details.', 'error');
    }
  }

  private updateStats(): void {
    const statsContainer = document.getElementById('plugin-stats');
    const statTotal = document.getElementById('stat-total');
    const statBuiltin = document.getElementById('stat-builtin');
    const statCustom = document.getElementById('stat-custom');

    if (statsContainer && statTotal && statBuiltin && statCustom) {
      const builtInCount = this.allPlugins.filter(p => p.builtIn).length;
      const customCount = this.allPlugins.filter(p => !p.builtIn).length;

      statTotal.textContent = this.allPlugins.length.toString();
      statBuiltin.textContent = builtInCount.toString();
      statCustom.textContent = customCount.toString();

      statsContainer.style.display = this.allPlugins.length > 0 ? 'flex' : 'none';
    }
  }

  private filterPlugins(query: string): void {
    if (!query) {
      this.filteredPlugins = [...this.allPlugins];
    } else {
      this.filteredPlugins = this.allPlugins.filter(plugin => 
        plugin.name.toLowerCase().includes(query) ||
        plugin.description.toLowerCase().includes(query) ||
        plugin.version.toLowerCase().includes(query)
      );
    }
    this.renderPlugins();
  }

  private renderPlugins(): void {
    const container = document.getElementById('installed-plugins');
    if (!container) return;

    if (this.filteredPlugins.length === 0) {
      const searchInput = document.getElementById('search-input') as HTMLInputElement;
      const hasSearchQuery = searchInput && searchInput.value.trim().length > 0;
      
      container.innerHTML = `
        <div class="empty-state">
          <h3>${hasSearchQuery ? '🔍 No plugins found' : '📦 No plugins installed'}</h3>
          <p>${hasSearchQuery 
            ? 'Try adjusting your search query or clear the search box' 
            : 'Install plugins from the Custom tab or add built-in plugins'}</p>
          ${hasSearchQuery ? `<button class="btn btn-secondary" style="margin-top: 15px;" onclick="document.getElementById('search-input').value=''; document.getElementById('search-input').dispatchEvent(new Event('input'))">Clear Search</button>` : ''}
        </div>
      `;
      return;
    }

    container.innerHTML = this.filteredPlugins.map(plugin => {
      const isExecuting = this.executingPlugins.has(plugin.name);
      return `
        <div class="plugin-card ${isExecuting ? 'loading' : ''}" data-plugin-name="${this.escapeHtml(plugin.name)}">
          <div class="plugin-header">
            <span class="plugin-icon">${plugin.icon || '🔧'}</span>
            <span class="plugin-name">${this.escapeHtml(plugin.name)}</span>
            ${plugin.builtIn ? '<span class="plugin-badge built-in">Built-in</span>' : '<span class="plugin-badge">Custom</span>'}
          </div>
          <div class="plugin-version">v${this.escapeHtml(plugin.version)}</div>
          <div class="plugin-description">${this.escapeHtml(plugin.description || 'No description')}</div>
          <div class="plugin-actions">
            <button class="btn btn-primary" data-execute="${this.escapeHtml(plugin.name)}" title="Execute plugin" ${isExecuting ? 'disabled' : ''}>
              ${isExecuting ? '⏳ Executing...' : '▶️ Execute'}
            </button>
            ${plugin.builtIn ? '' : `<button class="btn btn-danger" data-uninstall="${plugin.key}" ${isExecuting ? 'disabled' : ''}>Uninstall</button>`}
          </div>
        </div>
      `;
    }).join('');

    // Bind execute buttons
    container.querySelectorAll('[data-execute]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const pluginName = (e.target as HTMLElement).getAttribute('data-execute');
        if (pluginName && !this.executingPlugins.has(pluginName)) {
          await this.executePlugin(pluginName);
        }
      });
    });

    // Bind uninstall buttons
    container.querySelectorAll('[data-uninstall]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const key = (e.target as HTMLElement).getAttribute('data-uninstall');
        if (key) {
          await this.uninstallPlugin(key);
        }
      });
    });
  }

  private async executePlugin(pluginName: string): Promise<void> {
    if (this.executingPlugins.has(pluginName)) {
      return; // 防止重复执行
    }

    this.executingPlugins.add(pluginName);
    this.renderPlugins(); // 更新UI显示加载状态

    try {
      // 获取当前页面的内容
      const context = this.getPageContext();
      
      // 执行插件
      await pluginManager.executePlugin(pluginName, context);
      
      this.showNotification(`Plugin "${pluginName}" executed successfully!`, 'success');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.showNotification(`Failed to execute plugin: ${errorMessage}`, 'error');
      console.error(`[PluginManagerPage] Failed to execute plugin "${pluginName}":`, error);
    } finally {
      this.executingPlugins.delete(pluginName);
      this.renderPlugins(); // 更新UI移除加载状态
    }
  }

  private getPageContext(): any {
    // 尝试从全局变量获取阅读模式的内容
    if ((window as any).dReaderContext) {
      return (window as any).dReaderContext;
    }
    
    // 如果没有，从当前页面提取基本信息
    return {
      title: document.title || 'Current Page',
      content: document.body.innerText || document.body.textContent || '',
      url: window.location.href,
      author: this.extractAuthor(),
      publishDate: this.extractPublishDate()
    };
  }

  private extractAuthor(): string | undefined {
    // 尝试从 meta 标签提取作者
    const authorMeta = document.querySelector('meta[name="author"]');
    if (authorMeta) {
      return (authorMeta as HTMLMetaElement).content;
    }
    
    // 尝试从其他常见位置提取
    const authorElement = document.querySelector('[rel="author"], .author, [itemprop="author"]');
    if (authorElement) {
      return authorElement.textContent?.trim() || undefined;
    }
    
    return undefined;
  }

  private extractPublishDate(): string | undefined {
    // 尝试从 meta 标签提取发布日期
    const dateMeta = document.querySelector('meta[property="article:published_time"], meta[name="publish-date"]');
    if (dateMeta) {
      return (dateMeta as HTMLMetaElement).content;
    }
    
    // 尝试从其他常见位置提取
    const dateElement = document.querySelector('[itemprop="datePublished"], .publish-date, time[datetime]');
    if (dateElement) {
      const datetime = (dateElement as HTMLElement).getAttribute('datetime') || dateElement.textContent;
      return datetime?.trim() || undefined;
    }
    
    return undefined;
  }

  private async uninstallPlugin(key: string): Promise<void> {
    const plugin = this.allPlugins.find(p => p.key === key);
    const pluginName = plugin?.name || 'this plugin';
    
    if (!confirm(`Are you sure you want to uninstall "${pluginName}"?`)) {
      return;
    }

    try {
      await pluginLoader.uninstallPlugin(key);
      pluginManager.unregister(key);
      this.showNotification(`Plugin "${pluginName}" uninstalled successfully!`, 'success');
      await this.loadInstalledPlugins();
    } catch (error) {
      this.showNotification('Failed to uninstall plugin: ' + (error instanceof Error ? error.message : String(error)), 'error');
    }
  }


  private showNotification(message: string, type: 'success' | 'error'): void {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const messageSpan = document.createElement('span');
    messageSpan.textContent = message;
    notification.appendChild(messageSpan);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'notification-close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Close notification');
    closeBtn.addEventListener('click', () => {
      this.removeNotification(notification);
    });
    notification.appendChild(closeBtn);

    document.body.appendChild(notification);

    // 自动消失（3秒后）
    const autoRemoveTimeout = setTimeout(() => {
      this.removeNotification(notification);
    }, 3000);

    // 保存timeout ID以便手动关闭时清除
    (notification as any).__autoRemoveTimeout = autoRemoveTimeout;
  }

  private removeNotification(notification: HTMLElement): void {
    // 清除自动移除的定时器
    if ((notification as any).__autoRemoveTimeout) {
      clearTimeout((notification as any).__autoRemoveTimeout);
    }

    notification.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 300);
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new PluginManagerPage();
  });
} else {
  new PluginManagerPage();
}

