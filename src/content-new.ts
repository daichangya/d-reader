// 重构后的content script
// 早期日志 - 确保在导入之前就能看到
console.log('=== D-READER CONTENT SCRIPT START ===');
console.log('[Content Script] Script file loaded');
console.log('[Content Script] Time:', new Date().toISOString());
console.log('[Content Script] URL:', window.location.href);

import { ReadingModeSettings, ExtractedContent } from './types';
import { Toolbar } from './components/Toolbar';
// 由于禁用了代码分割，可以直接静态导入，所有代码会打包到一个文件中
import { ContentExtractor } from './utils';
import { registerPlugins, pluginManager } from './plugins';

console.log('[Content Script] Imports successful');

class ReadingMode {
  private settings: ReadingModeSettings;
  private originalContent: string;
  private originalTitle: string;
  private isActive: boolean = false;
  private reader: any | null = null;
  private toolbar: Toolbar | null = null;
  private extractedContent: ExtractedContent | null = null;
  private originalScrollPosition: number = 0;
  private toolbarListenersSetup: boolean = false;

  constructor() {
    this.settings = {
      enabled: false,
      theme: 'light',
      fontSize: 'medium',
      fontFamily: 'serif',
      lineHeight: 'normal',
      maxWidth: 'medium'
    };
    
    this.originalContent = document.documentElement.outerHTML;
    this.originalTitle = document.title;
    
    this.initialize();
  }

