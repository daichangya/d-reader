# 🎨 D-Reader 自定义插件指南

## 📖 什么是自定义插件？

自定义插件允许你创建自己的插件功能，无需修改源代码。在插件管理界面的 **"自定义"** 标签页中，你可以：

- ✅ 从 URL 加载插件（推荐方式）
- ⚠️ 直接输入代码（受 CSP 限制，无法直接执行）

---

## ⚠️ 重要说明：CSP 安全限制

由于 Chrome 扩展的**内容安全策略（CSP）**限制，**不能直接执行动态代码**（不能使用 `eval()` 或 `new Function()`）。

这意味着：
- ❌ **不能**直接在表单中输入代码并执行
- ✅ **可以**从 URL 加载预编译的插件文件
- ✅ **可以**将插件代码托管在服务器上，然后通过 URL 加载

---

## 🚀 方式一：从 URL 加载插件（推荐）

这是**推荐的方式**，插件代码需要托管在可访问的 URL 上。

### 步骤 1：创建插件文件

创建一个 JavaScript 文件，例如 `my-plugin.js`：

```javascript
// my-plugin.js
export default class MyCustomPlugin {
  constructor() {
    this.name = 'My Custom Plugin';
    this.version = '1.0.0';
    this.description = '我的自定义插件';
    this.icon = '🔧';
  }

  async execute(context) {
    // 插件逻辑
    console.log('执行插件:', context.title);
    
    // 显示通知
    this.showNotification('插件执行成功！', 'success');
  }

  showNotification(message, type = 'success') {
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

### 步骤 2：托管插件文件

将插件文件上传到可访问的服务器，例如：
- GitHub Pages
- 自己的服务器
- CDN 服务

**示例 URL：**
```
https://example.com/plugins/my-plugin.js
https://raw.githubusercontent.com/username/repo/main/plugin.js
```

### 步骤 3：在插件管理界面加载

1. 打开插件管理界面
2. 切换到 **"自定义"** 标签
3. 点击 **"从URL加载"** 按钮
4. 输入插件 URL，例如：`https://example.com/plugins/my-plugin.js`
5. 点击确定

插件会自动加载并注册！

---

## 📝 方式二：直接输入代码（受限）

虽然可以直接在表单中输入代码，但由于 CSP 限制，**代码无法直接执行**。

### 使用场景

这种方式主要用于：
- 📦 保存插件配置和代码（供以后使用）
- 🔗 如果代码中包含 URL，系统会尝试从 URL 加载

### 操作步骤

1. 打开插件管理界面
2. 切换到 **"自定义"** 标签
3. 填写表单：
   - **插件名称**：例如 `My Plugin`
   - **版本**：例如 `1.0.0`
   - **描述**：插件功能描述
   - **插件代码**：输入插件代码（注意：无法直接执行）
4. 点击 **"安装插件"** 按钮

⚠️ **注意**：安装后可能会显示警告，提示由于 CSP 限制无法执行代码。建议使用 URL 方式。

---

## 💡 完整示例

### 示例 1：简单通知插件

**插件文件** (`notification-plugin.js`)：

```javascript
export default class NotificationPlugin {
  constructor() {
    this.name = 'Notification Plugin';
    this.version = '1.0.0';
    this.description = '显示文章信息通知';
    this.icon = '🔔';
  }

  async execute(context) {
    const message = `文章标题: ${context.title}\n作者: ${context.author || '未知'}\n来源: ${context.url}`;
    alert(message);
  }
}
```

**使用方式：**
1. 将文件上传到服务器
2. 在插件管理界面点击"从URL加载"
3. 输入文件 URL

### 示例 2：导出为 HTML 插件

**插件文件** (`html-export-plugin.js`)：

```javascript
export default class HtmlExportPlugin {
  constructor() {
    this.name = 'HTML Export';
    this.version = '1.0.0';
    this.description = '导出内容为HTML文件';
    this.icon = '📄';
  }

  async execute(context) {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${this.escapeHtml(context.title)}</title>
  <style>
    body {
      font-family: Georgia, serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
      line-height: 1.6;
    }
    h1 {
      border-bottom: 2px solid #333;
      padding-bottom: 10px;
    }
    .metadata {
      color: #666;
      font-size: 0.9em;
      margin-bottom: 20px;
    }
  </style>
</head>
<body>
  <h1>${this.escapeHtml(context.title)}</h1>
  <div class="metadata">
    ${context.author ? `<p>作者: ${this.escapeHtml(context.author)}</p>` : ''}
    ${context.publishDate ? `<p>日期: ${this.escapeHtml(context.publishDate)}</p>` : ''}
    <p>来源: <a href="${context.url}">${this.escapeHtml(context.url)}</a></p>
  </div>
  <div class="content">
    ${context.content}
  </div>
</body>
</html>
    `.trim();

    // 创建下载
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.sanitizeFilename(context.title)}.html`;
    a.click();
    URL.revokeObjectURL(url);

    this.showNotification('HTML文件已下载！', 'success');
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  sanitizeFilename(filename) {
    return filename
      .replace(/[<>:"/\\|?*]/g, '_')
      .replace(/\s+/g, '_')
      .substring(0, 100);
  }

  showNotification(message, type = 'success') {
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

### 示例 3：复制到剪贴板插件

**插件文件** (`copy-plugin.js`)：

```javascript
export default class CopyPlugin {
  constructor() {
    this.name = 'Copy to Clipboard';
    this.version = '1.0.0';
    this.description = '复制文章内容到剪贴板';
    this.icon = '📋';
  }

