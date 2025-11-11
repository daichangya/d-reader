# 🔌 D-Reader 插件开发指南

## 📖 目录

1. [插件系统概述](#插件系统概述)
2. [插件接口](#插件接口)
3. [创建插件](#创建插件)
4. [注册插件](#注册插件)
5. [插件分类](#插件分类)
6. [最佳实践](#最佳实践)
7. [示例插件](#示例插件)

---

## 插件系统概述

D-Reader 使用插件化架构，允许开发者轻松扩展功能。插件系统具有以下特点：

- ✅ **模块化设计**：每个插件独立开发，互不干扰
- ✅ **类型安全**：完整的 TypeScript 支持
- ✅ **易于扩展**：简单的接口实现即可添加新功能
- ✅ **统一管理**：通过插件管理器统一注册和执行

---

## 插件接口

### IPlugin 接口

所有插件必须实现 `IPlugin` 接口：

```typescript
export interface IPlugin {
  name: string;              // 插件名称
  version: string;           // 插件版本
  description: string;       // 插件描述
  icon?: string;             // 插件图标（可选，支持 emoji）
  
  execute(context: ExtractedContent): Promise<void> | void;
}
```

### PluginMetadata 接口

插件元数据用于提供更详细的插件信息：

```typescript
export interface PluginMetadata {
  name: string;
  version: string;
  description: string;
  icon?: string;
  category: 'export' | 'format' | 'tool' | 'other';
  author?: string;
}
```

### ExtractedContent 接口

插件执行时接收的内容上下文：

```typescript
export interface ExtractedContent {
  title: string;             // 文章标题
  content: string;           // 文章内容（HTML 或纯文本）
  author?: string;           // 作者（可选）
  publishDate?: string;      // 发布日期（可选）
  url: string;              // 原文链接
}
```

---

## 创建插件

### 步骤 1：创建插件文件

在 `src/plugins/` 目录下创建插件文件。根据插件类型选择子目录：

- `export/` - 导出类插件
- `tools/` - 工具类插件
- `format/` - 格式化类插件
- `other/` - 其他类型插件

**示例：** `src/plugins/tools/HighlightPlugin.ts`

### 步骤 2：实现插件类

```typescript
import { IPlugin, PluginMetadata } from '../IPlugin';
import { ExtractedContent } from '../../types';

export class HighlightPlugin implements IPlugin {
  // 定义插件元数据
  public readonly metadata: PluginMetadata = {
    name: 'Highlight',
    version: '1.0.0',
    description: '高亮显示文本内容',
    icon: '🖍️',
    category: 'tool',
    author: 'Your Name'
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

  // 实现核心执行方法
  async execute(context: ExtractedContent): Promise<void> {
    // 在这里实现插件逻辑
    console.log('执行插件:', context.title);
    
    // 例如：高亮显示内容
    this.highlightContent(context);
    
    // 显示通知
    this.showNotification('内容已高亮！', 'success');
  }

  // 私有辅助方法
  private highlightContent(context: ExtractedContent): void {
    // 实现高亮逻辑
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
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.remove();
    }, 3000);
  }
}
```

---

## 注册插件

### 在插件注册中心注册

编辑 `src/plugins/index.ts` 文件，添加你的插件：

```typescript
import { pluginManager } from './PluginManager';
import { HighlightPlugin } from './tools/HighlightPlugin';  // 导入你的插件

export async function registerPlugins(): Promise<void> {
  // 注册内置插件
  pluginManager.register(new MarkdownExportPlugin());
  pluginManager.register(new TxtExportPlugin());
  pluginManager.register(new PrintPlugin());
  pluginManager.register(new SharePlugin());
  
  // 注册你的新插件
  pluginManager.register(new HighlightPlugin());  // 添加这一行
  
  // 加载已安装的动态插件
  await pluginManager.loadInstalledPlugins();
}
```

---

## 插件分类

### 1. Export Plugins（导出插件）

用于将内容导出为不同格式。

**特点：**
- 通常生成文件并触发下载
- 需要处理文件格式转换
- 示例：MarkdownExportPlugin, TxtExportPlugin

**示例代码片段：**
```typescript
async execute(context: ExtractedContent): Promise<void> {
  const content = this.convertToFormat(context);
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${context.title}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
```

### 2. Tool Plugins（工具插件）

提供实用工具功能。

**特点：**
- 执行特定操作（打印、分享、复制等）
- 可能打开新窗口或对话框
- 示例：PrintPlugin, SharePlugin

**示例代码片段：**
```typescript
async execute(context: ExtractedContent): Promise<void> {
  // 执行工具操作
  navigator.clipboard.writeText(context.content);
  this.showNotification('内容已复制到剪贴板！', 'success');
}
```

### 3. Format Plugins（格式化插件）

用于格式化或转换内容。

**特点：**
- 修改内容的显示或格式
- 可能改变样式或结构
- 示例：TextFormatterPlugin

### 4. Other Plugins（其他插件）

自定义功能插件。

**特点：**
- 不适用于以上分类的功能
- 完全自定义实现

---

## 最佳实践

### 1. 错误处理

始终使用 try-catch 处理可能的错误：

```typescript
async execute(context: ExtractedContent): Promise<void> {
  try {
    // 插件逻辑
  } catch (error) {
    console.error(`[${this.name}] Error:`, error);
    this.showNotification('操作失败，请重试', 'error');
  }
}
```

### 2. 用户反馈

使用通知系统向用户提供反馈：

```typescript
private showNotification(message: string, type: 'success' | 'error' = 'success'): void {
  // 实现通知显示逻辑
}
```

### 3. 内容处理

处理 HTML 和纯文本内容：

```typescript
private processContent(content: string): string {
  // 检查是否为 HTML
  if (content.includes('<') && content.includes('>')) {
    // 处理 HTML 内容
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = content;
    return tempDiv.textContent || '';
  } else {
    // 处理纯文本内容
    return content;
  }
}
```

### 4. 文件命名

清理文件名，移除非法字符：

```typescript
private sanitizeFilename(filename: string): string {
  return filename
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, '_')
    .substring(0, 100);
}
```

### 5. HTML 转义

防止 XSS 攻击：

```typescript
private escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
```

---

## 示例插件

### 完整示例：复制到剪贴板插件

查看 `src/plugins/tools/CopyToClipboardPlugin.ts` 作为完整示例。

### 快速开始模板

```typescript
import { IPlugin, PluginMetadata } from '../IPlugin';
import { ExtractedContent } from '../../types';

export class MyCustomPlugin implements IPlugin {
  public readonly metadata: PluginMetadata = {
    name: 'My Custom Plugin',
    version: '1.0.0',
    description: '插件描述',
    icon: '🔧',
    category: 'tool',
    author: 'Your Name'
  };

  get name(): string { return this.metadata.name; }
  get version(): string { return this.metadata.version; }
  get description(): string { return this.metadata.description; }
  get icon(): string | undefined { return this.metadata.icon; }

  async execute(context: ExtractedContent): Promise<void> {
    // 在这里实现你的插件逻辑
    console.log('执行插件:', context);
  }
}
```

---

## 插件管理器 API

### 注册插件

```typescript
import { pluginManager } from './plugins';

pluginManager.register(new MyPlugin());
```

### 执行插件

```typescript
await pluginManager.executePlugin('Plugin Name', context);
```

### 获取所有插件

```typescript
const plugins = pluginManager.getAllPlugins();
```

### 启用/禁用插件

```typescript
pluginManager.setPluginEnabled('Plugin Name', true);
```

---

## 常见问题

### Q: 插件如何访问 DOM？

A: 插件在 content script 环境中运行，可以直接访问当前页面的 DOM。

### Q: 插件可以异步执行吗？

A: 可以，`execute` 方法可以返回 `Promise<void>`。

### Q: 如何调试插件？

A: 使用 `console.log` 或浏览器开发者工具查看日志。

### Q: 插件可以访问 Chrome API 吗？

A: 可以，但需要通过消息传递与 background script 通信。

---

## 下一步

1. 查看现有插件示例：`src/plugins/tools/PrintPlugin.ts`
2. 创建你的第一个插件
3. 在 `src/plugins/index.ts` 中注册
4. 测试插件功能

---

## 贡献

欢迎提交插件！请确保：

- ✅ 遵循代码规范
- ✅ 添加适当的错误处理
- ✅ 提供用户反馈
- ✅ 更新文档

---

**Happy Plugin Development! 🚀**

