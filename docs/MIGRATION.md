# 跨电脑无痛迁移与接力开发手册

本手册说明如何在**任意一台新电脑**（Windows / macOS / Linux）上从零恢复整套开发环境——包括 **前端探索与卡牌展示运行环境**、**程序化 LDtk 地图构建器**，以及存放在 **Google 云盘中的自训水粉画风 SDXL LoRA 美术重绘管线**。

---

## 一、整体分工架构：什么存在哪里？

为了保证 Git 仓库轻量秒克隆、同时大体积 AI 权重永不丢失，整套工程按三层存储：

| 层级 | 存储位置 | 包含内容 | 新电脑如何获取 |
| :--- | :--- | :--- | :--- |
| **1. 代码与轻量工具链** | **GitHub** (`dead-card-game/no-game-no-life`) | PixiJS 8 + React 游戏源码、`public/pet/` 成品地图与图集、`public/glossary.html` 原版词表、`tools/pet/` 地图生成器与 E20 重绘脚本、`tools/pet/e20/source/` 矢量底图 | `git clone` 直接获得 |
| **2. 自训私有 LoRA 与缓存** | **Google 云盘** (`no-game-no-life-lora`) | `matsuura_sdxl_lora_e20.safetensors`（主力）、`e30`（备选）、7 组完整重绘中间缓存包、77 张原始训练数据集与训练脚本 | Antigravity `gdrive` 一键拉取，或网页/桌面云盘下载放入 `models/` |
| **3. 开源 SDXL 基础底模** | **HuggingFace 缓存** (`hf_cache/`，已 `.gitignore`) | `stabilityai/stable-diffusion-xl-base-1.0` (fp16) + `madebyollin/sdxl-vae-fp16-fix` | 首次运行 `infer_e20.py` 时**自动下载并转为本地离线缓存** |

> **说明**：如果在新电脑上**只改前端逻辑、卡牌或地图结构（不重绘新贴图）**，甚至不需要安装 Python 和显卡环境，仅需 `git clone` + `npm install` 即可完整开发和构建地图！只有新增/修改美术贴图并需要 E20 手绘笔触重绘时，才需要步骤三的 LoRA 与 Python 环境。

---

## 二、Google 云盘资产清单（已上传就绪）

- **云盘目录名称**：`no-game-no-life-lora`（位于账号 `ryougishiki23333@gmail.com` 云盘根目录）
- **云盘直达链接**：`https://drive.google.com/drive/folders/1RHAxJaCMnWXq5KknRcVtUI33F8eFGIg_`
- **Folder ID**：`1RHAxJaCMnWXq5KknRcVtUI33F8eFGIg_`

| 文件名 | Google Drive `File ID` | 大小 | SHA-256 校验值 | 用途说明 |
| :--- | :--- | :--- | :--- | :--- |
| `matsuura_sdxl_lora_e20.safetensors` | `1Dm-Pk6_lbTfXetHGqTg0A2oYSaeAsavX` | 217.9 MB | `9e817904bf70629faf99cd17ca2c00ea1fa36e38ff08b610116269cb1d7c16e3` | **【必选】主力生产 LoRA（Epoch 20）**，用于 `Deck.png` 与 `Ranger.png` 绘本水粉风格化 |
| `matsuura_sdxl_lora_e30.safetensors` | `1Fj9j9AICNLQBxcDY0XxlHRha6c9QeEog` | 217.9 MB | `1318abbe73efe910ee0912a5948036634adbaa06fda5bd31c9e5f155afe75949` | 【可选】Epoch 30 高强度风格化权重（供对比实验） |
| `pet_e20_workspace_cache.zip` | `1s3611vvgOT00REZaUPqMJ5ZiS17eqDJ1` | 6.1 MB | `abf66adf90459908353d3324a337d3530c7604a9eff1b7000c9c3bc3bdc2ccff` | 【可选】7 组完整 `guides/` + `raw/` 原始推理缓存（仅整表重新混合时需解压到 `tools/pet/e20/`；单格重绘无需此包） |
| `matsuura_train_dataset.zip` | `1vqH5augqyv8h1u6JO2KfaYUnM1DPm_p2` | 5.3 MB | `892455ae5474281a932ff4ad62c4f1c14abc75d2349f2151f7a9622d1f3c8be2` | 【可选】77 张训练图 + 标注词 + `colab_train_sdxl_lora.py`，供日后继续微调新版本 LoRA |
| `SHA256SUMS.txt` | `1lg6FTuo4NZHJujw-pYK05SqjuNurTABi` | 396 B | — | 上述四个文件的标准 SHA-256 清单 |

