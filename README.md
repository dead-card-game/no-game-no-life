# 笼中牌 · 林野牌谱（Pet 架构整合版）

采用 **TypeScript + PixiJS 8 + LDtk** 作为主运行框架（零文字探索界面），包含 `Kennel`（收容所）、`Drains`（排水管道）、`Vault`（西侧隐藏暗室）与 `Sanctum`（东侧绿门密室）四张独立地图，同时保留原版词表与 3D 象形卡面展示；旧版 5×3 对战与旧箱庭模块已移入 `archive/`。

## 目录结构

- `src/pet/`：PixiJS 8 地图渲染器（`renderer.ts`）、四向折返与预输入移动控制（`movement.ts`）、LDtk 关卡与碰撞解析（`map.ts`）及无字图标（`symbols.ts`）。
- `public/pet/`：`Pet.ldtk` 四地图工程文件、E20 水粉重绘图集 `Deck.png` 与角色行走图 `Ranger.png`。
- `public/glossary.html`：原版象形与三进制开发词表（原样保留，可通过顶栏书本按钮弹窗查阅或访问 `/glossary.html`）。
- `src/components/CardShowcaseModal.tsx` & `CardView.tsx`：原版零文字 3D 透视象形卡面展示画廊（通过顶栏卡牌按钮打开）。
- `tools/pet/`：跨平台无硬编码路径的 LDtk 地图构建脚本（`build-map.cjs`）、程序化矢量贴图画笔（`paint.cjs`）、SDXL + E20 LoRA 水粉重绘管线（`infer_e20.py`、`repaint.cjs`、`finish.cjs`）及模型完整性校验器（`verify-lora.mjs`）。
- `docs/MIGRATION.md`：**[跨电脑无痛迁移与接力开发手册](docs/MIGRATION.md)**（含 Google 云盘 LoRA 权重拉取、SHA-256 校验、地图与单格贴图重绘完整流程）。
- `archive/`：暂时归档的旧版 5×3 卡牌对战、旧箱庭、音效与弹窗组件。

## 本地运行与常用命令

```bash
npm install
npm run dev          # 启动本地开发预览
npm run build        # TypeScript 类型检查 + 生产构建
npm run pet:map      # 由 tools/pet/build-map.cjs 重新生成 public/pet/Pet.ldtk
npm run lora:check   # 校验本地 models/ 下的 Google 云盘 LoRA 权重完整性
```

换电脑接力开发或配置本地 LoRA 美术重绘环境，请直接参阅 **[docs/MIGRATION.md](docs/MIGRATION.md)**。
