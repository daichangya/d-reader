# 🐛 Content Script 日志排查指南

## 📋 问题描述
"[Content Script] Received message:" 日志没有打印

## 🔍 可能的原因

### 1️⃣ Content Script 未加载
**症状**: 控制台完全没有 D-Reader 的日志

**检查**:
```
1. 打开 chrome://extensions/
2. 找到 D-Reader
3. 检查是否有错误（红色图标）
4. 点击"刷新"按钮
```

### 2️⃣ Content Script 加载但监听器未添加
**症状**: 看到 "Initializing ReadingMode..." 但没有 "Message listener added"

**解决**: 已添加更多日志，请查看：

预期日志顺序：
```
✅ D-Reader content script loaded
✅ Initializing D-Reader...
✅ [Content Script] Initializing ReadingMode...
✅ [Content Script] Message listener added
✅ [Content Script] Initialization complete
```

### 3️⃣ 消息未发送
**症状**: Content Script 加载正常，但点击右键没有反应

**检查**: Background Script 日志
```
chrome://extensions/
→ 找到 D-Reader
→ 点击 "Service Worker"
→ 查看日志
```

---

## 🎯 完整调试步骤

### Step 1: 检查 Content Script 是否加载

**打开网页控制台（F12）**，应该看到：
```
D-Reader content script loaded
Initializing D-Reader...
[Content Script] Initializing ReadingMode...
[Content Script] Message listener added
[Content Script] Loaded settings: {...}
[Content Script] Initialization complete
```

**如果没看到**:
1. 重新加载插件 (`chrome://extensions/` → 刷新)
2. 刷新网页 (F5)

### Step 2: 测试右键菜单

**1. 右键点击页面**
**2. 选择 "D-Reader: 开启阅读模式"**
**3. 查看控制台日志**

**应该看到**:
```
[Content Script] onMessage triggered
[Content Script] Received message: {...}
[Content Script] Current state - isActive: false
[Content Script] Toggling reading mode...
[Content Script] Enabling reading mode
Enabling reading mode...
```

### Step 3: 如果没有日志

**检查 Background Script**:
```
chrome://extensions/
→ D-Reader
→ "Service Worker"
```

**应该看到**:
```
Context menu clicked: d-reader-toggle
Toggling reading mode for tab: 123
```

---

## 🔧 快速诊断命令

### 在网页控制台运行：

```javascript
// 1. 检查 Content Script 是否加载
dReader.instance()

// 2. 检查消息监听器
chrome.runtime.onMessage.hasListeners()

// 3. 手动测试消息
chrome.runtime.sendMessage({
  action: 'test'
}).then(response => console.log('Response:', response))
```

---

## 📊 日志对照表

| 日志 | 含义 | 正常状态 |
|------|------|---------|
| `D-Reader content script loaded` | Content Script 加载 | ✅ 必须有 |
| `[Content Script] Initializing...` | 开始初始化 | ✅ 必须有 |
| `[Content Script] Message listener added` | 监听器已添加 | ✅ 必须有 |
| `[Content Script] onMessage triggered` | 收到消息 | ⚠️ 点击时才有 |
| `[Content Script] Received message` | 处理消息 | ⚠️ 点击时才有 |

---

## ⚡ 常见问题解决

### 问题 1: "D-Reader content script loaded" 都没有
**原因**: Content Script 完全未加载
**解决**: 
1. 重新加载插件
2. 刷新网页
3. 检查 manifest.json 配置

### 问题 2: 有初始日志但点击没反应
**原因**: Background 和 Content 通信失败
**解决**:
1. 检查 Background 日志
2. 确保发送了消息
3. 检查标签页 ID

### 问题 3: "onMessage triggered" 有但 "Received message" 没有
**原因**: handleMessage 方法未执行
**解决**: 已在代码中添加更多日志

---

## 🚀 现在请测试

### 1. 重新加载插件
```
chrome://extensions/
→ D-Reader
→ 点击"刷新"
```

### 2. 打开任意网页
```
例如：https://www.baidu.com
```

### 3. 打开控制台（F12）
**查看日志**，告诉我看到了什么！

### 4. 右键点击页面
**选择 "D-Reader: 开启阅读模式"**

### 5. 再看控制台
**告诉我日志内容！**

---

**最新的代码已经添加了更详细的日志，现在应该能看到完整的执行流程了！**
