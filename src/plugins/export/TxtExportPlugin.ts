// 导出TXT插件
import { IPlugin, PluginMetadata } from '../IPlugin';
import { ExtractedContent } from '../../types';

export class TxtExportPlugin implements IPlugin {
  public readonly metadata: PluginMetadata = {
    name: 'Text Export',
    version: '1.0.0',
    description: '导出内容为纯文本格式',
    icon: '📄',
    category: 'export',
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
    const text = this.generateText(context);

    // 创建下载链接
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.sanitizeFilename(context.title)}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    // 显示成功提示
    this.showNotification('TXT文件已下载！', 'success');
  }

  private generateText(context: ExtractedContent): string {
    let text = `${context.title}\n`;
    text += '='.repeat(context.title.length) + '\n\n';

    // 添加元信息
    if (context.author) {
      text += `作者: ${context.author}\n`;
    }
    if (context.publishDate) {
      text += `日期: ${context.publishDate}\n`;
    }
    if (context.url) {
      text += `来源: ${context.url}\n`;
    }
    text += '\n';

    // 添加分隔线
    text += '-'.repeat(50) + '\n\n';

    // 添加内容
    text += context.content;

    // 添加原文链接
    text += '\n\n' + '-'.repeat(50) + '\n\n';
    text += `原文链接: ${context.url}\n`;

    return text;
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/[<>:"/\\|?*]/g, '_')
      .replace(/\s+/g, '_')
      .substring(0, 100);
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
