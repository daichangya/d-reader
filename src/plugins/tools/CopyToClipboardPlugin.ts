// 复制到剪贴板插件 - Demo 示例
import { IPlugin, PluginMetadata } from '../IPlugin';
import { ExtractedContent } from '../../types';

/**
 * 复制到剪贴板插件示例
 * 
 * 这是一个完整的插件示例，展示了如何：
 * 1. 实现 IPlugin 接口
 * 2. 定义插件元数据
 * 3. 实现核心功能
 * 4. 提供用户反馈
 * 5. 处理错误情况
 */
export class CopyToClipboardPlugin implements IPlugin {
  // 插件元数据
  public readonly metadata: PluginMetadata = {
    name: 'Copy to Clipboard',
    version: '1.0.0',
    description: '将文章内容复制到剪贴板',
    icon: '📋',
    category: 'tool',
    author: 'D-Reader Team'
  };

  // 实现接口属性
  get name(): string {
    return this.metadata.name;
  }

  get version(): string {
    return this.metadata.version;
  }

  get description(): string {
    return this.metadata.description;
  }

  get icon(): string | undefined {
    return this.metadata.icon;
  }

  /**
   * 插件核心执行方法
   * @param context 提取的内容上下文
   */
  async execute(context: ExtractedContent): Promise<void> {
    try {
      // 准备要复制的内容
      const textToCopy = this.prepareContent(context);

      // 检查浏览器是否支持 Clipboard API
      if (!navigator.clipboard) {
        // 降级方案：使用传统的 execCommand
        this.fallbackCopyToClipboard(textToCopy);
        return;
      }

      // 使用现代 Clipboard API 复制
      await navigator.clipboard.writeText(textToCopy);
      
      // 显示成功通知
      this.showNotification('内容已复制到剪贴板！', 'success');
      
    } catch (error) {
      console.error(`[${this.name}] 复制失败:`, error);
      
      // 尝试降级方案
      try {
        this.fallbackCopyToClipboard(this.prepareContent(context));
      } catch (fallbackError) {
        this.showNotification('复制失败，请手动复制', 'error');
      }
    }
  }

  /**
   * 准备要复制的内容
   * 将 HTML 内容转换为纯文本，并添加标题和链接
   */
  private prepareContent(context: ExtractedContent): string {
    let text = '';

    // 添加标题
    text += `${context.title}\n\n`;

    // 添加元信息
    if (context.author) {
      text += `作者: ${context.author}\n`;
    }
    if (context.publishDate) {
      text += `发布日期: ${context.publishDate}\n`;
    }
    text += `来源: ${context.url}\n\n`;

    // 添加分隔线
    text += '---\n\n';

    // 处理内容
    if (context.content) {
      // 如果内容是 HTML，转换为纯文本
      if (context.content.includes('<') && context.content.includes('>')) {
        text += this.htmlToText(context.content);
      } else {
        // 纯文本内容，直接使用
        text += context.content;
      }
    }

    // 添加原文链接
    text += `\n\n---\n原文链接: ${context.url}`;

    return text.trim();
  }

  /**
   * 将 HTML 内容转换为纯文本
   */
  private htmlToText(html: string): string {
    // 创建临时容器
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    // 提取文本内容，保留基本格式
    let text = '';
    
    // 处理段落
    const paragraphs = tempDiv.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6');
    if (paragraphs.length > 0) {
      paragraphs.forEach((p) => {
        const content = p.textContent?.trim();
        if (content) {
          // 如果是标题，添加换行和加粗标记
          if (p.tagName.match(/^H[1-6]$/)) {
            text += `\n\n${content}\n`;
          } else {
            text += `${content}\n\n`;
          }
        }
      });
    } else {
      // 如果没有段落，提取所有文本
      text = tempDiv.textContent || '';
    }

    // 清理多余的空白行
    text = text.replace(/\n{3,}/g, '\n\n').trim();

    return text;
  }

  /**
   * 降级方案：使用传统的 execCommand 复制
   */
  private fallbackCopyToClipboard(text: string): void {
    // 创建临时文本区域
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    
    // 选中并复制
    textArea.focus();
    textArea.select();
    
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        this.showNotification('内容已复制到剪贴板！', 'success');
      } else {
        throw new Error('execCommand 复制失败');
      }
    } catch (err) {
      console.error('[CopyToClipboard] 降级复制失败:', err);
      this.showNotification('复制失败，请手动复制', 'error');
    } finally {
      // 清理
      document.body.removeChild(textArea);
    }
  }

  /**
   * 显示通知消息
   * @param message 通知消息
   * @param type 通知类型
   */
  private showNotification(message: string, type: 'success' | 'error' = 'success'): void {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      background: ${type === 'success' ? '#4caf50' : '#f44336'};
      color: white;
      padding: 15px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 2147483650;
      font-size: 14px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 300px;
      word-wrap: break-word;
      animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;

    // 添加动画样式（如果还没有）
    if (!document.getElementById('copy-plugin-styles')) {
      const style = document.createElement('style');
      style.id = 'copy-plugin-styles';
      style.textContent = `
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes slideOut {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
          }
        }
      `;
      document.head.appendChild(style);
    }

    // 添加到页面
    document.body.appendChild(notification);

    // 3秒后自动移除
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.remove();
        }
      }, 300);
    }, 3000);
  }
}

