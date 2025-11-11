// 阅读器组件
import { ExtractedContent, ReadingModeSettings } from '../types';
import { ContentExtractor } from '../utils';
import { Toolbar } from './Toolbar';
import { registerPlugins, pluginManager } from '../plugins';
import { pluginManagerUI } from './PluginManagerUI';

export class Reader {
  private container: HTMLElement | null = null;
  private toolbar: Toolbar | null = null;
  private settings: ReadingModeSettings;
  private extractedContent: ExtractedContent | null = null;

  constructor(settings: ReadingModeSettings) {
    this.settings = settings;
  }

  async create(): Promise<HTMLElement> {
    // 注册插件（包括动态加载）
    await registerPlugins();
    
    // 提取内容
    this.extractedContent = await ContentExtractor.extractContent();
    
    // 创建容器
    this.container = document.createElement('div');
    this.container.id = 'd-reader-container';
    this.container.className = 'd-reader-active';
    
    // 创建工具栏
    this.toolbar = new Toolbar(this.settings);
    const toolbarElement = this.toolbar.create();
    
    // 创建内容
    const content = this.createContent();
    
    // 组装容器
    this.container.appendChild(toolbarElement);
    this.container.appendChild(content);
    
    // 应用样式
    this.applyStyles();
    
    // 监听设置变化
    this.setupEventListeners();
    
    return this.container;
  }

  private createContent(): HTMLElement {
    const content = document.createElement('div');
    content.className = 'd-reader-content-wrapper';
    
    // 创建头部
    const header = this.createHeader();
    content.appendChild(header);
    
    // 创建正文
    const mainContent = this.createMainContent();
    content.appendChild(mainContent);
    
    // 创建底部
    const footer = this.createFooter();
    content.appendChild(footer);
    
    return content;
  }

  private createHeader(): HTMLElement {
    const header = document.createElement('div');
    header.className = 'd-reader-header';
    
    const title = document.createElement('h1');
    title.className = 'd-reader-title';
    title.textContent = this.extractedContent?.title || '无标题';
    header.appendChild(title);

    if (this.extractedContent?.author || this.extractedContent?.publishDate) {
      const meta = document.createElement('div');
      meta.className = 'd-reader-meta';
      
      if (this.extractedContent.author) {
        const author = document.createElement('span');
        author.className = 'd-reader-author';
        author.textContent = this.extractedContent.author;
        meta.appendChild(author);
      }
      
      if (this.extractedContent.publishDate) {
        const date = document.createElement('span');
        date.className = 'd-reader-date';
        date.textContent = this.extractedContent.publishDate;
        meta.appendChild(date);
      }
      
      header.appendChild(meta);
    }

    return header;
  }

  private createMainContent(): HTMLElement {
    const content = document.createElement('div');
    content.className = 'd-reader-content';
    content.innerHTML = this.formatContent(this.extractedContent?.content || '');
    return content;
  }

  private createFooter(): HTMLElement {
    const footer = document.createElement('div');
    footer.className = 'd-reader-footer';
    
    const source = document.createElement('a');
    source.href = this.extractedContent?.url || '#';
    source.textContent = '查看原文';
    source.target = '_blank';
    footer.appendChild(source);
    
    return footer;
  }

  private formatContent(content: string): string {
    return content
      .split('\n')
      .filter(line => line.trim().length > 0)
      .map(line => `<p>${line.trim()}</p>`)
      .join('');
  }

  private applyStyles(): void {
    if (!this.container) return;

    // 移除现有的样式类
    this.container.className = this.container.className.replace(/d-reader-theme-\w+/g, '');
    this.container.className = this.container.className.replace(/d-reader-font-\w+/g, '');
    this.container.className = this.container.className.replace(/d-reader-size-\w+/g, '');
    this.container.className = this.container.className.replace(/d-reader-line-\w+/g, '');
    this.container.className = this.container.className.replace(/d-reader-width-\w+/g, '');

    // 添加新的样式类
    this.container.classList.add(`d-reader-theme-${this.settings.theme}`);
    this.container.classList.add(`d-reader-font-${this.settings.fontFamily}`);
    this.container.classList.add(`d-reader-size-${this.settings.fontSize}`);
    this.container.classList.add(`d-reader-line-${this.settings.lineHeight}`);
    this.container.classList.add(`d-reader-width-${this.settings.maxWidth}`);
  }

