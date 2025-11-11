// Firefox阅读模式风格的阅读器组件
import { ExtractedContent, ReadingModeSettings } from '../types';
import { ContentExtractor } from '../utils';
import { Toolbar } from './Toolbar';
import { registerPlugins, pluginManager } from '../plugins';
import { pluginManagerUI } from './PluginManagerUI';

export class FirefoxReader {
  private container: HTMLElement | null = null;
  private toolbar: Toolbar | null = null;
  private settings: ReadingModeSettings;
  private extractedContent: ExtractedContent | null = null;
  private originalScrollPosition: number = 0;

  constructor(settings: ReadingModeSettings) {
    this.settings = settings;
  }

  async create(): Promise<HTMLElement> {
    // 保存原始滚动位置
    this.originalScrollPosition = window.pageYOffset;
    
    // 注册插件
    await registerPlugins();
    
    // 提取内容（Firefox风格的智能提取）
    this.extractedContent = await this.extractContentFirefoxStyle();
    
    // 创建容器
    this.container = document.createElement('div');
    this.container.id = 'firefox-reader-container';
    this.container.className = 'firefox-reader-active';
    
    // 创建工具栏（简化版）
    this.toolbar = new Toolbar(this.settings);
    const toolbarElement = this.toolbar.create();
    
    // 创建内容（Firefox风格布局）
    const content = this.createFirefoxStyleContent();
    
    // 组装容器
    this.container.appendChild(toolbarElement);
    this.container.appendChild(content);
    
    // 应用样式
    this.applyStyles();
    
    // 监听设置变化
    this.setupEventListeners();
    
    // 隐藏原始内容
    this.hideOriginalContent();
    
    return this.container;
  }

  private async extractContentFirefoxStyle(): Promise<ExtractedContent> {
    // 优先使用 Readability.js（Firefox 阅读模式的核心）
    try {
      const readabilityResult = await ContentExtractor.extractWithReadability();
      if (readabilityResult) {
        return readabilityResult;
      }
    } catch (error) {
      console.error('Readability extraction failed, fallback to custom extraction:', error);
    }
    
    // Fallback 到自定义提取
    return await ContentExtractor.extractContent();
  }


  private createFirefoxStyleContent(): HTMLElement {
    const content = document.createElement('div');
    content.className = 'firefox-reader-content-wrapper';
    
    // 创建头部（Firefox风格）
    const header = this.createFirefoxHeader();
    content.appendChild(header);
    
    // 创建正文（Firefox风格的段落）
    const mainContent = this.createFirefoxMainContent();
    content.appendChild(mainContent);
    
    return content;
  }

  private createFirefoxHeader(): HTMLElement {
    const header = document.createElement('div');
    header.className = 'firefox-reader-header';
    
    const title = document.createElement('h1');
    title.className = 'firefox-reader-title';
    title.textContent = this.extractedContent?.title || '无标题';
    header.appendChild(title);

    if (this.extractedContent?.author || this.extractedContent?.publishDate || this.extractedContent?.url) {
      const meta = document.createElement('div');
      meta.className = 'firefox-reader-meta';
      
      if (this.extractedContent.author) {
        const author = document.createElement('span');
        author.className = 'firefox-reader-author';
        author.textContent = this.extractedContent.author;
        meta.appendChild(author);
      }
      
      if (this.extractedContent.publishDate) {
        const date = document.createElement('span');
        date.className = 'firefox-reader-date';
        date.textContent = this.extractedContent.publishDate;
        meta.appendChild(date);
      }
      
      if (this.extractedContent.url) {
        const source = document.createElement('a');
        source.href = this.extractedContent.url;
        source.className = 'firefox-reader-source';
        source.textContent = '原始网页';
        source.target = '_blank';
        meta.appendChild(source);
      }
      
      header.appendChild(meta);
    }

    return header;
  }

  private createFirefoxMainContent(): HTMLElement {
    const content = document.createElement('div');
    content.className = 'firefox-reader-main-content';
    
    if (!this.extractedContent?.content) {
      content.textContent = '无法提取内容';
      return content;
    }
    
    // Firefox风格的段落处理
    const paragraphs = this.extractedContent.content
      .split(/\n\s*\n/)
      .filter(p => p.trim().length > 0)
      .map(p => p.trim());
    
    paragraphs.forEach(paragraph => {
      const p = document.createElement('p');
      p.className = 'firefox-reader-paragraph';
      
      // 处理特殊格式
      const formattedParagraph = this.formatParagraph(paragraph);
      p.innerHTML = formattedParagraph;
      
      content.appendChild(p);
    });
    
    return content;
  }

  private formatParagraph(text: string): string {
    // 自动检测和格式化段落内容
    let formatted = text;
    
    // 识别可能的标题
    if (text.length < 100 && text.endsWith('：')) {
      formatted = `<strong>${text}</strong>`;
    }
    
    // 移除多余的空白
    formatted = formatted.replace(/\s+/g, ' ');
    
    return formatted;
  }

  private applyStyles(): void {
    if (!this.container) return;

    // 移除现有的样式类
    this.container.className = this.container.className.replace(/firefox-reader-theme-\w+/g, '');
    this.container.className = this.container.className.replace(/firefox-reader-font-\w+/g, '');
    this.container.className = this.container.className.replace(/firefox-reader-size-\w+/g, '');

    // 添加新的样式类
    this.container.classList.add(`firefox-reader-theme-${this.settings.theme}`);
    this.container.classList.add(`firefox-reader-font-${this.settings.fontFamily}`);
    this.container.classList.add(`firefox-reader-size-${this.settings.fontSize}`);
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

  private openPluginManager(): void {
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
    this.settings.enabled = false;
    try {
      await chrome.storage.sync.set({ readingModeSettings: this.settings });
    } catch (error) {
      console.error('Failed to update settings:', error);
    }
    
    this.remove();
    
    // 恢复原始滚动位置
    window.scrollTo(0, this.originalScrollPosition);
    
    chrome.runtime.sendMessage({ action: 'exitReadingMode' });
  }

  private hideOriginalContent(): void {
    const style = document.createElement('style');
    style.id = 'firefox-reader-hide-original';
    style.textContent = `
      body > *:not(#firefox-reader-container) {
        display: none !important;
      }
      body {
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
      }
    `;
    document.head.appendChild(style);
  }

  private showOriginalContent(): void {
    const style = document.getElementById('firefox-reader-hide-original');
    if (style) {
      style.remove();
    }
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
    this.showOriginalContent();
  }
}