**LoRA 核心推理参数备忘**：
- **触发词（Trigger Word）**：`matsuura_style`
- **推荐融合权重（LoRA Scale）**：贴图/角色图生图重绘 `0.82`；自由文生图 `0.85`
- **采样器与引导系数**：`EulerAncestralDiscreteScheduler`（Euler a），`guidance_scale = 5.5`
- **推荐重绘强度（Img2Img Strength）**：精细门锁/铁栏/碎物单格 `0.42 ~ 0.45`；角色行走图 `0.47`；无缝石砖地面 `0.56`

---

## 三、新电脑 5 分钟无痛落地步骤

### 第 1 步：克隆代码并启动游戏前端（约 1 分钟）

确保新电脑已安装 **Git** 与 **Node.js 20+**（推荐 Node 22 / 24）：

```bash
git clone https://github.com/dead-card-game/no-game-no-life.git
cd no-game-no-life
npm install
npm run dev
```

打开浏览器访问 `http://127.0.0.1:5173/`，此时四张地图（`Kennel`、`Drains`、`Vault`、`Sanctum`）、顶栏 3D 卡面展示与原版词表已经可以正常运行。

---

### 第 2 步：从 Google 云盘拉取 LoRA 模型到 `models/`（三选一）

在项目根目录下建立 `models/` 文件夹（已加入 `.gitignore`，不会误提交到 Git），任选以下最顺手的一种方式拉取权重：

#### 方式 A：在 Antigravity 中一键拉取（最推荐）
在新电脑的 Antigravity 中登录同一个 Google 账号并启用 **Google Drive (`gdrive`) 插件**，你可以直接对 Agent 说：
> “按 `docs/MIGRATION.md` 帮我把 Google 云盘里的 E20 LoRA 模型拉取到 `models/` 并校验”

或者直接执行命令：

```bash
mkdir -p models
gdrive readonly download 1Dm-Pk6_lbTfXetHGqTg0A2oYSaeAsavX --out models/matsuura_sdxl_lora_e20.safetensors
# 如需 E30 备选权重可一并下载：
# gdrive readonly download 1Fj9j9AICNLQBxcDY0XxlHRha6c9QeEog --out models/matsuura_sdxl_lora_e30.safetensors
```

*(若还希望恢复全部 7 组历史整表推理缓存，可额外下载 `1s3611vvgOT00REZaUPqMJ5ZiS17eqDJ1` 并解压到 `tools/pet/e20/`。)*

#### 方式 B：浏览器或 Google Drive 桌面版直接拖入
1. 打开 `https://drive.google.com/drive/folders/1RHAxJaCMnWXq5KknRcVtUI33F8eFGIg_`
2. 下载 `matsuura_sdxl_lora_e20.safetensors`，放入项目根目录下的 `models/matsuura_sdxl_lora_e20.safetensors`（如果你安装了 Google Drive for Desktop 挂载盘，也可以直接从云盘盘符复制或创建软链接）。

#### 校验模型完整性
下载完成后，在项目根目录运行内置校验命令：

```bash
npm run lora:check
```

看到 `[OK] matsuura_sdxl_lora_e20.safetensors (SHA-256 verified)` 即代表权重分毫不差。

---

### 第 3 步：配置美术重绘工具依赖（仅需重绘贴图时执行）

