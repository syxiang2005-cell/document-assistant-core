# 纸间 · 在线文档助手

**[打开互动体验 ↗](https://syxiang2005-cell.github.io/document-assistant-core/)　·　[直接试任务看板](https://syxiang2005-cell.github.io/document-assistant-core/#tasks)　·　[打开海报编辑器](https://syxiang2005-cell.github.io/document-assistant-core/#design)　·　[下载离线版](https://github.com/syxiang2005-cell/document-assistant-core/raw/refs/heads/main/docs/index.html)**

报名人数从 24 增加到 30，读者应该什么时候看到新名额？谁来调整茶饮预算？海报是否已经改好？在这个虚构的「周末读书会」里，你可以亲手走完从改稿到发布、分工和交付的过程。

**我的职责**　独立负责原产品的需求梳理、交互设计、前后端开发、测试与上线。这个仓库以 12.25 版为基础，公开可复用的核心模块，并为访客重新设计了免登录的本地体验。

[![打开在线体验。左侧是项目目录，中间是活动草稿，右侧是名额变更建议和讨论。](./playground/preview.png)](https://syxiang2005-cell.github.io/document-assistant-core/)

## 用 90 秒看懂一次发布

1. **审稿**　进入[活动方案](https://syxiang2005-cell.github.io/document-assistant-core/#doc)，接受右侧「24 个名额 → 30 个名额」的建议。此时草稿是 30，切到「阅读」仍是 24。
2. **发布**　切回「编辑」，点击「发布更新」。阅读版变为 30。打开「版本记录」恢复 V1，读者仍看到 V2，直到再次发布。
3. **换一个身份**　打开「分享预览」，选择「修订」。受邀人能提出文字替换建议，不能直接发布。返回管理人，再把有效期设为「已过期」，观察访问结果。
4. **核对成本**　打开[经费预算](https://syxiang2005-cell.github.io/document-assistant-core/#sheet)，把茶饮数量从 24 改为 30。示例预算从 **918 元变为 990 元**。打开[数据洞察](https://syxiang2005-cell.github.io/document-assistant-core/#insights)，按类别或项目核对增量。

所有修改仅存在当前浏览器。不同文件间的名额和预算需手动核对。点击「重置示例」可重新体验。桌面浏览器适合拖动画板和对照多个视图。

## 同一个项目里的七个入口

| 入口 | 可以亲手做什么 | 设计取舍 |
| --- | --- | --- |
| [活动方案](https://syxiang2005-cell.github.io/document-assistant-core/#doc) | 改标题、引用和列表，发评论、提修订、恢复旧稿 | 自动保存与对外发布分开，作者可以放心试改 |
| [任务排期](https://syxiang2005-cell.github.io/document-assistant-core/#tasks) | 拖动看板卡片，切到表格、卡片、日历或甘特图，搜索负责人 | 五种视图共用一组记录，日历看截止日，甘特图看起止区间 |
| [经费预算](https://syxiang2005-cell.github.io/document-assistant-core/#sheet) | 增删明细、修改数量与单价、导出 CSV | 用固定小计公式展示表格联动，避免重复录入 |
| [数据洞察](https://syxiang2005-cell.github.io/document-assistant-core/#insights) | 切换分类口径，对比金额与占比 | 每次打开都从预算明细重新汇总 |
| [灵感画板](https://syxiang2005-cell.github.io/document-assistant-core/#board) | 增加便签、拖动图形、对齐和整理想法 | 允许先自由排布，再组织信息 |
| [海报设计](https://syxiang2005-cell.github.io/document-assistant-core/#design) | 改文字、尺寸与颜色，调整图层顺序，导出 SVG | 设计稿与画板共用图层操作 |
| [报名原型](https://syxiang2005-cell.github.io/document-assistant-core/#prototype) | 改写按钮和成功提示，点击模拟报名 | 用两种页面状态验证流程，不收集报名信息 |

| [任务排期 · 点击体验](https://syxiang2005-cell.github.io/document-assistant-core/#tasks) | [海报设计 · 点击体验](https://syxiang2005-cell.github.io/document-assistant-core/#design) |
| --- | --- |
| [![按任务状态分组的看板](./playground/tasks.png)](https://syxiang2005-cell.github.io/document-assistant-core/#tasks) | [![可拖动图层的活动海报](./playground/design.png)](https://syxiang2005-cell.github.io/document-assistant-core/#design) |

## 产品设计与工程实现

原应用使用 JavaScript、Tiptap、Univer、Vite、Node.js 与 SQLite。公开体验页使用原生浏览器 API 和精选业务模块，构建后为一个独立 HTML 文件，无运行时第三方依赖。

| 需要解决的问题 | 公开实现 |
| --- | --- |
| 有人改动前文后，原先的建议还指向哪段文字？ | [修订与引用定位](./revision-model.mjs)校验原文、范围和重叠。体验页只自动接受能唯一定位到单一文本节点的建议，冲突时提示人工核对。 |
| 插入行、重排记录或选择设计图层后，如何标识评论对象？ | [评论目标模型](./comment-target.js)按内容类型处理坐标、记录和图层标识。[命令行示例](./demo.mjs)演示 B3 随插入操作移至 B4。 |
| 如何从一份数据得到多种展示？ | [视图筛选与排序](./data-model.js)、[字段计算](./work-fields.js)和[分组聚合](./insight-model.js)分别处理记录、公式和指标。 |
| 拖动图形时，如何对齐边缘或中心？ | [图层模型](./studio-model.js)按缩放比例计算吸附容差。另附[批量排布](./studio-tidy.js)、[可视区域判断](./studio-viewport.js)与[画板几何](./board-model.js)。 |

继续阅读 [编辑器与五种视图](./EDITING.md) · [分享与权限设计](./SHARING.md) · [核心算法笔记](./DESIGN.md)

## 公开版的范围

- **真实可操作**　单浏览器编辑、草稿与版本快照、修订、评论、任务视图、费用计算、画布操作和文件导出。示例和图片均来自独立体验版。
- **模拟交互**　身份、权限、有效期和报名状态用于演示产品规则。有效期选项只模拟有效或过期，不会向其他人发送链接。没有多人实时同步或云端存储。
- **原应用扩展**　多级项目、服务端鉴权与协作、完整办公文件导入导出、插件与素材管理等未接入公开环境。请使用示例信息体验。

## 本地运行

下载 [docs/index.html](./docs/index.html) 后用浏览器打开即可。若浏览器展示源码，请将原始文件另存为 HTML。浏览器限制本地存储时，修改可能只在本次打开期间有效。

修改 [体验页源码](./playground/) 后，可在仓库根目录使用 Node.js 24 或更高版本运行下列命令，无需安装依赖。

```sh
node playground/build.mjs
node demo.mjs
node --test
```

第一条命令生成单文件体验页。第二条命令在内存数据库中演示修订、评论定位与字段计算。最后一条命令运行仓库中的核心模块测试。

