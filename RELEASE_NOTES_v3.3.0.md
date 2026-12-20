## Mekainism v3.3.0 发布说明

### 核心更新内容

1. **Agent-Native 无头会话、23 工具 MCP 服务与七维签核门禁**
   - **Headless 会话与批处理签核**：新增 `HeadlessProjectSession` 与 `HeadlessBatchSignoffRunner`，支持在不启动 Swing GUI 的服务器或 CI 环境中完成工程加载、参数修改、增量重建、干涉检查、仿真与交付物导出。
   - **内置 MCP Server（23 项工具）**：新增 `MekainismMcpServer` 与 `MekainismMcpToolRegistry`，将建模、装配、查询、检查、仿真、工程图与签核能力统一暴露为标准 MCP 工具接口。
   - **七维工程签核门禁（7D Signoff Gate）**：新增 `EngineeringSignoffGate` 及 HTML 签核证书渲染器，覆盖拓扑有效性、语义参数图与防护、公差配合与运动、干涉与仿真收敛、制造可达性、工程图合规性及供应链 BOM 证据链。

2. **机械语义参数图（MechParam）、6D 特征索引与封装防火墙**
   - 新增 `MechParam`、`SemanticParameterGraph`、`SemanticRefResolver` 与 `MechPartBuilder` / `MechShaftBuilder` / `MechAssemblyBuilder` 高层语义建模 API，支持参数角色、刚度/约束来源与公差/GD&T 语义绑定。
   - 新增 6D 特征关联索引、规则突变引擎与 L3 封装防火墙审计（`CadEncapsulationAuditor`），防止底层几何原语直接泄露破坏参数化可维护性。

3. **3-2-1 自动化夹具闭环与铸造壳体双轨 DFM**
   - **3-2-1 自动化夹具设计管线**：新增 `Datum321Selector`、`ParametricFixtureGenerator`、`FixtureToolpathClearanceChecker`、`FixtureClampingDistortionChecker` 与 `FixtureDeliverableExporter`，贯通基准选择、参数化夹具生成、刀路避让、夹紧变形校验与交付导出。
   - **5 层由内而外铸造壳体（`CAST_HOUSING`）**：支持 `CAST_HOUSING` 与 `AS_CAST_EXEMPT` 双轨 DFM 闭环检查，兼顾机加工面与非加工铸造表面工艺规范。

4. **全新品牌图标、双色字标与三维模型铭牌同步**
   - 全量替换桌面程序窗口图标、原生启动器/卸载器 `.ico`、安装向导高分屏插画、启动闪屏、首次配置向导与关于页为新版单刀盲切皇冠 **M** 图标与 `Mekainism`（`ai` 橙色高亮）双色字标。
   - 同步重新渲染官网 40:1 二级斜齿减速机 261 件首版模型的箱盖铭牌丝印视频，并重写公开仓库 README。

5. **工业接插件与物理接口几何模型批量校正**
   - 依据原厂 STEP / 客户工程图持续补齐并验证 Molex（Pico-Lock / Pico-Clasp / 530470660 / 455860005）、Amphenol（10174480 / 132135RP）、JST RCY（SYR-02T）、AVX（9155-300 / 9155-400 / 9155-900）、Mill-Max（380 / 806）、ATX 24P / EPS12V 4P、GT016SG、DB25 等接口的落板孔位、极化防呆、焊脚与对端干涉校验。

---

### 发行文件说明

- `Mekainism-3.3.0-win-x64-Setup.exe`：Windows x64 自包含安装向导（推荐，自动检测旧版目录并保留 `%USERPROFILE%\.3dm4j-studio\` 用户数据完成覆盖升级）
- `Mekainism-3.3.0-win-x64-Portable.zip`：Windows x64 免安装绿色便携版（解压后运行 `Mekainism.exe`）
- `SHA256SUMS.txt`：发行文件 SHA-256 完整性校验清单

> **官方交互主页**：https://ltseed.github.io/Mekainism/
