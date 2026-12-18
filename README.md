# Mekainism

> **新时代机械工程师的三维模型 Harness · 参数化三维机械 CAD、标准件与多物理场仿真工作台**  
> 基于 **OpenCASCADE (OCCT 8.0.2)** 精确 B-Rep 与 **Manifold 4.1.0** 快速水密网格双几何内核 · 开箱即用（内置 JDK 17 + 48 项原生 OCCT 库 + OpenCode 智能引擎）  
> [**打开官方交互主页**](https://ltseed.github.io/Mekainism/) · 一条设计需求生成 261 个零件：查看 [22 秒演示视频](https://ltseed.github.io/Mekainism/#theater) 或[轴心剖面对照](https://ltseed.github.io/Mekainism/#reducer)，检视这台未做手工修模的 40:1 二级斜齿减速机。

[![Latest Release](https://img.shields.io/github/v/release/LtSeed/Mekainism?style=flat-square&color=0ea5e9)](https://github.com/LtSeed/Mekainism/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11%20x64-2563eb?style=flat-square)](#下载与安装)
[![Standard Parts](https://img.shields.io/badge/Standard%20Parts-3%2C007%20JARs-10b981?style=flat-square)](#核心特性)
[![CNC Tooling](https://img.shields.io/badge/CNC%20Tooling-16%20Categories%20%2F%201%2C483%20Tools-f59e0b?style=flat-square)](#核心特性)

---

## 核心特性

### 1. 双内核三维参数化 CAD 与 3D 空间草图智能剖面
- **精确 B-Rep + 水密网格双引擎**：集成 OpenCASCADE 8.0.2 与 Manifold 4.1.0，支持参数化实体特征、3D 空间草图、自定义基准面与异步增量重建。
- **全零件主次剖面贴图**：装配体草图编辑时完整保留基准面以下实体并始终贴图全部被切零件剖面；选定编辑零件后，仅该零件剖面保持**实线**，其余被切零件剖面自动切换为**虚线**。
- **代码 / DSL / 交互三模态协同（Hybrid Mode）**：支持 Java 参数化源码、`model.3dm.dsl` 声明式建模、跨零件 `xxRef` 参数引用与 3D 交互向导双向联动。
- **规范工程图与 PBR 表面微纹理**：自动生成符合国标机械制图标准的投影、剖视、简化螺纹与尺寸公差标注；升级 PBR 粗糙度（$Ra$）微纹理系统并支持右键按需开关。

### 2. 柔性体建模、分层铜丝线缆端子与轴承专项动力学
- **柔体与线束全流程**：支持线缆、塑料、硅胶、泡沫等柔性对象建模与柔性配合；线缆向导支持两端 10+ 类美观端子库（悬停高清三维渲染预览）、免基准规则 / AI / B 样条双切向把手 / 3D 参数方程轴线与 7 股绞合紫铜丝分层建模。
- **重力场柔体动力学与轴承专项动力学**：动画页面支持任意方向重力场配置（`0g / 1g / 2g`）驱动线缆真实悬链摆动；支持轴承动力学开关（滚子无滑移纯滚动 FTF/BSF、保持架面面随动、内外圈独立自由度、正反向非对称轴向承力特性）。

### 3. 3,007 项即插即用标准件库与 16 大类 CNC 刀具库
- **双深度标准件体系**：2,388 项外观接口多材质包络件 + 619 项内部机械与热构造多体建模件，全部配备 3,007 个互不重复的矢量图标。
- **三级分类与千家厂商双索引**：大类（15）→ 中类（~80）→ 小类三级网格导航 + 1,017 家规范厂商索引，支持 `.jar` 热插拔。
- **16 大类 CNC 刀具库与 8 轴 DFM**：内置 `T01`–`T16` 共 216 系列 / 1,483 把刀具 / 153 套刀柄，支持 CNC / 3DP 可制造性检查与打印排盘。

### 4. IDEA 风格右侧插件系统、AI 多模态引擎与分布式算力
- **IDEA 风格插件生态与全量语言包**：所有插件图标与面板统一停靠右侧边栏（内置 BOM 与柔体统计插件），支持外部 `.jar` 插件热安装与一键生成 SDK 模板工程；内置 100% 键值对齐的 `zh-CN` / `en-US` 外置语言包。
- **OpenCode 多模态智能引擎**：支持 3D 魔法画笔涂画、`Ctrl` 多选图素、PDF/STEP/图片与**原生视频 Token（`mp4` / `webm`）直传**，标准件插入编译异常时自动回滚并触发 AI 编译修复。
- **分布式算力与空闲安全自动更新**：支持 SSH 多节点算力调度、一键自动重新部署，以及在后台与委托任务空闲时自动校验下载并覆盖升级。

---

## 下载与安装

前往 [GitHub Releases](https://github.com/LtSeed/Mekainism/releases/latest) 下载最新版本（**v3.2.1**）：

| 发行文件 | 适用场景 | 说明 |
|---|---|---|
| `Mekainism-3.2.1-win-x64-Setup.exe` | **推荐（Windows 安装向导）** | 自包含全量安装包，支持**完整安装 / 精简安装 / 自定义勾选内置标准件库与 CNC 刀具库**，自动检测旧版本并安全清理残留覆盖升级 |
| `Mekainism-3.2.1-win-x64-Portable.zip` | 绿色便携版 | 解压后直接运行 `Mekainism.exe`，无需管理员权限 |
| `SHA256SUMS.txt` | 完整性校验 | 发行文件的 SHA-256 校验值 |

> 独立标准件扩展包（3,007 项）与 CNC 刀具扩展包（16 大类）已内置于安装包可选组件中，也可在 [v3.0.0 Release](https://github.com/LtSeed/Mekainism/releases/tag/v3.0.0) 按需单独下载并解压至 `%USERPROFILE%\.3dm4j-studio\standard-packages\dropins\` 或 `tool-packages\dropins\`。

### 安装与升级说明
- **系统要求**：Windows 10 / 11 (x64)，建议 16 GB 以上内存、支持 OpenGL 3.3+ 显卡；无需预装 Java 或任何运行库。
- **覆盖升级机制**：运行新版 `Setup.exe` 时会自动检测本机已安装版本与目录，关闭占用进程并清理旧版 `lib/`、`native/`、`bin/`、`tools/` 残留；所有工程、设置、AI 配置与自定义插件均存储在 `%USERPROFILE%\.3dm4j-studio\` 中，升级过程完整保留。
- **应用内检查更新**：打开 Mekainism，点击顶部菜单「**关于 → 检查更新…**」即可自动检测、校验下载并在空闲时无缝安装。

---

## 版本记录

### v3.2.1 (2026-12-17)
- **全开源工程 3D 格式与 STEP 分版本支持**：支持 21 种开源/开放 3D 工程格式双向导入导出（STEP 5 版本 / STEPZ / IGES / BREP / STL / 3MF / AMF / OBJ+MTL / GLB / glTF / PLY / OFF / VRML / X3D / COLLADA / VTK / Gmsh MSH / DXF 3D / OpenSCAD），STEP 原生支持区分导出与自动识别 AP242 / AP214 IS / AP214 DIS / AP214 CD / AP203。
- **标准件孔底麻花钻圆锥可选建模**：螺钉内六角孔与盲螺纹孔新增 118° 麻花钻圆锥建模开关（默认不选）。
- **曲面分界线光照与纹理断裂修复**：新增曲面周期缝平滑法线焊接与 $C^2$ 连续三平面微纹理混合，消除圆柱、螺纹、齿轮曲面分界线的光照与纹理断层。

### v3.2.0 (2026-12-16)
- **IDEA 风格右侧插件系统与全量外置语言包**：新增独立 `URLClassLoader` 插件热安装/启停/卸载、右侧插件边栏与停靠面板（内置 BOM 与柔体统计插件支持缓存与编译双路径自动同步），以及 100% 键值对齐的 `zh-CN` / `en-US` 外置语言包。
- **柔性体、分层铜丝线缆端子与 PBR 微纹理**：新增线缆/塑料/泡沫柔性体建模与柔性配合、B 样条双切向把手与方程线缆向导、7 股铜丝分层建模、10+ 端子库悬停高清渲染及右键表面微纹理开关。
- **轴承专项动力学与重力场柔体动画**：支持轴承滚子纯滚动（FTF/BSF）、保持架面面随动、内外圈各自自由及正反向非对称轴向承力特性；支持重力场配置驱动线缆真实摆动。
- **3D 草图主次剖面、原生视频多模态与体验修复**：3D 草图始终贴图全部被切零件剖面（选中实线、其余虚线）并保留基准面以下实体；支持视频 Token 直传、标准件插入 AI 编译自修复、左侧面板脱出空白修复与官方交互主页上线。

### v3.0.0 (2026-12-15)
- 新增 3,007 项工业标准件 JAR（2,388 外观接口 + 619 内部机械构造）与 3,007 个唯一矢量图标、16 大类 CNC 刀具库、三级分类与 1,017 家规范厂商双索引、覆盖升级安装包及应用内检查更新。

---

## 问题反馈与许可
- **问题反馈**：通过 [GitHub Issues](https://github.com/LtSeed/Mekainism/issues/new/choose) 提交缺陷报告、功能建议或标准件/厂商/CNC 刀具补充申请（或在软件内点击「**关于 → 反馈**」直达）。
- **公测许可说明**：Mekainism 当前处于**公开测试（Public Beta）**阶段，公测期间全功能免费使用；**正式版发布后公测版许可即告停止**，软件会在检查更新时自动提示并引导升级至正式版本。
- 软件内部使用的 Open CASCADE Technology (OCCT 8.0.2, LGPL-2.1 with OCCT Exception)、Manifold (4.1.0, Apache-2.0) 及其他开源组件许可详见软件内「关于 → 第三方开源许可声明」及安装包内 `legal/` 目录。
