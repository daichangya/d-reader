// 工具函数
import { ExtractedContent } from '../types';
import { Readability } from '@mozilla/readability';

export class ContentExtractor {
  /**
   * 使用 Readability.js 提取内容
   */
  static async extractWithReadability(): Promise<ExtractedContent | null> {
    try {
      // 检查 Readability 是否可用
      if (typeof Readability === 'undefined') {
        console.warn('Readability not available, using fallback');
        return null;
      }

      // 克隆文档以避免修改原始页面
      const doc = document.cloneNode(true) as Document;
      
      // 使用 Readability
      // 增加 maxElemsToParse 以处理更大的文档
      const reader = new Readability(doc as any, {
        debug: false,
        maxElemsToParse: 10000, // 从 2000 增加到 10000，允许处理更大的文档
        nbTopCandidates: 5,
        charThreshold: 500,
        classesToPreserve: ['caption', 'emoji', 'hidden'],
        keepClasses: false,
        serializer: (el: any) => el.innerHTML
      });
      
      const article = reader.parse();
      
      if (!article) {
        console.warn('Readability returned null, using fallback');
        return null;
      }
      
      console.log('Readability extraction successful');
      
      // 优先使用 HTML 内容（保留格式），如果没有则使用纯文本
      let content = article.content || article.textContent || '';
      
      // 如果 content 是 HTML，尝试保留段落结构
      if (article.content && typeof article.content === 'string' && article.content.includes('<')) {
        // 是 HTML 内容，保留原样
        content = article.content;
      } else {
        // 是纯文本，尝试从 article.textContent 中提取，但保留换行
        content = article.textContent || '';
      }
      
      return {
        title: article.title || '',
        content: content,
        author: article.byline || undefined,
        publishDate: article.excerpt || undefined,
        url: window.location.href
      };
    } catch (error) {
      console.error('Readability extraction failed:', error);
      return null;
    }
  }

  /**
   * 提取主内容（优先使用Readability，失败则使用自定义方法）
   */
  static async extractContent(): Promise<ExtractedContent> {
    // 优先使用 Readability
    const readabilityResult = await this.extractWithReadability();
    if (readabilityResult) {
      return readabilityResult;
    }
    
    // Fallback 到自定义提取
    return await this.extractContentCustom();
  }

  /**
   * 自定义内容提取方法（原有实现）
   */
  private static async extractContentCustom(): Promise<ExtractedContent> {
    const title = this.extractTitle();
    const content = this.extractMainContent();
    const author = this.extractAuthor();
    const publishDate = this.extractPublishDate();
    const url = window.location.href;

    return {
      title,
      content,
      author,
      publishDate,
      url
    };
  }

  static extractTitle(): string {
    const titleSelectors = [
      'h1',
      '.title',
      '.headline',
      '.post-title',
      '.entry-title',
      '[data-testid="post-title"]'
    ];

    for (const selector of titleSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent?.trim()) {
        return element.textContent.trim();
      }
    }

