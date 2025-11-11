# 📦 D-Reader 插件管理页面使用指南

## 🚀 如何打开插件管理页面

### 方法1: 从工具栏打开
1. 进入阅读模式
2. 点击顶部工具栏右侧的 **🔌 插件** 按钮
3. 插件管理页面就会弹出来

### 方法2: 快捷键
- 在阅读模式下按 `Ctrl/Cmd + P` 打开插件管理页面

## 🎨 插件管理界面

### 📑 界面结构

```
┌─────────────────────────────────────────────────────────┐
│  📦 插件管理                           ✕                │
├─────────────────────────────────────────────────────────┤
│  [已安装] [插件市场] [自定义]                             │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  🔌 Plugin Name                                        │
│  v1.0.0                                                 │
│  插件描述...                                            │
│                                          [卸载]          │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 📋 三个Tab页面

#### 1. **已安装** (Installed)
显示所有已安装的插件，包括：
- 内置插件（Markdown Export, TXT Export, Print, Share）
- 用户安装的插件
- 自定义插件

**功能：**
- 查看插件信息
- 卸载插件

#### 2. **插件市场** (Market)
- 浏览可用的插件
- 搜索插件
- 安装插件
- 查看插件评分

> ⚠️ 插件市场功能还在开发中

#### 3. **自定义** (Custom)
自己创建和安装插件：

**表单字段：**
- 插件名称
- 版本号
- 描述
- 插件代码

**功能：**
- 安装自定义插件
- 从URL加载插件

## 🔧 使用示例

### 创建自定义插件

1. **打开插件管理页面**
   - 点击工具栏的 🔌 插件按钮

2. **切换到"自定义"标签**
   - 点击顶部的"自定义"标签

3. **填写插件信息**
   ```javascript
   插件名称: My Export Plugin
   版本: 1.0.0
   描述: 自定义导出功能
   代码:
   async function execute(context) {
     console.log('导出:', context.title);
     // 你的插件逻辑
   }
   ```

4. **安装插件**
   - 点击"安装插件"按钮

5. **使用插件**
   - 插件安装后会自动出现在工具栏中

### 卸载插件

1. **打开插件管理页面**
   - 点击工具栏的 🔌 插件按钮

2. **切换到"已安装"标签**
   - 查看已安装的插件列表

3. **卸载插件**
   - 点击插件右侧的"卸载"按钮
   - 确认卸载

### 从URL加载插件

1. **打开插件管理页面**
   - 点击工具栏的 🔌 插件按钮

2. **切换到"自定义"标签**
   - 点击"从URL加载"按钮

3. **输入插件URL**
   ```javascript
   例如: https://example.com/plugin.js
   ```

4. **加载插件**
   - 插件会自动加载并注册

## 💡 插件示例

### 示例1: 简单通知插件
```javascript
async function execute(context) {
  alert('文章标题: ' + context.title);
}
```

### 示例2: 导出为HTML
```javascript
async function execute(context) {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${context.title}</title>
    </head>
    <body>
      <h1>${context.title}</h1>
      <p>${context.content}</p>
    </body>
    </html>
  `;
  
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = context.title + '.html';
  a.click();
  URL.revokeObjectURL(url);
}
```

### 示例3: 分析文章
```javascript
async function execute(context) {
  const wordCount = context.content.split(/\s+/).length;
  const charCount = context.content.length;
  
  const result = `
    文章统计:
    - 字数: ${wordCount}
    - 字符数: ${charCount}
    - 标题长度: ${context.title.length}
  `;
  
  alert(result);
}
```

## 🎯 插件上下文 (Context)

插件接收的内容上下文对象包含：

```typescript
{
  title: string;        // 文章标题
  content: string;      // 文章内容
  author?: string;      // 作者
  publishDate?: string; // 发布日期
  url: string;         // 原文链接
}
```

## 🔒 安全提示

1. **只安装可信的插件**
   - 从官方商店安装
   - 检查插件来源

2. **自定义插件风险**
   - 自定义插件可以执行任意代码
   - 请确认代码安全性

3. **权限控制**
   - 插件只能访问提取的内容
   - 不能访问其他浏览器数据

## 🐛 故障排除

### 插件无法加载？
- 检查插件代码语法
- 确认代码是有效的JavaScript
- 查看浏览器控制台错误

### 插件不工作？
- 确保插件代码中有 `execute` 函数
- 检查函数是否为异步
- 查看控制台错误信息

### 卸载失败？
- 检查插件是否正在使用
- 刷新页面后重试

## 🌟 未来计划

- ✅ 已实现: 插件管理界面
- ✅ 已实现: 自定义插件安装
- ⏳ 开发中: 插件市场
- ⏳ 计划中: 插件搜索
- ⏳ 计划中: 插件评分
- ⏳ 计划中: 插件自动更新

---

**现在你可以轻松管理D-Reader的插件了！** 🎊
