# 笼中牌 · 林野牌谱（Pet 架构整合版）

采用 **TypeScript + PixiJS 8 + LDtk** 作为主运行框架（零文字探索界面），包含 `Kennel`（收容所）、`Drains`（排水管道）与 `Vault`（隐藏暗室）三张地图，同时保留原版词表与 3D 象形卡面展示，旧版 5×3 对战与旧箱庭模块已移入 `archive/`。

## 目录结构

- `src/pet/`：PixiJS 8 地图渲染器（`renderer.ts`）、四向折返与预输入移动控制（`movement.ts`）、LDtk 关卡与碰撞解析（`map.ts`）及无字图标（`symbols.ts`）。
- `public/pet/`：`Pet.ldtk`（相邻房间统一隔开一列、阅读室书本写入 `Solid` 层碰撞）、E20 重绘图集 `Deck.png` 与行走图 `Ranger.png`（无原版/重绘切换按钮）。
- `public/glossary.html`：原版象形与三进制开发词表（原样保留，可通过顶栏书本按钮弹窗查阅或访问 `/glossary.html`）。
- `src/components/CardShowcaseModal.tsx` & `CardView.tsx`：原版零文字 3D 透视象形卡面展示画廊（通过顶栏卡牌按钮打开）。
- `archive/`：暂时归档的旧版 5×3 卡牌对战、旧箱庭、音效与弹窗组件。

## 本地运行与构建

```bash
npm install
npm run dev
npm run build
```
