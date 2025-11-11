// 插件管理界面组件
import { pluginLoader } from '../plugins/PluginLoader';
import { pluginManager } from '../plugins';

// HTML 转义辅助函数
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export class PluginManagerUI {
  private panel: HTMLElement | null = null;

  create(): HTMLElement {
    this.panel = document.createElement('div');
    this.panel.id = 'd-reader-plugin-manager';
    this.panel.className = 'd-reader-plugin-manager-panel';
    this.panel.innerHTML = this.getPanelHTML();

    this.attachEventListeners();
    this.loadInstalledPlugins();

    return this.panel;
  }

  private getPanelHTML(): string {
    return `
      <div class="plugin-manager-container">
        <div class="plugin-manager-header">
          <h2>📦 插件管理</h2>
          <button class="plugin-manager-close" id="plugin-manager-close">✕</button>
        </div>

        <div class="plugin-manager-tabs">
          <button class="plugin-tab active" data-tab="installed">已安装</button>
          <button class="plugin-tab" data-tab="market">插件市场</button>
        </div>

        <div class="plugin-manager-content">
          <!-- 已安装插件 -->
          <div class="plugin-tab-content active" id="tab-installed">
            <div class="plugin-list" id="installed-plugins">
              <div class="plugin-loading">正在加载插件列表...</div>
            </div>
          </div>

          <!-- 插件市场 -->
          <div class="plugin-tab-content" id="tab-market">
            <div class="plugin-market-placeholder">
              <p>插件市场功能开发中...</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private attachEventListeners(): void {
    if (!this.panel) return;

    // 关闭按钮
    const closeBtn = this.panel.querySelector('#plugin-manager-close');
    closeBtn?.addEventListener('click', () => this.hide());

    // Tab切换
    const tabs = this.panel.querySelectorAll('.plugin-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const tabId = tab.getAttribute('data-tab');
        this.switchTab(tabId || 'installed');
      });
    });

  }

  private switchTab(tabId: string): void {
    if (!this.panel) return;

    // 移除所有active类
    this.panel.querySelectorAll('.plugin-tab').forEach(tab => {
      tab.classList.remove('active');
    });
    this.panel.querySelectorAll('.plugin-tab-content').forEach(content => {
      content.classList.remove('active');
    });

    // 激活选中的tab
    const activeTab = this.panel.querySelector(`[data-tab="${tabId}"]`);
    const activeContent = this.panel.querySelector(`#tab-${tabId}`);
    activeTab?.classList.add('active');
    activeContent?.classList.add('active');
  }

  private async loadInstalledPlugins(): Promise<void> {
    if (!this.panel) return;

    const container = this.panel.querySelector('#installed-plugins');
    if (!container) return;

    try {
      // 获取所有已注册的插件（包括内置插件）
      const allPlugins = pluginManager.getAllPlugins().map(plugin => ({
        name: plugin.name,
        version: plugin.version,
        description: plugin.description,
        icon: plugin.icon,
        isBuiltIn: true,
        key: undefined as string | undefined
      }));

      // 获取动态安装的插件
      const installedPlugins = await pluginLoader.getInstalledPlugins();
      const dynamicPlugins = installedPlugins.map(plugin => ({
        name: plugin.name,
        version: plugin.version,
        description: plugin.description,
        icon: plugin.icon,
        key: plugin.key,
        isBuiltIn: false
      }));

      // 合并所有插件
      const allPluginsList = [...allPlugins, ...dynamicPlugins];
      
      if (allPluginsList.length === 0) {
        container.innerHTML = '<div class="plugin-empty">暂无已安装的插件</div>';
        return;
      }

      container.innerHTML = allPluginsList.map(plugin => `
        <div class="plugin-item">
          <div class="plugin-info">
            <h3>${plugin.icon || '🔧'} ${plugin.name}</h3>
            <p class="plugin-version">v${plugin.version}</p>
            <p class="plugin-description">${plugin.description}</p>
            ${plugin.isBuiltIn ? '<span class="plugin-badge">内置</span>' : ''}
          </div>
          <div class="plugin-actions">
            <button class="plugin-btn-primary" data-execute="${escapeHtml(plugin.name)}" title="执行插件">▶️ 执行</button>
            ${!plugin.isBuiltIn && plugin.key ? `<button class="plugin-btn-danger" data-uninstall="${plugin.key}">卸载</button>` : ''}
          </div>
        </div>
      `).join('');

      // 绑定执行按钮
      container.querySelectorAll('[data-execute]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const pluginName = (e.target as HTMLElement).getAttribute('data-execute');
          if (pluginName) {
            await this.executePlugin(pluginName);
          }
        });
      });

      // 绑定卸载按钮
      container.querySelectorAll('[data-uninstall]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const key = (e.target as HTMLElement).getAttribute('data-uninstall');
          if (key) {
            await this.uninstallPlugin(key);
          }
        });
      });

    } catch (error) {
      container.innerHTML = '<div class="plugin-error">加载插件失败</div>';
    }
  }


  private async executePlugin(pluginName: string): Promise<void> {
    try {
      // 获取当前页面的内容
      const context = this.getPageContext();
      
      // 执行插件
      await pluginManager.executePlugin(pluginName, context);
      
      this.showNotification(`插件 "${pluginName}" 执行成功！`, 'success');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.showNotification(`插件执行失败: ${errorMessage}`, 'error');
      console.error(`[PluginManagerUI] Failed to execute plugin "${pluginName}":`, error);
    }
  }

  private getPageContext(): any {
    // 尝试从全局变量获取阅读模式的内容
    if ((window as any).dReaderContext) {
      return (window as any).dReaderContext;
    }
    
    // 如果没有，从当前页面提取基本信息
    return {
      title: document.title || '当前页面',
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
    if (!confirm('确定要卸载此插件吗？')) return;

    try {
      await pluginLoader.uninstallPlugin(key);
      pluginManager.unregister(key);
      
      this.showNotification('插件卸载成功！', 'success');
      await this.loadInstalledPlugins();
    } catch (error) {
      this.showNotification('卸载失败: ' + (error as Error).message, 'error');
    }
  }

  private showNotification(message: string, type: 'success' | 'error'): void {
    const notification = document.createElement('div');
    notification.className = `plugin-notification plugin-notification-${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.classList.add('plugin-notification-show');
    }, 10);

    setTimeout(() => {
      notification.classList.remove('plugin-notification-show');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  show(): void {
    // 如果 panel 属性为 null，但 DOM 中存在面板，重新获取
    if (!this.panel) {
      const existingPanel = document.getElementById('d-reader-plugin-manager');
      if (existingPanel) {
        this.panel = existingPanel as HTMLElement;
        console.log('[PluginManagerUI] Recovered panel from DOM');
      } else {
        console.warn('[PluginManagerUI] Panel not created yet');
        return;
      }
    }
    
    // 如果面板不在 DOM 中，先添加到 DOM
    if (!this.panel.parentNode) {
      // 确保添加到 body 的最外层，作为 body 的直接子元素
      // 这样即使阅读模式容器有高 z-index，插件面板也能显示在上面
      document.body.appendChild(this.panel);
      console.log('[PluginManagerUI] Panel appended to body');
    }
    
    // 显示面板
    setTimeout(() => {
      this.panel?.classList.add('plugin-manager-show');
    }, 10);
  }

  hide(): void {
    if (this.panel) {
      this.panel.classList.remove('plugin-manager-show');
      setTimeout(() => {
        if (this.panel && this.panel.parentNode) {
          this.panel.remove();
        }
        // 注意：不将 this.panel 设置为 null，以便下次可以重用
      }, 300);
    }
  }
}

// 导出单例
export const pluginManagerUI = new PluginManagerUI();