    return document.title;
  }

  static extractMainContent(): string {
    const contentSelectors = [
      'article',
      '[role="main"]',
      'main',
      '.content',
      '.post-content',
      '.entry-content',
      '.article-content',
      '.post-body',
      '.entry-body',
      '#content',
      '.main-content',
      '.story-content',
      '.article-body'
    ];

    let bestContent = '';
    let bestScore = 0;
    let bestElement: HTMLElement | null = null;

    // 第一步：找到最佳内容元素
    for (const selector of contentSelectors) {
      const elements = document.querySelectorAll(selector);
      for (let i = 0; i < elements.length; i++) {
        const element = elements[i] as HTMLElement;
        const text = element.textContent || '';
        const score = this.scoreContent(element, text);
        
        if (score > bestScore && text.length > 200) {
          bestScore = score;
          bestElement = element;
        }
      }
    }

    // 第二步：从最佳元素中提取内容，保留段落结构
    if (bestElement) {
      // 克隆元素以保留结构
      const clone = bestElement.cloneNode(true) as HTMLElement;
      
      // 移除不需要的元素
      const unwanted = clone.querySelectorAll('script, style, nav, aside, .ad, .advertisement, .sidebar, footer, header:not(h1):not(h2):not(h3):not(h4):not(h5):not(h6), .comment, .comments');
      unwanted.forEach(el => el.remove());
      
      // 提取带段落结构的内容
      const paragraphs: string[] = [];
      
      // 查找所有段落、标题、列表项等
      const blockElements = clone.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, div, br');
      
      if (blockElements.length > 0) {
        // 有结构化的 HTML 元素
        blockElements.forEach((el) => {
          const text = el.textContent?.trim() || '';
          if (text && text.length > 0) {
            // 标题单独成段（不添加空行，样式已有间距）
            if (el.tagName.match(/^H[1-6]$/)) {
              paragraphs.push(text);
            } else if (el.tagName === 'P' || el.tagName === 'LI') {
              // 段落或列表项（至少5个字符）
              if (text.length >= 5) {
                paragraphs.push(text);
              }
            }
            // 忽略 BR 标签，不添加空段落
          }
        });
        
        // 如果没有提取到段落，尝试按文本节点分割
        if (paragraphs.length === 0) {
          const text = clone.textContent || '';
          // 按双换行符分割
          const parts = text.split(/\n\s*\n+/).filter(p => p.trim().length > 0);
          paragraphs.push(...parts);
        }
        
        // 过滤空段落和过短的段落
        const validParagraphs = paragraphs.filter(p => p.trim().length >= 5);
        bestContent = validParagraphs.join('\n\n');
      } else {
        // 没有结构化元素，使用纯文本，但保留换行
        bestContent = clone.textContent || '';
        // 如果文本很长但没有换行，尝试按句号分割
        if (bestContent.length > 500 && !bestContent.includes('\n')) {
          const sentences = bestContent.split(/([。！？]\s*)/);
          const formatted: string[] = [];
          for (let i = 0; i < sentences.length; i += 2) {
            if (sentences[i]) {
              const sentence = (sentences[i] + (sentences[i + 1] || '')).trim();
              if (sentence) formatted.push(sentence);
            }
          }
          bestContent = formatted.join('\n');
        }
      }
    }

    // 如果没有找到内容，使用 body
    if (!bestContent) {
      const bodyClone = document.body.cloneNode(true) as HTMLElement;
      const unwanted = bodyClone.querySelectorAll('script, style, nav, aside, .ad, .advertisement, .sidebar, header, footer');
      unwanted.forEach(el => el.remove());
      
      // 尝试保留段落结构
      const paragraphs: string[] = [];
      bodyClone.querySelectorAll('p, h1, h2, h3, h4, h5, h6').forEach((el) => {
        const text = el.textContent?.trim() || '';
        // 至少5个字符才认为是有效段落
        if (text && text.length >= 5) {
          paragraphs.push(text);
        }
      });
      
      if (paragraphs.length > 0) {
        bestContent = paragraphs.join('\n\n');
      } else {
        bestContent = bodyClone.textContent || '';
      }
    }

    return bestContent;
  }

  private static scoreContent(element: HTMLElement, text: string): number {
    let score = text.length;
    
    const contentIndicators = ['article', 'content', 'post', 'entry', 'story', 'main'];
    const className = element.className.toLowerCase();
    const id = element.id.toLowerCase();
    
    for (const indicator of contentIndicators) {
      if (className.includes(indicator) || id.includes(indicator)) {
        score += 1000;
      }
    }
    
    const negativeIndicators = ['nav', 'menu', 'sidebar', 'ad', 'advertisement', 'comment'];
    for (const indicator of negativeIndicators) {
      if (className.includes(indicator) || id.includes(indicator)) {
        score -= 500;
      }
    }
    
    return score;
  }

  static extractAuthor(): string | undefined {
    const authorSelectors = [
      '[rel="author"]',
      '.author',
      '.byline',
      '.post-author',
      '.entry-author',
      '[data-testid="author"]'
    ];

    for (const selector of authorSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent?.trim()) {
        return element.textContent.trim();
      }
    }

    return undefined;
  }

  static extractPublishDate(): string | undefined {
    const dateSelectors = [
      'time[datetime]',
      '.date',
      '.publish-date',
      '.post-date',
      '.entry-date',
      '[data-testid="publish-date"]'
    ];

    for (const selector of dateSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const datetime = element.getAttribute('datetime');
        if (datetime) {
          return new Date(datetime).toLocaleDateString();
        }
        if (element.textContent?.trim()) {
          return element.textContent.trim();
        }
      }
    }

    return undefined;
  }

}

