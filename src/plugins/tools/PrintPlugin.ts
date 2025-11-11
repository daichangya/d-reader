// 打印功能插件
import { IPlugin, PluginMetadata } from '../IPlugin';
import { ExtractedContent } from '../../types';

export class PrintPlugin implements IPlugin {
  public readonly metadata: PluginMetadata = {
    name: 'Print',
    version: '1.0.0',
    description: '打印当前内容',
    icon: '🖨️',
    category: 'tool',
    author: 'D-Reader'
  };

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

  async execute(context: ExtractedContent): Promise<void> {
    // 创建打印窗口
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      this.showNotification('无法打开打印窗口，请检查浏览器弹窗设置', 'error');
      return;
    }

    // 生成打印内容
    const content = this.generatePrintContent(context);

    printWindow.document.write(content);
    printWindow.document.close();

    // 等待内容加载完成后打印
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    };

    this.showNotification('正在打印...', 'success');
  }

  private generatePrintContent(context: ExtractedContent): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${context.title}</title>
  <style>
    @media print {
      @page {
        margin: 2cm;
      }
      body {
        font-family: Georgia, serif;
        line-height: 1.6;
        color: #333;
        max-width: 800px;
        margin: 0 auto;
      }
      h1 {
        font-size: 2em;
        margin-bottom: 0.5em;
        border-bottom: 2px solid #333;
        padding-bottom: 0.5em;
      }
      .metadata {
        font-size: 0.9em;
        color: #666;
        margin-bottom: 2em;
      }
      .content {
        text-align: justify;
        margin-bottom: 2em;
      }
      .footer {
        margin-top: 3em;
        padding-top: 1em;
        border-top: 1px solid #ccc;
        font-size: 0.8em;
        color: #666;
      }
    }
    body {
      font-family: Georgia, serif;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
    }
    h1 {
      font-size: 2em;
      margin-bottom: 0.5em;
      border-bottom: 2px solid #333;
      padding-bottom: 0.5em;
    }
    .metadata {
      font-size: 0.9em;
      color: #666;
      margin-bottom: 2em;
    }
    .content {
      text-align: justify;
      margin-bottom: 2em;
    }
    .footer {
      margin-top: 3em;
      padding-top: 1em;
      border-top: 1px solid #ccc;
      font-size: 0.8em;
      color: #666;
    }
  </style>
</head>
<body>
  <h1>${this.escapeHtml(context.title)}</h1>
  
  <div class="metadata">
    ${context.author ? `<p><strong>作者:</strong> ${this.escapeHtml(context.author)}</p>` : ''}
    ${context.publishDate ? `<p><strong>日期:</strong> ${this.escapeHtml(context.publishDate)}</p>` : ''}
    <p><strong>来源:</strong> ${this.escapeHtml(context.url)}</p>
  </div>

  <div class="content">
    ${this.formatPrintContent(context.content)}
  </div>

  <div class="footer">
    <p>打印时间: ${new Date().toLocaleString()}</p>
    <p>原文链接: <a href="${context.url}" target="_blank">${context.url}</a></p>
  </div>
</body>
</html>
    `.trim();
  }

  private formatPrintContent(content: string): string {
    if (!content) return '';
    
    // 如果内容包含 HTML 标签，先解析并清理
    if (content.includes('<') && content.includes('>')) {
      // 创建临时容器解析 HTML
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = content;
      
      // 提取所有文本内容，保留段落结构
      const paragraphs: string[] = [];
      
      // 处理段落、标题等块级元素
      const blockElements = tempDiv.querySelectorAll('p, h1, h2, h3, h4, h5, h6, div, li');
      
      if (blockElements.length > 0) {
        blockElements.forEach((el) => {
          const text = el.textContent?.trim() || '';
          if (text && text.length > 0) {
            // 如果是标题，加粗显示
            if (el.tagName.match(/^H[1-6]$/)) {
              paragraphs.push(`<p><strong>${this.escapeHtml(text)}</strong></p>`);
            } else {
              paragraphs.push(`<p>${this.escapeHtml(text)}</p>`);
            }
          }
        });
      } else {
        // 如果没有块级元素，提取所有文本
        const text = tempDiv.textContent || '';
        if (text.trim()) {
          text.split('\n')
            .filter(line => line.trim().length > 0)
            .forEach(line => {
              paragraphs.push(`<p>${this.escapeHtml(line.trim())}</p>`);
            });
        }
      }
      
      return paragraphs.join('\n');
    } else {
      // 纯文本内容，按行分割
      return content
        .split('\n')
        .filter(line => line.trim().length > 0)
        .map(line => `<p>${this.escapeHtml(line.trim())}</p>`)
        .join('\n');
    }
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private showNotification(message: string, type: 'success' | 'error' = 'success'): void {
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
      animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }
}
