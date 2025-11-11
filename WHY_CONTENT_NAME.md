# 📁 为什么 content-new.ts 生成 content.js？

## 🎯 原因说明

### Webpack 配置
```javascript
// webpack.config.js
entry: {
  background: './src/background.ts',
  content: './src/content-new.ts',  // ← 这里是关键
  popup: './src/popup.ts'
},
output: {
  filename: '[name].js'  // ← [name] 会被替换为 entry 的 key
}
```

### 命名规则
| 配置 | 解释 |
|------|------|
| `entry: { content: './src/content-new.ts' }` | entry key = "content" |
| `filename: '[name].js'` | [name] = entry key |
| **结果** | `content.js` |

### 为什么这样设计？

#### ✅ 优点
1. **output 文件名简洁** - `content.js` 比 `content-new.js` 更好
2. **manifest.json 匹配** - manifest 中就是 `content.js`
3. **统一命名** - 所有输出文件都是简洁名称

#### ❌ 如果改为
```javascript
entry: {
  content-new: './src/content-new.ts'  // ← 这样输出会是 content-new.js
}
```

**问题**:
- 需要修改 manifest.json 中的 `content.js` 为 `content-new.js`
- 文件名太长
- 不够简洁

---

## 📊 文件关系图

```
源代码                Webpack 打包                  manifest 引用
───────────────────────────────────────────────────────────────
src/                 entry: content              manifest.json:
├─ content-new.ts ───────────────> content.js <─── "js": ["content.js"]
├─ background.ts  ───────────────> background.js
└─ popup.ts       ───────────────> popup.js
```

---

## 💡 总结

**原因**: Webpack 使用 entry key（`content`）而不是源文件名来生成输出文件名。

**好处**: 
- 输出文件名简洁（`content.js`）
- manifest.json 配置清晰
- 源文件名可以随意（便于版本管理）

**这是标准做法！** ✅

---

## 🚀 如果不想用 content.js？

如果你想使用 `content-new.js`：

1. 修改 webpack.config.js:
```javascript
entry: {
  'content-new': './src/content-new.ts'
}
```

2. 修改 manifest.json:
```json
"content_scripts": [
  {
    "js": ["content-new.js"]  // ← 改这里
  }
]
```

**但是不推荐！因为 current.js 更简洁！**
