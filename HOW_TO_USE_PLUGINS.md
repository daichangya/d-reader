# 🚀 D-Reader 插件使用指南

## 📖 如何触发已安装的插件

安装插件后，有几种方式可以触发插件功能：

---

## 方法一：通过浏览器控制台执行（推荐用于测试）

### 步骤：

1. **打开浏览器开发者工具**
   - 按 `F12` 或 `Ctrl+Shift+I` (Windows/Linux)
   - 或 `Cmd+Option+I` (Mac)

2. **切换到 Console（控制台）标签**

3. **执行以下代码：**

```javascript
// 获取插件管理器
const { pluginManager } = await import(chrome.runtime.getURL('plugin-manager.js'));

// 或者如果插件已经加载，直接使用：
// 执行你的插件（替换为你的插件名称）
await pluginManager.executePlugin('Notification Plugin', {
  title: document.title,
  content: document.body.innerText,
  url: window.location.href
});
```

### 更简单的方式（在阅读模式下）：

如果当前页面已经进入阅读模式，可以直接在控制台执行：

```javascript
// 在阅读模式下，插件管理器已经可用
// 执行插件（替换为你的插件名称）
await pluginManager.executePlugin('Notification Plugin', window.dReaderContext);
```

---

## 方法二：通过插件管理界面（✅ 已实现）

1. **打开插件管理界面**
   - 在阅读模式下，点击工具栏的 **🔌 插件** 按钮
   - 或按 `Ctrl/Cmd + P`

2. **查看已安装的插件**
   - 切换到 **"已安装"** 标签
   - 找到你的插件（例如：`Notification Plugin`）

3. **点击"▶️ 执行"按钮**
   - 每个插件旁边都有一个 **"▶️ 执行"** 按钮
   - 点击即可执行插件功能
   - 执行成功后会显示通知

---

## 方法三：修改代码添加插件按钮（开发者方式）

如果你想在工具栏中添加插件按钮，可以修改代码：

### 在 `src/content-new.ts` 中添加插件菜单：

```typescript
// 在工具栏创建时，添加插件按钮
private createPluginMenu(): void {
  const plugins = pluginManager.getAllPlugins();
  
  plugins.forEach(plugin => {
    // 创建插件按钮
    const button = document.createElement('button');
    button.textContent = `${plugin.icon || '🔧'} ${plugin.name}`;
    button.addEventListener('click', async () => {
      if (this.extractedContent) {
        await pluginManager.executePlugin(plugin.name, this.extractedContent);
      }
    });
    
    // 添加到工具栏
    // ... 添加到工具栏容器
  });
}
```

---

## 方法四：通过快捷键（需要配置）

可以在代码中为特定插件配置快捷键：

```typescript
// 在 content-new.ts 中添加
document.addEventListener('keydown', async (e) => {
  // Ctrl+Shift+N 触发 Notification Plugin
  if (e.ctrlKey && e.shiftKey && e.key === 'N') {
    if (this.extractedContent) {
      await pluginManager.executePlugin('Notification Plugin', this.extractedContent);
    }
  }
});
```

---

## 🔍 检查插件是否已加载

在浏览器控制台执行：

```javascript
// 检查插件管理器
console.log('Plugins:', pluginManager.getAllPlugins().map(p => p.name));

// 检查特定插件
const plugin = pluginManager.getPlugin('Notification Plugin');
console.log('Plugin found:', plugin);
```

---

## 💡 快速测试插件

### 最简单的方式：

1. **打开任意网页并进入阅读模式**

2. **打开浏览器控制台**（F12）

3. **执行以下代码：**

```javascript
// 方式1：直接执行（如果知道插件名称）
(async () => {
  const { pluginManager } = await import(chrome.runtime.getURL('plugin-manager.js'));
  const context = {
    title: document.title,
    content: document.body.innerText.substring(0, 1000),
    url: window.location.href
  };
  await pluginManager.executePlugin('Notification Plugin', context);
})();

// 方式2：使用阅读模式的内容（如果可用）
if (window.dReaderContext) {
  await pluginManager.executePlugin('Notification Plugin', window.dReaderContext);
}
```

---

## 🎯 插件执行示例

### 示例：执行 Notification Plugin

```javascript
// 在浏览器控制台执行
(async () => {
  try {
    // 获取插件管理器
    const { pluginManager } = await import(chrome.runtime.getURL('plugin-manager.js'));
    
    // 准备上下文数据
    const context = {
      title: document.title || '测试文章',
      content: document.body.innerText || '测试内容',
      url: window.location.href,
      author: '测试作者',
      publishDate: new Date().toLocaleDateString()
    };
    
    // 执行插件
    await pluginManager.executePlugin('Notification Plugin', context);
    
    console.log('✅ 插件执行成功！');
  } catch (error) {
    console.error('❌ 插件执行失败:', error);
  }
})();
```

---

## 📋 插件上下文（Context）说明

插件执行时需要提供上下文数据：

```typescript
interface ExtractedContent {
  title: string;        // 文章标题
  content: string;      // 文章内容
  author?: string;      // 作者（可选）
  publishDate?: string; // 发布日期（可选）
  url: string;         // 原文链接
}
```

---

## ❓ 常见问题

### Q: 插件执行后没有反应？

A: 检查以下几点：
1. 确认插件已正确加载：`pluginManager.getPlugin('插件名称')`
2. 检查浏览器控制台是否有错误信息
3. 确认插件代码中的 `execute` 方法是否正确实现

### Q: 如何查看所有已安装的插件？

A: 在控制台执行：
```javascript
const { pluginManager } = await import(chrome.runtime.getURL('plugin-manager.js'));
console.log(pluginManager.getAllPlugins().map(p => ({
  name: p.name,
  version: p.version,
  description: p.description
})));
```

### Q: 插件执行时报错 "Plugin not found"？

A: 
1. 确认插件名称正确（区分大小写）
2. 确认插件已正确注册：检查 `pluginManager.getAllPlugins()`
3. 如果是从 URL 加载的，确认插件已成功加载

### Q: 如何在阅读模式下自动显示插件按钮？

A: 这需要修改代码，在工具栏创建时动态添加插件按钮。可以参考方法三的代码示例。

---

## 🛠️ 开发者提示

### 调试插件：

```javascript
// 在控制台启用详细日志
localStorage.setItem('d-reader-debug', 'true');

// 查看插件执行日志
// 插件执行时会在控制台输出日志
```

### 测试插件功能：

```javascript
// 创建测试上下文
const testContext = {
  title: '测试标题',
  content: '这是测试内容...',
  url: 'https://example.com',
  author: '测试作者',
  publishDate: '2024-01-01'
};

// 执行插件
await pluginManager.executePlugin('Notification Plugin', testContext);
```

---

## 📚 相关文档

- [插件开发指南](./PLUGIN_DEVELOPMENT_GUIDE.md) - 如何开发插件
- [自定义插件指南](./CUSTOM_PLUGIN_GUIDE.md) - 如何创建自定义插件
- [插件管理器使用](./PLUGIN_MANAGER_USAGE.md) - 插件管理界面使用

---

**Happy Plugin Using! 🎉**