#### 1. 安装 Canvas 矢量画图依赖
```bash
npm --prefix tools/pet install
```

#### 2. 创建 Python 3.10~3.12 虚拟环境并安装推理依赖

**Windows（NVIDIA 显卡，6GB 显存及以上，如 RTX 2060 / 3060 / 4060）**：
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124
pip install -r tools/pet/requirements.txt
```

**macOS（Apple Silicon M1/M2/M3/M4，自动启用 MPS 加速）或 Linux**：
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install torch torchvision
pip install -r tools/pet/requirements.txt
```

> **首次运行自动缓存底模**：第一次运行 `python tools/pet/infer_e20.py ...` 时，脚本会自动从 HuggingFace 下载 `stabilityai/stable-diffusion-xl-base-1.0`（fp16 变体，约 6.5 GB）与 `madebyollin/sdxl-vae-fp16-fix` 到本地 `hf_cache/` 目录；下载完成后，后续所有运行均自动切换为**纯离线极速加载（`local_files_only=True`）**。

---

## 四、在新电脑上继续开发的标准工作流

### 场景 1：修改地图布局、房间结构、事件或碰撞
本项目提供零外部依赖的跨平台地图构建器 [tools/pet/build-map.cjs](../tools/pet/build-map.cjs)（直接以现有 `public/pet/Pet.ldtk` 为 Schema 模板，**新电脑无需安装 LDtk 桌面软件也能生成地图**；当然你也可以直接用 LDtk 桌面版打开 `public/pet/Pet.ldtk` 可视化编辑）：

1. 编辑 `tools/pet/build-map.cjs` 中的关卡逻辑（`u === 0` 为 `Kennel` 牢房与走廊，`u === 1` 为 `Drains` 排水管网，`u === 2` 为 `Vault` 左侧隐藏暗室，`u === 3` 为 `Sanctum` 绿门后隐藏房间）。
2. 一键重新生成地图：
   ```bash
   npm run pet:map
   ```
3. 若在 `src/App.tsx` 中调整了静态资源缓存版本号（如 `?v=9` -> `?v=10`），浏览器开发页会立即热更新生效。

---

### 场景 2：新增或修改某一格贴图（推荐！单格重绘，6GB 显存秒出且不污染其它格）

`Deck.png` 共 `12 × 5 = 60` 格（每格 `48 × 48`，编号 `0..59`）。当你只想新增或重画其中某一格（例如第 `27` 格垃圾堆、`29` 格绿门、`31` 格绿钥匙）：

1. **绘制矢量结构底图**（仅更新 `tools/pet/e20/source/Deck.png` 的指定格，不破坏其它格）：
   编辑 `tools/pet/paint.cjs` 中对应的 `case <格号>:`，然后执行：
   ```bash
   node tools/pet/paint.cjs --tile 27
   ```
2. **调用本地 E20 LoRA 渲染 384×384 单格水粉纹理**（显存占用 `< 3 GB`，6GB 显卡不会触发共享内存降速）：
   ```bash
   # Windows 使用 .\.venv\Scripts\python.exe；macOS/Linux 使用 .venv/bin/python
   python tools/pet/infer_e20.py --tile 27 --prompt "tangled pile of wet driftwood planks broken terracotta pottery shard and mossy sewer debris trash"
   ```
3. **色偏校正并精准合成回游戏正式图集 `public/pet/Deck.png`**（其余 59 格像素 100% 原封不动）：
   ```bash
   node tools/pet/finish.cjs --tile 27
   ```

---

### 场景 3：整组批量重绘（如一次性调整多格家具或角色行走图）

如果你从云盘解压了 `pet_e20_workspace_cache.zip` 到 `tools/pet/e20/`，想整组重绘某个分组（分组定义见 `tools/pet/repaint.cjs`：`stone`、`room`、`hero`、`decor`、`study`、`iron`、`passage`）：

