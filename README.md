# D-Reader - Chrome Reading Mode Extension

一个功能强大的Chrome浏览器阅读模式插件，使用TypeScript开发，提供清洁、专注的阅读体验。

## 功能特性

### 核心功能
- **一键阅读模式**: 点击插件图标即可进入专注阅读模式
- **智能内容提取**: 自动识别并提取网页主要内容
- **多主题支持**: 提供浅色、深色、护眼三种主题
- **字体定制**: 支持衬线、无衬线、等宽字体
- **字号调节**: 小、中、大、超大四种字号选择
- **行高调整**: 紧凑、正常、宽松三种行高
- **宽度控制**: 窄、中、宽三种阅读宽度

### 高级功能
- **键盘快捷键**: 支持快捷键操作
  - `Ctrl/Cmd + R`: 切换阅读模式
  - `Ctrl/Cmd + T`: 切换主题
  - `Ctrl/Cmd + +/-`: 调整字号
  - `Esc`: 退出阅读模式
- **阅读进度条**: 显示阅读进度
- **文本高亮**: 支持文本高亮和注释
- **内容导出**: 支持Markdown格式导出
- **分享功能**: 支持内容分享

## 安装方法

### 开发环境安装

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd d-reader
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **构建项目**
   ```bash
   npm run build
   ```

4. **加载到Chrome**
   - 打开Chrome浏览器
   - 访问 `chrome://extensions/`
   - 启用"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择项目的 `dist` 目录

### 生产环境安装

1. 从Chrome Web Store安装（待发布）

## 使用方法

### 基本使用

1. **启用阅读模式**
   - 在任何网页上点击插件图标
   - 或使用快捷键 `Ctrl/Cmd + R`

2. **调整设置**
   - 点击插件图标打开设置面板
   - 调整主题、字体、字号等设置
   - 点击"应用设置"保存更改

3. **退出阅读模式**
   - 再次点击插件图标
   - 或按 `Esc` 键

### 高级功能

1. **文本高亮**
   - 在阅读模式下选中文本
   - 选择"高亮"或"注释"选项

2. **导出内容**
   - 在设置面板中选择导出选项
   - 支持Markdown格式

3. **键盘快捷键**
   - `Ctrl/Cmd + R`: 切换阅读模式
   - `Ctrl/Cmd + T`: 循环切换主题
   - `Ctrl/Cmd + +`: 增大字号
   - `Ctrl/Cmd + -`: 减小字号
   - `Esc`: 退出阅读模式

## 技术架构

### 项目结构
```
d-reader/
├── src/
│   ├── background.ts          # 后台服务脚本
│   ├── content.ts            # 内容脚本
│   ├── popup.ts              # 弹窗脚本
│   ├── popup.html            # 弹窗界面
│   ├── popup.css             # 弹窗样式
│   ├── content.css           # 阅读模式样式
│   ├── advanced-features.ts  # 高级功能
│   ├── manifest.json         # 插件配置
│   └── icons/                # 图标文件
├── dist/                     # 构建输出目录
├── package.json              # 项目配置
├── tsconfig.json             # TypeScript配置
├── webpack.config.js         # Webpack配置
└── README.md                 # 项目说明
```

### 技术栈
- **TypeScript**: 类型安全的JavaScript
- **Webpack**: 模块打包工具
- **Chrome Extension API**: Chrome扩展开发API
- **CSS3**: 现代样式特性
- **HTML5**: 语义化标记

### 核心模块

1. **Background Service Worker** (`background.ts`)
   - 处理插件生命周期
   - 管理设置存储
   - 处理消息通信

2. **Content Script** (`content.ts`)
   - 内容提取和解析
   - 阅读模式渲染
   - 样式应用

3. **Popup Interface** (`popup.ts`)
   - 用户界面交互
   - 设置管理
   - 实时预览

4. **Advanced Features** (`advanced-features.ts`)
   - 键盘快捷键
   - 文本高亮
   - 内容导出

## 开发指南

### 环境要求
- Node.js 16+
- npm 8+
- Chrome 88+

### 开发命令
```bash
# 开发模式（监听文件变化）
npm run dev

# 生产构建
npm run build

# 清理构建文件
npm run clean
```

### 代码规范
- 使用TypeScript严格模式
- 遵循ESLint规则
- 使用Prettier格式化
- 添加适当的类型注解

### 调试方法
1. **后台脚本调试**
   - 访问 `chrome://extensions/`
   - 点击插件的"检查视图"

2. **内容脚本调试**
   - 在目标网页按F12
   - 在Console中查看日志

3. **弹窗调试**
   - 右键点击插件图标
   - 选择"检查弹出内容"

## 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建Pull Request

## 许可证

MIT License

## 更新日志

### v1.0.0
- 初始版本发布
- 基础阅读模式功能
- 多主题支持
- 字体和字号调节
- 键盘快捷键支持

## 常见问题

### Q: 为什么某些网站无法正常提取内容？
A: 某些网站使用了特殊的DOM结构或JavaScript渲染，可以尝试刷新页面后再次使用阅读模式。

### Q: 如何恢复原始页面？
A: 再次点击插件图标或按Esc键即可退出阅读模式。

### Q: 设置会保存吗？
A: 是的，所有设置都会自动保存到Chrome的同步存储中。

### Q: 支持哪些网站？
A: 理论上支持所有网站，但效果可能因网站结构而异。

## 联系方式

如有问题或建议，请通过以下方式联系：
- GitHub Issues
- Email: [your-email@example.com]

---

**D-Reader** - 让阅读更专注，让内容更清晰。
