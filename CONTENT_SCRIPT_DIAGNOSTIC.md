# 🔧 Content Script 诊断和解决方案

## 🎯 问题
Content Script 未加载

## ✅ 已完成
- 简化了初始化逻辑
- 添加了详细日志
- 立即执行初始化（不等待事件）

---

## 🚀 测试步骤

### Step 1: 重新加载插件
```
1. 打开 chrome://extensions/
2. 找到 D-Reader
3. 点击"刷新"
```

### Step 2: 打开任意网页
```
例如：https://www.baidu.com
```

### Step 3: 打开控制台（F12）

**应该看到**：
```
D-Reader content script loaded at: 2025-...
Document readyState: loading
Location: https://...
[Content Script] Starting initialization...
[Content Script] Initializing ReadingMode...
[Content Script] Message listener added
[Content Script] Loaded settings: {...}
[Content Script] Initialization complete
[Content Script] ✅ Initialized successfully
[Content Script] Script end
```

### Step 4: 如果没看到任何日志

**可能的原因**:
1. 扩展未正确加载
2. Content Script 被浏览器阻止
3. Manifest 配置错误

**解决方法**:
1. 检查 chrome://extensions/ 中是否有错误
2. 重新加载插件
3. 刷新页面

---

## 📋 如果还是看不到日志

### 在网页控制台运行：

```javascript
// 1. 检查 Content Script 是否加载
console.log('Checking dReader:', typeof dReader !== 'undefined');

// 2. 检查 manifest
console.log('Chrome extension:', chrome.runtime.id);

// 3. 手动尝试加载
if (typeof dReader !== 'undefined') {
  console.log('dReader instance:', dReader.instance());
} else {
  console.log('❌ Content Script not loaded!');
}
```

---

## 🔍 诊断清单

### ✅ Manifest 检查
- [ ] manifest.json 存在
- [ ] content_scripts 配置正确
- [ ] "js": ["content.js"] 正确
- [ ] "matches": ["<all_urls>"] 正确

### ✅ 文件检查
- [ ] dist/content.js 存在
- [ ] dist/manifest.json 存在
- [ ] dist/background.js 存在

### ✅ Chrome 检查
- [ ] chrome://extensions/ 无错误
- [ ] 插件已启用
- [ ] 版本号正确

---

## 🚀 现在测试

**请在 Chrome 中**：
1. 刷新插件
2. 打开任意网页
3. 按 F12
4. **把看到的日志告诉我！**

**特别是这几行**：
- `D-Reader content script loaded at:`
- `[Content Script] Starting initialization...`
- 任何错误信息