  private setupEventListeners(): void {
    // 监听设置变化
    document.addEventListener('d-reader-settings-change', (e: any) => {
      this.settings = e.detail.settings;
      this.applyStyles();
      if (this.toolbar) {
        this.toolbar.updateSettings(this.settings);
      }
    });

    // 监听操作事件
    document.addEventListener('d-reader-action', (e: any) => {
      this.handleAction(e.detail.action, e.detail);
    });
  }

  private async handleAction(action: string, data?: any): Promise<void> {
    switch (action) {
      case 'export':
        await this.executeExportPlugin(data?.format);
        break;
      case 'print':
        await this.executePrintPlugin();
        break;
      case 'share':
        await this.executeSharePlugin();
        break;
      case 'plugins':
        this.openPluginManager();
        break;
      case 'settings':
        this.openSettings();
        break;
      case 'exit':
        await this.exit();
        break;
    }
  }

  private async executeExportPlugin(format: string): Promise<void> {
    if (!this.extractedContent) return;
    
    try {
      const pluginName = format === 'markdown' ? 'Markdown Export' : 'Text Export';
      await pluginManager.executePlugin(pluginName, this.extractedContent);
    } catch (error) {
      console.error('Export failed:', error);
    }
  }

  private async executePrintPlugin(): Promise<void> {
    if (!this.extractedContent) return;
    
    try {
      await pluginManager.executePlugin('Print', this.extractedContent);
    } catch (error) {
      console.error('Print failed:', error);
    }
  }

  private async executeSharePlugin(): Promise<void> {
    if (!this.extractedContent) return;
    
    try {
      await pluginManager.executePlugin('Share', this.extractedContent);
    } catch (error) {
      console.error('Share failed:', error);
    }
  }

  private async exportContent(): Promise<void> {
    if (!this.extractedContent) return;

    const markdown = `# ${this.extractedContent.title}\n\n${
      this.extractedContent.author ? `**作者:** ${this.extractedContent.author}\n\n` : ''
    }${
      this.extractedContent.publishDate ? `**日期:** ${this.extractedContent.publishDate}\n\n` : ''
    }${this.extractedContent.content}`;

    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.extractedContent.title}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private async shareContent(): Promise<void> {
    if (navigator.share && this.extractedContent) {
      try {
        await navigator.share({
          title: this.extractedContent.title,
          url: this.extractedContent.url
        });
      } catch (error) {
        // 降级到复制链接
        await navigator.clipboard.writeText(this.extractedContent.url);
        alert('链接已复制到剪贴板');
      }
    } else if (this.extractedContent) {
      await navigator.clipboard.writeText(this.extractedContent.url);
      alert('链接已复制到剪贴板');
    }
  }

  private openPluginManager(): void {
    // 打开插件管理界面
    const panel = pluginManagerUI.create();
    document.body.appendChild(panel);
    setTimeout(() => {
      pluginManagerUI.show();
    }, 10);
  }

  private openSettings(): void {
    // 打开插件管理器页面
    this.openPluginManager();
  }

  private async exit(): Promise<void> {
    // 更新设置：禁用阅读模式
    this.settings.enabled = false;
    try {
      await chrome.storage.sync.set({ readingModeSettings: this.settings });
    } catch (error) {
      console.error('Failed to update settings:', error);
    }
    
    this.remove();
    
    // 发送消息给content script
    chrome.runtime.sendMessage({ action: 'exitReadingMode' });
  }

  remove(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
    if (this.toolbar) {
      this.toolbar.remove();
      this.toolbar = null;
    }
  }
}
