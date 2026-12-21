<div align="center">
  <img src="docs/assets/icons/mekainism.svg" width="68" height="68" alt="Mekainism Logo">
  <h1>Mekainism</h1>
  <p><strong>新时代机械工程师的三维模型 Harness</strong></p>
  <p>
    <a href="https://ltseed.github.io/Mekainism/">官方交互主页</a> ·
    <a href="https://ltseed.github.io/Mekainism/#sandbox">在线三维实验场</a> ·
    <a href="https://ltseed.github.io/Mekainism/#reducer">261 件减速机剖面</a> ·
    <a href="https://github.com/LtSeed/Mekainism/releases/latest">下载桌面版</a> ·
    <a href="https://github.com/LtSeed/Mekainism/issues/new/choose">问题反馈</a>
  </p>
  <p>
    <a href="https://github.com/LtSeed/Mekainism/releases/latest"><img src="https://img.shields.io/github/v/release/LtSeed/Mekainism?style=flat-square&label=Release&color=ff692e" alt="Latest Release"></a>
    <a href="#下载与安装"><img src="https://img.shields.io/badge/Platform-Windows%2010%2F11%20x64-1e293b?style=flat-square" alt="Platform"></a>
    <a href="#核心架构"><img src="https://img.shields.io/badge/Kernel-OCCT%208.0.2%20%2B%20Manifold%204.1.0-0f766e?style=flat-square" alt="Dual Kernel"></a>
    <a href="#核心架构"><img src="https://img.shields.io/badge/Standard%20Parts-3%2C007%20JARs-2563eb?style=flat-square" alt="Standard Parts"></a>
  </p>
</div>

Mekainism 将大语言模型接入 **OpenCASCADE (OCCT 8.0.2)** 精确 B-Rep 与 **Manifold 4.1.0** 水密网格双几何内核，结合 **三维空间草图 ⇄ Java ⇄ `.3dm.dsl` 双向建模** 与 **3,007 项标准件底座**，直接产出特征树完整、运动学可求解、支持 Git 版本回放并可导出国标工程图的参数化机械装配体。

<p align="center">
  <a href="https://ltseed.github.io/Mekainism/">
    <img src="docs/assets/images/drive.webp" width="100%" alt="40:1 二级斜齿减速机（261 个零件，首版生成未做手工修模）">
  </a>
</p>