export class StyleManager {
  static injectStyles(): void {
    if (document.getElementById('d-reader-styles')) return;

    const style = document.createElement('style');
    style.id = 'd-reader-styles';
    style.textContent = this.getReadingModeStyles();
    document.head.appendChild(style);
  }

  static removeStyles(): void {
    const style = document.getElementById('d-reader-styles');
    if (style) {
      style.remove();
    }
  }

  private static getReadingModeStyles(): string {
    return `
      /* D-Reader Content Styles */
      
      /* Base reading mode styles */
      .d-reader-active {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 2147483647;
        overflow-y: auto;
        font-family: 'Georgia', 'Times New Roman', serif;
        line-height: 1.6;
        color: #333;
        background-color: #f8f8f8;
      }

      .d-reader-container {
        max-width: 800px;
        margin: 0 auto;
        padding: 40px 20px;
        background-color: white;
        box-shadow: 0 0 20px rgba(0, 0, 0, 0.1);
        min-height: 100vh;
      }

      /* Toolbar styles */
      .d-reader-toolbar {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 10px 20px;
        z-index: 2147483648;
        display: flex;
        align-items: center;
        justify-content: space-between;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
      }

      .d-reader-toolbar-left {
        display: flex;
        align-items: center;
        gap: 15px;
      }

      .d-reader-toolbar-right {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .d-reader-toolbar-title {
        font-size: 1.1em;
        font-weight: 500;
        margin: 0;
      }

      .d-reader-toolbar-button {
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: white;
        padding: 8px 12px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 0.9em;
        transition: background 0.3s;
        display: flex;
        align-items: center;
        gap: 5px;
      }

      .d-reader-toolbar-button:hover {
        background: rgba(255, 255, 255, 0.3);
      }

      .d-reader-toolbar-button.active {
        background: rgba(255, 255, 255, 0.4);
      }

      .d-reader-toolbar-dropdown {
        position: relative;
        display: inline-block;
      }

      .d-reader-toolbar-dropdown-content {
        display: none;
        position: absolute;
        top: 100%;
        left: 0;
        background: white;
        min-width: 150px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        border-radius: 6px;
        z-index: 2147483649;
        padding: 8px 0;
      }

      .d-reader-toolbar-dropdown:hover .d-reader-toolbar-dropdown-content {
        display: block;
      }

      .d-reader-toolbar-dropdown-item {
        color: #333;
        padding: 8px 16px;
        text-decoration: none;
        display: block;
        cursor: pointer;
        transition: background 0.3s;
      }

      .d-reader-toolbar-dropdown-item:hover {
        background: #f5f5f5;
      }

      .d-reader-toolbar-dropdown-item.active {
        background: #e3f2fd;
        color: #1976d2;
      }

      /* Adjust container for toolbar */
      .d-reader-container {
        margin-top: 60px;
      }

      /* Header styles */
      .d-reader-header {
        margin-bottom: 40px;
        padding-bottom: 20px;
        border-bottom: 1px solid #e0e0e0;
      }

      .d-reader-title {
        font-size: 2.5em;
        font-weight: 300;
        line-height: 1.2;
        margin: 0 0 20px 0;
        color: #222;
      }

      .d-reader-meta {
        display: flex;
        gap: 20px;
        font-size: 0.9em;
        color: #666;
      }

      .d-reader-author {
        font-weight: 500;
      }

      .d-reader-date {
        opacity: 0.8;
      }

      /* Content styles */
      .d-reader-content {
        font-size: 1.1em;
        line-height: 1.7;
      }

      .d-reader-content p {
        margin: 0 0 20px 0;
        text-align: justify;
      }

      .d-reader-content h1,
      .d-reader-content h2,
      .d-reader-content h3,
      .d-reader-content h4,
      .d-reader-content h5,
      .d-reader-content h6 {
        margin: 40px 0 20px 0;
        font-weight: 400;
        line-height: 1.3;
      }

      .d-reader-content h1 { font-size: 1.8em; }
      .d-reader-content h2 { font-size: 1.5em; }
      .d-reader-content h3 { font-size: 1.3em; }
      .d-reader-content h4 { font-size: 1.2em; }
      .d-reader-content h5 { font-size: 1.1em; }
      .d-reader-content h6 { font-size: 1em; }

      .d-reader-content blockquote {
        margin: 30px 0;
        padding: 20px;
        border-left: 4px solid #ddd;
        background-color: #f9f9f9;
        font-style: italic;
      }

      .d-reader-content ul,
      .d-reader-content ol {
        margin: 20px 0;
        padding-left: 30px;
      }

      .d-reader-content li {
        margin: 8px 0;
      }

      /* Footer styles */
      .d-reader-footer {
        margin-top: 60px;
        padding-top: 20px;
        border-top: 1px solid #e0e0e0;
        text-align: center;
      }

      .d-reader-footer a {
        color: #666;
        text-decoration: none;
        font-size: 0.9em;
      }

      .d-reader-footer a:hover {
        color: #333;
        text-decoration: underline;
      }

      /* Theme variations */
      .d-reader-theme-light {
        background-color: #f8f8f8;
      }

      .d-reader-theme-light .d-reader-container {
        background-color: white;
        color: #333;
      }

      .d-reader-theme-light .d-reader-title {
        color: #222;
      }

      .d-reader-theme-dark {
        background-color: #1a1a1a;
      }

      .d-reader-theme-dark .d-reader-container {
        background-color: #2d2d2d;
        color: #e0e0e0;
      }

      .d-reader-theme-dark .d-reader-title {
        color: #fff;
      }

      .d-reader-theme-dark .d-reader-header,
      .d-reader-theme-dark .d-reader-footer {
        border-color: #444;
      }

      .d-reader-theme-dark .d-reader-content blockquote {
        background-color: #3a3a3a;
        border-left-color: #666;
      }

      .d-reader-theme-sepia {
        background-color: #f4f1ea;
      }

      .d-reader-theme-sepia .d-reader-container {
        background-color: #fefcf7;
        color: #5c4b37;
      }

      .d-reader-theme-sepia .d-reader-title {
        color: #3d2914;
      }

      .d-reader-theme-sepia .d-reader-header,
      .d-reader-theme-sepia .d-reader-footer {
        border-color: #d4c4a8;
      }

      .d-reader-theme-sepia .d-reader-content blockquote {
        background-color: #f0ead6;
        border-left-color: #c4a484;
      }

      /* Font family variations */
      .d-reader-font-serif {
        font-family: 'Georgia', 'Times New Roman', serif;
      }

      .d-reader-font-sans-serif {
        font-family: 'Helvetica Neue', 'Arial', sans-serif;
      }

      .d-reader-font-monospace {
        font-family: 'Monaco', 'Consolas', monospace;
      }

      /* Font size variations */
      .d-reader-size-small .d-reader-content {
        font-size: 0.9em;
      }

      .d-reader-size-small .d-reader-title {
        font-size: 2em;
      }

      .d-reader-size-medium .d-reader-content {
        font-size: 1.1em;
      }

      .d-reader-size-medium .d-reader-title {
        font-size: 2.5em;
      }

      .d-reader-size-large .d-reader-content {
        font-size: 1.3em;
      }

      .d-reader-size-large .d-reader-title {
        font-size: 3em;
      }

      .d-reader-size-xlarge .d-reader-content {
        font-size: 1.5em;
      }

      .d-reader-size-xlarge .d-reader-title {
        font-size: 3.5em;
      }

      /* Line height variations */
      .d-reader-line-tight .d-reader-content {
        line-height: 1.4;
      }

      .d-reader-line-normal .d-reader-content {
        line-height: 1.7;
      }

      .d-reader-line-relaxed .d-reader-content {
        line-height: 2.0;
      }

      /* Width variations */
      .d-reader-width-narrow .d-reader-container {
        max-width: 600px;
      }

      .d-reader-width-medium .d-reader-container {
        max-width: 800px;
      }

      .d-reader-width-wide .d-reader-container {
        max-width: 1000px;
      }

      /* Responsive design */
      @media (max-width: 768px) {
        .d-reader-container {
          padding: 20px 15px;
          margin: 60px 0 0 0;
          box-shadow: none;
        }
        
        .d-reader-title {
          font-size: 2em;
        }
        
        .d-reader-content {
          font-size: 1em;
        }
        
        .d-reader-meta {
          flex-direction: column;
          gap: 10px;
        }

        .d-reader-toolbar {
          padding: 8px 15px;
        }

        .d-reader-toolbar-title {
          font-size: 1em;
        }

        .d-reader-toolbar-button {
          padding: 6px 8px;
          font-size: 0.8em;
        }
      }

      @media (max-width: 480px) {
        .d-reader-container {
          padding: 15px 10px;
        }
        
        .d-reader-title {
          font-size: 1.8em;
        }
        
        .d-reader-content {
          font-size: 0.95em;
        }
      }
      
      /* Plugin Manager Styles */
      .d-reader-plugin-manager-panel {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.5);
        z-index: 2147483650;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.3s ease;
      }
      
      .d-reader-plugin-manager-panel.plugin-manager-show {
        opacity: 1;
        pointer-events: all;
      }
      
      .plugin-manager-container {
        background: white;
        border-radius: 12px;
        width: 90%;
        max-width: 800px;
        max-height: 90vh;
        box-shadow: 0 10px 40px rgba(0,0,0,0.3);
        overflow: hidden;
        transform: scale(0.9);
        transition: transform 0.3s ease;
      }
      
      .d-reader-plugin-manager-panel.plugin-manager-show .plugin-manager-container {
        transform: scale(1);
      }
      
      .plugin-manager-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 20px;
        border-bottom: 1px solid #e0e0e0;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
      }
      
      .plugin-manager-header h2 {
        margin: 0;
        font-size: 1.5em;
        font-weight: 300;
      }
      
      .plugin-manager-close {
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 1.2em;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.3s;
      }
      
      .plugin-manager-close:hover {
        background: rgba(255,255,255,0.3);
      }
      
      .plugin-manager-tabs {
        display: flex;
        background: #f8f9fa;
        border-bottom: 1px solid #e0e0e0;
      }
      
      .plugin-tab {
        flex: 1;
        padding: 15px 20px;
        border: none;
        background: transparent;
        cursor: pointer;
        font-size: 0.95em;
        color: #666;
        transition: all 0.3s;
      }
      
      .plugin-tab:hover {
        background: #e9ecef;
      }
      
      .plugin-tab.active {
        background: white;
        color: #667eea;
        border-bottom: 2px solid #667eea;
        font-weight: 500;
      }
      
      .plugin-manager-content {
        padding: 20px;
        max-height: calc(90vh - 200px);
        overflow-y: auto;
      }
      
      .plugin-tab-content {
        display: none;
      }
      
      .plugin-tab-content.active {
        display: block;
      }
      
      .plugin-list {
        display: flex;
        flex-direction: column;
        gap: 15px;
      }
      
      .plugin-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        transition: box-shadow 0.3s;
      }
      
      .plugin-item:hover {
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      }
      
      .plugin-info h3 {
        margin: 0 0 5px 0;
        font-size: 1.1em;
        color: #333;
      }
      
      .plugin-version {
        color: #999;
        font-size: 0.9em;
        margin: 5px 0;
      }
      
      .plugin-description {
        color: #666;
        font-size: 0.9em;
        margin: 5px 0;
      }
      
      .plugin-actions {
        display: flex;
        gap: 10px;
      }
      
      .plugin-btn-primary,
      .plugin-btn-secondary,
      .plugin-btn-danger {
        padding: 8px 16px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 0.9em;
        transition: all 0.3s;
      }
      
      .plugin-btn-primary {
        background: #667eea;
        color: white;
      }
      
      .plugin-btn-primary:hover {
        background: #5568d3;
      }
      
      .plugin-btn-secondary {
        background: #f8f9fa;
        color: #666;
        border: 1px solid #ddd;
      }
      
      .plugin-btn-secondary:hover {
        background: #e9ecef;
      }
      
      .plugin-btn-danger {
        background: #f44336;
        color: white;
      }
      
      .plugin-btn-danger:hover {
        background: #d32f2f;
      }
      
      .plugin-loading,
      .plugin-empty,
      .plugin-error {
        text-align: center;
        padding: 40px;
        color: #999;
      }
      
      .plugin-custom-form {
        max-width: 600px;
      }
      
      .form-group {
        margin-bottom: 20px;
      }
      
      .form-group label {
        display: block;
        margin-bottom: 8px;
        font-weight: 500;
        color: #333;
      }
      
      .form-group input,
      .form-group textarea {
        width: 100%;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 0.9em;
        font-family: inherit;
      }
      
      .form-group textarea {
        resize: vertical;
        min-height: 100px;
      }
      
      .form-actions {
        display: flex;
        gap: 10px;
        margin-top: 20px;
      }
      
      .plugin-notification {
        position: fixed;
        top: 80px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 2147483651;
        transform: translateX(400px);
        transition: transform 0.3s ease;
      }
      
      .plugin-notification-show {
        transform: translateX(0);
      }
      
      .plugin-notification-success {
        background: #4caf50;
        color: white;
      }
      
      .plugin-notification-error {
        background: #f44336;
        color: white;
      }
      
      .plugin-market-placeholder {
        text-align: center;
        padding: 60px 20px;
        color: #999;
      }
      
      /* Firefox Reader Styles */
      .firefox-reader-active {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 2147483647;
        overflow-y: auto;
        font-family: 'Georgia', 'Times New Roman', 'Times', serif;
        line-height: 1.6;
        color: #222;
        background: #f5f2e8;
      }
      
      .firefox-reader-content-wrapper {
        max-width: 680px;
        margin: 0 auto;
        padding: 60px 40px;
        background: white;
      }
      
      /* Firefox Header Style */
      .firefox-reader-header {
        margin-bottom: 40px;
        padding-bottom: 20px;
        border-bottom: 1px solid #ddd;
      }
      
      .firefox-reader-title {
        font-size: 2.2em;
        font-weight: 400;
        line-height: 1.2;
        margin: 0 0 15px 0;
        color: #222;
        letter-spacing: -0.02em;
      }
      
      .firefox-reader-meta {
        display: flex;
        gap: 20px;
        flex-wrap: wrap;
        font-size: 0.85em;
        color: #666;
      }
      
      .firefox-reader-author {
        font-weight: 500;
      }
      
      .firefox-reader-date {
        opacity: 0.9;
      }
      
      .firefox-reader-source {
        color: #0679d4;
        text-decoration: none;
      }
      
      .firefox-reader-source:hover {
        text-decoration: underline;
      }
      
      /* Firefox Content Style */
      .firefox-reader-main-content {
        font-size: 1.1em;
        line-height: 1.85;
        color: #222;
      }
      
      .firefox-reader-paragraph {
        margin: 0 0 1.5em 0;
        text-align: left;
        orphans: 3;
        widows: 3;
      }
      
      .firefox-reader-paragraph:first-child {
        margin-top: 0;
      }
      
      .firefox-reader-paragraph:last-child {
        margin-bottom: 0;
      }
      
      /* Firefox Theme Styles */
      .firefox-reader-theme-light {
        background: #f5f2e8;
      }
      
      .firefox-reader-theme-light .firefox-reader-content-wrapper {
        background: white;
      }
      
      .firefox-reader-theme-dark {
        background: #191919;
      }
      
      .firefox-reader-theme-dark .firefox-reader-content-wrapper {
        background: #2d2d2d;
        color: #e6e6e6;
      }
      
      .firefox-reader-theme-dark .firefox-reader-title {
        color: #fff;
      }
      
      .firefox-reader-theme-dark .firefox-reader-header {
        border-bottom-color: #444;
      }
      
      .firefox-reader-theme-sepia {
        background: #f4ecd8;
      }
      
      .firefox-reader-theme-sepia .firefox-reader-content-wrapper {
        background: #fefcf7;
        color: #5c4b37;
      }
      
      /* Font Size Variations */
      .firefox-reader-size-small .firefox-reader-main-content {
        font-size: 1em;
      }
      
      .firefox-reader-size-small .firefox-reader-title {
        font-size: 1.8em;
      }
      
      .firefox-reader-size-medium .firefox-reader-main-content {
        font-size: 1.1em;
      }
      
      .firefox-reader-size-medium .firefox-reader-title {
        font-size: 2.2em;
      }
      
      .firefox-reader-size-large .firefox-reader-main-content {
        font-size: 1.3em;
      }
      
      .firefox-reader-size-large .firefox-reader-title {
        font-size: 2.6em;
      }
      
      .firefox-reader-size-xlarge .firefox-reader-main-content {
        font-size: 1.5em;
      }
      
      .firefox-reader-size-xlarge .firefox-reader-title {
        font-size: 3em;
      }
      
      /* Responsive */
      @media (max-width: 768px) {
        .firefox-reader-content-wrapper {
          padding: 40px 20px;
        }
        
        .firefox-reader-title {
          font-size: 1.6em;
        }
        
        .firefox-reader-main-content {
          font-size: 1em;
        }
      }
    `;
  }
}
