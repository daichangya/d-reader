# 🔍 Content Script 诊断

## 当前状态

### ✅ Background Script 正常
从日志可以看到：
- ✅ 右键菜单点击成功
- ✅ 设置已保存
- ✅ Tab URL 有效
- ⚠️ Content Script 未响应

### ❌ Content Script 未加载
所有重试都失败，说明 Content Script 根本没有运行！

---

## 🎯 诊断步骤

### Step 1: 检查 Content Script 是否加载

**打开网页控制台（F12），查看是否有这些日志**：

应该看到：
```
✅ D-Reader content script loaded
✅ Initializing D-Reader...
✅ [Content Script] Initializing ReadingMode...
✅ [Content Script] Message listener added
✅ [Content Script] Loaded settings: {...}
✅ [Content Script] Initialization complete
```

**如果什么都没看到** → Content Script 完全未加载！

---

## 🔧 可能的原因

### 原因 1: Content Script 未注入

检查方法：
1. 打开 `chrome://extensions/`
2. 找到 D-Reader
3. 检查是否有错误（红色图标）
4. 点击 "Service Worker" 查看日志

### 原因 2: manifest.json 配置问题

检查 `src/manifest.json` 中的 content_scripts 配置：
```json
"content_scripts": [
  {
    "matches": ["<all_urls>"],
    "js": ["content.js"],
    "run_at": "document_end"
  }
]
```

### 原因 3: 文件未正确复制

检查 `dist` 目录：
```
dist/
  ├── content.js      ← 必须存在
  ├── manifest.json   ← 必须存在
  └── icons/
```

---

## 🚀 解决方案

### 方案 1: 重新构建并复制
```bash
npm run build
copy src\manifest.json dist\
```

### 方案 2: 检查 manifest.json
确保 content script 配置正确

### 方案 3: 手动检查文件
```
dist/content.js 是否存在？
dist/manifest.json 是否正确？
```

---

## 📊 请在控制台告诉我

### 在网页控制台（F12）运行：

```javascript
// 检查 Content Script 是否加载
console.log('dReader:', typeof dReader !== 'undefined' ? dReader : 'not loaded');

// 检查 manifest
console.log('Chrome extension loaded:', chrome.runtime.id);
```

---

**请在网页控制台（F12）告诉我你看到了什么！**
