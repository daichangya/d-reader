# ✅ D-Reader 最终使用指南

## 🎯 当前状态

你看到的 "Content script not ready yet, but settings are saved." 是**正常的**！

这表示：
- ✅ Background Script 正在运行
- ✅ 设置已保存到 `chrome.storage.sync`
- ⚠️ Content Script 尚未加载（或页面刚加载）

---

## 🚀 使用步骤

### 方法 1: 刷新页面（推荐）

```
1. 看到 "Content script not ready yet" 消息
2. 按 F5 刷新页面
3. 阅读模式会自动开启！
```

### 方法 2: 等待自动加载

```
Content Script 会在页面加载完成后自动执行
如果页面已经加载，稍等片刻即可
```

### 方法 3: 导航到新页面

```
打开新标签页或导航到其他页面
Content Script 会自动加载并应用设置
```

---

## 📋 完整操作流程

### Step 1: 重新加载插件
```
chrome://extensions/
→ 找到 D-Reader
→ 点击"刷新"
```

### Step 2: 打开任意网页
```
例如：https://www.baidu.com
```

### Step 3: 右键点击测试
```
右键点击页面
→ 选择 "D-Reader: 开启阅读模式"
```

### Step 4: 查看日志

#### Background Script 日志
```
chrome://extensions/
→ D-Reader
→ 点击 "Service Worker"

应该看到：
✅ Toggling reading mode for tab: 123
✅ Current settings: {...}
✅ New settings: {...}
✅ Settings saved to storage
✅ Tab URL: https://...
✅ Attempting to send message...
⚠️ Content script not ready yet (这是正常的！)
```

#### Content Script 日志
```
打开网页控制台（F12）
→ 应该看到：
✅ D-Reader content script loaded
✅ Initializing D-Reader...
✅ [Content Script] Initializing ReadingMode...
✅ [Content Script] Message listener added
✅ [Content Script] Loaded settings: {...}
```

### Step 5: 刷新页面
```
按 F5 刷新
→ 阅读模式应该会自动打开！
```

---

## 🔍 为什么会出现 "Content script not ready yet"？

### 原因 1: 页面刚刚加载
```
Content Script 需要时间加载和初始化
如果页面刚打开，Content Script 可能还在加载中
```

### 原因 2: 动态注入延迟
```
Chrome 的 Content Script 是异步加载的
可能在消息到达时还没有准备好
```

### 原因 3: 这**不是错误**！
```
这只是一个信息提示
设置已经保存，刷新页面就会应用
```

---

## 📊 日志对照表

### Background Script（Service Worker）
| 日志 | 含义 | 正常状态 |
|------|------|---------|
| `Toggling reading mode for tab: 123` | 开始切换 | ✅ 必须有 |
| `Settings saved to storage` | 设置已保存 | ✅ 必须有 |
| `Attempting to send message...` | 尝试发送 | ✅ 必须有 |
| `Message sent successfully` | 发送成功 | ⭐ 最好有 |
| `Content script not ready yet` | 未就绪 | ⚠️ 可能看到 |

### Content Script（网页控制台）
| 日志 | 含义 | 正常状态 |
|------|------|---------|
| `D-Reader content script loaded` | 脚本加载 | ✅ 必须有 |
| `[Content Script] Initializing...` | 开始初始化 | ✅ 必须有 |
| `[Content Script] Message listener added` | 监听器已添加 | ✅ 必须有 |
| `[Content Script] Loaded settings` | 已加载设置 | ✅ 必须有 |

---

## 🎯 现在测试

### 1. 重新加载插件
```
chrome://extensions/
→ D-Reader
→ 刷新
```

### 2. 打开任意网页
```
例如：https://www.baidu.com
```

### 3. 打开控制台（F12）
```
查看日志
如果看到 "D-Reader content script loaded" 就 OK
```

### 4. 右键测试
```
右键点击页面
→ 选择 "D-Reader: 开启阅读模式"
```

### 5. 刷新页面（F5）
```
阅读模式应该会自动打开！
```

---

## 💡 提示

1. **看到 "not ready yet" 不要慌**，这是正常的！
2. **刷新页面就会应用设置**
3. **查看 Background 日志**了解完整流程
4. **查看 Content Script 日志**了解初始化过程

---

## ✅ 总结

"Content script not ready yet, but settings are saved." **不是错误**！

它只是告诉你：
- ✅ 设置已保存
- ⏳ Content Script 还在加载
- 🔄 刷新页面就会生效

**现在刷新页面试试吧！** 🚀