  async execute(context) {
    const text = `${context.title}\n\n${context.content}\n\n来源: ${context.url}`;
    
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        this.showNotification('内容已复制到剪贴板！', 'success');
      } else {
        // 降级方案
        this.fallbackCopy(text);
      }
    } catch (error) {
      this.fallbackCopy(text);
    }
  }

  fallbackCopy(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      document.execCommand('copy');
      this.showNotification('内容已复制到剪贴板！', 'success');
    } catch (error) {
      this.showNotification('复制失败', 'error');
    } finally {
      document.body.removeChild(textArea);
    }
  }

  showNotification(message, type = 'success') {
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

## 📋 插件接口规范

自定义插件必须遵循以下接口：

```javascript
export default class YourPlugin {
  constructor() {
    // 必需属性
    this.name = 'Plugin Name';        // 插件名称
    this.version = '1.0.0';           // 版本号
    this.description = 'Description';  // 描述
    this.icon = '🔧';                 // 图标（可选，支持 emoji）
  }

  // 必需方法：执行插件
  async execute(context) {
    // context 包含：
    // - title: 文章标题
    // - content: 文章内容（HTML 或纯文本）
    // - author: 作者（可选）
    // - publishDate: 发布日期（可选）
    // - url: 原文链接
    
    // 在这里实现插件逻辑
  }
}
```

---

## 🔧 插件上下文（Context）

`execute` 方法接收的 `context` 对象包含：

```javascript
{
  title: string,        // 文章标题
  content: string,      // 文章内容（可能是 HTML 或纯文本）
  author?: string,      // 作者（可选）
  publishDate?: string, // 发布日期（可选）
  url: string          // 原文链接
}
```

---

## 📦 托管插件的方式

### 方式 1：GitHub Pages

1. 创建 GitHub 仓库
2. 上传插件文件
3. 启用 GitHub Pages
4. 使用 URL：`https://username.github.io/repo/plugin.js`

### 方式 2：GitHub Raw

直接使用 GitHub Raw URL：
```
https://raw.githubusercontent.com/username/repo/branch/plugin.js
```

### 方式 3：自己的服务器

上传到自己的服务器，使用完整 URL。

### 方式 4：CDN 服务

使用 CDN 服务（如 jsDelivr、unpkg）托管插件。

---

## ❓ 常见问题

### Q: 为什么直接输入代码无法执行？

A: 由于 Chrome 扩展的 CSP（内容安全策略）限制，不能使用 `eval()` 或 `new Function()` 执行动态代码。这是为了安全考虑。

### Q: 如何测试插件？

A: 
1. 将插件文件上传到服务器
2. 在插件管理界面从 URL 加载
3. 在阅读模式下使用插件测试

### Q: 插件可以访问 Chrome API 吗？

A: 插件在 content script 环境中运行，可以通过消息传递与 background script 通信来访问 Chrome API。

### Q: 如何卸载插件？

A: 
1. 打开插件管理界面
2. 切换到"已安装"标签
3. 找到要卸载的插件
4. 点击"卸载"按钮

### Q: 插件可以更新吗？

A: 如果插件是从 URL 加载的，可以重新加载 URL 来更新插件。

### Q: 可以从 localhost 加载插件吗？

A: ✅ **可以！** 现在支持从 `http://localhost` 加载插件。

**使用方法：**
1. 确保你的本地服务器正在运行（例如 `http://localhost:8000`）
2. 在插件管理界面点击"从URL加载"
3. 输入 localhost URL，例如：`http://localhost:8000/notification-plugin.js`

**注意事项：**
- 确保本地服务器设置了正确的 CORS 头（如果需要）
- 确保插件文件使用 ES6 模块格式（`export default class`）
- 如果遇到加载错误，检查浏览器控制台的详细错误信息

---

## 🎯 最佳实践

1. ✅ **使用 URL 方式**：推荐从 URL 加载插件
2. ✅ **代码托管**：将插件代码托管在可靠的服务器上
3. ✅ **错误处理**：在插件中添加适当的错误处理
4. ✅ **用户反馈**：使用通知系统向用户提供反馈
5. ✅ **版本管理**：在插件中正确设置版本号

---

## 📚 相关文档

- [插件开发指南](./PLUGIN_DEVELOPMENT_GUIDE.md) - 如何开发内置插件
- [插件架构说明](./PLUGIN_ARCHITECTURE.md) - 插件系统架构
- [插件管理器使用](./PLUGIN_MANAGER_USAGE.md) - 插件管理器使用说明

---

**Happy Plugin Creating! 🚀**