```bash
node tools/pet/paint.cjs
node tools/pet/repaint.cjs
python tools/pet/infer_e20.py decor --force
node tools/pet/finish.cjs
```
生成后的整张图集位于 `tools/pet/e20/Deck.png` 与 `tools/pet/e20/Ranger.png`（同时附带左右对比图 `compare-Deck.png`），确认满意后复制到 `public/pet/` 即可。

---

### 场景 4：新电脑无独显（轻薄本出差）时的云端 Colab 兜底方案

如果另一台电脑是没有独立显卡的轻薄本，需要跑整组 768×768 重绘：
1. 打开 Google Colab（免费 T4 16GB 显卡），挂载同一个 Google 云盘：
   ```python
   from google.colab import drive
   drive.mount('/content/drive')
   # LoRA 路径即位于：
   # /content/drive/MyDrive/no-game-no-life-lora/matsuura_sdxl_lora_e20.safetensors
   ```
2. 将 `tools/pet/e20/guides/` 下生成的引导图上传运行 `infer_e20.py`，把产出的 `raw/*.png` 下载回本地执行 `node tools/pet/finish.cjs` 即可，与本机 GPU 产出的色彩混合结果完全一致。

---

## 五、多机日常同步与云盘权重更新规范

1. **日常代码、地图与成品贴图同步（走 Git）**：
   - 在电脑 A 完成开发后：
     ```bash
     npm run lint
     npm run build
     git add -A
     git commit -m "feat: ..."
     git push origin main
     ```
   - 切换到电脑 B 时只需 `git pull`，无需重新跑 LoRA 推理即可拿到最新 `Deck.png`、`Pet.ldtk` 与 `tools/pet/e20/source/Deck.png`。

2. **如果日后训练了新版 LoRA 权重（走 Google 云盘）**：
   - **原地更新同名权重**（保持 `File ID` 与链接不变）：
     ```bash
     gdrive mutate update 1Dm-Pk6_lbTfXetHGqTg0A2oYSaeAsavX models/matsuura_sdxl_lora_e20.safetensors
     ```
   - **新增新版本权重**（推荐保留旧版、新增如 `e25`）：
     ```bash
     gdrive mutate upload models/matsuura_sdxl_lora_e25.safetensors --parent 1RHAxJaCMnWXq5KknRcVtUI33F8eFGIg_
     ```
     上传后把新文件的 `File ID` 与 `SHA-256` 补充到 `tools/pet/verify-lora.mjs` 和本手册表格中并 `git push`，另一台电脑执行 `npm run lora:check` 即可看到新模型拉取指令。

---

## 六、常见问题排查（FAQ）

- **Q：6GB 显存显卡跑 768×768 整组渲染时突然变慢（耗时超过 3 分钟）？**
  - **原因**：浏览器开启多个 WebGL 标签页时已占用 1.2~1.5 GB 显存，768×768 SDXL 峰值显存溢出到 Windows 共享系统内存导致降速。
  - **解决**：优先使用 `--tile <格号>` 单格 384×384 模式（仅占不到 3 GB 显存，数秒完成）；若必须跑 768×768 整组，先用 `nvidia-smi` 确认空闲显存 `> 4.8 GB`。
- **Q：`python tools/pet/infer_e20.py` 报 `Torch not compiled with CUDA enabled`？**
  - **原因**：Windows 上直接 `pip install torch` 默认装到了 CPU 版。
  - **解决**：在 `.venv` 中执行 `pip install --force-reinstall torch torchvision --index-url https://download.pytorch.org/whl/cu124`。
- **Q：使用 `gdrive` CLI 时偶发提示 `Error 403: RATE_LIMIT_EXCEEDED (defaultPerMinutePerProject)`？**
  - **原因**：插件共享 OAuth 项目每分钟全局请求配额瞬时触顶，并非账号权限问题。
  - **解决**：等待 8~15 秒重试即可正常通过，或直接打开上方云盘文件夹网页链接下载。
