# ✨ D-Reader 已集成 Mozilla Readability.js

## 🎯 为什么使用 Readability.js？

D-Reader 现在使用 **Mozilla Readability.js**，这是 Firefox 阅读模式的核心算法。

### 📚 Readability.js 的优势

#### 1. **极高的内容识别准确率**
- 专为提取新闻文章和博客内容设计
- 针对各种网站布局进行优化
- 能识别广告、导航、侧边栏等干扰元素

#### 2. **智能内容评分系统**
Readability.js 使用复杂的评分算法：

```javascript
评分因素包括：
- 内容长度
- 段落数量
- 链接密度
- 标签语义（article, main等）
- 负面信号（nav, ad, comment等）
- 可读性指标
```

#### 3. **自动去除噪音**
自动移除：
- 导航菜单
- 广告
- 评论区
- 相关文章
- 社交分享按钮
- 页面页脚

#### 4. **保留重要格式**
- 保留段落结构
- 保留标题层次
- 保留列表格式
- 智能提取作者和发布日期

## 🔧 实现方式

### 架构设计

```typescript
优先使用 Readability.js
  ↓ (如果失败)
Fallback 到自定义提取
```

### 代码实现

```typescript
// ContentExtractor
static async extractContent(): Promise<ExtractedContent> {
  // 1. 优先使用 Readability
  const readabilityResult = await this.extractWithReadability();
  if (readabilityResult) {
    return readabilityResult;
  }
  
  // 2. Fallback 到自定义方法
  return await this.extractContentCustom();
}
```

### 配置选项

```typescript
const reader = new Readability(doc, {
  debug: false,                    // 调试模式
  maxElemsToParse: 2000,          // 最大解析元素数
  nbTopCandidates: 5,             // 候选元素数量
  charThreshold: 500,             // 最小字符数
  classesToPreserve: [            // 保留的类名
    'caption', 'emoji', 'hidden'
  ],
  keepClasses: false,             // 保留类名
  serializer: (el) => el.innerHTML
});
```

## 📊 效果对比

### 使用 Readability.js 之前
- ❌ 内容提取不够准确
- ❌ 经常包含导航和广告
- ❌ 部分网站无法正确处理
- ❌ 需要复杂的自定义逻辑

### 使用 Readability.js 之后
- ✅ 极高的内容识别准确率
- ✅ 自动去除所有噪音
- ✅ 支持绝大多数网站
- ✅ 使用 Mozilla 的成熟算法

## 🎨 Firefox 风格的阅读体验

结合 Readability.js 和 Firefox 风格的 UI：

### 布局特点
- **最大宽度**: 680px（Firefox 标准）
- **衬线字体**: Georgia（Firefox 选择）
- **背景颜色**: `#f5f2e8`（Firefox 暖白色）
- **行高**: 1.85（Firefox 风格）

### 主题支持
- **浅色主题**: 暖白色背景，最佳阅读体验
- **深色主题**: 深色背景，夜间友好
- **护眼主题**: 米黄色背景，减少眼疲劳

### 响应式设计
- 桌面端：680px 最大宽度
- 平板端：自适应宽度
- 移动端：全宽显示

## 🔍 智能提取过程

### 步骤 1: 克隆文档
```typescript
const doc = document.cloneNode(true) as Document;
```
避免修改原始页面

### 步骤 2: 候选识别
Readability 会：
- 扫描所有段落元素
- 计算每个候选的评分
- 选择得分最高的元素

### 步骤 3: 内容清理
- 移除不需要的元素
- 保留段落结构
- 提取元信息

### 步骤 4: 返回结果
```typescript
{
  title: "文章标题",
  content: "清理后的内容",
  author: "作者",
  publishDate: "发布日期",
  url: "原文链接"
}
```

## 📈 性能优化

### 1. **按需加载**
Readability.js 只在需要时加载

### 2. **缓存机制**
提取结果可以缓存以提高性能

### 3. **快速降级**
如果 Readability 失败，立即降级到自定义提取

### 4. **异步处理**
所有操作都是异步的，不阻塞页面

## 🎯 适用场景

### 完美支持
- ✅ 新闻网站（CNN, BBC等）
- ✅ 博客平台（Medium, WordPress等）
- ✅ 技术文章（GitHub Pages等）
- ✅ 论坛帖子（Reddit, Hacker News等）

### 一般支持
- ⚠️ 社交媒体（需要特殊处理）
- ⚠️ 图片为主的网站
- ⚠️ JavaScript 渲染的内容

## 💡 最佳实践

### 对于开发者

#### 1. **使用 Readability 优先**
```typescript
// 推荐：使用 Readability
const content = await ContentExtractor.extractContent();
```

#### 2. **提供降级方案**
```typescript
try {
  const result = await ContentExtractor.extractWithReadability();
} catch (error) {
  // 降级到自定义提取
  const result = await ContentExtractor.extractContentCustom();
}
```

#### 3. **处理边缘情况**
```typescript
if (!content || content.length < 100) {
  // 内容太短，可能是提取失败
  throw new Error('Content too short');
}
```

## 🔗 相关资源

- **Readability.js GitHub**: https://github.com/mozilla/readability
- **Firefox Reader View**: https://support.mozilla.org/en-US/kb/reader-view
- **阅读模式规范**: https://mozreadability.readthedocs.io/

## 📝 技术细节

### Readability 算法核心

1. **内容评分** (Content Scoring)
   - 基于元素特征计算得分
   - 考虑标签、类名、内容长度

2. **噪音识别** (Noise Detection)
   - 识别导航、广告、评论
   - 降低或移除这些元素

3. **候选选择** (Candidate Selection)
   - 选出最可能的候选元素
   - 基于评分排序

4. **内容提取** (Content Extraction)
   - 提取纯文本
   - 保留重要格式

## 🎉 总结

现在 D-Reader 使用了和 Firefox 一样的核心算法：

✅ **超高的内容识别准确率**  
✅ **自动去除所有噪音**  
✅ **支持绝大多数网站**  
✅ **Firefox 风格的阅读体验**  
✅ **完善的降级机制**

**D-Reader = Mozilla Readability.js + Firefox UI + 插件系统 = 最强大的阅读模式！** 🚀
