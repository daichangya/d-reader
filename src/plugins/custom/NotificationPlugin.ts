// 通知插件示例 - 从外部插件转换为内部插件
import { IPlugin, PluginMetadata } from '../IPlugin';
import { ExtractedContent } from '../../types';

/**
 * 通知插件
 * 显示文章信息的通知对话框
 */
export class NotificationPlugin implements IPlugin {
  public readonly metadata: PluginMetadata = {
    name: 'Notification Plugin',
    version: '1.0.0',
    description: '显示文章信息通知',
    icon: '🔔',
    category: 'tool',
    author: 'D-Reader Team'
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

  /**
   * 执行插件
   * @param context 提取的内容上下文
   */
  async execute(context: ExtractedContent): Promise<void> {
    try {
      // 构建消息
      const message = [
        `文章标题: ${context.title}`,
        context.author ? `作者: ${context.author}` : '',
        context.publishDate ? `发布日期: ${context.publishDate}` : '',
        `来源: ${context.url}`
      ].filter(line => line.length > 0).join('\n');

      // 显示通知
      alert(message);
      
      // 同时在控制台输出
      console.log('[Notification Plugin]', {
        title: context.title,
        author: context.author,
        publishDate: context.publishDate,
        url: context.url
      });
    } catch (error) {
      console.error('[Notification Plugin] Error:', error);
      alert('插件执行失败，请查看控制台');
    }
  }
}

