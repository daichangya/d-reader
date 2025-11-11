// 分享插件
import { IPlugin, PluginMetadata } from '../IPlugin';
import { ExtractedContent } from '../../types';

export class SharePlugin implements IPlugin {
  public readonly metadata: PluginMetadata = {
    name: 'Share',
    version: '1.0.0',
    description: '分享内容到社交媒体',
    icon: '🔗',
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
    // 显示分享菜单
    this.showShareMenu(context);
  }

  private showShareMenu(context: ExtractedContent): void {
    const menu = document.createElement('div');
    menu.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 2147483650;
      padding: 15px;
      min-width: 200px;
    `;

    const title = document.createElement('div');
    title.style.cssText = 'font-weight: bold; margin-bottom: 10px; font-size: 14px;';
    title.textContent = '分享到';
    menu.appendChild(title);

    const shareOptions = [
      { name: '复制链接', icon: '📋', action: () => this.copyLink(context) },
      { name: '复制标题', icon: '📌', action: () => this.copyTitle(context) },
      { name: 'Twitter', icon: '🐦', action: () => this.shareToTwitter(context) },
      { name: 'Facebook', icon: '👥', action: () => this.shareToFacebook(context) },
    ];

    shareOptions.forEach(option => {
      const item = document.createElement('div');
      item.style.cssText = `
        padding: 10px;
        cursor: pointer;
        border-radius: 4px;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: background 0.2s;
      `;
      item.innerHTML = `${option.icon} ${option.name}`;
      item.onmouseover = () => item.style.background = '#f5f5f5';
      item.onmouseout = () => item.style.background = 'transparent';
      item.onclick = () => {
        option.action();
        menu.remove();
      };
      menu.appendChild(item);
    });

    document.body.appendChild(menu);

    // 点击外部关闭
    setTimeout(() => {
      const close = (e: MouseEvent) => {
        if (!menu.contains(e.target as Node)) {
          menu.remove();
          document.removeEventListener('click', close);
        }
      };
      document.addEventListener('click', close);
    }, 0);
  }

  private async copyLink(context: ExtractedContent): Promise<void> {
    try {
      await navigator.clipboard.writeText(context.url);
      this.showNotification('链接已复制到剪贴板', 'success');
    } catch (error) {
      this.showNotification('复制失败，请手动复制', 'error');
    }
  }

  private async copyTitle(context: ExtractedContent): Promise<void> {
    try {
      await navigator.clipboard.writeText(context.title);
      this.showNotification('标题已复制到剪贴板', 'success');
    } catch (error) {
      this.showNotification('复制失败，请手动复制', 'error');
    }
  }

  private shareToTwitter(context: ExtractedContent): void {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(context.title)}&url=${encodeURIComponent(context.url)}`;
    window.open(url, '_blank', 'width=600,height=400');
  }

  private shareToFacebook(context: ExtractedContent): void {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(context.url)}`;
    window.open(url, '_blank', 'width=600,height=400');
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
