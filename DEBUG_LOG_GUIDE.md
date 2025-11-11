# 📋 如何查看 D-Reader 日志信息

## 🎯 日志位置

### 1️⃣ Content Script 日志
**位置**：网页的控制台

**如何打开**：
1. 打开任意网页
2. 按 `F12` 打开开发者工具
3. 点击 "Console" 标签

**日志内容**：
```
D-Reader content script loaded
Initializing D-Reader...
D-Reader initialized successfully
```

**点击右键菜单时的日志**：
```
[Content Script] Received message: {action: "toggleReadingMode", ...}
[Content Script] Current state - isActive: false
[Content Script] Toggling reading mode...
[Content Script] New settings: {enabled: true, ...}
[Content Script] Enabling reading mode
Enabling reading mode...
Creating Firefox reader...
Reading mode enabled successfully
```

---

### 2️⃣ Background Script 日志
**位置**：扩展程序的后台页面

**如何查看**：
```
chrome://extensions/
→ 找到 D-Reader
→ 点击 "Service Worker" 或 "background page"
```

**日志内容**：
```
Setting up context menu...
Context menu created immediately
Context menu clicked: d-reader-toggle
Toggling reading mode for tab: 123
Reading mode toggled
```

---

### 3️⃣ 调试接口

在**网页控制台**（F12）运行：

```javascript
// 检查 D-Reader 实例
dReader.instance()

// 手动初始化
dReader.init()

// 查看完整的 window.dReader 对象
console.log(dReader)
```

---

## 📊 详细查看步骤

### Step 1: 打开网页
```
打开任意网页，例如：https://www.example.com
```

### Step 2: 打开控制台
```
按 F12 → 点击 "Console" 标签
```

### Step 3: 查看初始日志
你应该看到：
```
D-Reader content script loaded
Initializing D-Reader...
D-Reader initialized successfully
```

### Step 4: 测试右键菜单
```
1. 右键点击页面
2. 选择 "D-Reader: 开启阅读模式"
3. 回到控制台查看日志
```

### Step 5: 如果没反应
检查控制台是否有错误信息，例如：
```
❌ Content script not loaded
❌ Error: ...
❌ Failed to ...
```

---

## 🔍 常见日志模式

### ✅ 正常加载
```
D-Reader content script loaded
Initializing D-Reader...
D-Reader initialized successfully
```

### ❌ Content Script 未加载
```
（没有任何日志）
或
Failed to load content script
```

**解决方法**：
1. 重新加载插件
2. 刷新网页

### ⚠️ 右键菜单点击但无反应
```
[Background] Context menu clicked: d-reader-toggle
Failed to establish connection
```

**解决方法**：
1. 刷新网页
2. 检查 Content Script 是否加载

---

## 🎯 快速调试指南

### 场景 1: 点击右键菜单没反应

**步骤 1**: 打开网页控制台（F12）

**步骤 2**: 检查是否看到初始日志
```javascript
// 应该看到
D-Reader content script loaded
```

**步骤 3**: 如果没看到 → Content Script 未加载
```bash
解决：
1. chrome://extensions/ → 重新加载插件
2. 刷新网页
```

**步骤 4**: 如果看到了 → 点击右键菜单，再看日志
```javascript
// 应该看到
[Content Script] Received message
[Content Script] Toggling reading mode...
```

**步骤 5**: 如果点击后没日志 → Background Script 未发送消息
```bash
解决：
chrome://extensions/ → 查看 Service Worker
应该看到：
Context menu clicked: d-reader-toggle
```

### 场景 2: 阅读模式打开失败

**日志**:
```
Enabling reading mode...
Creating Firefox reader...
Failed to enable reading mode: ...
```

**排查**:
```javascript
// 在控制台检查
dReader.instance()  // 查看实例状态

// 检查是否有错误
console.error // 查看错误详情
```

---

## 📝 日志标记说明

| 标记 | 含义 |
|------|------|
| `[Content Script]` | Content Script 的日志 |
| `[Background]` | Background Script 的日志 |
| ✅ | 成功操作 |
| ❌ | 失败操作 |
| ⚠️ | 警告信息 |

---

## 🚀 现在开始测试

1. **打开任意网页**
2. **按 F12 打开控制台**
3. **查看初始日志**
4. **右键点击页面 → "D-Reader: 开启阅读模式"**
5. **查看新的日志**

**如果日志正常，阅读模式应该会自动打开！** 🎊
