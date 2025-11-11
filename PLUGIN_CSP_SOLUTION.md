# 🔒 插件加载 CSP 限制解决方案

## ❌ 问题根源

Chrome 扩展的 CSP（内容安全策略）配置 `"script-src 'self'"` 只允许从扩展内部加载脚本，**不允许从任何外部 URL（包括 HTTPS）动态导入模块**。

这意味着：
- ❌ 不能从 `http://localhost` 加载
- ❌ 不能从 `https://raw.githubusercontent.com` 加载
- ❌ 不能从任何外部 URL 加载
- ✅ 只能从扩展内部资源加载

---

## ✅ 解决方案

### 方案 1：将插件添加到扩展内部（推荐）

这是**最可靠的方法**，适合开发和测试。

#### 步骤：

1. **创建插件目录**
   ```
   src/plugins/custom/
   ```

2. **复制插件文件**
   将 `notification-plugin.js` 复制到 `src/plugins/custom/notification-plugin.ts`

3. **转换为 TypeScript 格式**（如果需要）

   ```typescript
   // src/plugins/custom/NotificationPlugin.ts
   import { IPlugin, PluginMetadata } from '../IPlugin';
   import { ExtractedContent } from '../../types';

   export class NotificationPlugin implements IPlugin {
     public readonly metadata: PluginMetadata = {
       name: 'Notification Plugin',
       version: '1.0.0',
       description: '显示文章信息通知',
       icon: '🔔',
       category: 'tool',
       author: 'Your Name'
     };

     get name(): string { return this.metadata.name; }
     get version(): string { return this.metadata.version; }
     get description(): string { return this.metadata.description; }
     get icon(): string | undefined { return this.metadata.icon; }

     async execute(context: ExtractedContent): Promise<void> {
       const message = `文章标题: ${context.title}\n作者: ${context.author || '未知'}\n来源: ${context.url}`;
       alert(message);
     }
   }
   ```

4. **在 `src/plugins/index.ts` 中注册**

   ```typescript
   import { NotificationPlugin } from './custom/NotificationPlugin';

   export async function registerPlugins(): Promise<void> {
     // ... 其他插件
     pluginManager.register(new NotificationPlugin());
   }
   ```

5. **重新编译项目**

---

### 方案 2：修改 CSP 配置（不推荐，但可行）

⚠️ **警告**：修改 CSP 可能降低扩展的安全性，需要谨慎使用。

#### 步骤：

1. **修改 `src/manifest.json`**

   将：
   ```json
   "content_security_policy": {
     "extension_pages": "script-src 'self'; object-src 'self'"
   }
   ```

   改为：
   ```json
   "content_security_policy": {
     "extension_pages": "script-src 'self' 'unsafe-inline' https://raw.githubusercontent.com https://*.githubusercontent.com; object-src 'self'"
   }
   ```

   ⚠️ **注意**：
   - `'unsafe-inline'` 允许内联脚本（可能不安全）
   - 只添加你信任的域名
   - 不要使用 `*` 通配符

2. **重新编译并重新加载扩展**

3. **测试加载插件**

---

### 方案 3：使用 web_accessible_resources（需要插件在扩展包中）

如果插件文件在扩展包内，可以将其添加到 `web_accessible_resources`：

1. **将插件文件复制到扩展目录**
   ```
   src/plugins/external/notification-plugin.js
   ```

2. **修改 `src/manifest.json`**

   ```json
   "web_accessible_resources": [
     {
       "resources": [
         "themes/*.css",
         "styles/content.css",
         "plugins/external/*.js"
       ],
       "matches": ["<all_urls>"]
     }
   ]
   ```

3. **使用扩展内部 URL 加载**
   ```
   chrome.runtime.getURL('plugins/external/notification-plugin.js')
   ```

---

## 🎯 推荐工作流程

### 开发阶段：

**使用方案 1（添加到扩展内部）**
- ✅ 最可靠
- ✅ 支持 TypeScript
- ✅ 可以调试
- ✅ 不受 CSP 限制

### 生产阶段：

**选项 A：内置插件**
- 将常用插件打包到扩展中

**选项 B：动态加载（如果修改了 CSP）**
- 从 HTTPS URL 加载
- 需要用户信任的源

---

## 📝 快速操作指南

### 将 notification-plugin.js 添加到扩展内部：

1. **创建文件** `src/plugins/custom/NotificationPlugin.ts`

2. **复制并转换代码**（参考上面的 TypeScript 格式）

3. **注册插件**（在 `src/plugins/index.ts` 中）：
   ```typescript
   import { NotificationPlugin } from './custom/NotificationPlugin';
   pluginManager.register(new NotificationPlugin());
   ```

4. **重新编译**：运行 `npm run build` 或 webpack

5. **重新加载扩展**

6. **测试**：在插件管理界面应该能看到插件

---

## 🔍 验证插件是否加载

在浏览器控制台执行：

```javascript
// 检查插件是否已注册
const { pluginManager } = await import(chrome.runtime.getURL('plugin-manager.js'));
const plugins = pluginManager.getAllPlugins();
console.log('已注册的插件:', plugins.map(p => p.name));
```

---

## ⚠️ 重要提示

1. **CSP 限制是安全特性**：不要轻易放宽 CSP 配置
2. **推荐使用方案 1**：将插件添加到扩展内部是最安全可靠的方法
3. **开发时使用方案 1**：可以快速迭代和调试
4. **生产时考虑内置**：常用插件应该打包到扩展中

---

**记住：Chrome 扩展的 CSP 限制是为了安全，推荐将插件添加到扩展内部！** 🔒