  private async initialize(): Promise<void> {
    console.log('[Content Script] Initializing ReadingMode...');
    
    // 安全注入样式（从独立的 CSS 文件加载）
    await this.injectStylesSafely();
    
    // 监听消息
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true;
    });
    
    console.log('[Content Script] Message listener added');

    // 检查当前标签页是否应该启用阅读模式 - 等待 DOM 准备好
    const checkAndEnableReadingMode = async () => {
      try {
        // 获取当前标签页ID
        const tabId = await this.getCurrentTabId();
        if (!tabId) {
          console.log('[Content Script] Could not get tab ID, skipping auto-enable');
          return;
        }

        // 获取当前标签页的阅读模式状态（每个标签页独立）
        const tabStateKey = `readingModeEnabled_${tabId}`;
        const tabStateResult = await chrome.storage.local.get([tabStateKey]);
        const isEnabled = tabStateResult[tabStateKey] || false;
        
        // 获取全局设置（主题、字体等）
        const result = await chrome.storage.sync.get(['readingModeSettings']);
        const globalSettings = result.readingModeSettings || {};
        
        // 合并设置
        this.settings = { ...this.settings, ...globalSettings, enabled: isEnabled };
        
        console.log('[Content Script] Tab state:', { tabId, isEnabled });
        console.log('[Content Script] Loaded settings:', this.settings);
        
        if (isEnabled) {
          console.log('[Content Script] Reading mode is enabled for this tab');
          // 确保 DOM 准备好后再启用
          if (document.readyState === 'complete' || document.readyState === 'interactive') {
            console.log('[Content Script] DOM is ready, enabling reading mode');
            await this.enableReadingMode();
          } else {
            console.log('[Content Script] Waiting for DOM...');
            // 等待 DOMContentLoaded
            if (document.readyState === 'loading') {
              document.addEventListener('DOMContentLoaded', async () => {
                console.log('[Content Script] DOMContentLoaded, enabling reading mode');
                await this.enableReadingMode();
              }, { once: true });
            } else {
              // 使用 setTimeout 作为备选方案
              setTimeout(async () => {
                await this.enableReadingMode();
              }, 100);
            }
          }
        } else {
          console.log('[Content Script] Reading mode is disabled for this tab (new tab)');
        }
      } catch (error) {
        console.error('[Content Script] Failed to initialize reading mode:', error instanceof Error ? error.message : String(error));
      }
    };
    
    await checkAndEnableReadingMode();
    
    console.log('[Content Script] Initialization complete');
  }

  /**
   * 获取当前标签页ID
   */
  private async getCurrentTabId(): Promise<number | null> {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getTabId' }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('[Content Script] Failed to get tab ID:', chrome.runtime.lastError);
          resolve(null);
        } else {
          resolve(response?.tabId || null);
        }
      });
    });
  }

  private async handleMessage(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void): Promise<void> {
    console.log('[Content Script] Received message:', message);
    console.log('[Content Script] Current state - isActive:', this.isActive);
    
    try {
      switch (message.action) {
        case 'toggleReadingMode':
          console.log('[Content Script] Toggling reading mode...');
          console.log('[Content Script] New settings:', message.settings);
          
          // 获取当前标签页ID并更新该标签页的状态
          const tabId = await this.getCurrentTabId();
          if (tabId) {
            const tabStateKey = `readingModeEnabled_${tabId}`;
            await chrome.storage.local.set({ [tabStateKey]: message.settings.enabled });
            console.log(`[Content Script] Tab ${tabId} state updated:`, message.settings.enabled);
          }
          
          this.settings = message.settings;
          if (this.settings.enabled) {
            console.log('[Content Script] Enabling reading mode');
            await this.enableReadingMode();
          } else {
            console.log('[Content Script] Disabling reading mode');
            await this.disableReadingMode();
          }
          sendResponse({ success: true });
          break;
          
        case 'updateSettings':
          console.log('[Content Script] Updating settings...');
          this.settings = message.settings;
          sendResponse({ success: true });
          break;
          
        case 'exitReadingMode':
          console.log('[Content Script] Exiting reading mode');
          await this.disableReadingMode();
          sendResponse({ success: true });
          break;
          
        default:
          console.log('[Content Script] Unknown action:', message.action);
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('[Content Script] Error handling message:', error);
      sendResponse({ error: error instanceof Error ? error.message : String(error) });
    }
  }

  private async enableReadingMode(): Promise<void> {
    if (this.isActive) {
      console.log('[Content Script] Reading mode already active');
      return;
    }

    console.log('[Content Script] Enabling reading mode...');
    
    try {
      // 保存原始滚动位置
      this.originalScrollPosition = window.pageYOffset;
      
      // 注册插件系统（已静态导入，无需动态加载）
      try {
        await registerPlugins();
        console.log('[Content Script] Plugins registered');
      } catch (pluginError) {
        console.warn('[Content Script] Failed to register plugins:', pluginError);
      }
      
      // 提取内容（优先使用 Readability.js）
      this.extractedContent = await this.extractContentWithReadability();
      
      // 创建简化的阅读模式 UI
      const container = this.createSimpleReader();
      
      // 添加到页面
      document.body.appendChild(container);
      
      // 应用初始设置样式
      this.applySettingsToUI();
      
      // 隐藏原始内容
      this.hideOriginalContent();
      
      this.isActive = true;
      console.log('[Content Script] ✅ Reading mode enabled successfully');
    } catch (error) {
      console.error('[Content Script] ❌ Failed to enable reading mode:', error);
      console.error('[Content Script] Error details:', error instanceof Error ? error.stack : String(error));
    }
  }

  /**
   * 创建简化的阅读模式 UI（使用完整的 Toolbar 组件）
   */
  private createSimpleReader(): HTMLElement {
    // 外层容器（覆盖全屏）
    const container = document.createElement('div');
    container.id = 'd-reader-wrapper';
    container.className = 'd-reader-active';
    // 确保不会创建新的堆叠上下文，让插件面板可以显示在上面
    container.style.isolation = 'auto';
    
    // 创建完整的工具栏
    this.toolbar = new Toolbar(this.settings);
    const toolbarElement = this.toolbar.create();
    
    // 监听工具栏事件
    this.setupToolbarListeners();
    
    // 创建内容区域
    const contentWrapper = document.createElement('div');
    contentWrapper.className = 'd-reader-container';
    
    // 使用提取的内容（应该已经在 enableReadingMode 中提取了）
    if (!this.extractedContent) {
      // 如果还没有提取，使用 fallback（同步方法）
      const simple = this.extractSimpleContent();
      this.extractedContent = {
        title: simple.title,
        content: simple.content,
        author: simple.meta ? this.extractAuthorFromMeta(simple.meta) : undefined,
        publishDate: undefined,
        url: window.location.href
      };
    }
    
    // 创建头部
    const header = this.createContentHeader(this.extractedContent);
    contentWrapper.appendChild(header);
    
    // 创建正文内容
    const mainContent = this.createMainContent(this.extractedContent);
    contentWrapper.appendChild(mainContent);
    
    // 组装
    container.appendChild(toolbarElement);
    container.appendChild(contentWrapper);
    
    return container;
  }

  /**
   * 设置工具栏事件监听
   */
  private setupToolbarListeners(): void {
    if (!this.toolbar) return;

    // 防止重复注册事件监听器
    if (this.toolbarListenersSetup) {
      console.warn('[Content Script] Toolbar listeners already setup');
      return;
    }
    this.toolbarListenersSetup = true;

    // 监听设置变化
    const settingsHandler = (e: any) => {
      console.log('[Content Script] Settings changed:', e.detail.settings);
      this.settings = e.detail.settings;
      this.applySettingsToUI();
      // 保存设置
      chrome.storage.sync.set({ readingModeSettings: this.settings }).catch(err => {
        console.error('[Content Script] Failed to save settings:', err);
      });
    };
    document.addEventListener('d-reader-settings-change', settingsHandler);

    // 监听工具栏操作
    const actionHandler = (e: any) => {
      console.log('[Content Script] Toolbar action:', e.detail);
      const { action, format } = e.detail;
      
      switch (action) {
        case 'exit':
          this.disableReadingMode();
          break;
        case 'share':
          this.handleShare();
          break;
        case 'print':
          this.handlePrint();
          break;
        case 'export':
          this.handleExport(format);
          break;
        default:
          console.log('[Content Script] Unknown action:', action);
      }
    };
    document.addEventListener('d-reader-action', actionHandler);
  }

  /**
   * 应用设置到 UI
   */
  private applySettingsToUI(): void {
    const container = document.getElementById('d-reader-wrapper');
    if (!container) {
      console.warn('[Content Script] Container d-reader-wrapper not found');
      return;
    }

    // 移除旧的样式类
    container.classList.remove(
      'd-reader-theme-light',
      'd-reader-theme-dark',
      'd-reader-theme-sepia',
      'd-reader-font-serif',
      'd-reader-font-sans-serif',
      'd-reader-font-monospace',
      'd-reader-size-small',
      'd-reader-size-medium',
      'd-reader-size-large',
      'd-reader-size-xlarge',
      'd-reader-line-tight',
      'd-reader-line-normal',
      'd-reader-line-relaxed',
      'd-reader-width-narrow',
      'd-reader-width-medium',
      'd-reader-width-wide'
    );

    // 添加新的样式类
    const sizeClass = `d-reader-size-${this.settings.fontSize}`;
    const lineClass = `d-reader-line-${this.settings.lineHeight}`;
    
    container.classList.add(
      `d-reader-theme-${this.settings.theme}`,
      `d-reader-font-${this.settings.fontFamily}`,
      sizeClass,
      lineClass,
      `d-reader-width-${this.settings.maxWidth}`
    );

    // 调试：检查类名和应用情况
    console.log('[Content Script] Applied classes:', {
      containerClasses: container.className,
      sizeClass,
      lineClass,
      fontSize: this.settings.fontSize,
      lineHeight: this.settings.lineHeight
    });

    // 直接应用样式到所有内容元素（包括段落）
    const fontSizeMap: Record<string, string> = {
      'small': '0.9em',
      'medium': '1.1em',
      'large': '1.3em',
      'xlarge': '1.5em'
    };
    
    const lineHeightMap: Record<string, string> = {
      'tight': '1.4',
      'normal': '1.7',
      'relaxed': '2.0'
    };
    
    const fontSize = fontSizeMap[this.settings.fontSize] || '1.1em';
    const lineHeight = lineHeightMap[this.settings.lineHeight] || '1.7';
    
    // 应用到 .d-reader-content 容器
    const contentElement = container.querySelector('.d-reader-content') as HTMLElement;
    if (contentElement) {
      contentElement.style.fontSize = fontSize;
      contentElement.style.lineHeight = lineHeight;
    }
    
    // 应用到所有段落元素（.d-reader-paragraph 和 p）
    const paragraphs = container.querySelectorAll('.d-reader-paragraph, .d-reader-content p');
    paragraphs.forEach((para) => {
      const paraEl = para as HTMLElement;
      paraEl.style.fontSize = fontSize;
      paraEl.style.lineHeight = lineHeight;
    });
    
    console.log('[Content Script] Applied inline styles:', {
      fontSize,
      lineHeight,
      paragraphsCount: paragraphs.length,
      contentElement: !!contentElement
    });
  }

  /**
   * 处理分享功能
   */
  private async handleShare(): Promise<void> {
    console.log('[Content Script] Share clicked');
    if (!this.extractedContent) {
      console.error('[Content Script] No extracted content available');
      // Fallback to simple share
      if (navigator.share) {
        navigator.share({
          title: document.title,
          url: window.location.href
        }).catch(err => console.error('Share failed:', err));
      }
      return;
    }
    
    try {
      await pluginManager.executePlugin('Share', this.extractedContent);
    } catch (error) {
      console.error('[Content Script] Share failed:', error);
    }
  }


  private showNotification(message: string, type: 'success' | 'error' = 'success'): void {
    const notification = document.createElement('div');
    notification.className = `d-reader-notification d-reader-notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      background: ${type === 'success' ? '#4caf50' : '#f44336'};
      color: white;
      padding: 15px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 2147483651;
      font-size: 14px;
      animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  /**
   * 处理打印功能
   */
  private async handlePrint(): Promise<void> {
    console.log('[Content Script] Print clicked');
    if (!this.extractedContent) {
      console.error('[Content Script] No extracted content available');
      window.print();
      return;
    }
    
    try {
      await pluginManager.executePlugin('Print', this.extractedContent);
    } catch (error) {
      console.error('[Content Script] Print failed:', error);
      window.print(); // Fallback to default print
    }
  }

  /**
   * 创建内容头部
   */
  private createContentHeader(extracted: ExtractedContent): HTMLElement {
    const header = document.createElement('div');
    header.className = 'd-reader-header';
    
    // 标题
    const title = document.createElement('h1');
    title.className = 'd-reader-title';
    title.textContent = extracted.title || '未命名文档';
    header.appendChild(title);
    
    // 元信息（作者、发布日期、原始链接）
    if (extracted.author || extracted.publishDate || extracted.url) {
      const meta = document.createElement('div');
      meta.className = 'd-reader-meta';
      
      if (extracted.author) {
        const author = document.createElement('span');
        author.className = 'd-reader-author';
        author.textContent = extracted.author;
        meta.appendChild(author);
      }
      
      if (extracted.publishDate) {
        const date = document.createElement('span');
        date.className = 'd-reader-date';
        date.textContent = extracted.publishDate;
        meta.appendChild(date);
      }
      
      if (extracted.url) {
        const source = document.createElement('a');
        source.href = extracted.url;
        source.className = 'd-reader-source';
        source.textContent = '原始网页';
        source.target = '_blank';
        meta.appendChild(source);
      }
      
      header.appendChild(meta);
    }
    
    return header;
  }

  /**
   * 创建正文内容
   */
  private createMainContent(extracted: ExtractedContent): HTMLElement {
    const content = document.createElement('div');
    content.className = 'd-reader-content';
    
    if (!extracted.content) {
      content.textContent = '无法提取内容';
      return content;
    }
    
    // 如果内容是 HTML（包含标签），直接使用并清理
    if (extracted.content.includes('<') && extracted.content.includes('>')) {
      console.log('[Content Script] Using HTML content from Readability');
      // Readability.js 返回的 HTML，直接使用
      const temp = document.createElement('div');
      temp.innerHTML = this.sanitizeHtml(extracted.content);
      
      // 处理图片：确保图片可见且样式正确
      const images = temp.querySelectorAll('img');
      images.forEach((img) => {
        // 确保图片有 src 属性
        if (!img.src && img.getAttribute('src')) {
          img.src = img.getAttribute('src') || '';
        }
        // 添加样式类
        img.className = 'd-reader-image';
        // 确保图片可以显示（移除可能隐藏的样式）
        img.style.display = '';
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        // 如果图片加载失败，显示 alt 文本
        img.onerror = function() {
          if (img.alt) {
            const span = document.createElement('span');
            span.className = 'd-reader-image-error';
            span.textContent = `[图片加载失败: ${img.alt}]`;
            img.parentNode?.replaceChild(span, img);
          }
        };
      });
      
      // 清理和样式化已存在的段落和标题
      const paragraphs = temp.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, div');
      console.log(`[Content Script] Found ${paragraphs.length} content elements, ${images.length} images`);
      
      let removedCount = 0;
      paragraphs.forEach((el) => {
        // 检查元素是否包含图片（如果有图片，即使文本为空也保留）
        const hasImage = el.querySelector('img') !== null;
        const text = el.textContent?.trim() || '';
        
        // 如果既没有文本也没有图片，移除
        if (!hasImage && (!text || text.length < 3)) {
          el.remove();
          removedCount++;
          return;
        }
        
        // 为段落添加样式类
        if (el.tagName === 'P') {
          el.className = 'd-reader-paragraph';
        } else if (el.tagName.match(/^H[1-6]$/)) {
          el.className = 'd-reader-heading';
          // 将标题文本包装在 strong 中（如果还没有）
          if (!el.querySelector('strong') && text) {
            // 创建 strong 元素包装文本
            const strong = document.createElement('strong');
            strong.textContent = text;
            // 清空文本内容但保留图片和其他元素
            const childNodes = Array.from(el.childNodes);
            childNodes.forEach(node => {
              if (node.nodeType === Node.TEXT_NODE) {
                // 移除文本节点
                el.removeChild(node);
              } else if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName !== 'IMG') {
                // 移除非图片元素（但保留图片）
                el.removeChild(node);
              }
            });
            // 添加 strong 元素到开头
            el.insertBefore(strong, el.firstChild);
          }
        } else if (el.tagName === 'LI') {
          // 列表项也作为段落处理
          el.className = 'd-reader-paragraph';
        }
      });
      
      // 处理独立的图片（不在段落内的）
      const allElements = temp.querySelectorAll('*');
      allElements.forEach((el) => {
        if (el.tagName === 'IMG' && !el.closest('p, h1, h2, h3, h4, h5, h6, li, div')) {
          // 独立的图片，包装在段落中
          const p = document.createElement('p');
          p.className = 'd-reader-paragraph';
          p.style.textAlign = 'center';
          el.parentNode?.replaceChild(p, el);
          p.appendChild(el);
        }
      });
      
      console.log(`[Content Script] Removed ${removedCount} invalid elements, kept ${paragraphs.length - removedCount} elements, ${images.length} images`);
      
      // 将处理后的内容移动到 content 容器
      while (temp.firstChild) {
        content.appendChild(temp.firstChild);
      }
      
      console.log(`[Content Script] Content element has ${content.children.length} child elements`);
    } else {
      console.log('[Content Script] Using plain text content, formatting into paragraphs');
      // 纯文本内容，进行分段处理
      const paragraphs = this.formatContentIntoParagraphs(extracted.content);
      
      paragraphs.forEach((paragraphText) => {
        const trimmed = paragraphText.trim();
        if (!trimmed || trimmed.length < 3) {
          return; // 跳过空段落和过短段落
        }
        
        const p = document.createElement('p');
        p.className = 'd-reader-paragraph';
        p.textContent = trimmed;
        content.appendChild(p);
      });
    }
    
    return content;
  }

  /**
   * 将内容格式化为段落数组
   */
  private formatContentIntoParagraphs(text: string): string[] {
    // 如果内容包含 HTML 标签，先处理 HTML
    if (text.includes('<') && text.includes('>')) {
      return this.formatHtmlContent(text);
    }
    
    // 纯文本内容：按多种方式分割段落
    let paragraphs: string[] = [];
    
    // 方法1: 按双换行符分割，但过滤掉空段落
    paragraphs = text
      .split(/\n\s*\n+/)
      .map(p => p.trim())
      .filter(p => p.length > 5); // 至少5个字符才认为是有效段落
    
    // 方法2: 如果还是没有分段，尝试按单换行符分割（但合并短行）
    if (paragraphs.length <= 1 && text.length > 500) {
      const lines = text.split(/\n+/).map(l => l.trim()).filter(l => l.length > 0);
      paragraphs = [];
      let currentParagraph = '';
      
      for (const line of lines) {
        if (line.length < 50 && !line.match(/[。！？]$/)) {
          // 短行，可能是标题或列表项，单独成段
          if (currentParagraph) {
            paragraphs.push(currentParagraph.trim());
            currentParagraph = '';
          }
          paragraphs.push(line);
        } else {
          // 长行，合并到当前段落
          if (currentParagraph) {
            currentParagraph += '\n' + line;
          } else {
            currentParagraph = line;
          }
          
          // 如果以句号结尾，结束当前段落
          if (line.match(/[。！？]$/)) {
            paragraphs.push(currentParagraph.trim());
            currentParagraph = '';
          }
        }
      }
      
      if (currentParagraph) {
        paragraphs.push(currentParagraph.trim());
      }
    }
    
    // 方法3: 如果还是只有一段，尝试按句号、问号、感叹号分割
    if (paragraphs.length <= 1 && text.length > 200) {
      // 按中文标点分割，保留标点
      const sentences = text.split(/([。！？\n])/);
      const merged: string[] = [];
      let currentSentence = '';
      
      for (let i = 0; i < sentences.length; i++) {
        const part = sentences[i];
        if (!part) continue;
        
        if (part.match(/^[。！？\n]$/)) {
          // 标点或换行，结束当前句子
          currentSentence += part;
          if (currentSentence.trim().length > 10) {
            merged.push(currentSentence.trim());
            currentSentence = '';
          }
        } else {
          currentSentence += part;
          // 如果句子太长（超过500字符），强制分段
          if (currentSentence.length > 500) {
            // 尝试在逗号、分号处分割
            const parts = currentSentence.split(/([，；、])/);
            if (parts.length > 2) {
              let subSentence = '';
              for (let j = 0; j < parts.length; j += 2) {
                if (parts[j]) {
                  subSentence += parts[j] + (parts[j + 1] || '');
                  if (subSentence.length > 200) {
                    merged.push(subSentence.trim());
                    subSentence = '';
                  }
                }
              }
              currentSentence = subSentence;
            } else {
              merged.push(currentSentence.trim());
              currentSentence = '';
            }
          }
        }
      }
      
      if (currentSentence.trim().length > 10) {
        merged.push(currentSentence.trim());
      }
      
      // 合并过短的段落（少于50字符的合并到前一段）
      if (merged.length > 1) {
        const final: string[] = [];
        for (const para of merged) {
          if (para.length < 50 && final.length > 0) {
            final[final.length - 1] += ' ' + para;
          } else {
            final.push(para);
          }
        }
        paragraphs = final;
      } else {
        paragraphs = merged;
      }
      
      // 如果分割后段落太多（超过30段），合并一些
      if (paragraphs.length > 30) {
        const merged: string[] = [];
        let current = '';
        for (const p of paragraphs) {
          if (current.length + p.length < 400) {
            current += (current ? ' ' : '') + p;
          } else {
            if (current) merged.push(current);
            current = p;
          }
        }
        if (current) merged.push(current);
        paragraphs = merged;
      }
    }
    
    // 最终过滤：移除空段落、过短段落和重复段落
    return paragraphs
      .map(p => p.trim())
      .filter(p => p.length >= 5) // 至少5个字符
      .filter((p, index, arr) => {
        // 移除连续重复的段落
        if (index > 0 && p === arr[index - 1]) {
          return false;
        }
        // 检查是否是上一段的子串（避免重复内容）
        if (index > 0) {
          const prev = arr[index - 1];
          if (prev && (prev.includes(p) || p.includes(prev))) {
            // 如果是子串关系，保留较长的那个
            return p.length > prev.length;
          }
        }
        return true;
      });
  }

  /**
   * 格式化 HTML 内容
   */
  private formatHtmlContent(html: string): string[] {
    // 创建临时容器解析 HTML
    const temp = document.createElement('div');
    temp.innerHTML = this.sanitizeHtml(html);
    
    // 提取段落
    const paragraphs: string[] = [];
    
    // 查找所有段落、标题、列表项等块级元素
    const blockElements = temp.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, div');
    
    if (blockElements.length > 0) {
      // 有结构化的 HTML 元素
      blockElements.forEach((el) => {
        const text = el.textContent?.trim() || '';
        if (text && text.length > 0) {
          // 标题单独成段，并加粗（不添加空行，样式已有间距）
          if (el.tagName.match(/^H[1-6]$/)) {
            paragraphs.push(`<strong>${this.escapeHtml(text)}</strong>`);
          } else if (el.tagName === 'P') {
            // 段落，保留内部格式（如换行）
            const innerHTML = el.innerHTML || '';
            if (innerHTML.includes('<br>') || innerHTML.includes('\n')) {
              // 有换行，保留格式
              const formatted = innerHTML
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<[^>]+>/g, '') // 移除其他标签
                .split('\n')
                .map(line => this.escapeHtml(line.trim()))
                .filter(line => line.length > 0)
                .join('<br>');
              paragraphs.push(formatted);
            } else {
              // 普通段落
              paragraphs.push(this.escapeHtml(text));
            }
          } else if (el.tagName === 'LI') {
            // 列表项，添加列表标记
            paragraphs.push(`• ${this.escapeHtml(text)}`);
          } else {
            // 其他块级元素
            paragraphs.push(this.escapeHtml(text));
          }
        }
      });
      
      // 如果提取到的段落太少，可能是结构解析有问题，尝试按文本节点处理
      if (paragraphs.length < 3 && temp.textContent) {
        const text = temp.textContent;
        // 移除空段落，使用纯文本处理
        return this.formatContentIntoParagraphs(text);
      }
    } else {
      // 没有结构化元素，按纯文本处理
      const text = temp.textContent || html.replace(/<[^>]+>/g, '');
      return this.formatContentIntoParagraphs(text);
    }
    
    // 过滤空段落、过短段落和重复段落
    const filtered = paragraphs
      .map(p => p.trim())
      .filter(p => p.length >= 5) // 至少5个字符
      .filter((p, index, arr) => {
        // 移除连续重复的段落
        if (index > 0 && p === arr[index - 1]) {
          return false;
        }
        return true;
      });
    
    return filtered;
  }

  /**
   * 格式化单个段落
   */
  private formatParagraph(text: string): string {
    // 如果已经是 HTML（包含标签），直接返回
    if (text.includes('<') && text.includes('>') && text.match(/<\/?\w+/)) {
      return text;
    }
    
    let formatted = text.trim();
    
    // 如果段落为空，返回空字符串
    if (!formatted) {
      return '';
    }
    
    // 识别可能的标题（短文本且以冒号结尾）
    if (formatted.length < 100 && formatted.endsWith('：')) {
      formatted = `<strong>${this.escapeHtml(formatted)}</strong>`;
    } else {
      // 转义 HTML
      formatted = this.escapeHtml(formatted);
      
      // 保留段落内的换行（转换为 <br>）
      formatted = formatted.replace(/\n/g, '<br>');
      
      // 保留多个空格（不全部合并，因为可能有缩进）
      // 只将超过 2 个的连续空格合并为 2 个
      formatted = formatted.replace(/ {3,}/g, '  ');
    }
    
    return formatted;
  }

  /**
   * 处理导出功能
   */
  private async handleExport(format: string): Promise<void> {
    console.log('[Content Script] Export clicked:', format);
    if (!this.extractedContent) {
      console.error('[Content Script] No extracted content available');
      return;
    }
    
    try {
      const pluginName = format === 'markdown' ? 'Markdown Export' : 'Text Export';
      await pluginManager.executePlugin(pluginName, this.extractedContent);
    } catch (error) {
      console.error('[Content Script] Export failed:', error);
    }
  }

  /**
   * HTML 转义（防止 XSS）
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * 清理 HTML 内容，移除 script 标签和其他可能导致 CSP 违规的元素
   */
  private sanitizeHtml(html: string): string {
    if (!html) return '';
    
    // 创建一个临时容器来解析 HTML
    const temp = document.createElement('div');
    temp.innerHTML = html;
    
    // 移除所有 script 标签
    const scripts = temp.querySelectorAll('script');
    scripts.forEach(script => script.remove());
    
    // 移除所有带有 on* 事件属性的元素（可能导致 XSS）
    const elementsWithEvents = temp.querySelectorAll('*');
    elementsWithEvents.forEach(el => {
      Array.from(el.attributes).forEach(attr => {
        if (attr.name.startsWith('on')) {
          el.removeAttribute(attr.name);
        }
      });
    });
    
    return temp.innerHTML;
  }

  /**
   * 使用 Readability.js 提取内容（优先使用）
   */
  private async extractContentWithReadability(): Promise<ExtractedContent> {
    try {
      // 优先使用 Readability.js（已静态导入）
      const readabilityResult = await ContentExtractor.extractWithReadability();
      if (readabilityResult) {
        console.log('[Content Script] Using Readability.js extraction');
        return readabilityResult;
      }
    } catch (error) {
      console.warn('[Content Script] Readability extraction failed, using fallback:', error);
    }
    
    // Fallback 到自定义提取
    return await this.extractContentFallback();
  }

  /**
   * 自定义内容提取（Fallback）
   */
  private async extractContentFallback(): Promise<ExtractedContent> {
    const simple = this.extractSimpleContent();
    return {
      title: simple.title,
      content: simple.content,
      author: simple.meta ? this.extractAuthorFromMeta(simple.meta) : undefined,
      publishDate: undefined,
      url: window.location.href
    };
  }

  /**
   * 从元信息中提取作者
   */
  private extractAuthorFromMeta(meta: string): string | undefined {
    const match = meta.match(/<span class="d-reader-author">(.*?)<\/span>/);
    return match ? match[1] : undefined;
  }

  /**
   * 简化的内容提取（Fallback 方法）
   */
  private extractSimpleContent(): { title: string; content: string; meta?: string } {
    // 尝试提取文章标题
    let title = this.originalTitle || document.title || '未命名文档';
    
    // 尝试从页面提取主要内容
    const article = document.querySelector('article') || 
                   document.querySelector('[role="main"]') ||
                   document.querySelector('main') ||
                   document.querySelector('#content') ||
                   document.querySelector('.content') ||
                   document.querySelector('.post-content') ||
                   document.querySelector('.article-content');
    
    let content = '';
    if (article) {
      // 克隆节点避免修改原DOM
      const clone = article.cloneNode(true) as HTMLElement;
      
      // 移除不需要的元素
      const unwanted = clone.querySelectorAll('script, style, nav, aside, .ad, .advertisement, .sidebar, footer, header:not(h1):not(h2):not(h3):not(h4):not(h5):not(h6)');
      unwanted.forEach(el => el.remove());
      
      // 尝试保留段落结构：提取段落和标题，转换为带换行的文本
      const paragraphs: string[] = [];
      clone.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li').forEach((el) => {
        const text = el.textContent?.trim() || '';
        // 至少5个字符才认为是有效内容
        if (text && text.length >= 5) {
          paragraphs.push(text);
          // 标题后不添加空行，因为样式已经有间距了
        }
      });
      
      // 如果有结构化段落，使用它们；否则使用 innerHTML
      if (paragraphs.length > 0) {
        content = paragraphs.join('\n\n');
      } else {
        // 如果没有段落结构，使用纯文本，但尝试保留换行
        content = clone.textContent || '';
        // 如果文本很长但没有换行，尝试按句号分割
        if (content.length > 500 && !content.includes('\n')) {
          const sentences = content.split(/([。！？]\s*)/);
          const formatted: string[] = [];
          for (let i = 0; i < sentences.length; i += 2) {
            if (sentences[i]) {
              const sentence = (sentences[i] + (sentences[i + 1] || '')).trim();
              if (sentence) formatted.push(sentence);
            }
          }
          content = formatted.join('\n');
        }
      }
      
      // 尝试提取标题
      const titleEl = clone.querySelector('h1, h2.title, .title');
      if (titleEl) {
        title = titleEl.textContent || title;
      }
    } else {
      // 如果没有找到文章区域，使用 body 的主要内容
      const bodyClone = document.body.cloneNode(true) as HTMLElement;
      const unwanted = bodyClone.querySelectorAll('script, style, nav, aside, .ad, .advertisement, .sidebar, header, footer');
      unwanted.forEach(el => el.remove());
      
      // 尝试保留段落结构
      const paragraphs: string[] = [];
      bodyClone.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach((el) => {
        const text = el.textContent?.trim() || '';
        if (text) paragraphs.push(text);
      });
      
      content = paragraphs.length > 0 
        ? paragraphs.join('\n\n')
        : bodyClone.textContent || '';
    }
    
    // 提取元信息
    const metaEl = document.querySelector('meta[name="author"]');
    const author = metaEl ? metaEl.getAttribute('content') : '';
    const meta = author ? `<span class="d-reader-author">${author}</span>` : '';
    
    return { title, content, meta };
  }

  private async disableReadingMode(): Promise<void> {
    if (!this.isActive) {
      console.log('[Content Script] Reading mode is not active');
      return;
    }

    console.log('[Content Script] Disabling reading mode...');

    // 更新当前标签页的状态：禁用阅读模式
    this.settings.enabled = false;
    let tabId: number | null = null;
    try {
      // 更新当前标签页的状态（使用 local storage）
      tabId = await this.getCurrentTabId();
      if (tabId) {
        const tabStateKey = `readingModeEnabled_${tabId}`;
        await chrome.storage.local.set({ [tabStateKey]: false });
        console.log(`[Content Script] Tab ${tabId} state saved: disabled`);
      }
    } catch (error) {
      console.error('[Content Script] Failed to update tab state:', error);
    }

    // 移除阅读器容器
    try {
      const container = document.getElementById('d-reader-wrapper');
      if (container) {
        container.remove();
        console.log('[Content Script] Container removed');
      }
      
      // 清理工具栏
      if (this.toolbar) {
        this.toolbar.remove();
        this.toolbar = null;
      }
      
      document.body.classList.remove('d-reader-active');
      
      // 恢复原始内容显示
      this.showOriginalContent();
      
      // 恢复原始滚动位置
      window.scrollTo(0, this.originalScrollPosition);
      
      this.isActive = false;
      this.extractedContent = null;
      console.log('[Content Script] ✅ Reading mode disabled');
      
      // 通知 background script 更新右键菜单
      if (tabId) {
        try {
          await chrome.runtime.sendMessage({ 
            action: 'updateContextMenu',
            tabId: tabId 
          });
          console.log('[Content Script] Context menu update requested');
        } catch (error) {
          console.error('[Content Script] Failed to update context menu:', error);
        }
      }
    } catch (error) {
      console.error('[Content Script] ❌ Failed to disable reading mode:', error);
      this.isActive = false;
    }
  }


  /**
   * 安全注入样式（从独立的 CSS 文件加载）
   */
  private async injectStylesSafely(): Promise<void> {
    try {
      if (document.getElementById('d-reader-styles')) {
        console.log('[Content Script] Styles already injected');
        return;
      }

      // 获取 CSS 文件的 URL
      const cssUrl = chrome.runtime.getURL('styles/content.css');
      
      // 加载 CSS 内容
      const response = await fetch(cssUrl);
      if (!response.ok) {
        throw new Error(`Failed to load CSS: ${response.statusText}`);
      }
      
      const cssText = await response.text();
      
      // 创建 style 标签并注入
      const style = document.createElement('style');
      style.id = 'd-reader-styles';
      style.textContent = cssText;
      
      document.head.appendChild(style);
      console.log('[Content Script] ✅ Styles injected safely from CSS file');
      console.log('[Content Script] CSS URL:', cssUrl);
      console.log('[Content Script] CSS length:', cssText.length);
      
      // 验证 CSS 中是否包含字号和行高的样式
      if (cssText.includes('d-reader-size-xlarge')) {
        console.log('[Content Script] ✅ CSS contains size styles');
      } else {
        console.warn('[Content Script] ⚠️ CSS does not contain size styles');
      }
      
      if (cssText.includes('d-reader-line-normal')) {
        console.log('[Content Script] ✅ CSS contains line-height styles');
      } else {
        console.warn('[Content Script] ⚠️ CSS does not contain line-height styles');
      }
    } catch (error) {
      console.error('[Content Script] ❌ Failed to inject styles:', error);
      // 如果加载失败，可以在这里添加 fallback 逻辑
    }
  }

  private hideOriginalContent(): void {
    try {
      // 使用样式来隐藏原始内容（类似 Firefox Reader 的方式）
      if (document.getElementById('d-reader-hide-original')) {
        return; // 已经添加过了
      }
      
      const style = document.createElement('style');
      style.id = 'd-reader-hide-original';
      style.textContent = `
        body > *:not(#d-reader-wrapper) {
          display: none !important;
        }
        body {
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
        }
      `;
      document.head.appendChild(style);
      console.log('[Content Script] Original content hidden');
    } catch (error) {
      console.error('[Content Script] Failed to hide original content:', error);
    }
  }

  private showOriginalContent(): void {
    try {
      // 移除隐藏原始内容的样式
      const style = document.getElementById('d-reader-hide-original');
      if (style) {
        style.remove();
      }
      
      // 恢复 overflow（备用方案）
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      console.log('[Content Script] Original content restored');
    } catch (error) {
      console.error('[Content Script] Failed to show original content:', error);
    }
  }
}

// 初始化阅读模式 - 简化版
console.log('=== D-READER CONTENT SCRIPT LOADED ===');
console.log('Time:', new Date().toISOString());
console.log('URL:', window.location.href);

let readingModeInstance: ReadingMode | null = null;

// 直接初始化
const initReadingMode = () => {
  try {
    readingModeInstance = new ReadingMode();
    console.log('[Content Script] ✅ Initialized successfully');
  } catch (error) {
    console.error('[Content Script] ❌ Initialization failed:', error);
  }
};

// 立即执行
initReadingMode();

// 监听事件
document.addEventListener('DOMContentLoaded', () => {
  console.log('[Content Script] DOMContentLoaded');
});

// Export for debugging
(window as any).dReader = {
  init: initReadingMode,
  instance: () => readingModeInstance
};

console.log('=== D-READER CONTENT SCRIPT END ===');
