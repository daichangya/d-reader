# 🔧 插件加载问题排查指南

## ❌ 问题：无法从 localhost 加载插件

### 错误信息
```
Failed to load plugin from http://localhost:8000/notification-plugin.js: 
Error: Cannot find module 'http://localhost:8000/notification-plugin.js'
```

### 🔍 原因分析

Chrome 扩展的**内容安全策略（CSP）**非常严格，限制了动态模块导入：

1. ❌ **不能**从 `http://localhost` 直接使用 `import()`
2. ❌ **不能**从 `http://` URL 直接使用 `import()`
3. ⚠️ **可能不能**从 `blob:` URL 使用 `import()`（取决于 CSP 配置）
4. ⚠️ **可能不能**从 `data:` URL 使用 `import()`（取决于 CSP 配置）
5. ✅ **可以**从 `https://` URL 使用 `import()`（推荐）
6. ✅ **可以**从扩展内部资源使用 `import()`

---

## ✅ 解决方案

### 方案 1：使用 HTTPS URL（推荐）

将插件文件托管到支持 HTTPS 的服务：

#### 选项 A：GitHub Pages

1. **创建 GitHub 仓库**
2. **上传插件文件**（例如 `notification-plugin.js`）
3. **启用 GitHub Pages**
4. **使用 HTTPS URL**：
   ```
   https://yourusername.github.io/repo/notification-plugin.js
   ```

#### 选项 B：GitHub Raw（最简单）

直接使用 GitHub Raw URL：
```
https://raw.githubusercontent.com/yourusername/repo/main/notification-plugin.js
```

#### 选项 C：其他 HTTPS 服务

- Netlify
- Vercel
- 自己的 HTTPS 服务器

---

### 方案 2：将插件添加到扩展内部（开发时使用）

#### 步骤：

1. **将插件文件复制到扩展目录**
   ```
   src/plugins/custom/notification-plugin.js
   ```

2. **在 `src/plugins/index.ts` 中注册**：
   ```typescript
   import { NotificationPlugin } from './custom/notification-plugin';
   
   export async function registerPlugins(): Promise<void> {
     // ... 其他插件
     pluginManager.register(new NotificationPlugin());
   }
   ```

3. **重新编译项目**

---

### 方案 3：使用本地 HTTPS 服务器

#### 使用 mkcert 创建本地 HTTPS：

1. **安装 mkcert**：
   ```bash
   # Windows (使用 Chocolatey)
   choco install mkcert
   
   # macOS
   brew install mkcert
   
   # Linux
   # 参考 mkcert 官方文档
   ```

2. **创建本地证书**：
   ```bash
   mkcert -install
   mkcert localhost 127.0.0.1
   ```

3. **启动 HTTPS 服务器**（使用 Node.js）：
   ```javascript
   // server.js
   const https = require('https');
   const fs = require('fs');
   const path = require('path');
   
   const options = {
     key: fs.readFileSync('./localhost+2-key.pem'),
     cert: fs.readFileSync('./localhost+2.pem')
   };
   
   https.createServer(options, (req, res) => {
     const filePath = path.join(__dirname, req.url);
     const content = fs.readFileSync(filePath);
     res.writeHead(200, {
       'Content-Type': 'application/javascript',
       'Access-Control-Allow-Origin': '*'
     });
     res.end(content);
   }).listen(8000);
   ```

4. **使用 HTTPS URL**：
   ```
   https://localhost:8000/notification-plugin.js
   ```

---

## 🧪 测试插件文件格式

确保你的插件文件格式正确：

### ✅ 正确的格式：

```javascript
// notification-plugin.js
export default class NotificationPlugin {
  constructor() {
    this.name = 'Notification Plugin';
    this.version = '1.0.0';
    this.description = '显示文章信息通知';
    this.icon = '🔔';
  }

  async execute(context) {
    const message = `文章标题: ${context.title}\n作者: ${context.author || '未知'}\n来源: ${context.url}`;
    alert(message);
  }
}
```

### ❌ 错误的格式：

```javascript
// ❌ 缺少 export default
class NotificationPlugin {
  // ...
}

// ❌ 使用 CommonJS
module.exports = class NotificationPlugin {
  // ...
};

// ❌ 使用函数而不是类
export default function NotificationPlugin() {
  // ...
}
```

---

## 🔍 调试步骤

### 1. 检查插件文件是否可访问

在浏览器中直接访问 URL：
```
http://localhost:8000/notification-plugin.js
```

应该能看到插件代码。

### 2. 检查 CORS 设置

确保服务器设置了正确的 CORS 头：

```python
# Python http.server 示例
import http.server
import socketserver

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

PORT = 8000
with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
    print(f"Server running at http://localhost:{PORT}/")
    httpd.serve_forever()
```

### 3. 检查浏览器控制台

查看详细的错误信息：
- 打开开发者工具（F12）
- 切换到 Console 标签
- 查看 `[PluginLoader]` 开头的日志

### 4. 验证插件格式

在浏览器控制台测试：

```javascript
// 测试 fetch
fetch('http://localhost:8000/notification-plugin.js')
  .then(r => r.text())
  .then(code => {
    console.log('Code length:', code.length);
    console.log('Has export default:', code.includes('export default'));
  });

// 测试 data URL
fetch('http://localhost:8000/notification-plugin.js')
  .then(r => r.text())
  .then(code => {
    const base64 = btoa(unescape(encodeURIComponent(code)));
    const dataUrl = `data:application/javascript;base64,${base64}`;
    console.log('Data URL created:', dataUrl.substring(0, 100));
    
    // 尝试导入（可能会失败）
    import(dataUrl).then(m => {
      console.log('✅ Import successful!', m);
    }).catch(e => {
      console.error('❌ Import failed:', e);
    });
  });
```

---

## 📋 快速解决方案清单

- [ ] **使用 HTTPS URL**（最简单）
  - [ ] 上传到 GitHub
  - [ ] 使用 GitHub Raw URL
  - [ ] 或使用其他 HTTPS 服务

- [ ] **检查插件文件格式**
  - [ ] 使用 `export default class`
  - [ ] 确保有 `execute` 方法
  - [ ] 确保有 `name`, `version`, `description` 属性

- [ ] **检查服务器设置**
  - [ ] CORS 头设置正确
  - [ ] 文件可访问
  - [ ] Content-Type 正确（`application/javascript`）

- [ ] **检查扩展配置**
  - [ ] 重新编译项目
  - [ ] 重新加载扩展
  - [ ] 清除浏览器缓存

---

## 💡 推荐工作流程

### 开发阶段：

1. **使用 GitHub Raw URL**（最简单）
   ```
   https://raw.githubusercontent.com/daichangya/RSSHub/blob/master/babel.config.js
   ```

2. **或添加到扩展内部**（适合频繁修改）
   - 复制到 `src/plugins/custom/`
   - 在 `index.ts` 中注册
   - 重新编译

### 生产阶段：

1. **使用 HTTPS 托管服务**
2. **或打包到扩展中**（内置插件）

---

## 🆘 如果仍然无法解决

1. **检查 manifest.json 的 CSP 配置**
2. **查看完整的错误堆栈**
3. **尝试使用 HTTPS URL 测试**
4. **检查插件文件编码（确保是 UTF-8）**

---

**记住：Chrome 扩展的 CSP 非常严格，推荐始终使用 HTTPS URL！** 🔒

