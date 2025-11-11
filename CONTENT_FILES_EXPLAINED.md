# 📋 content-new.ts 和 content.ts 的关系

## 🔍 文件说明

### `content.ts` - 旧版本（已废弃）
- **状态**: ❌ **不再使用**
- **原因**: 这是最初版本的 content script，包含所有功能在一个文件中
- **问题**:
  - 代码太长（700+ 行）
  - 难以维护
  - 所有功能混在一起
  - 没有模块化

### `content-new.ts` - 新版本（正在使用）✅
- **状态**: ✅ **当前使用**
- **原因**: 重构后的现代化版本
- **优点**:
  - 模块化设计
  - 使用 TypeScript 类型
  - 导入外部组件和工具
  - 代码更简洁

---

## 📊 配置说明

### webpack.config.js
```javascript
entry: {
  background: './src/background.ts',
  content: './src/content-new.ts',  // ← 使用 content-new.ts
  popup: './src/popup.ts'
}
```

**结论**: 系统使用的是 `content-new.ts`，`content.ts` 只是旧文件

---

## 🗂️ 文件对比

| 特性 | content.ts | content-new.ts |
|------|-----------|----------------|
| **状态** | ❌ 废弃 | ✅ 使用中 |
| **行数** | 700+ | 200+ |
| **模块化** | ❌ 否 | ✅ 是 |
| **导入** | ❌ 无 | ✅ 有 |
| **TypeScript** | ⚠️ 部分 | ✅ 完整 |
| **可维护性** | ❌ 低 | ✅ 高 |
| **组件化** | ❌ 无 | ✅ FirefoxReader |
| **工具类** | ❌ 内嵌 | ✅ StyleManager |

---

## 💡 为什么有两个文件？

### 历史原因
1. 最初创建了 `content.ts`（一次性写完所有功能）
2. 后来重构项目，创建了模块化的 `content-new.ts`
3. 为了不破坏现有代码，保留了两个文件
4. `content.ts` 应该被删除

---

## 🎯 建议操作

### 删除旧文件
```bash
删除 src/content.ts
删除 src/advanced-features.ts（如果也不用了）
```

### 原因
1. ❌ 占用空间
2. ❌ 造成混淆
3. ❌ 代码冗余
4. ✅ 保持项目整洁

---

## 🔧 确认实际使用的文件

### 正在使用
- ✅ `content-new.ts` → 编译为 `content.js`
- ✅ `background.ts` → 编译为 `background.js`
- ✅ `popup.ts` → 编译为 `popup.js`

### 未被使用
- ❌ `content.ts` → 不会被打包
- ❌ `advanced-features.ts` → 不会被打包

---

## 📝 总结

```
content.ts = 旧版本（废弃，不推荐）
content-new.ts = 新版本（正在使用）✅
```

**实际使用**: `content-new.ts`  
**可以删除**: `content.ts`
