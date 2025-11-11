# ✅ 右键菜单功能已添加

## 🎉 新功能

D-Reader 现在支持通过**右键菜单**快速开启阅读模式！

### 📋 使用方法

#### 方法1: 右键菜单
1. 在任何网页上**右键点击**
2. 在右键菜单中找到 **"D-Reader: 开启阅读模式"**
3. 点击即可开启阅读模式
4. 再次右键，菜单会变为 **"D-Reader: 关闭阅读模式"**

#### 方法2: 插件图标
- 点击工具栏中的 D-Reader 图标
- 或点击弹出窗口中的开关

#### 方法3: 键盘快捷键（如果支持）
- 可以自定义快捷键（在 `chrome://extensions/shortcuts` 中设置）

### 🎯 实现细节

#### 1. Manifest 权限
```json
"permissions": [
  "activeTab",
  "scripting",
  "storage",
  "contextMenus"  // ← 新增权限
]
```

#### 2. 背景脚本
```typescript
// 创建右键菜单
chrome.contextMenus.create({
  id: 'd-reader-toggle',
  title: 'D-Reader: 开启阅读模式',
  contexts: ['page', 'selection'],
  documentUrlPatterns: ['<all_urls>']
});

// 监听点击
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'd-reader-toggle' && tab && tab.id) {
    await this.toggleReadingMode(tab.id);
  }
});
```

#### 3. 动态更新菜单文本
- 开启阅读模式后，菜单显示 "关闭阅读模式"
- 关闭后，显示 "开启阅读模式"

### 🔧 启用右键菜单

**重新加载插件后，右键菜单会自动生效！**

1. 打开 `chrome://extensions/`
2. 找到 D-Reader
3. 点击"重新加载"按钮
4. 刷新任意网页
5. 右键点击页面
6. 看到 "D-Reader: 开启阅读模式"

### 💡 使用场景

#### 场景1: 正在阅读文章
```
浏览网页 → 右键 → 点击"D-Reader: 开启阅读模式"
→ 立即进入干净的阅读模式
```

#### 场景2: 想退出阅读模式
```
右键 → 点击"D-Reader: 关闭阅读模式"
→ 返回原始网页
```

#### 场景3: 选中文本阅读
```
选中文本 → 右键 → 阅读模式
→ 提取选中文本区域的内容
```

### ✨ 优势

1. **便捷访问**: 不需要点击插件图标
2. **快捷操作**: 右键即可快速切换
3. **智能提示**: 菜单文本会根据状态自动更新
4. **多上下文**: 支持在页面和选中文本上使用

### 📝 注意事项

- 右键菜单在插件安装后自动创建
- 某些特殊页面可能不显示右键菜单（如 chrome:// 页面）
- 菜单会自动根据阅读模式状态更新文本

---

**现在你有了三种方式开启阅读模式：**
1. ✅ 右键菜单（新增）
2. ✅ 插件图标
3. ✅ 设置面板

**更方便、更快捷！** 🎊
