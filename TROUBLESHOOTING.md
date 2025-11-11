# 🔧 D-Reader 故障排除指南

## 阅读模式打不开？

如果阅读模式无法打开，请按照以下步骤排查：

### 1️⃣ 检查插件是否正确加载

1. **打开Chrome扩展管理页面**
   ```
   chrome://extensions/
   ```

2. **检查插件状态**
   - 确认插件已启用
   - 确认没有错误提示
   - 刷新插件（点击重新加载按钮）

### 2️⃣ 查看控制台错误信息

#### 打开内容脚本调试
1. 按 F12 打开开发者工具
2. 选择 "Console" 标签
3. 查看是否有红色错误信息

#### 常见错误

##### 错误1: "Readability not available"
```
原因: Readability.js 模块加载失败
解决: 重新构建项目
```

##### 错误2: "Failed to enable reading mode"
```
原因: 内容提取失败
解决: 检查页面结构是否符合要求
```

##### 错误3: "Cannot find module"
```
原因: 模块导入错误
解决: 重新构建项目
```

### 3️⃣ 重新加载插件

在 `chrome://extensions/` 页面：
1. 找到 D-Reader 插件
2. 点击 "重新加载" 按钮（🔄）
3. 刷新要测试的网页

### 4️⃣ 清除插件缓存

```powershell
# 删除 dist 目录
Remove-Item -Recurse -Force dist

# 重新构建
npm run build

# 复制必要文件
copy src\manifest.json dist\
copy src\icons\*.svg dist\icons\
```

### 5️⃣ 检查 manifest.json

确保 manifest.json 在 dist 目录中：

```powershell
# 检查文件
dir dist\manifest.json

# 如果不存在，复制
copy src\manifest.json dist\
```

### 6️⃣ 完全重新安装

1. **删除旧的插件**
   - 在 `chrome://extensions/` 中移除 D-Reader
   
2. **重新构建**
   ```bash
   npm run clean
   npm run build
   ```

3. **复制必要文件**
   ```powershell
   copy src\manifest.json dist\
   mkdir dist\icons
   copy src\icons\*.svg dist\icons\
   ```

4. **重新加载**
   - 点击 "加载已解压的扩展程序"
   - 选择 dist 目录

### 7️⃣ 检查浏览器控制台

#### 查看 content script 日志
```javascript
// 在控制台中运行
console.log('Content script loaded:', typeof window.dReader);
```

#### 检查存储
```javascript
// 在控制台中运行
chrome.storage.sync.get(['readingModeSettings'], console.log);
```

### 8️⃣ 常见问题解决

#### 问题1: 插件已加载但按钮没反应

**可能原因:**
- 事件监听器没有正确绑定
- 页面还没有完全加载

**解决方法:**
1. 刷新页面
2. 确保在内容页面上（不是扩展管理页面）
3. 检查控制台是否有错误

#### 问题2: 阅读模式打开但内容空白

**可能原因:**
- 内容提取失败
- 页面结构不支持

**解决方法:**
1. 查看控制台错误信息
2. 尝试在其他网站测试
3. 使用降级提取方法

#### 问题3: Readability.js 不可用

**解决方法:**
降级到自定义提取：
```javascript
// 在 content-new.ts 中临时禁用 Readability
const readabilityResult = null; // 跳过 Readability
```

### 9️⃣ 调试技巧

#### 启用详细日志

在 content-new.ts 中添加：

```typescript
console.log('Settings:', this.settings);
console.log('Is active:', this.isActive);
console.log('Reader:', this.reader);
```

#### 检查存储

```javascript
// 在 popup 或背景页运行
chrome.storage.sync.get(null, console.log);
```

#### 测试内容提取

在控制台运行：

```javascript
// 测试提取
import('./content.js').then(module => {
  console.log('Content script loaded');
});
```

### 🔟 完全重置

如果以上都不行，完全重置：

```powershell
# 1. 清理所有文件
npm run clean
rm -rf node_modules
rm package-lock.json

# 2. 重新安装
npm install

# 3. 重新构建
npm run build

# 4. 复制文件
copy src\manifest.json dist\
mkdir dist\icons
copy src\icons\*.svg dist\icons\

# 5. 在Chrome中重新加载插件
```

### 📞 获取帮助

如果仍然无法解决，请提供以下信息：

1. **浏览器控制台错误信息**
   - 打开 F12
   - Console 标签页的红色错误

2. **插件状态**
   - 在 `chrome://extensions/` 中的状态
   - 是否有错误提示

3. **测试页面**
   - 哪个网站的阅读模式无法打开
   - 页面URL

4. **Chrome版本**
   - `chrome://version/` 查看版本信息

### ✅ 快速检查清单

- [ ] Chrome版本 >= 88
- [ ] 插件已启用
- [ ] dist 目录包含所有文件
- [ ] 在内容页面上（不是扩展页面）
- [ ] 页面已完全加载
- [ ] 控制台没有错误
- [ ] 尝试刷新页面
- [ ] 尝试重新加载插件

---

**大多数问题都可以通过重新加载插件解决！** 🔄
