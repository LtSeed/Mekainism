# Mekainism

> **AI 驱动的下一代参数化三维机械 CAD、标准件与工程仿真工作台**  
> 基于 **OpenCASCADE (OCCT 8.0.2)** 精确 B-Rep 与 **Manifold 4.1.0** 快速水密网格双几何内核 · 开箱即用（内置 JDK 17 + 48 项原生 OCCT 库 + OpenCode 智能引擎）

[![Latest Release](https://img.shields.io/github/v/release/LtSeed/Mekainism?style=flat-square&color=0ea5e9)](https://github.com/LtSeed/Mekainism/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11%20x64-2563eb?style=flat-square)](#安装与升级)
[![Standard Parts](https://img.shields.io/badge/Standard%20Parts-3%2C007%20JARs-10b981?style=flat-square)](#内置即插即用生态)
[![CNC Tooling](https://img.shields.io/badge/CNC%20Tooling-16%20Categories%20%2F%201%2C483%20Tools-f59e0b?style=flat-square)](#内置即插即用生态)

---

## 核心特性

### 1. 双内核三维参数化 CAD 工作台
- **精确 B-Rep + 快速网格双引擎**：集成 OpenCASCADE 8.0.2 与 Manifold 4.1.0，支持参数化实体特征、3D 草图、自定义基准面、实时剖面视图与高性能异步增量重建。
- **代码 / DSL / 交互三模态协同（Hybrid Mode）**：支持 Java 参数化源码、`model.3dm.dsl` 声明式建模与 3D 视口交互向导双向联动。
- **规范工程图与产品级渲染**：自动生成符合机械制图标准的投影视图、局部剖视与尺寸标注，并支持精细化产品摄影渲染。

### 2. 3,007 项即插即用工业标准件库（3,007 个独立矢量图标）
- **双深度建模体系**：
  - **2,388 项外观与接口包络标准件**：含圆角/倒角、分层多材质（如 7 股精细铜丝线缆）、简化热与动力学代理参数。
  - **619 项内部机械与热构造多体建模件**：覆盖滚珠丝杠、减速器、柱塞泵、阀组、电主轴、换热与电池模组等 18 类核心机械内部构造。
- **大类 → 中类 → 小类 三级高速索引**：15 大类（`I01`–`I15`）细分约 80 个语义中类，按类型与按厂商（已清洗归一为 1,017 家规范厂商）双索引切换毫秒级响应。
- **标准 JAR 热插拔协议**：将第三方或自研标准件 `.jar` 直接拖入界面或放入 `%USERPROFILE%\.3dm4j-studio\standard-packages\dropins\` 即可自动识别与加载。

### 3. 16 大类即插即用 CNC 刀具库与 8 轴可加工性检查
- 内置 `T01`–`T16` 共 **16 大类 / 216 系列 / 1,483 把刀具 / 153 套刀柄**，全部配备独立技术线框矢量图标。
- 支持 CNC DFM 可加工性检查、干涉避让分析与刀路预览，并支持向 `%USERPROFILE%\.3dm4j-studio\tool-packages\dropins\` 热插拔扩展自定义商业刀具包。

### 4. AI 智能建模引擎、多物理场仿真与分布式算力
- **内置 OpenCode 智能引擎 + 多级路由**：支持快速操作模型与 Orchestrator 多级思考路由、外部 CLI Harness 切换，支持由 PDF 手册/图纸/STEP 辅助构建标准件与装配体。
- **后台任务中心与 SSH 远程委托算力**：支持甘特图任务调度、多节点 SSH 一键部署与远程构建委托。
- **自动更新与静默安全升级**：菜单栏「**关于 → 检查更新…**」自动检测本仓库最新 Release，完成 SHA-256 校验下载，并在**确认当前无运行中的后台任务与委托任务后**自动启动覆盖升级并重启工作台。

---

## 下载与安装

前往 [GitHub Releases](https://github.com/LtSeed/Mekainism/releases/latest) 下载最新版本：

| 发行文件 | 适用场景 | 说明 |
|---|---|---|
| `Mekainism-3.0.0-win-x64-Setup.exe` | **推荐（Windows 安装向导）** | 自包含全量安装包，支持**完整安装 / 精简安装 / 自定义勾选内置标准件库与 CNC 刀具库**，自动检测旧版本并安全清理残留覆盖升级 |
| `Mekainism-3.0.0-win-x64-Portable.zip` | 绿色便携版 | 解压后直接运行 `Mekainism.exe`，无需管理员权限 |
| `Mekainism-StandardParts-3007-v3.0.0.zip` | 独立标准件扩展包 | 供精简安装用户按需解压至 `%USERPROFILE%\.3dm4j-studio\standard-packages\dropins\` |
| `Mekainism-CncTools-16Cat-v3.0.0.zip` | 独立 CNC 刀具扩展包 | 供精简安装用户按需解压至 `%USERPROFILE%\.3dm4j-studio\tool-packages\dropins\` |
| `SHA256SUMS.txt` | 完整性校验 | 所有发行文件的 SHA-256 校验值 |

### 安装与升级说明
- **系统要求**：Windows 10 / 11 (x64)，建议 16 GB 以上内存、支持 OpenGL 3.3+ 显卡；无需预装 Java 或任何运行库。
- **覆盖升级机制**：运行新版 `Setup.exe` 时会自动检测本机已安装版本与目录，关闭占用进程并自动清理旧版 `lib/`、`native/`、`bin/`、`tools/` 残留，避免新旧 JAR 类冲突；您的所有工程、设置、AI 配置与自定义插件均存储在 `%USERPROFILE%\.3dm4j-studio\` 中，升级过程完整保留。
- **应用内检查更新**：打开 Mekainism，点击顶部菜单「**关于 → 检查更新…**」（或在「关于 Mekainism」弹窗点击「检查更新…」）即可自动检测、校验下载并在空闲时无缝安装。

---

## 版本记录

### v3.0.0 (2026-12-15)
- **标准件大版本跃升**：新增并验收全部 **3,007 项**工业标准件 JAR（2,388 项 V2 外观接口多材质件 + 619 项内部机械与热构造件），逐项生成 **3,007 个 100% 唯一矢量图标**并嵌入 JAR。
- **CNC 刀具库体系**：新增 **16 大类（T01–T16）** 即插即用 CNC 刀具与刀柄 JAR 包（216 系列唯一矢量图标 / 1,483 把刀具 / 153 套刀柄）。
- **供应商浏览性能与三级分类重构**：新增「大类 → 中类 → 小类」三级导航，全异步并发加载 + O(1) 二级索引 + 厂商分页懒加载弹窗，按厂商索引渲染提速至 **19 ms**；全量清洗并归并 280 个中英文分裂/重复厂商名。
- **安装包升级**：支持**可选勾选内置标准件库 / CNC 刀具库**，补齐旧版本检测、弹窗确认、进程清理与旧 `lib/`/`native/` 残留自动清理覆盖升级。
- **应用内自动更新**：在「关于」菜单与弹窗新增「检查更新…」，自动拉取 GitHub Release、校验 SHA-256，并在后台任务与委托任务全部空闲时自动启动安装与重启。

---

## 问题反馈与标准件补充
- 请通过本仓库 [GitHub Issues](https://github.com/LtSeed/Mekainism/issues/new/choose) 提交结构化反馈（或在软件内点击「**关于 → 反馈**」直达）：
  - **🐛 缺陷报告 (Bug Report)**：建模错误、UI 异常、工程图或安装更新问题
  - **💡 功能建议 (Feature Request)**：新功能构想与工作流/快捷键优化
  - **🔩 标准件 / 厂商 / CNC 刀具补充申请**：申请新增工业大厂、标准件小类、内部构造件或商用刀具系列
  - **⚡ 卡顿 / 崩溃 / 几何内核异常**：性能瓶颈、闪退或重建异常上报
- 提交前建议点击软件内「**关于 → 反馈 → 复制当前环境诊断信息**」，一键粘贴版本与系统环境以加速定位。

## 许可与致谢
- **公测许可说明**：Mekainism 当前处于**公开测试（Public Beta）**阶段，公测期间全功能免费使用（无需激活码、无功能限制）；**正式版发布后公测版许可即告停止**，软件会在检查更新时自动提示并引导您无缝升级至正式版本。
- 本仓库用于发布 Mekainism 桌面工作台官方发行包、独立扩展包与版本说明。
- 软件内部使用的 Open CASCADE Technology (OCCT 8.0.2, LGPL-2.1 with OCCT Exception)、Manifold (4.1.0, Apache-2.0) 及其他开源组件许可详见软件内「关于 → 第三方开源许可声明」及安装包内 `legal/` 目录。
