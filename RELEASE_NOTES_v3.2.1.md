## Mekainism v3.2.1 正式发布

### 本次更新内容
1. **全开源工程 3D 格式双向导入导出与 STEP 分版本支持**
   - **STEP 协议分版本导出与导入识别**：原生 OCCT 8.0.2 支持区分导出 **STEP AP242**（`ISO 10303-242`，默认推荐）、**STEP AP214 IS**、**STEP AP214 DIS**、**STEP AP214 CD** 与 **STEP AP203**，以及 GZip 压缩的 **STEPZ（`.stpz`）**；导入界面自动识别并显示 STEP 文件协议版本。
   - **21 种开源 / 开放标准 3D 工程格式全覆盖**：支持 `STEP`（5 版本）、`STEPZ`、`IGES`、`OpenCASCADE B-Rep (.brep)`、`STL 二进制/ASCII`、`3MF`、`AMF`、`Wavefront OBJ + MTL`、`glTF 2.0 (.glb / .gltf)`、`Stanford PLY 二进制/ASCII`、`OFF`、`VRML 2.0 (.wrl)`、`X3D`、`COLLADA (.dae)`、`VTK (.vtk)`、`Gmsh MSH (.msh)`、`DXF 3D (.dxf)`、`OpenSCAD (.scad)` 与只读 HTML 三维网格预览网页。
2. **标准件（螺钉内六角孔 / 盲螺纹孔）孔底麻花钻圆锥可选建模**
   - 在内六角圆柱头螺钉（DIN 912 / GB 70.1 / ISO 4762）、沉头螺钉、内六角紧定螺钉（ISO 4026–4029 / DIN 913）及内螺纹圆柱销等标准件中新增「**建模孔底麻花钻圆锥（118° 钻尖，默认不选）**」选项，按需还原钻削/冷镦加工孔底圆锥，默认保持平底。
3. **修复曲面分界线光照与纹理断裂**
   - 在网格离散阶段新增 O(V) 空间哈希平滑法线缝合（仅对夹角 ≤ 28° 的圆柱 0°/360° 周期缝、螺纹螺旋面与齿轮渐开线相邻曲面边界进行法线连续化，严格保留 90°/45° 机械棱边与倒角锐度）。
   - 优化片元着色器三平面微纹理混合权重为 $C^2$ 连续四次权重并平滑环境光地平线过渡，彻底消除圆柱、螺纹、齿轮等曲面分界处的光照与纹理断裂线。

### 发行文件说明
- `Mekainism-3.2.1-win-x64-Setup.exe`：Windows x64 自包含安装向导（推荐，自动检测旧版本覆盖升级）
- `Mekainism-3.2.1-win-x64-Portable.zip`：Windows x64 绿色免安装便携版
- `SHA256SUMS.txt`：发行文件 SHA-256 完整性校验清单

> **官方在线交互主页（60 FPS 功能短片 + 网页实时 3D 沙盒）**：https://ltseed.github.io/Mekainism/
