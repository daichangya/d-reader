// 导出Markdown插件
import { IPlugin, PluginMetadata } from '../IPlugin';
import { ExtractedContent } from '../../types';
import TurndownService from 'turndown';

export class MarkdownExportPlugin implements IPlugin {
  public readonly metadata: PluginMetadata = {
    name: 'Markdown Export',
    version: '2.0.0',
    description: '导出内容为Markdown格式（使用 Turndown 标准转换）',
    icon: '📝',
    category: 'export',
    author: 'D-Reader'
  };

  private turndownService: TurndownService;

  constructor() {
    // 初始化 Turndown 服务，配置自定义规则
    this.turndownService = new TurndownService({
      headingStyle: 'atx', // 使用 # 风格的标题
      codeBlockStyle: 'fenced', // 使用 ``` 代码块
      bulletListMarker: '-', // 使用 - 作为列表标记
      emDelimiter: '*', // 使用 * 作为强调
      strongDelimiter: '**', // 使用 ** 作为加粗
      linkStyle: 'inlined', // 内联链接样式 [text](url)
      linkReferenceStyle: 'full', // 完整引用样式
      preformattedCode: false, // 不使用预格式化代码
    });

    // 添加自定义规则：保留图片的 alt 文本和标题
    this.turndownService.addRule('enhancedImage', {
      filter: 'img',
      replacement: function (content, node) {
        const img = node as HTMLImageElement;
        const alt = img.alt || img.title || '';
        const src = img.src || img.getAttribute('src') || '';
        const title = img.title ? ` "${img.title}"` : '';
        
        // 如果图片有 src，返回标准 Markdown 图片语法
        if (src) {
          return `![${alt}](${src}${title})`;
        }
        return '';
      }
    });

    // 自定义规则：保留代码块
    this.turndownService.addRule('codeBlock', {
      filter: function (node) {
        return !!(node.nodeName === 'PRE' && 
               node.firstChild && 
               node.firstChild.nodeName === 'CODE');
      },
      replacement: function (content, node) {
        const code = node.firstChild as HTMLElement;
        const language = code.className.match(/language-(\w+)/)?.[1] || '';
        return `\n\n\`\`\`${language}\n${code.textContent}\n\`\`\`\n\n`;
      }
    });

    // 自定义规则：处理引用块
    this.turndownService.addRule('blockquote', {
      filter: 'blockquote',
      replacement: function (content) {
        // 为每行添加 > 前缀
        const lines = content.split('\n');
        const quoted = lines.map(line => line.trim() ? `> ${line}` : '>').join('\n');
        return `\n\n${quoted}\n\n`;
      }
    });
  }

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
    const markdown = this.generateMarkdown(context);

    // 创建下载链接
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.sanitizeFilename(context.title)}.md`;
    a.click();
    URL.revokeObjectURL(url);

    // 显示成功提示
    this.showNotification('Markdown文件已下载！', 'success');
  }

  private generateMarkdown(context: ExtractedContent): string {
    let markdown = `# ${context.title}\n\n`;

    // 添加元信息（使用 YAML front matter）
    const hasMetadata = context.author || context.publishDate || context.url;
    if (hasMetadata) {
      markdown += '---\n';
      if (context.author) {
        markdown += `author: ${this.escapeYaml(context.author)}\n`;
      }
      if (context.publishDate) {
        markdown += `date: ${this.escapeYaml(context.publishDate)}\n`;
      }
      if (context.url) {
        markdown += `source: ${context.url}\n`;
      }
      markdown += '---\n\n';
    }

    // 转换内容为 Markdown
    markdown += this.convertContentToMarkdown(context.content);

    // 添加原文链接
    markdown += `\n\n---\n\n*原文链接: [${context.url}](${context.url})*\n`;

    return markdown;
  }

  private convertContentToMarkdown(content: string): string {
    if (!content) return '';

    // 如果内容是 HTML（包含标签），使用 Turndown 转换
    if (content.includes('<') && content.includes('>')) {
      try {
        // 创建一个临时容器来解析 HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;

        // 使用 Turndown 转换为 Markdown
        const markdown = this.turndownService.turndown(tempDiv);

        // 清理多余的空白行（保留段落之间的单个空行）
        return this.cleanMarkdown(markdown);
      } catch (error) {
        console.error('[Markdown Export] Conversion error:', error);
        // 如果转换失败，回退到纯文本处理
        return this.fallbackToText(content);
      }
    } else {
      // 纯文本内容，进行简单的格式化
      return this.fallbackToText(content);
    }
  }

  private cleanMarkdown(markdown: string): string {
    // 移除行首行尾空白
    let cleaned = markdown.trim();
    
    // 将多个连续空行（3个或更多）替换为两个空行
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
    
    // 确保每个段落之间只有一个空行
    cleaned = cleaned.replace(/\n\n\n+/g, '\n\n');
    
    return cleaned;
  }

  private fallbackToText(content: string): string {
    // 纯文本的简单处理
    return content
      .split('\n')
      .map(line => {
        const trimmed = line.trim();
        if (!trimmed) return '';
        return trimmed;
      })
      .filter(line => line.length > 0)
      .join('\n\n');
  }

  private escapeYaml(value: string): string {
    // 转义 YAML 中的特殊字符
    if (value.includes(':') || value.includes('"') || value.includes("'")) {
      return `"${value.replace(/"/g, '\\"')}"`;
    }
    return value;
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/[<>:"/\\|?*]/g, '_')
      .replace(/\s+/g, '_')
      .substring(0, 100);
  }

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
