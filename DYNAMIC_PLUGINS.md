# 🔌 D-Reader 动态插件加载系统

## ✨ 动态插件加载特点

现在D-Reader支持动态加载外部插件，无需修改源代码即可添加新功能！

### 🚀 支持的加载方式

#### 1. **从URL加载插件**
```typescript
import { pluginManager } from './plugins';

// 从远程URL加载插件
await pluginManager.loadAndRegisterPlugin('https://example.com/my-plugin.js');
```

#### 2. **从本地存储加载插件**
```typescript
import { pluginLoader } from './plugins/PluginLoader';

// 安装插件到本地存储
await pluginLoader.installPlugin({
  key: 'my-custom-plugin',
  name: 'My Custom Plugin',
  version: '1.0.0',
  description: '自定义插件描述',
  icon: '🔧',
  code: `
    async function execute(context) {
      console.log('Plugin executed:', context);
      // 插件逻辑
    }
  `
});

// 加载插件
await pluginLoader.loadPluginFromStorage('my-custom-plugin');
```

#### 3. **从Manifest文件加载多个插件**
```typescript
import { pluginLoader } from './plugins/PluginLoader';

// 加载插件列表
const plugins = await pluginLoader.loadPluginsFromManifest(
  'https://example.com/plugins-manifest.json'
);
```

### 📦 插件Manifest格式

```json
{
  "plugins": [
    {
      "name": "Custom Plugin",
      "url": "https://example.com/plugin.js",
      "config": {
        "enabled": true,
        "settings": {
          "theme": "dark"
        }
      }
    }
  ]
}
```

### 🔧 PluginLoader API

#### 动态加载插件
```typescript
// 从URL加载
const plugin = await pluginLoader.loadPluginFromURL('https://...');

// 从存储加载
const plugin = await pluginLoader.loadPluginFromStorage('plugin-key');

// 从Manifest加载
const plugins = await pluginLoader.loadPluginsFromManifest('https://...');
```

#### 管理插件
```typescript
// 安装插件
await pluginLoader.installPlugin({
  key: 'my-plugin',
  name: 'My Plugin',
  // ...
});

// 卸载插件
await pluginLoader.uninstallPlugin('my-plugin');

// 获取已安装的插件
const plugins = await pluginLoader.getInstalledPlugins();

// 检查更新
const updates = await pluginLoader.checkPluginUpdates();

// 更新插件
await pluginLoader.updatePlugin('my-plugin', 'https://...');
```

### 📝 创建动态插件示例

#### 1. 创建插件文件 (plugin.js)
```javascript
export default class CustomPlugin {
  constructor() {
    this.name = 'Custom Plugin';
    this.version = '1.0.0';
    this.description = '自定义插件';
    this.icon = '🔧';
  }

  async execute(context) {
    console.log('Plugin executed:', context);
    // 实现插件逻辑
    alert('Custom plugin executed!');
  }
}
```

#### 2. 安装插件
```javascript
// 从URL安装
const plugin = await pluginLoader.loadPluginFromURL(
  'https://example.com/plugin.js'
);

// 注册到管理器
pluginManager.register(plugin);
```

#### 3. 使用插件
```javascript
// 执行插件
await pluginManager.executePlugin('Custom Plugin', context);
```

### 🎯 动态加载的优势

1. **无需重新编译**: 添加新功能无需重新构建
2. **热更新支持**: 可以动态更新插件
3. **按需加载**: 只加载需要的插件
4. **灵活扩展**: 用户可以自行安装插件
5. **版本管理**: 支持插件版本控制

### 📋 使用场景

#### 场景1: 用户自定义插件
```typescript
// 用户在浏览器中安装自定义插件
await pluginLoader.installPlugin({
  key: 'user-custom-export',
  name: 'User Custom Export',
  version: '1.0.0',
  code: `
    async function execute(context) {
      // 用户自定义的导出逻辑
      console.log('Custom export:', context.title);
    }
  `
});
```

#### 场景2: 第三方插件市场
```typescript
// 从插件市场安装插件
const pluginUrl = 'https://plugin-market.com/plugins/advanced-export.js';
const plugin = await pluginManager.loadAndRegisterPlugin(pluginUrl);
```

#### 场景3: 企业定制插件
```typescript
// 加载企业内部的定制插件
const plugins = await pluginLoader.loadPluginsFromManifest(
  'https://company.com/plugins/custom.json'
);
```

### 🔒 安全和权限

#### 插件验证
```typescript
// 验证插件结构
if (!plugin || typeof plugin.execute !== 'function') {
  throw new Error('Invalid plugin structure');
}

// 检查插件权限
if (!hasRequiredPermissions(plugin)) {
  throw new Error('Plugin missing required permissions');
}
```

#### 插件沙箱
```typescript
// 在受限环境中执行插件
const result = await executeInSandbox(plugin, context);
```

### 📊 插件生命周期

```typescript
// 1. 安装
await pluginLoader.installPlugin(pluginData);

// 2. 加载
const plugin = await pluginManager.loadAndRegisterPluginFromStorage(key);

// 3. 注册
pluginManager.register(plugin);

// 4. 执行
await pluginManager.executePlugin('Plugin Name', context);

// 5. 更新
await pluginLoader.updatePlugin(key, updateUrl);

// 6. 卸载
await pluginLoader.uninstallPlugin(key);
```

### 🎨 插件界面集成

动态加载的插件会自动集成到工具栏：

```html
<!-- 自动添加到工具栏 -->
<div class="d-reader-toolbar-dropdown">
  <button class="d-reader-toolbar-button">
    🔧 Custom Plugin
  </button>
</div>
```

### 🔄 自动加载已安装的插件

每次启动阅读模式时，会自动加载已安装的插件：

```typescript
// 在Reader.create()中
await registerPlugins(); // 自动加载已安装的动态插件
```

### 🌟 未来扩展

#### 插件市场
- 📦 插件商店
- ⭐ 插件评分
- 💰 付费插件支持
- 🔄 自动更新机制

#### 开发者工具
- 🛠️ 插件开发SDK
- 📝 插件模板生成器
- 🧪 插件测试工具
- 📚 开发者文档

---

**现在D-Reader支持完全动态的插件系统，用户可以自由扩展功能！** 🎊