> **实测样本：40:1 二级斜齿减速机（261 个零件，首版直出未经手工修模）**<br>
> 原始输入提示词：`“一个二级斜齿轮减速机构，要求做出来就能使用，所有要求打到行业标准水平，包含所有必要的特征与机构，例如油孔和油尺等。减速比40，输入1KNM，100rpm额定，设计寿命8年”`<br>
> 两级真实齿数比 `(168 ÷ 25) × (125 ÷ 21) = 40` · 单次建模费用 **$1.50**（`GPT-6.2 Sol`）· 可在[官方主页](https://ltseed.github.io/Mekainism/)观看 22 秒拆盖啮合短片并拖动检视三轴中心剖面。

---

## 为什么机械设计需要三维模型 Harness

- **确定性几何编译校验**：以精确 B-Rep 拓扑内核与参数化代码编译器承接模型输出，每一处草图截面、特征扫掠与布尔运算均经过几何有效性检验；遇到编译或装配异常时自动回滚安全快照并触发定向自修复。
- **全特征可编辑与 Git 版本追溯**：所有零件与装配约束均落地为可读的 Java 参数化源码或声明式 `model.3dm.dsl` 特征树，支持跨零件 `xxRef` 参数联动、三维视口与代码双向同步，以及 Git 分支管理与历史提交三维回放。
- **面向真实选型与制造交付**：直接调用真实厂商规格标准件、刚柔混合配合约束、齿轮/轴承传动关系与 CNC 刀具干涉规则，产出可交付外协加工的分版本 STEP 模型与带公差剖视的国标机械工程图。

---

## 核心架构

### 1. 三维视口 ⇄ Java ⇄ DSL 双向同步（Hybrid CAD）
- **三维空间约束草图**：直接在工件表面或自定义基准面上绘制约束草图；装配体剖切编辑时自动保留基准面以下实体，将当前编辑零件渲染为**实线主剖面**、其余被切邻件渲染为**虚线参考剖面**。
- **图素与源码双向定位**：交互拖拽或尺寸修改即时回写 Java / `.3dm.dsl` 源码并增量重建；在视口右键点击任意曲面、边线或顶点即可反向跳转至对应定义代码行。
- **防腐化重构与 Git 回放**：内置后台代码重构队列以保持参数结构整洁，原生支持 Git 提交对比与任意历史节点的三维模型回放。

### 2. 多模型分级路由与三维图素指代（AI Harness）
- **任务级模型与思考深度路由**：支持同时接入多家大模型服务商（OpenAI / Claude / Gemini / DeepSeek / GLM / Qwen / 本地 Ollama 等），将局部改尺寸、整机架构推理、后台代码净化与编译异常修复分别指派给合适的模型与思考预算。
- **视口直接圈选与多模态上下文**：支持用 3D 画笔在模型表面涂抹圈出轴承孔，或按住 `Ctrl` 跨零件多选曲面与边线指代修改位置；支持直传 STEP 模型做逆向参数化转译，并可附带 PDF 工程图、图片与机构运动视频（`mp4` / `webm` 原生视频 Token）。

### 3. 双几何内核与 3,007 项标准件底座
- **OCCT 8.0.2 + Manifold 4.1.0**：兼顾精确 NURBS/B-Rep 实体拓扑与高速水密网格布尔运算，配合多级拓扑与 GPU VBO 缓存缩短大型装配体的增量编译耗时；采用周期缝法线平滑焊接与 C² 三平面微纹理混合，支持按需开关表面粗糙度（`Ra`）微纹理。
- **3,007 项即插即用标准件**：覆盖 15 大类、约 80 中类及 **1,017 家规范厂商**双索引，包含 2,388 项多材质外观接口件与 **619 项完整内部机械/热构造多体件**，每项均配独立矢量图标，支持 `.jar` 扩展包热插拔。
- **柔性体与分层铜芯线束**：支持线缆、硅胶、塑料、泡沫等柔性对象建模与柔性配合；线束向导提供 XT60、M12、SMA、DT、RV、JST、VE 等 10+ 类端子库（支持悬停三维高清预览）、B 样条双切向把手/参数方程布线及 7 股绞合紫铜丝分层建模。

### 4. 机构运动学、产线节拍与多物理场仿真
- **自由度拖拽与传动求解**：支持视口抓手直接拖拽试动装配机构，自动推导齿轮系传动比、闭环连杆运动及轴承专项动力学（滚子无滑移纯滚动 FTF/BSF、保持架按节圆与球径比随动、内外圈独立自由度与正反向非对称轴向承力校核）。
- **产线编排与多物理场校核**：内置事件驱动的多轨时间轴用于工业产线节拍编排（分度、检测分拣、运动曲线采样引用）；集成静力学、Chrono 多体动力学、任意方向重力场（`0g / 1g / 2g`）柔体悬链摆动、热/流分析、动画全程干涉碰撞采样与参数寻优。

### 5. SSH 分布式算力与甘特图任务调度
- **快照隔离异步队列**：重型装配网格细分、物理场求解、全程碰撞扫掠与多目标参数寻优均在独立快照队列中运行，避免阻塞主视口交互建模。
- **跨机器算力扩展**：支持通过 SSH（含跳板机）连接局域网工作站或远端 Linux / Windows 服务器，一键自动部署运行环境并分发计算任务，60fps 甘特图面板实时展示多节点排期与执行耗时。

### 6. DFM 制造检查、国标工程图与 21 种三维格式互通
- **1,483 把 CNC 刀具与可制造性检查**：内置 `T01`–`T16` 共 16 大类、216 系列、1,483 把 CNC 刀具与 153 套刀柄几何参数，支持 8 轴机加工干涉/DFM 检查及 3D 打印自动排盘。
- **国标工程图与多格式交付**：自动生成含投影、剖视、简化螺纹、表面粗糙度与尺寸公差标注的国标机械工程图；双向支持 **21 种开放三维工程格式**（STEP 原生区分并识别 `AP242` / `AP214 IS` / `AP214 DIS` / `AP214 CD` / `AP203`，以及 `STEPZ`、`IGES`、`BREP`、`3MF`、`STL`、`OBJ+MTL`、`GLB`、`glTF`、`PLY`、`COLLADA`、`Gmsh MSH`、`VTK`、`DXF 3D`、`OpenSCAD` 等），并可导出保护源码知识产权的混淆几何 `.jar`。

---

## 插件 SDK 与外置语言包

Mekainism 采用独立 `URLClassLoader` 隔离的插件架构，所有工具面板统一停靠于工作台右侧边栏（内置装配 BOM 统计与柔体信息面板）。开发者可在软件内直接生成 Java 插件模板工程，通过 `mekainism-plugin.json` 注册菜单、右侧停靠面板、设置页与语言包，编译为 `.jar` 后无需重启即可热加载启用：

```java
public final class BomAuditPlugin implements MekainismPlugin {
    @Override
    public void onActivate(PluginContext ctx) {
        ctx.addModelBuildListener((project, doc) ->
            ctx.log("Rebuilt " + project.name() + " on Mekainism " + ctx.hostVersion()));
    }
}
```

界面文本采用 100% 键值对齐的外置语言包机制，内置 `zh-CN` 与 `en-US` 双语资源，支持导出完整翻译模板并通过第三方语言包或插件动态扩展新语种。

---

## 下载与安装

<!-- LATEST_RELEASE:START -->
前往 **[GitHub Releases](https://github.com/LtSeed/Mekainism/releases/latest)** 获取最新桌面发行版（当前最新公测发行版：**v3.3.4**）：

| 发行文件 | 适用场景 | 说明 |
| --- | --- | --- |
| [`Mekainism-3.3.4-win-x64-Setup.exe`](https://github.com/LtSeed/Mekainism/releases/download/v3.3.4/Mekainism-3.3.4-win-x64-Setup.exe) | **Windows 安装向导（推荐）** | 自包含安装包，支持**完整安装 / 精简安装 / 自定义勾选内置标准件库与 CNC 刀具库**，自动识别已安装目录并清理旧版运行库残留完成覆盖升级 |
| [`Mekainism-3.3.4-win-x64-Portable.zip`](https://github.com/LtSeed/Mekainism/releases/download/v3.3.4/Mekainism-3.3.4-win-x64-Portable.zip) | **免安装便携版** | 解压后直接运行 `Mekainism.exe`，无需管理员权限 |
| [`SHA256SUMS.txt`](https://github.com/LtSeed/Mekainism/releases/download/v3.3.4/SHA256SUMS.txt) | **完整性校验** | 发行包对应的 SHA-256 校验值 |
<!-- LATEST_RELEASE:END -->

### 运行环境与数据目录
- **系统环境**：Windows 10 / 11 (x64)，建议 16 GB 以上内存及支持 OpenGL 3.3+ 的独立或集成显卡；安装包已内置 JDK 17、48 项原生 OCCT 动态库与智能建模运行时，无需额外配置 Java 或编译环境。
- **用户数据隔离**：本地工程配置、大模型路由密钥、自定义标准件分类与第三方插件均独立保存在 `%USERPROFILE%\.3dm4j-studio\` 下，覆盖升级主程序时完整保留；卸载向导支持按需勾选保留或清理个人配置。
<!-- RELEASE_NOTES_LINKS:START -->
- **版本更新日志**：详见仓库内 [v3.3.4 更新说明](RELEASE_NOTES_v3.3.4.md)、[v3.3.0 更新说明](RELEASE_NOTES_v3.3.0.md)、[v3.2.1 更新说明](RELEASE_NOTES_v3.2.1.md)、[v3.2.0 更新说明](RELEASE_NOTES_v3.2.0.md) 与 [v3.0.0 更新说明](RELEASE_NOTES_v3.0.0.md)，或在软件顶部菜单点击「**关于 → 检查更新…**」在线升级。
<!-- RELEASE_NOTES_LINKS:END -->

---

## 问题反馈与许可说明

- **缺陷反馈与需求建议**：欢迎通过 [GitHub Issues](https://github.com/LtSeed/Mekainism/issues/new/choose) 提交缺陷报告、功能建议，或申请补充特定行业标准件、规范厂商与 CNC 刀具型号（软件内点击「**关于 → 反馈…**」可直达）。
- **公测版许可**：Mekainism 当前处于公开测试（Public Beta）阶段，公测期间全部功能免费开放；正式版发布后公测版许可停止，届时可通过软件内检查更新引导升级至正式版本。
- **第三方开源组件声明**：软件内部集成的 Open CASCADE Technology（OCCT 8.0.2, LGPL-2.1 with OCCT Exception）、Manifold（4.1.0, Apache-2.0）及其他第三方开源组件完整许可文本，详见软件内「**关于 → 第三方开源许可声明…**」及安装目录下的 `legal/` 文件夹。
