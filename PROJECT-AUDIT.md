# TimeAtlas 项目审计报告

2027-01-01 · [Everyday-Kit/TimeAtlas 基线 5b278a9](https://github.com/Everyday-Kit/TimeAtlas/tree/5b278a972e28eadac18e2d1b67ae1ec7b9ff28f9) · 本地生产构建 `270101-328` · 仅审计

## 1. 审阅结论

**建议保留现有技术架构和弹窗组件，先处理三处可复现的问题。** 16 个弹窗已走同一个管理器。反复微调的主要原因可以在组件内部找到，包括正文嵌套层额外留白、状态色缺少定义、同一控件的样式散落在多个加载层。重新实现弹窗外壳无法解决这些问题。

| 级别 | 判定 | 数量 | 审阅重点 |
|---|---|---:|---|
| P0 | 已证实的数据、隐私、科学结果或核心可用性阻断 | 0 | 未发现足以定为 P0 的证据。未作全场景安全或数值认证 |
| P1 | 必须整改的规范偏差或可复现的交互错误 | 3 | 城市详情多 4px、错误颜色失效、较早的会议请求迟到弹出 |
| P2 | 有明确复用或维护收益 | 11 | 先整理局部级联、操作按钮和验证边界，再考虑共享函数 |
| P3 | 可选、需更多证据或应随业务触碰处理 | 6 | 图标、低频工具、测试、文档与大函数 |
| P4 | 建议保留独立实现或已有边界 | 5 | 城市卡片、科学语义、位置精度、按需资源与原生交互 |

共 25 条决策记录，含 20 条整改候选和 5 条保护决定。按根因归类，数量不与 CSS 匹配次数、控件创建点、失败组合相加。正式重构范围、工期和发布安排待审阅决定。本次没有改动应用、测试、配置、版本或已有任务清单。

**最值得先看的证据**见第 3 节。第 4 节按交互职责列组件，第 5 节解释 CSS 数字，第 6–7 节记录工程与规范风险，第 8 节逐项给出成本收益。附录按文件及冲突定位，供复算和复查。

## 2. 基线、扫描边界与口径

基线完整 SHA 为 `5b278a972e28eadac18e2d1b67ae1ec7b9ff28f9`。从完整历史构建，核对根 `AGENTS.md`、`TODO.md`、三份控件规范及其他项目说明。按本次要求使用中文与专用进度文件。位置均指此 SHA 的源文件行号，长模板另给 ID、类或函数名。

- `git ls-files -z` 共 473 个文件，3,478,200 B，463 个可按 UTF-8 解码，另 10 个为 2 个 BIN、3 个 PNG、2 个 WebP、3 个 WOFF2。路径清单 SHA-256 为 `0b214379460d94d010719345f64453ba01b8f9a9365a88ad1dbc45b5cce536b5`。按受控文件扫描，排除本次新文档、依赖目录、构建副本及临时探针。
- 全量指文件枚举、文本扫描和对应语法分析覆盖。重点路径再人工读实现和验证；图像、字体、地理库按资源处理，未逐像素或逐条重新认证数据。供应商代码解析和清点，排除出自有实现的重复度判断。
- 行数按 UTF-8 文本 `splitlines()`，含空行和注释。每行可能包含大量模板元素。下表按后缀互斥，目录统计另列，不能跨表相加。

| 对象 | 文件 | 物理行 | 处理方式 |
|---|---:|---:|---|
| TS / MTS | 169 / 2 | 31,012 / 3 | TypeScript 5.9.3 AST，含类型声明、入口、Worker、测试和 Vite |
| JS / MJS / CJS | 1 / 8 / 6 | 258 / 632 / 772 | 同一解析器检查构建、校验、数据桥、测试和供应商文件 |
| HTML | 5 | 102 | 首页与 4 个懒模板，另查 TS 中的标记、工厂与挂载 |
| CSS | 45 | 7,241 | 解析嵌套条件、选择器列表、声明、变量及优先级，见附录 |
| SVG | 3 | 87 | XML 树、标记中的 SVG 与动态节点分开统计 |
| Python | 55 | 6,328 | AST 与测试入口、辅助函数、数据生成脚本核查 |
| Markdown / YAML 工作流 | 20 / 2 | 1,258 / 136 | 规范、历史记录、持续集成与发布条件 |
| 其他 | 157 | — | 128 JSON、3 TSV、10 TXT、10 个二进制、SH、Web Manifest、校验清单、LICENSE、.gitignore、.nvmrc |

目录交叉核对：`src` 193 个文件，其中 UI 75（71 TS 与 4 HTML）、domain 42、services 12、state 3、worker 5、data 9、styles 45、vendor 1、入口 1。`tests` 下浏览器 38、单元 33、夹具 17；`scripts` 26。测试目录的 4,659 行浏览器脚本、3,101 行单测及 1,090 行夹具均纳入扫描。

## 3. 运行证据

### 3.1 构建与独立测试

Node 24.24.0，使用锁文件离线安装。系统 Chromium 启动脚本缺少目标二进制，改用环境已有 Chromium 158.0.8127.0，另一引擎为 Linux WebKit 26.5。启动失败不计入产品失败。生产构建在本地回环地址运行，使用测试隔离的存储和模拟定位。

| 检查 | 结果 |
|---|---|
| `npm run check`、`npm test`、`npm run build` | 主线程与 Worker 类型检查通过；109/109 单元通过，无跳过；Vite、release、verify 成功 |
| 体积和清单 | 入口 JS 原始 191,024 B、gzip 72,588 B，距 210,000 / 82,000 上限各 18,976 / 9,412 B。离线清单 83 项、1,904,277 B，构建输出总 gzip 950,196 B，另核验 20 个基准哈希 |
| `tests/browser/` 独立成功 | `dialog_api.py`、`interaction.py`、`acceptance.py`、`offline_tools.py`、`picker.py`、`ui.py`、`event_filters.py`、`observation.py` 共 8 个脚本。按各自默认引擎执行，未将每个脚本都宣称为双引擎 |
| `dialogs.py` 失败 | 默认运行在 Chromium 末尾断言退出。外部驱动分别调用原 `exercise`，保留全部断言，两引擎均只报告下述 profile 首项偏差 |
| 范围限制 | 本轮未跑完整 `regression.sh`、在线发布、全量节假日再生成、全部科学生成器或真机测试。构建字节是静态基线，不能换算为实际网络流量或冷启动耗时 |

脚本按不同文件名计 9 个，重复诊断不增加分母。离线验证包含准备就绪后断网或拒绝源站、重新加载、延迟工具、嵌套弹窗和焦点返回。`tests/browser/dialogs.py:98–130,140–252` 对 Chromium 断网，对 WebKit 拒绝站点请求。完整离线升级、键盘缩放和物理触摸仍受 `TODO.md:3–15` 约束。

### 3.2 页面和弹窗的实测矩阵

`dialogs.py:6–95` 在每个宿主切换 light / dark，使用 `getComputedStyle`、`getBoundingClientRect`、可见性和滚动检查。16 宿主 × 2 引擎 × 2 语言（en、zh-CN）× 6 宽度 × 2 主题 = **768 个组合**。高度通常为 810，宽 360 时为 390。原脚本把同宽度两主题的错误去重，得到 2 引擎 × 2 语言 × 2 宽度 = 8 个失败键。独立探针逐主题确认共 16 个有偏差的组合；首项和嵌套时钟两个断言指向同一处外边距。

宿主按 ID 去掉 `-dialog` 后缀，分别为 date、settings、reset、backup、group、city、duration、meeting、share、sky、events、event-education、profile、remove、holiday-edit、location-review。额外压力操作、三层嵌套与重开不计入这 768 个组合。测试只对实际存在且可见的页脚和关闭按钮检查相应条款。

另取首页、设置、伦敦城市详情、分享 4 个视图，固定高 844，按相同引擎、语言、主题和宽度交叉得到 **192 组独立快照**。视图间存在重叠，不能和 768 相加作为覆盖率。主题通过根 `data-theme` 切换，等待两帧，`--paper` 分别为 `#fff` 和 `#172130`，各 96 组。下表为 CSS px。

| 宽度 | 首页 #settings 边长 | #step 宽 × 高 / 字号 | Dock 列间距 | 城市详情首项距正文顶 | 分享复制按钮高度（英 / 中） |
|---:|---:|---|---:|---:|---|
| 320 | 28 | 90 × 34 / 12 | 4 | **18** | 42.5 / 34 |
| 360 | 28 | 90 × 34 / 12 | 4 | **18** | 34 / 34 |
| 390 | 34 | 90 × 34 / 12 | 4 | 14 | 34 / 34 |
| 430 | 34 | 90 × 34 / 12 | 6 | 14 | 34 / 34 |
| 768 | 40 | 102 × 34 / 13 | 6 | 14 | 34 / 34 |
| 1280 | 40 | 102 × 34 / 13 | 6 | 14 | 34 / 34 |

- 192 组根元素 `scrollWidth − innerWidth` 均为 0。三个弹窗共 144 组，标题 18px/600、正文四边 14px，采到的首个可见固定页脚按钮 34px、13px/600、内边距 4px。无法由此推断所有隐藏、展开或超长文本状态。
- 设置 48 组中，首个时制选项 label 外高 34，内部 span 高 32；时制与偏移选项均为 13px/600。城市详情 48 组中，工作时间内层输入高 32、可联系时间下拉外高 34，文字均为 14px/400。边框层次不同，不能把 32 直接判成控件偏矮。
- 分享 `#share-copy-times` 48 组均居中，320 英文 4 组自然增高，没有水平溢出。正文操作按钮在 390 及以上采用 10px 水平内边距，较规范常规值多 2px。页脚和普通按钮的容器位置与其内容对齐要分开验收。

### 3.3 三项复现与对照

1. **P1-01 · 首项间距。** 打开伦敦 Details，令正文 `scrollTop=0`，用 `.atlas-profile-clock` 顶减 `.atlas-dialog-body` 顶。320、360 的 16 组为 18，其余 32 组为 14。`schedule.css:53–56` 在窄屏加了 `margin-block: 4px 10px`。首个 section 本身没有额外 margin，内部时钟的外边距仍影响位置。无需改城市卡片或弹窗全局 padding。
2. **P1-02 · 错误色。** 城市详情 → Holidays → Add，保持名称为空，点击 Apply。两个引擎都显示错误文案，`[role=alert]` 的 `--danger` 读取为空，浅色文字和父级均为 `rgb(23, 36, 58)`，深色均为 `rgb(237, 243, 255)`。表单校验仍生效。`picker.css:48–50` 的日期触发器也无回退，属静态风险；`245–248` 的原地时间已有回退。未将静态风险另计为实测故障。
3. **P1-03 · 延迟的打开请求。** 新建上下文，390 × 844，阻止 Service Worker 以隔离网络时序。Playwright 暂挂首次 `/assets/meeting-*.js`，实际点击会议、设置，按 Escape 关闭设置，再放行模块。2.3 秒后两个引擎均只打开了 `meeting-dialog`。对照组保留设置再放行，均只显示 `settings-dialog`。`application.ts:227–243` 在完成时仅检查票号、应用状态及当下是否存在弹窗。设置入口未使旧票失效。此为受控慢加载结果，未测自然发生率。建议明确“后一次独立顶层打开取代前一次等待”的规则，保留父级主动打开子级的能力。

## 4. 组件复用矩阵

### 4.1 创建点和实现数必须分开

按源码位置计，每个标记起始标签或指定调用表达式一次，不按循环渲染次数、运行时元素数计。HTML 只计实际起始标签，TS 字符串计 `src/ui` 中紧随空白或 `>` 的标签名；DOM 列按 `document.createElement`、`el`、`svg` 的字面量首参计。不同构造层分列。

| 元素 | index.html | 4 个懒模板 | TS 标记字符串 | TS 直接创建或基础 el / svg |
|---|---:|---:|---:|---:|
| button | 60 | 29 | 17 | 32，另有 1 个条件标签 |
| input | 20 | 35 | 2 | 13 |
| textarea | 0 | 2 | 0 | 2 |
| select | 0 | 0 | 0 | 0 |
| dialog | 10 | 4 | 0 | 1 个通用工厂入口 |
| fieldset | 3 | 4 | 0 | 1 |
| label | 20 | 44 | 2 | 10 |
| details | 6 | 0 | 0 | 10 |
| svg | 21 | 7 | 9 | 27 |
| path | 24 | 7 | 14 | 36 |
| canvas | 0 | 0 | 1 | 7 |

32 个字面量按钮创建点含原生 18、`el` 14，分布在 20 文件，包含 `elements.ts:17` 和 `meeting.ts:74` 两个工厂内部。`annual-chart.ts:295` 条件创建 button 或 span，另列。上层 `button()` 60 个调用点分布 11 文件，`meetingButton()` 3 处；不叠加成按钮总数。`el()` 共 287 处 / 23 文件。动态 tag 转发另有 `elements.ts:6`、`meeting.ts:64`、`event-diagrams.ts:8`、`src/data/zone-art.ts:26`，不猜测其展开次数。

### 4.2 交互职责清单

按独立职责划分 24 类。每行给出可定位的实现单位和消费者数量或变体，复用同一底层的复合控件仍有自己的交互职责。**已统一 11 类，部分统一 7 类，尚未统一 3 类，合理独立 3 类。** “值得统一”另由最后一列明确，按类计 10 类含局部可选项。下文简写 `U/` = `src/ui/`，`C/` = `src/styles/atlas/`，`D/` = `src/domain/`，`S/` = `src/services/`，`B/` = `tests/browser/`。

| 类别 | 实现与覆盖单位 | 结论 | 建议与定位 |
|---|---|---|---|
| 01 弹窗外壳 | 1 个 createDialog，10 首页 + 4 懒模板 + 2 动态宿主 | 已统一 | 保留。U/atlas-dialog.ts:53、dialogs.ts:20–54、holidays.ts:457、event-education.ts:24 |
| 02 弹窗栈 | 1 个 manager，1 个 showModal 调用 | 已统一 | 保留。U/dialog-manager.ts:23–214；处理打开前的迟到请求见 P1-03 |
| 03 标题与关闭 | 1 个 header 工厂，关闭按钮有策略开关 | 已统一 | 保留。U/atlas-dialog.ts:68–99、C/dialog-layout.css:17–51 |
| 04 正文外边界 | 1 套壳规则 + 嵌套面板局部规则 | 部分统一 | 统一首尾契约。C/dialog-layout.css:52–69、schedule.css:53 |
| 05 固定页脚 | 1 套容器，尾部或分组两种布局 | 已统一 | 保留容器。C/dialog-layout.css:96–107,143–164；内容见 07 |
| 06 普通操作按钮 | 2 个具名文本工厂，另有标记和直接创建 | 部分统一 | 统一普通工厂。U/elements.ts:11、meeting.ts:69 |
| 07 图文操作对齐 | 分享、天象教育、观测 3 个局部居中规则 | 部分统一 | 统一操作内容。C/sharing.css:44、events.css:205,225 |
| 08 主工具栏 | 1 个方形按钮体系，40/34/28 三档 | 部分统一 | 整理跨文件重复。C/controls.css:2,135、toolbar-settings.css:28–71 |
| 09 普通表单 | 1 套字段基础和 1 层直接子项修正 | 部分统一 | 统一字段责任。C/base.css:361–401、dialog-fields.css:6–24 |
| 10 下拉框 | 1 个 dropdown，19 调用点 / 11 文件 | 已统一 | 保留。U/dropdown.ts:35–318、dropdown-placement.ts:10；重复绑定不算新实现 |
| 11 日期和日期时间 | 1 个弹窗，date / datetime 两模式，1 个 field 适配器 | 已统一 | 保留。U/date-picker.ts:17、picker.ts:193、meeting.ts:94、holidays.ts:404 |
| 12 原地时间 | 1 个 inlineTime，8 模式，3 调用点 / 2 文件 | 已统一 | 保留。U/picker-panels.ts:173–286、schedule-fields.ts:35–36、picker.ts:55 |
| 13 分段单选 | 1 套样式，4 个静态组、动态 2 个构造端生成 3 组 | 部分统一 | 统一样式所有权。index.html:62、U/templates/meeting.html:1、share.html:2、holidays.ts:378、calendar-layout.ts:41–65 |
| 14 标签和模式切换 | 1 套 astro-tabs，7 个构造位置 | 已统一 | 保留视觉共用和不同 ARIA。U/templates/profile.html:1、calculator.ts:357、daylight.ts:25、event-view.ts:44、events.ts:87、holidays.ts:315、sky-dialog.ts:69 |
| 15 加载及重试 | 1 个壳状态函数，3 个状态；内容区另有重试操作 | 已统一 | 继续用 U/atlas-dialog.ts:18–32。列表重试和整窗加载语义不同 |
| 16 地图视口工具 | 1 个 mapInput + 1 份 mapToolsMarkup，3 处交互 | 已统一 | 保留。U/map-input.ts:6–7、daylight.ts:63、event-earth.ts:57、events-map.ts:62 |
| 17 图表拖动 | 1 个 chartInput，4 处接入 | 已统一 | 保留。U/chart-input.ts:2、annual-chart.ts:363、altitude-chart.ts:244、path-chart.ts:274、event-view.ts:464 |
| 18 图标构造 | 1 个 SVG 命名空间入口，多处重复 24 单位线框 | 部分统一 | 可选共用线框。U/dom.ts:248、event-icon.ts:4、dropdown.ts:15、calculator.ts:34 |
| 19 校验反馈 | 3 个危险色消费点，2 个没有回退，0 个 CSS 定义 | 尚未统一 | 统一错误色。C/picker.css:49,248、holiday-dialog.css:235 |
| 20 文件下载 | 4 个创建及释放 Blob URL 的实现 | 尚未统一 | 统一下载生命周期。U/elements.ts:25、backup.ts:40、sharing.ts:166、qr-image.ts:19 |
| 21 会议图例和色条 | 同一文件内 2 轮配色，图表和摘要共用类 | 尚未统一 | 统一最终色值。C/meeting-chart.css:33–59,128–174 |
| 22 城市卡片 | 1 个 CARD_MARKUP，屏幕和 PNG 两条装配路径 | 合理独立 | 禁止改交互与外观。U/card-layout.ts:2、card-grid.ts:33、share-image.ts:173 |
| 23 年份导航 | 1 个 yearNav 供 2 个视图，城市详情另 1 套下拉导航 | 合理独立 | U/clock-labels.ts:82、clock-map.ts:74、forecast.ts:183、profiles.ts:217–244。年度范围和交互不同 |
| 24 时间交互表面 | 时间尺、会议滑轴、图表选时三类动作 | 合理独立 | U/ruler.ts:7、meeting.ts:305–374、chart-input.ts:2。分别改变全局时间、草稿或局部游标 |

10 类对应 04、06–09、13、18–21。此处不再把每个图标、每个业务页或原生 checkbox 计为新的组件。原生选择、星期多选、分享图示选择、日历格与卡片按钮按控件角色保留各自命中区。统计取可重复识别的实现和接入点，不能由 `.atlas-btn` 覆盖比例推断统一程度。

### 4.3 SVG 与动态内容

3 个独立 SVG 均可解析。`public/icons/time-atlas.svg` 是品牌图（含 35 polyline、30 polygon、12 circle、3 path），`world-maps.svg` 为独立图形，`docs/inline-time-editor-models.svg` 为说明图，均不计入普通按钮图标库。U/dom.ts:248–255 集中唯一 `createElementNS`，`svg()` 134 个调用点 / 24 文件，含图表几何元素。

在 45 个标记路径中按双引号 `d` 原文完全相等分组，7 组各出现 2 次，包括播放、暂停和 PNG 预览。仅相同路径不足以判定图标相同，需连同 viewBox、变换、描边、无障碍名称及加载时机验证。U/event-icon.ts:4–21、sky-labels.ts:9–26 和 atlas-dialog.ts:4–14 允许光学校正。未建议把图表、品牌、天际线统一成线性图标。

自有 src 有 9 个 `innerHTML` 赋值 / 7 文件，另有 U/events-map.ts:47 的 `insertAdjacentHTML`。分别追到 CARD_MARKUP、安装图示、工具栏、日照/年度模板、懒加载模板等。重点保持标题、备注、导入名称走文本节点，避免日后把用户内容插进这些模板。未将这些写入次数判作漏洞。

## 5. CSS 架构与量化结果

### 5.1 载入与计数方法

`src/main.ts:1–2` 引入 site.css、atlas.css，聚合表 `src/styles/atlas.css:1–30` 明确依赖顺序。U/sky.ts:2–3 和 daylight-panel.ts:2–9 还导入 astro-tabs / daylight 等样式；`src/styles/tools.css:1–7` 汇集会议、分享、假期、日程。按文件路径只解析一次。两个聚合文件无直接声明。生产包有 7 份 CSS，入口 83,106 B，另外 6 份通过 URL 延迟加载。改动入口的代价必须单独量，不能用源码行数代替。

用 tinycss2 遍历 @media、@supports、@container、@layer、@keyframes 等规则体；声明不按选择器数量倍增，含变量定义、字体描述符与关键帧。样式规则与选择器只计非关键帧的普通规则，列表只按最外层逗号拆分。序列化后去首尾并折叠空白，不对颜色、单位、短写、逻辑方向或变量求等价。以下“多出”定义为各重复组的 `n−1` 之和。

| 指标 | 实测 | 解读 |
|---|---:|---|
| 普通样式块 / 选择器分支 / 声明 | 1,374 / 1,563 / 4,113 | 三个不同单位 |
| 声明签名 | 1,229 种，458 组重复，多出 2,884 次 | 键为属性、值、important 标志。包含合法的 `display:flex` 和 `margin:0` |
| 同一块重复属性 | 0 | 同名检查，不展开 shorthand |
| 相同有序声明块 | 112 组，多出 257 块 | 其中至少 2 条声明的 39 组，多出 45 块，含主题与浏览器分支 |
| 选择器原文 | 1,267 种，192 组重复，多出 296 次 | 不区分条件 |
| 条件链 + 选择器 | 131 组重复，多出 155 次 | 允许同选择器分块定义不同属性 |
| 条件链 + 选择器 + 属性 | 101 组，多出 106 次 | 同值 33 组 / 多出 34 次；含不同值 68 组 / 多出 72 次。精确索引见附录 |
| 变量 | 94 个定义名，177 次定义；91 个 var 引用名 | 普通属性含 var 589 条；变量定义中另有 40 条引用 var |
| 硬编码数值 | 1,820 条普通声明内有 2,360 个数值匹配 | 其中 1,042 条含 px；243 条完整值为 0；另有 114 条无 var 普通声明含十六进制色值，可交叉 |
| 设计变量数值相同 | 218 条候选 | 字号 108、gap 51、字重 34、圆角 17、height 4、min-height 1、透明度 2、padding-inline 1 |
| 优先级 | 269 个含 ID 权重，39 个达到复核阈值 | 最重 `(2,4,0)`，C/holiday-dialog.css:40；阈值为分析标准 |
| `!important` | 37 条，含 29 条 display:none | 另有 2 color:inherit，transition、animation-play-state、opacity、display:inline、display:block、padding-block 各 1 |

**边界。** 同条件属性组是在整个源码内分组，不要求同一文件；位置按扫描顺序展示，不能当成实际生效顺序。101 是需审阅的键数，不能断言有 106 条可无条件删除。以下给出更窄的强证据：`meeting-chart.css:2,90` 的 4 条和 `:45,167` 的 2 条相同，`:33–44,155–166` 的 6 条颜色被同文件后段改写，合计 **12 条**可直接解释的重复或覆盖，仅为该文件的保守子集。`:49–55` 中 `vector-effect` 没有在第二段重写，不应整块删掉。

数值口径限 3,347 条不含 `var(` 的非自定义属性声明。匹配负号可选、整数或小数、可选字母单位或百分号的数值，排除前接字母数字、下划线、#、点或连字符的片段；包括函数参数和无单位数，不计媒体条件、变量内部回退与 TS 坐标。数值相同筛选按完整属性值：

- `font-size` 12/13/14/18px，`font-weight` 400/500/600，`border-radius` 8/10px。
- `height` 或 `min-height` 28/34/40px，`gap` 4/6px，`padding-inline` 6/8/10px，`opacity` .5 或 0.5。
- 可直接核对的例子有 C/groups-profiles.css:20–22 的普通按钮字号、sharing.css:60 的 17px 图标。图标宽高未进入上述高度筛选。图例 12px、辅助文字和卡片值不因相同数字而被标记为缺陷。

cssselect2 对 1,553 个分支直接给出 `(ID, 类/属性/伪类, 元素/伪元素)`；另 10 个为 `::backdrop`、WebKit 及 Firefox 专有伪元素，人工核对其末端伪元素只计元素权重，均未达到阈值。阈值为 ID ≥ 2，或 ID ≥ 1 且中项 ≥ 3，或中项 ≥ 5。39 个命中中含合理状态防护，不能据此批量降权。另需注意 `:nth-child(... of ...)` 的参数权重在解析库中的支持差异，边界规则以浏览器结果为准。

### 5.2 变量缺口、废弃样式和动态反例

- 91 个引用名中 6 个未在 CSS 定义。`--delete-width`、`--sky-cloud`、`--selected`、`--atlas-dock-height`、`--install-columns` 分别由 U/card-swipe.ts、sky.ts:370、forecast.ts:67,115、ruler.ts、install-guide.ts 写入。余下 `--danger` 属 P1-02。自有 TS 的 `.style` 直接赋值 31、setProperty 12、removeProperty 4，共 47 处 / 22 文件。拖动、图层和导出复制属于运行时数据。
- 反向检查无字面 var 消费且源中无完整变量名的 5 项。`--safe-left/right/top/bottom` 由 U/dropdown.ts:123–125 拼接读取安全区，保留。仅 `--control-padding-wide`（C/base.css:30）未找到当前消费者；可以用于已明确的宽内边距角色，无需另建变量。
- 在选择器提取 `.class` / `#id` 名，逐名对照首页与 src 的 HTML、TS、MJS，26 个名字无完整字面匹配。U/meeting-chart.ts:205–213 与 meeting.ts:654 动态创建 work、contact、rest、off 4 个 `atlas-schedule-` 类，排除后剩 **22 个待核实名**，并非 22 个可删规则。
- 其中 18 名为 `eyebrow、brand、navlinks、hero、lede、visual-top、section-head、project-top、principles、tool-main、tool-heading、input-heading、result-heading、legacy-note、table-wrap、sql、tools-grid、tool-card`。集中在 `src/styles/site.css:95–399,409–末尾`，另见 C/standalone.css:43,83、typography.css:23–32。尾段从 409 开始有 37 块、52 分支、93 条声明，均与旧工具布局相关。全局 reset、语言显隐、字体、主题和 reduced-motion 不在此尾段。
- 另 4 名为 `event-rating-note`（C/events.css:390，U/calendar-layout.ts:29–35 实际用 event-reference）、`atlas-schedule-tick`（C/meeting-chart.css:80）、`atlas-dawn-art` 和 `atlas-dusk-art`（C/card-sky.css:9–81 等）。后两者关联卡片，不列入清理收益。
- Chromium 通过 CDP `CSS.startRuleUsageTracking` 记录一次从首页到设置、添加、日期、分组、详情、分享、会议、时长、日月、天象、地图入口的访问。320/390/1280、明暗切换，7 份已用样式表，870 条 used 记录。匹配片段未见 tool-main、tools-grid、tool-heading、tool-card、event-rating-note、atlas-schedule-tick；含 dawn/dusk 的组合规则有记录，不能证明每一分支命中。产物经压缩合并，870 不能除以源码 1,374。**没有把运行未覆盖直接当作废弃。**

### 5.3 级联中最容易误改的边界

1. C/controls.css:39–119、time-dock.css:83–173 和 base.css:295–311 反复写 gap、换行、日期截断。`#dock-date` 的 42% 和 ellipsis 又被较后规则改回 none 和 visible。统一时以当前实际宽度、日期可读性、展开与折叠为准。
2. C/group-navigation.css:22–24 把分享时长定为 5 列，C/meeting-planner.css:1–3 用 ID 改为 7 列。两个引擎均读到 7 个子项与 7 列声明。该选择状态在默认分享中可能隐藏，此处核查结构与 computed 值，不声称可见的每列都能容纳最长翻译。
3. C/sorting.css:41–44 对隐藏的城市勾选符用 `display:block !important` 加 `visibility:hidden` 留出列宽，与 C/base.css:416 的隐藏策略构成有意例外。C/solar-cards.css:8–32、sky-motion.css:57、sharing.css:14 的卡片及导出规则也应隔离。`!important` 目标应按功能减少重复保护，不应设“清零”指标。
4. C/dialog-fields.css:25 起混入工具栏与卡片规则；C/dialog-scroll.css:1–17,36–42 有会议图层；`src/styles/daylight.css:225–226` 负责 `.duration-actions` 通用布局，C/duration.css:13–20 又定义计算器动作。按真实使用方分配责任，禁止移动整份文件到首屏。

## 6. 代码、业务复用和工程约束

### 6.1 模块边界与维护成本

自有 `src` 141 个 TS/MTS/MJS 文件（不含 vendor）。TypeScript AST 计带 body 的函数、方法、箭头与回调 1,958 个，覆盖 135 文件。40 个函数跨度超过 200 行，嵌套函数也独立计数，跨度不可求和。按去连续空白的函数体比较，限制至少 3 行且原文超过 65 个字符，只有一对完全相同，U/annual-chart.ts:223–225 和 event-earth.ts:54–56 均为请求下一帧。该阈值会漏掉改名、内联或短函数；少量文本克隆不能说明没有语义重复。

检查 `ImportDeclaration` 中非整句 type-only 的相对路径，去掉查询串后按源、目标去重，106 个源、459 条静态边，在此图上未见回到自身的环。动态 `import()` 25 处 / 14 文件，解析为 23 个目标，重复目标为 zone-art 和 observation。两类导入未发现找不到的相对目标。此图包括资源边，未展开 re-export、隐式运行时触发或构建分块间链接。`tsconfig.json:2–16` 启用 strict、noUnusedLocals、noUncheckedIndexedAccess，Worker 独立编译；测试运行通过和测试文件全量类型检查是两件事。

| 重点入口 | 跨度 | 判断 |
|---|---:|---|
| U/meeting.ts:10 mountMeeting | 915 | 预览、选择、过期、渲染和会话共用闭包；评分与图表已有 D/meeting.ts、U/meeting-chart.ts，优先梳理资源归属 |
| src/data/zone-art.ts:9 render | 907 | 地标绘制数据密集，按行数拆分不会自动改善清晰度 |
| U/city-picker.ts:21 mountPicker | 676 | 最近城市、定位草稿、授权变化与选择联动；只提取边界校验 |
| U/application.ts:29 mount | 595 | 组装依赖合理，顶层异步打开策略分散 |
| U/calculator.ts:60 calculator、ruler.ts:7 mountRuler | 555 / 549 | 保持草稿和全局时钟作用域分离 |
| U/event-view.ts:21 explore、:40 mount | 535 / 515 | 内外嵌套，保持帧调度与面板销毁同步 |

### 6.2 数据、状态、异步与离线

| 范围 | 量化和代码证据 | 审计判断 |
|---|---|---|
| 时间与格式 | D/engine.ts:7,52,119、civil.ts:63–98、picker.ts:10,108、preferences.ts:21,59、elapsed.ts:8，U/time-formats.ts:7–37 | IANA、固定偏移、实际规则、模拟 DST 和 elapsed 不能靠同一条偏移公式处理。UI 与 PNG 可共享纯显示片段，不能解析本地化显示值回写 |
| 状态 | src/state/session.ts:26,96,239、actions.ts:25–62,205、duration.ts:1–18。getItem 和 setItem 均 6 调用点 / 5 文件 | 组配置持久化失败可保留内存，恢复需先写成功。时长草稿、主题、日历显示偏好和最近城市有不同失败语义，不要统一成静默吞错的 store |
| 事件 | 151 次 addEventListener / 38 文件，含 29 次 abort、8 次 visibilitychange、8 次 pointerdown、8 次 keydown；3 次 removeEventListener，171 个 on* 属性赋值 / 43 文件 | 属性赋值包含重置。U/dialog-manager.ts:116–214 和 U/dropdown.ts:176–193,291–309 使用会话、signal 和节点生命周期。151 减 3 无法推断泄漏数 |
| 调度 | requestAnimationFrame 17 处、cancelAnimationFrame 12 处、setTimeout 24 处、setInterval 3 处、new AbortController 12 处 | S/render-scheduler.ts:3–42 合并绘制。U/application.ts:600–615、meeting.ts:594–596、S/pwa.ts:351 分别处理全局分钟刷新、会议过期和更新检查。用途与失效期不同 |
| 计算复用 | new Map 54，WeakMap 3，均按构造点。S/requests.ts:2–64 有 3 个业务调用，年度 10、天象 6、城市观测 128 | 订阅去重、最后一个订阅者才取消，成功结果有上限。D/astro-cache.ts:1–13 为同步缓存；普通 Map 也可作索引，不能称为 54 个缓存 |
| Worker 和回退 | S/annual-data.ts:5,25–55、events.ts:4,24–59，U/condition-layer.ts:58、events-map.ts:101 共 4 个 Worker 创建点 | 年度按批增量，天象按 5ms 切片，地图任务跟随视口。只考虑复用切片调度，保留数据协议、超时、取消和过期任务判断 |
| 加载 | 6 次 toolStyle / 4 文件。S/tool-style.ts:2–19 复用 Promise，失败删除；S/calendars.ts:3–28 区分请求和已解码数据 | 壳可立即打开时用 session（U/application.ts:194–210,322–345、date-picker.ts:61–81、sky.ts:66–93）。未插入的懒模板用打开请求编号，存在 P1-03 |
| 离线与构建 | 9 个 fetch 调用点 / 6 文件。vite.config.ts:1–14、scripts/release.mjs:29–58,69–101、verify.mjs:20–69、src/worker/sw.ts:29–55,84–120,145–177、S/pwa.ts:375–417 | 保持版本化资源边、完整清单、校验、修复、旧缓存清理和 UI 二次核查。构建前后均应检查离线首次进入。不要把永驻缓存与临时 UI 任务合成一套 |
| 性能余量 | scripts/performance.mjs:118–147。观测块 23,825 / 10,899 B，限 24,000 / 12,000；天象、观测、布局合计 74,063 / 33,976 B，限 76,000 / 36,000 | **观测单块原始余量仅 175 B**。即使入口余量较大，共用模块导致重新分块也可能越界。以构建结果判定，禁止靠调高预算验收 |

### 6.3 定位、分享与科学计算

- `getCurrentPosition` 4 处 / 3 文件。U/city-picker.ts:124–155,209–244,408–434 保存按组隔离、舍入到小数点后三位的位置锚点，分享视图有写入保护；这仍是敏感位置。U/sky-dialog.ts:315–363 有会话关闭递增序号和城市检查。S/observation-location.ts:11–26,30–90 另校验 accuracy、时间戳、五分钟有效期和权限变化。三者采集目的不同。
- U/calendar-ratings.ts:27–44 使用城市坐标，S/observation.ts:43–71 对设备模式跳过城市计划缓存。不要为提高缓存命中把设备经纬度加入跨会话键。天象月食与日食可共用视口与几何基础，接触时刻、位置、可见性和精度验证应继续各自独立。
- D/meeting.ts:591–621 的公开载荷显式选择 home、others、dst、format、按需 localZone 与时间/会议字段；U/sharing.ts:258–307,323–360 在异步加载前取快照。U/share-image.ts:144–206 重新装配 CARD_MARKUP，复用图形，U/qr-image.ts:8–26 共用二维码绘制和下载。备份 U/backup.ts:33–52 明确含 groups 和 calendars。公开导出和私人备份不可共享全量序列化器。抽取函数时应回读 URL/QR 和可见 PNG，分别用备注、日程、私人假期与模拟坐标作排除样本。本次核对源码路径、现有单测与浏览器场景，未对每种图片做 OCR 或 QR 解码认证。
- 现有 `tests/unit/civil.test.ts`、`picker.test.ts`、`observation-location.test.ts`、`requests.test.ts`、`solar-path.test.ts`、`qr-share.test.ts` 等已纳入单测。天文、日历和地理数据的来源与精度边界另见 `ASTRONOMY.md`、`HOLIDAYS.md`、`GEOGRAPHY.md`。抽取纯显示逻辑不应改变科学模型、阈值、年份范围、缓存键或时区解析。

### 6.4 测试基础设施

38 个浏览器 Python 文件中 32 个引用 `bench`；13 个文件各定义一次 `click`，包括按 ID、按 selector、取首个节点和直接执行 DOM click 等不同语义。`B/bench.py:12–70` 具备压缩、延迟、损坏、离线及就绪检查，`B/picker_helpers.py:2–17` 已有业务驱动。`B/interaction.py:6–21` 使用简单静态服务，`B/update.py:4–35` 用可变资源，`B/migration.py:4–18` 模拟旧版本；后两者不宜合为普通服务。

`scripts/regression.sh:3–18` 使用 `set -eu`，`dialogs.py:250–257` 首个引擎失败会阻断另一个。`.github/workflows/ci.yml:39–60` 快速路径只跑 interaction 和 event_filters。当前实际出现快速相关脚本通过、完整弹窗矩阵失败的差异。建议保留快速路径，针对窄屏首项增加低成本检查，并让独立验证能收集失败后统一返回非零退出码。不得把 JS click 当成真实命中区、键盘或触摸覆盖。

## 7. AGENTS.md 与设计系统核对

| 位置 | 性质和结论 | 应澄清的约束 |
|---|---|---|
| AGENTS.md:4–7、README.md:77–81、scripts/version.mjs:4–22、.github/workflows/deploy.yml:2–18 | 文档免手工升版与 main 每次推送自动发布存在实际流程差异 | 当前使用独立文档分支。日后合入 main 仍会触发流程；本次不改 CI 或版本算法 |
| AGENTS.md:9–14,60 | 常规英文说明与通用 TODO / PROGRESS 约定没有指出专项审计例外 | 本次明确要求中文和 PROGRESS-AUDIT.md，保留真机 TODO，不改主任务 |
| AGENTS.md:23–26,49，docs/control-design-system.md:16,24–32 | 对 14px、标题、正文和页脚原则一致；实际嵌套首项偏差见 P1-01 | 区分 body padding、首个可见内容盒及透明包装，测试实际坐标 |
| AGENTS.md:41–44、docs/control-design-system.md:9–18，C/astro-tabs.css:26–30 | 深蓝填充选项与浅底强调色标签、工具栏开关之间缺少清晰角色边界 | 保留 tabs 当前选态，列出填充操作、pressed 工具和导航的分别适用条件 |
| docs/control-design-system.md:9–18，C/sharing.css:44–62、duration.css:13–20、segmented-radio.css:7–18 | 普通水平内边距 8，分享 10、计算器 9；分段容器圆角 10，普通按钮 8；默认 legend 650 | 明确哪些是容器、字段标签或经批准的宽按钮。保留时制与偏移的实测 13px/600 |
| AGENTS.md:25,29–30、docs/control-design-system.md:16,36,40，C/controls.css:54–74 | 表格的紧凑下拉 28/13 与时间尺 34/12 的例外分散 | 在同一处列步长、标题关闭、主工具栏 365/460 断点和宽按钮例外 |
| AGENTS.md:43,49–54，docs/dialog-component.md:43–48 | 共享 loading 和会话约束齐全，缺少未挂载宿主的并发打开优先权及错误色定义 | 明确较新顶层动作、子弹窗与可共享后台任务的区别。错误文字、边框与状态语义分别验收 |
| AGENTS.md:23,52，docs/dialog-component.md:43，C/dialog-layout.css:2–11,109–120 | “最小 320”受两侧安全留白限制，工具宽度公式还受继承的 max-width 限制 | 320 视口按现有规则上限 292。记录实际取小值，避免直接设置固定 min-width |
| AGENTS.md:33–38，docs/inline-time-editor-models.md:7–41 | 8 种模式与 U/picker-panels.ts:173–183 一致。说明图按文档只作示意 | 保留非活动空白区、中文时段顺序、Tabular、单边框及 DST 校验 |
| PERFORMANCE.md:21–25、TODO.md:3–15 | 历史验证记录针对早期版本，当前构建复现新偏差 | 保留历史记录并标明适用版本。Linux WebKit 不能代替 iOS 自动聚焦缩放或 Android 真机测试 |

英文 Title Case 规则已区分普通标签、说明句、缩写和用户输入。动态标签仍应由双语源提供。未将自动大小写转换列为复用项，也未逐条人工认证所有地名和翻译。

## 8. 分级问题清单和决策依据

**估算口径。** 下表“净减行”为按所列文件中可移除片段减去替代逻辑的粗估，沿用现有排版，不计测试、文档与生成物。写“增”表示预期新增。仅有预期收益，不代表已做补丁、实测减包或性能提升。成本为单人实现加相关局部验证的量级，低约半天内，中约半天至两天，高约两天以上，均不含等待设备和完整发布。风险按可能影响的行为范围评定。相邻候选可能改变同一选择器或调用方，因此不给总减行承诺。P4 成本和风险按强行合并时估计。

### P0 · 无已证实阻断项

当前存在真实回归，不能宣称全绿。未发现必须停止整个项目的已证实故障。若后续证明有隐私外发、缓存损坏、DST 歧义误写或科学结果失真，应按影响升级。

### P1 · 必须整改

| 编号和定位 | 现状及推荐处理 | 净减行 | 成本 / 风险 | 收益与验收 |
|---|---|---:|---|---|
| P1-01 C/schedule.css:53–56，U/templates/profile.html:5，B/dialogs.py:41–71 | 窄屏首项叠加 4px。只取消时钟首部外边距，留住 10px 下间距，不改壳和卡片 | 0–1 | 低 / 低 | 双引擎 48 个 profile 组合回到 14px，重跑原断言、其他标签及三级返回 |
| P1-02 C/base.css:2–60、picker.css:48–50,245–248、holiday-dialog.css:234–236，U/holidays.ts:420–453 | 缺失危险色。为明暗主题提供有明确回退的错误色，校验字段与提示共用。保留现有 alert 文案、单外框和不可提交行为 | 增 2–5 | 低 / 中 | 两主题错误文字区别于正文，检查颜色可读性、空名、日期冲突和非法时间，不以颜色代替文字 |
| P1-03 U/application.ts:227–266,367–425，settings.ts:142，dialogs.ts:38–47 | 延迟会议在用户关闭较新的设置后抢回焦点。统一顶层待打开请求的失效条件，完成和失败回调都核对。不要取消共享 import 或误伤已挂载父子会话 | 增 5–20 | 中 / 高 | 第 3.3 节两组对照；补连续点击、失败重试、日期子窗、关闭焦点和旧任务晚到测试 |

### P2 · 值得统一或收敛

| 编号和定位 | 现状及推荐处理 | 净减行 | 成本 / 风险 | 收益与验收 |
|---|---|---:|---|---|
| P2-01 C/meeting-chart.css:2–7,33–59,63–75,90–110,128–174，dialog-scroll.css:1–17,36–42 | 图例、色条、图头和边距分两轮声明。按当前最终值合并同角色，保留 vector-effect、窄屏图例、午夜线和滚动 | 25–40 | 中 / 中 | 降低改错旧色值概率；比对图表 SVG、摘要、图例及跨午夜行 |
| P2-02 C/base.css:295–311,478–486、controls.css:39–119、time-dock.css:83–173 | Dock 多次覆盖换行、间距及日期截断。以 time-dock 为几何归属，保留按钮 token，收拢相同断点 | 20–40 | 中 / 高 | 对照六宽度表、长中文日期、12/24 小时、播放、折叠和安全区 |
| P2-03 C/base.css:86–112、controls.css:2–12,133–143、toolbar-settings.css:2–70、standalone.css:47–48 | 工具栏文字视觉隐藏重复两套，容器左、右对齐相互覆盖。集中方形布局和隐藏文字，保留可访问名称与现有 365/460 断点 | 8–18 | 中 / 中 | 验证 920/921 两侧及横屏粗指针、左对齐、方形和键盘导航 |
| P2-04 C/base.css:94–112、sharing.css:37–62、events.css:205–236、duration.css:13–21，U/elements.ts:11–24、meeting.ts:69–81,725–762 | 图文居中靠页面修补。为普通图文操作采用显式共享样式，区分组位置和按钮内部；会议普通按钮复用 button，保留 fresh 检查，核对新增 title/aria-label | 10–23 | 中 / 中 | 保护选择行、时间和导航左对齐，验证“返回”、分享、观测及失效会议操作 |
| P2-05 C/base.css:361–400、dialog-fields.css:6–28、groups-profiles.css:146、dropdown.css:1–12 | 字段宽度和 box-sizing 重复；两种时间列宽定义并存。按普通字段、复合控件内部、布局约束分责，保留 min-inline-size 与控件排除项 | 4–10 | 中 / 中 | 维持 14px，验证两个时段、长备注、缩放与 320 宽；不要顺手改 dialog-fields 中卡片规则 |
| P2-06 C/segmented-radio.css:1–77、group-navigation.css:21–46、meeting-planner.css:1–3、city-settings.css:8–40、holiday-dialog.css:258–263，U/calendar-layout.ts:41–65 | 分享列数 5→7 和状态分散。共用单选外壳，列数按宿主声明一次，保留原生 label、radio 和分组语义。静态组无需改为运行时生成 | 5–14 | 中 / 中 | 2、6、7 项均可键盘选中；时制、偏移、时长、星级、分组、节假日不串组 |
| P2-07 C/holiday-dialog.css:11–16,40–46,105–120,148–157,173–190、schedule.css:57–66，U/holidays.ts:315–366 | holiday-tools 按钮和行间距先声明后覆盖，双 ID 让局部重写困难。将紧凑操作、数据跳转与分组容器分别归属，逐条降权 | 6–14 | 中 / 中 | 保留过滤选态、左对齐假期行、编辑/删除与双语长节名，避免一刀切 text-align |
| P2-08 `src/styles/site.css:409–597`，`src/main.ts:1`，`index.html` | 旧工具样式随首屏加载，当前入口查不到宿主。先核实外部复用和构建引用；若独立旧页面需使用，移到其自身入口，不能删除整份 site.css | 0–189 | 中 / 中 | 37 块的上界来自 189 行连续尾段；不确认归属则减 0。比较入口 CSS、冷加载与离线后再判定收益 |
| P2-09 U/elements.ts:25–33、backup.ts:40–52、sharing.ts:166–175、qr-image.ts:19–26 | 4 处对象 URL 生命周期，分别等待 30/60 秒。仅共用接收 Blob 的下载原语，延迟释放、点击前取消与是否插入 DOM 明确化 | 10–20 | 中 / 中 | 核对 JSON、ICS、TXT、PNG 文件名、编码、取消和 WebKit 下载，保留各自序列化边界 |
| P2-10 U/time-formats.ts:7–29、share-image.ts:28,144–153、D/preferences.ts:21,59 | UI 与 PNG 各自拼接 12 小时数字、补零和 AM/PM。抽纯显示函数，显式传入语言和时制快照；保留日期、时区、导出协议 | 0–7 | 中 / 中 | 覆盖午夜、正午、跨年、中文前置和导出中切换语言；不引入新首屏依赖 |
| P2-11 B/dialogs.py:99–130,250–257、interaction.py:25–49、`scripts/regression.sh:3–20`、`.github/workflows/ci.yml:39–60` | 快速测试检查容器但漏了嵌套首项；完整运行遇错即停。复用小范围坐标断言，独立脚本与双引擎收集结果后统一失败；构建失败仍阻断依赖步骤 | 增 12–35 | 中 / 低 | 一次暴露独立回归，保证非零退出、未执行项可辨，不重复跑完整矩阵作快速检查 |

### P3 · 可选优化

| 编号和定位 | 现状及推荐处理 | 净减行 | 成本 / 风险 | 收益与验收 |
|---|---|---:|---|---|
| P3-01 U/dom.ts:248–255、event-icon.ts:4–13、atlas-dialog.ts:4–14、dropdown.ts:15–32、calculator.ts:34–43、sky-labels.ts:9–15 | 普通线框 SVG 属性重复。仅在同分块复用 viewBox、端点和装饰属性，保留线宽微调与独立图示 | 4–15 | 低 / 中 | 对照 16/17/20px、主题、辅助名称和入口体积。避免把整组图标提前载入 |
| P3-02 C/events.css:389–393、meeting-chart.css:80–83、typography.css:20–22,103–105、duration.css:62–87 | 旧评级名、刻度样式、重复中文字体和重叠 duration-block。确认模板、图表及主题后清理；保留 duration-total 与 point 的差异 | 3–10 | 低 / 低 | 减少无效查找；验证专题、时长模式和字体切换，不计卡片旧类 |
| P3-03 S/events.ts:24–46、observation.ts:20–41、annual-data.ts:25–44 | 前两处按 5ms 推进迭代器。仅当再次扩展时考虑无状态切片辅助，保留报错转换、取消和年度批次协议 | 0–12 | 中 / 高 | 强制 Worker 失败、快速切换和取消后回调测试。观测块仅余 175 B，越界则放弃 |
| P3-04 U/city-picker.ts:209–223,408–426、sky-dialog.ts:348–363、S/observation-location.ts:11–26 | 城市自动刷新与手动选择重复经纬度有效性判断。只复用有限值和经纬范围谓词，不共享定位请求、权限或坐标存储 | 3–7 | 低 / 中 | 覆盖无效值、±90/180 边界、撤权、迟到回调，不弱化设备精度与时效规则 |
| P3-05 B/bench.py:34–70、acceptance.py:5、dialogs.py:116、ui.py:14、interaction.py:21、picker_helpers.py:2–17 | 13 个 click 定义有相近子集。只收敛相同的 selector 驱动，名称区分程序触发与物理点击 | 0–10 | 低 / 中 | 让测试意图可见。保留真实触控、焦点、更新故障站和迁移服务 |
| P3-06 U/meeting.ts:10,427–518,608–767、application.ts:29,367–425，`AGENTS.md:22–30,47–60`、`docs/control-design-system.md:16–40`、`docs/dialog-component.md:43–48` | 大闭包中资源归属不易查，规则例外散落。随下一次实际改动给关键会话、校验和例外增加短契约与规范链接；仅在依赖能显式列出时拆出纯渲染 | 0，可能增注释 | 中 / 低 | 降低维护者误解过期结果、按钮角色和发布边界的风险。无需重写目录或全量补注释 |

### P4 · 不建议统一

| 编号和定位 | 保留理由与边界 | 净减行 | 强行合并成本 / 风险 | 收益和保护项 |
|---|---|---:|---|---|
| P4-01 D/card-color.ts:5–17、U/card-grid.ts:33、card-swipe.ts:12、card-interactions.ts:24、card-layout.ts:2、share-image.ts:173–206，C/base.css:107,141 | 卡片点击、长按、滑动和 PNG 装配共享结构但生命周期不同。禁止套用普通表单与按钮尺寸 | 0 | 高 / 高 | 保持卡片布局、边框暗于实时背景、阴影、拖动和导出一致 |
| P4-02 D/engine.ts:7–52、civil.ts:63–98、picker.ts:108、astronomy.ts:162–215，S/annual-data.ts:5–25、events.ts:4–24 | 民用日、瞬时、固定偏移、实际/模拟 DST、日月求解与缓存键意义不同。保留明确模型与各自算法 | 0 | 高 / 高 | 保护跳时、重时、极区、跨年与科学精度，不以 24 小时近似民用日 |
| P4-03 U/city-picker.ts:124–155、backup.ts:33–39、sharing.ts:271–308，D/meeting.ts:591–621，S/observation.ts:43–71 | 私人备份、公开分享、位置锚点、设备观测和城市缓存不可共用数据载荷或生命周期 | 0 | 高 / 高 | 保留授权、过期、本地锚点、公开字段白名单和协议兼容 |
| P4-04 S/requests.ts:2–68、tool-style.ts:2–19、calendars.ts:3–28、D/astro-cache.ts:1–13、`src/worker/sw.ts:29–55,94–120` | 多订阅计算、CSS Promise、日历解包、同步 LRU 与离线清单有不同失败、驱逐和校验语义 | 0 | 高 / 高 | 避免取消其他消费者、缓存过期数据或首屏引入懒模块 |
| P4-05 U/clock-labels.ts:82–95、profiles.ts:204–244、picker-panels.ts:173–286、map-input.ts:7、chart-input.ts:2，C/sorting.css:41–44 | 不合并年份选择、标签导航、时间命中区、地图手势与图表指针状态机。隐藏勾选保宽和普通隐藏也不等同 | 0 | 高 / 高 | 保留键盘语义、父子焦点、双语空白命中、缩放锚点与防误触 |

## 9. 建议审阅顺序

1. **先判定三处行为。** P1-01 和 P1-02 有直接样式证据。P1-03 需在审阅时确认顶层请求取代策略，避免扩大到子弹窗和共享资源。P2-11 用于堵住现有回归遗漏。
2. **先看同文件、同角色的合并。** P2-01、P2-06、P2-07，再看 P2-03、P2-04、P2-05。逐项保留截图或坐标和键盘基线。P2-02 单独比较时间尺，不连带改卡片。
3. **独立判断资源与逻辑收益。** P2-08 先核实旧页面消费者；P2-09 和 P2-10 只提取无业务数据策略的部分。P3 按后续实际修改择取，P4 作为验收边界。
4. 任何涉及共享入口、异步和离线资源的未来改动，先核对体积、分块、离线就绪后首次使用和版本化资源，再做兼容验证。性能测量使用同设备、相同负载和多次样本，不把代码行减少当作性能改善。

本节为审阅建议，没有创建正式重构任务、排期或发布。

## 附录 A · CSS 文件清单

相对目录为 `src/styles/`。变量定义包含在声明内，数字列是含数字且不含 var 的普通声明数，重要列是 important 声明数，高权列为第 5 节定义的分支数。各列单独求和。

| 文件 | 规则 | 分支 | 声明 | 定义 | 数字 | 重要 | 高权 |
|---|---:|---:|---:|---:|---:|---:|---:|
|atlas.css|0|0|0|0|0|0|0|
|atlas/altitude-chart.css|62|70|204|10|80|2|3|
|atlas/astro-tabs.css|3|3|24|0|9|0|0|
|atlas/base.css|90|97|337|59|130|1|6|
|atlas/calendar.css|18|20|54|6|14|2|0|
|atlas/card-actions.css|19|19|62|3|25|0|0|
|atlas/card-sky.css|26|28|37|3|11|0|2|
|atlas/city-settings.css|39|42|112|0|63|1|12|
|atlas/clock-line.css|33|38|86|6|49|1|4|
|atlas/compact-cards.css|22|27|34|2|21|0|0|
|atlas/controls.css|27|30|62|2|20|0|0|
|atlas/dialog-fields.css|9|11|25|0|17|0|0|
|atlas/dialog-layout.css|27|28|109|1|37|1|0|
|atlas/dialog-scroll.css|8|10|21|0|5|0|0|
|atlas/dropdown.css|16|18|89|5|23|0|0|
|atlas/duration.css|41|48|118|0|42|0|2|
|atlas/events.css|89|106|225|6|103|0|1|
|atlas/group-navigation.css|23|31|66|0|33|2|0|
|atlas/groups-profiles.css|37|43|115|4|52|2|0|
|atlas/holiday-dialog.css|53|58|151|0|68|1|1|
|atlas/install-and-dock.css|27|28|93|0|42|2|1|
|atlas/meeting-chart.css|33|34|102|0|44|0|0|
|atlas/meeting-planner.css|35|37|142|0|67|0|0|
|atlas/meeting-slots.css|7|7|19|0|11|1|0|
|atlas/meeting-summary.css|16|16|51|0|25|0|0|
|atlas/picker.css|55|66|162|10|47|0|0|
|atlas/playback.css|21|24|43|0|13|1|1|
|atlas/schedule.css|15|16|34|1|14|0|2|
|atlas/segmented-radio.css|14|14|51|0|25|0|0|
|atlas/shared-view.css|11|15|23|0|14|3|0|
|atlas/sharing.css|34|35|143|0|83|4|2|
|atlas/sky-motion.css|10|11|20|0|14|2|0|
|atlas/sky-overflow.css|4|4|5|0|2|0|0|
|atlas/solar-cards.css|63|79|161|2|84|4|1|
|atlas/sorting.css|10|10|23|0|5|1|0|
|atlas/standalone.css|24|26|64|0|33|0|0|
|atlas/time-dock.css|36|38|98|0|48|1|0|
|atlas/toolbar-settings.css|38|40|118|6|51|2|0|
|atlas/transitions.css|9|9|12|0|6|0|0|
|atlas/typography.css|26|39|87|19|30|0|0|
|atlas/zone-clocks.css|10|13|18|0|11|0|0|
|daylight.css|47|53|152|4|60|0|0|
|map.css|80|90|228|1|128|1|1|
|site.css|107|132|333|27|161|2|0|
|tools.css|0|0|0|0|0|0|0|
|**合计**|**1374**|**1563**|**4113**|**177**|**1820**|**37**|**39**|

## 附录 B · 同条件、同选择器、同属性的全部重复键

按条件、选择器、出现的规则起始行及是否同值合并展示。每行属性数就是键数。位置为规则首行，按源文件扫描顺序；根目录的 site、daylight、map 属于 `src/styles/`，其他文件属于 `src/styles/atlas/`。空条件记为“常规”。不同值只表示源码文本不同，含变量与其等值字面量。

<details>
<summary>展开 101 个键的定位</summary>

| 条件 | 选择器 | 属性 | 值 | 规则位置 |
|---|---|---|---|---|
|常规|`.annual-key-seasons`|gap|异|altitude-chart.css:261、altitude-chart.css:288|
|常规|`.atlas-actions`|display, flex-wrap|同|base.css:86、toolbar-settings.css:38|
|常规|`.atlas-card-actions`|align-items|同|base.css:86、base.css:249|
|常规|`.atlas-card-actions`|flex-wrap|异|base.css:86、base.css:249|
|常规|`.atlas-ruler-controls`|display, align-items, gap|异|base.css:86、playback.css:2|
|常规|`.atlas-offset`|font-weight|异|base.css:220、base.css:226|
|常规|`.atlas-dock-head`|display, justify-content, align-items|同|base.css:295、controls.css:90|
|常规|`.atlas-dock-head`|gap|异|base.css:295、controls.css:39、controls.css:90|
|常规|`.atlas-dock-head`|flex-wrap|异|base.css:295、controls.css:90、time-dock.css:136|
|常规|`.atlas-dock-head .atlas-btn`|font-size|异|base.css:302、controls.css:44|
|常规|`.atlas-dock-head .atlas-btn`|padding|异|base.css:302、controls.css:76|
|常规|`.atlas-ruler`|height|异|base.css:311、time-dock.css:31|
|常规|`.atlas-ruler:after`|height|异|base.css:332、time-dock.css:53|
|常规|`.atlas-dialog .field`|min-width|同|base.css:361、dialog-fields.css:6|
|常规|`.atlas-dialog .city-option`|display|异|base.css:426、sorting.css:23|
|常规|`.atlas-dialog .city-option`|align-items|同|base.css:426、sorting.css:23|
|@media (max-width: 700px)|`.atlas-dock-head`|gap|异|base.css:478、controls.css:80|
|@media (max-width: 700px)|`.atlas-dock-head .atlas-btn`|padding, font-size|异|base.css:481、controls.css:83|
|常规|`.atlas-card[data-period="dusk"] .atlas-dusk-art`|opacity|异|card-sky.css:24、card-sky.css:81|
|常规|`#city-dialog .city-results`|max-height|异|city-settings.css:124、dialog-layout.css:75|
|常规|`#city-dialog .city-results`|overflow-y|同|city-settings.css:124、controls.css:28|
|常规|`.atlas-home-offset-amount`|white-space|异|clock-line.css:38、typography.css:174|
|常规|`.atlas-compact .atlas-card .atlas-sky`|opacity|同|compact-cards.css:18、solar-cards.css:40|
|常规|`.atlas-dock-head .atlas-live`|white-space|同|controls.css:101、time-dock.css:139|
|@media (max-width: 390px)|`.atlas-dock-head`|gap|同|controls.css:105、time-dock.css:84、time-dock.css:149|
|@media (max-width: 390px)|`.atlas-dock-head .atlas-live`|font-size|同|controls.css:112、time-dock.css:159|
|@media (max-width: 330px)|`.atlas-dock-head`|flex-wrap|同|controls.css:117、time-dock.css:167|
|常规|`.atlas-time-pair`|grid-template-columns|异|dialog-fields.css:11、groups-profiles.css:146|
|常规|`.atlas-work-status`|display, white-space|异|dialog-fields.css:33、groups-profiles.css:115|
|常规|`.atlas-work-status`|line-height|同|dialog-fields.css:33、groups-profiles.css:115|
|常规|`.atlas-meeting-graph-head`|padding-inline|异|dialog-scroll.css:2、meeting-chart.css:102|
|常规|`.atlas-meeting-graphic figcaption`|padding-inline|异|dialog-scroll.css:2、meeting-chart.css:152|
|常规|`.atlas-meeting-legend`|padding-inline|异|dialog-scroll.css:2、meeting-chart.css:134|
|常规|`.duration-chevron`|width, height|异|duration.css:45、duration.css:53|
|常规|`.duration-block`|padding, border-radius, background|异|duration.css:62、duration.css:80|
|常规|`.duration-block`|margin|同|duration.css:62、duration.css:80|
|常规|`.atlas-home:empty`|display|同|group-navigation.css:7、solar-cards.css:174|
|常规|`.holiday-tools`|align-items|异|holiday-dialog.css:11、holiday-dialog.css:105|
|常规|`.holiday-tools .atlas-btn`|padding, font-size|异|holiday-dialog.css:108、holiday-dialog.css:178|
|常规|`.holiday-row`|gap|异|holiday-dialog.css:148、holiday-dialog.css:173|
|常规|`.atlas-meeting-graphic`|margin, display, gap, min-width|同|meeting-chart.css:2、meeting-chart.css:90|
|常规|`.atlas-schedule-work`|fill, background|异|meeting-chart.css:33、meeting-chart.css:155|
|常规|`.atlas-schedule-contact`|fill, background|异|meeting-chart.css:37、meeting-chart.css:159|
|常规|`.atlas-schedule-rest`|fill, background|异|meeting-chart.css:41、meeting-chart.css:163|
|常规|`.atlas-schedule-off`|fill, background|同|meeting-chart.css:45、meeting-chart.css:167|
|常规|`.atlas-schedule-meeting`|fill, fill-opacity, stroke, stroke-width|异|meeting-chart.css:49、meeting-chart.css:128|
|常规|`.atlas-meeting-legend .atlas-schedule-meeting`|background|异|meeting-chart.css:56、meeting-chart.css:171|
|常规|`.atlas-meeting-graph-head`|display, gap|异|meeting-chart.css:63、meeting-chart.css:102、meeting-planner.css:136|
|常规|`.atlas-meeting-graph-head`|justify-content, flex-wrap, font-size|同|meeting-chart.css:63、meeting-chart.css:102|
|常规|`.atlas-meeting-graph-head`|align-items|同|meeting-chart.css:102、meeting-planner.css:136|
|常规|`.atlas-dialog .picker-trigger`|font-size, line-height|异|picker.css:6、picker.css:31|
|常规|`.picker-days`|gap|异|picker.css:56、picker.css:75|
|常规|`.atlas-cards`|position|同|sky-motion.css:2、solar-cards.css:314|
|常规|`#sky-moon-events dd`|font-size|异|solar-cards.css:96、solar-cards.css:108|
|常规|`.atlas-standalone .atlas-main`|padding-top|异|standalone.css:2、standalone.css:94|
|常规|`.atlas-standalone .atlas-title-row`|margin|异|standalone.css:11、standalone.css:91|
|@media (min-width: 701px)|`.atlas-standalone .atlas-head`|grid-template-columns|异|standalone.css:34、standalone.css:101|
|@media (min-width: 701px)|`.atlas-standalone .atlas-title-row`|grid-column|异|standalone.css:43、standalone.css:104|
|常规|`.atlas-ruler-selected`|font-variant-numeric|同|time-dock.css:35、typography.css:40|
|常规|`.atlas-collapsed-time`|font-variant-numeric|同|time-dock.css:66、typography.css:40|
|@media (max-width: 390px)|`.atlas-dock-head #dock-date`|font-size|同|time-dock.css:87、time-dock.css:152|
|常规|`.atlas-actions`|justify-content|同|toolbar-settings.css:2、toolbar-settings.css:38|
|常规|`.atlas-group-create`|flex-wrap|异|toolbar-settings.css:142、toolbar-settings.css:153|
|常规|`html[lang="zh-CN"] :is(.atlas-main, .atlas-dock, .atlas-dialog, .drop-panel)`|font-family|同|typography.css:20、typography.css:103|
|常规|`.forecast-strip:after`|border-left|异|daylight.css:154、daylight.css:161|
|常规|`#daylight .day-head`|gap|异|map.css:14、map.css:23|
|常规|`.day-info`|display, gap|异|map.css:14、map.css:167|
|常规|`.day-key`|gap|异|map.css:14、map.css:108|
|常规|`.day-key > span`|gap, flex-wrap|异|map.css:14、map.css:115|
|常规|`.day-sun`|border|异|map.css:61、map.css:98|
|常规|`.map-bar`|gap, flex-wrap|异|map.css:285、map.css:296|
|常规|`.offset-key`|gap|异|map.css:285、map.css:351|
|常规|`h1`|margin|异|site.css:138、site.css:144|

</details>

## 附录 C · 高优先级、重要声明与复用候选

<details>
<summary>展开 39 个高优先级分支</summary>

| 规则起点 | 权重 | 选择器 |
|---|---|---|
|holiday-dialog.css:40|(2, 4, 0)|`#profile-dialog #details-panel > .profile-section:last-child > .field:last-child`|
|solar-cards.css:154|(2, 1, 1)|`#sky-sun #sky-photo th:first-child`|
|schedule.css:61|(2, 1, 1)|`#profile-dialog #details-panel .profile-section h3`|
|schedule.css:57|(2, 1, 0)|`#profile-dialog #details-panel .profile-section`|
|city-settings.css:140|(2, 1, 0)|`#city-dialog #home-browser-cities .city-option`|
|city-settings.css:121|(2, 1, 0)|`#city-dialog #city-manual > .field`|
|city-settings.css:114|(2, 1, 0)|`#city-dialog #home-location-result:empty`|
|city-settings.css:106|(2, 1, 0)|`#city-dialog #home-nearby .city-option`|
|altitude-chart.css:182|(2, 1, 0)|`#sky-dialog.annual-view :is(#sky-sun, #sky-moon, #sky-date)`|
|city-settings.css:99|(2, 0, 0)|`#city-dialog #home-browser-city`|
|city-settings.css:96|(2, 0, 0)|`#city-dialog #home-browser-zone`|
|city-settings.css:85|(2, 0, 0)|`#city-dialog #home-source`|
|city-settings.css:136|(2, 0, 0)|`#city-dialog #home-browser-cities`|
|city-settings.css:129|(2, 0, 0)|`#city-dialog #home-locate`|
|city-settings.css:117|(2, 0, 0)|`#city-dialog #city-manual`|
|city-settings.css:110|(2, 0, 0)|`#city-dialog #home-location-result`|
|city-settings.css:102|(2, 0, 0)|`#city-dialog #home-nearby`|
|altitude-chart.css:310|(2, 0, 0)|`#sky-dialog #sky-date`|
|altitude-chart.css:200|(2, 0, 0)|`#astro-panel #annual-year`|
|events.css:184|(1, 3, 2)|`#event-education-dialog .atlas-dialog-body > section:last-child > p:last-child`|
|duration.css:116|(1, 3, 1)|`#duration-body .duration-point > .duration-actions:nth-child(2) > button`|
|duration.css:111|(1, 3, 1)|`#duration-body .duration-point > .duration-actions:first-child > button`|
|sharing.css:59|(1, 3, 0)|`#share-dialog .atlas-share-actions .atlas-btn[hidden]`|
|map.css:391|(1, 3, 0)|`#daylight:has(.zone-data:not([hidden])) .day-info`|
|install-and-dock.css:30|(1, 3, 0)|`#cards:not(.atlas-sort-mode) > .atlas-card:nth-child(n + 9)`|
|playback.css:91|(0, 6, 1)|`.atlas-playing .atlas-clock-line:has(> .atlas-time > small:not(:empty)):has( > .atlas-home-time-offset:not([hidden]) )`|
|clock-line.css:126|(0, 5, 2)|`.atlas-clock-line:has(> .atlas-time > small:first-child:not(:empty)) > .atlas-time > span`|
|clock-line.css:121|(0, 5, 2)|`.atlas-clock-line:has(> .atlas-time > small:first-child:not(:empty)) > .atlas-time > small`|
|clock-line.css:136|(0, 5, 1)|`.atlas-clock-line:has(> .atlas-time > small:not(:empty)) > .atlas-home-time-offset:not([hidden])`|
|clock-line.css:131|(0, 5, 1)|`.atlas-clock-line:has(> .atlas-time > small:not(:empty)):has( > .atlas-home-time-offset:not([hidden]) )`|
|sharing.css:15|(0, 5, 0)|`.atlas-png-stage.atlas-compact .atlas-solar:not([data-ready]):not([data-phase-ready])`|
|card-sky.css:97|(0, 5, 0)|`:root:not([data-theme]) .atlas-card[data-period="dawn"] .atlas-sky`|
|card-sky.css:89|(0, 5, 0)|`:root[data-theme="dark"] .atlas-card[data-period="dawn"] .atlas-sky`|
|base.css:524|(0, 5, 0)|`:root:not([data-theme]) .atlas-card[data-period="dusk"] .atlas-sky`|
|base.css:521|(0, 5, 0)|`:root:not([data-theme]) .atlas-card[data-period="day"] .atlas-sky`|
|base.css:509|(0, 5, 0)|`:root[data-theme="dark"] .atlas-card[data-period="dusk"] .atlas-sky`|
|base.css:506|(0, 5, 0)|`:root[data-theme="dark"] .atlas-card[data-period="day"] .atlas-sky`|
|base.css:125|(0, 5, 0)|`:is(.atlas-btn.primary, .atlas-group-tab[aria-pressed="true"], .atlas-clock-category .atlas-btn[aria-pressed="true"]):enabled:active`|
|base.css:121|(0, 5, 0)|`:is(.atlas-btn.primary, .atlas-group-tab[aria-pressed="true"], .atlas-clock-category .atlas-btn[aria-pressed="true"]):enabled:hover`|

</details>

<details>
<summary>展开 37 条 !important</summary>

| 声明位置 | 属性和值 | 选择器 |
|---|---|---|
|altitude-chart.css:4|`display: none`|`#sky-altitude-section[hidden],#sky-altitude-use[hidden]`|
|altitude-chart.css:180|`display: none`|`#sky-dialog [hidden]`|
|base.css:417|`display: none`|`.atlas-dialog [hidden]`|
|calendar.css:3|`display: none`|`.atlas-countdown[hidden],.atlas-minimal .atlas-countdown`|
|calendar.css:90|`display: none`|`#compact[hidden],.atlas-minimal .atlas-card-actions`|
|city-settings.css:46|`display: none`|`#home-source[hidden],#home-browser[hidden],#home-location[hidden],#city-manual[hidden]`|
|clock-line.css:57|`display: none`|`.atlas-home-time-offset[hidden]`|
|dialog-layout.css:88|`display: none`|`#shared-meeting-description[hidden]`|
|group-navigation.css:46|`display: none`|`#share-duration-field[hidden],#share-duration-summary[hidden],#share-calendar[hidden]`|
|group-navigation.css:100|`display: none`|`#atlas-time-offset[hidden],#atlas-collapsed-offset[hidden],#group-tabs[hidden],#group-select[hidden]`|
|groups-profiles.css:36|`display: none`|`.atlas-update-notice[hidden]`|
|groups-profiles.css:113|`display: none`|`.atlas-city-note:empty,.atlas-city-contacts:empty,.atlas-work-status[hidden]`|
|holiday-dialog.css:8|`display: none`|`#profile-dialog [hidden]`|
|install-and-dock.css:2|`display: none`|`#collapsed-play-time[hidden]`|
|install-and-dock.css:8|`display: none`|`.atlas-install-guide[hidden],#atlas-install-native[hidden]`|
|meeting-slots.css:32|`display: none`|`#meeting-results:empty`|
|playback.css:26|`display: none`|`.atlas-play-btn[aria-pressed="false"] .atlas-pause-icon,.atlas-play-btn[aria-pressed="true"] .atlas-play-icon`|
|shared-view.css:8|`display: none`|`.atlas-locked-share .atlas-actions :is(#settings, #sort, #add, #groups-toggle, #meeting-open,#duration-open),.atlas-locked-share #group-bar,.atlas-locked-share .atlas-dock`|
|shared-view.css:27|`display: none`|`.atlas-shared-meeting[hidden],.atlas-shared-meeting button[hidden],.atlas-meeting-end[hidden]`|
|shared-view.css:53|`display: none`|`#shared-notice[hidden]`|
|sharing.css:11|`display: none`|`#share-export-png[hidden],#share-send[hidden]`|
|sharing.css:14|`transition: none`|`.atlas-png-stage .atlas-card`|
|sharing.css:19|`display: none`|`.atlas-png-layout[hidden]`|
|sharing.css:59|`display: none`|`#share-dialog .atlas-share-actions .atlas-btn[hidden]`|
|sky-motion.css:13|`display: none`|`.atlas-clock-change[hidden]`|
|sky-motion.css:57|`animation-play-state: paused`|`.atlas-sky-paused .atlas-clouds,.atlas-sky-paused .atlas-star`|
|solar-cards.css:8|`color: inherit`|`.atlas-card .atlas-sky`|
|solar-cards.css:20|`color: inherit`|`.atlas-card .atlas-sky :is( .atlas-day-art, .atlas-dawn-art, .atlas-dusk-art, .atlas-night-art, .atlas-sky-moon )`|
|solar-cards.css:23|`opacity: var(--sky-cloud)`|`.atlas-card[data-solar] .atlas-clouds`|
|solar-cards.css:32|`display: inline`|`.atlas-card[data-solar] .atlas-sky :is(.atlas-day-art, .atlas-night-art)`|
|sorting.css:42|`display: block`|`.atlas-dialog .atlas-city-check[hidden]`|
|time-dock.css:29|`display: none`|`.atlas-day-relation[hidden],#collapsed-time[hidden]`|
|toolbar-settings.css:7|`display: none`|`.atlas-group-bar[hidden]`|
|toolbar-settings.css:182|`display: none`|`#sort[hidden]`|
|map.css:12|`display: none`|`#daylight [hidden]`|
|site.css:93|`padding-block: 12px`|`nav`|
|site.css:548|`display: none`|`.tool-main [hidden]`|

</details>

<details>
<summary>展开 218 条与既有 token 数值相同的声明位置</summary>

按属性和完整值分组，同文件内使用逗号分隔行号。重复行号表示同一行内多个声明。仅为核查入口，是否替换仍按角色决定。

| 属性 | 值 | 数量 | 声明位置 |
|---|---|---:|---|
|border-radius|10px|11|base.css:100、dropdown.css:76、events.css:191,253、holiday-dialog.css:88,171、install-and-dock.css:20、meeting-slots.css:18、segmented-radio.css:17、typography.css:140、daylight.css:217|
|border-radius|8px|6|altitude-chart.css:243、holiday-dialog.css:72、meeting-summary.css:4、site.css:121,437,454|
|font-size|12px|41|altitude-chart.css:39,109,244、base.css:307,484、card-actions.css:88、clock-line.css:27,182、compact-cards.css:38、events.css:110,202,328、group-navigation.css:119、groups-profiles.css:39,96,163、holiday-dialog.css:166,212,240、install-and-dock.css:17,19,21、meeting-chart.css:68,108、meeting-planner.css:99、meeting-slots.css:27、meeting-summary.css:16、picker.css:81、shared-view.css:39、sharing.css:10、solar-cards.css:159,189、time-dock.css:46,157、toolbar-settings.css:133,137,150、typography.css:170、map.css:111,360、site.css:132|
|font-size|13px|42|altitude-chart.css:140,172,190、base.css:222,277,303,348,408,448、city-settings.css:133、duration.css:76,177、events.css:69,240,402、group-navigation.css:26,38、groups-profiles.css:21,33、holiday-dialog.css:112,188、install-and-dock.css:9、meeting-slots.css:10、picker.css:282、schedule.css:50、shared-view.css:34、solar-cards.css:94,129,359、time-dock.css:163、typography.css:123、daylight.css:226、map.css:40,211,336、site.css:278,316,337,500,519,525,554|
|font-size|14px|23|altitude-chart.css:31、dialog-layout.css:131、duration.css:4、events.css:6,173、groups-profiles.css:90、holiday-dialog.css:142,156、meeting-planner.css:15、picker.css:12,276、segmented-radio.css:8、sharing.css:9、solar-cards.css:57、standalone.css:26,75、time-dock.css:68、daylight.css:20、map.css:8、site.css:113,291,581,586|
|font-size|18px|2|map.css:32、site.css:326|
|font-weight|400|5|base.css:258,436、meeting-planner.css:164、schedule.css:18、daylight.css:206|
|font-weight|500|10|base.css:206,223,309、group-navigation.css:53、groups-profiles.css:97、holiday-dialog.css:204、picker.css:88、solar-cards.css:145,152、typography.css:129|
|font-weight|600|19|altitude-chart.css:177、base.css:103,197,270、card-actions.css:56,89、clock-line.css:30、events.css:272,409、groups-profiles.css:120、picker.css:277、sharing.css:24,33、solar-cards.css:99,141,190、time-dock.css:16、typography.css:124,155|
|gap|4px|26|altitude-chart.css:139,259,304、base.css:421、city-settings.css:104,138、clock-line.css:14,64、controls.css:106、holiday-dialog.css:49,231、meeting-planner.css:182,185、picker.css:34、playback.css:41、schedule.css:23,49、time-dock.css:85,150、toolbar-settings.css:69、zone-clocks.css:4、daylight.css:8,64,172、map.css:116,289|
|gap|6px|25|altitude-chart.css:28,189、base.css:365,479、city-settings.css:90、clock-line.css:5、controls.css:95、events.css:221,260,312,349,399、holiday-dialog.css:14,140、install-and-dock.css:23、meeting-planner.css:140、meeting-slots.css:4,9、picker.css:61、playback.css:8、schedule.css:6、daylight.css:225、map.css:29,299,392|
|height|34px|3|sharing.css:31、solar-cards.css:53、time-dock.css:54|
|height|40px|1|install-and-dock.css:20|
|min-height|40px|1|toolbar-settings.css:167|
|opacity|0.5|2|base.css:439、dropdown.css:116|
|padding-inline|8px|1|map.css:226|

</details>

<details>
<summary>展开 39 组至少含两条声明的相同块</summary>

每个位置指向首个选择器行。不同条件下的回退和控件语义差异仍须保留。

| 声明数 | 块数 | 属性序列 | 规则位置 |
|---:|---:|---|---|
|10|2|color-scheme, --bg, --paper, --ink, --muted, --line, --brand, --soft, --nav, --shadow|site.css:13、site.css:26|
|6|2|position, width, height, overflow, clip-path, white-space|controls.css:135、toolbar-settings.css:28|
|5|2|cursor, color, font-size, line-height, min-height|holiday-dialog.css:209、holiday-dialog.css:237|
|5|2|display, place-items, padding, width, flex|install-and-dock.css:3、time-dock.css:56|
|4|2|--button-fill-primary-border, --atlas-toolbar-shadow, --atlas-toolbar-pressed-shadow, --atlas-card-shadow|base.css:47、base.css:54|
|4|2|display, aspect-ratio, width, height|events.css:83、map.css:55|
|4|3|display, align-items, justify-content, gap|groups-profiles.css:177、meeting-planner.css:8、toolbar-settings.css:120|
|4|2|margin, display, gap, min-width|meeting-chart.css:2、meeting-chart.css:90|
|4|2|display, width, height, overflow|meeting-chart.css:70、meeting-chart.css:96|
|4|2|white-space, overflow, text-overflow, overflow-wrap|playback.css:71、playback.css:82|
|3|2|background, color, border-color|base.css:113、holiday-dialog.css:77|
|3|2|color, background, border-color|controls.css:128、toolbar-settings.css:9|
|3|2|background, color, border-color|duration.css:57、holiday-dialog.css:116|
|3|2|height, border-radius, background|meeting-planner.css:33、meeting-planner.css:49|
|3|2|display, width, height|meeting-summary.css:80、site.css:195|
|3|2|width, height, flex|sharing.css:60、map.css:199|
|3|2|background, color, border-color|site.css:173、site.css:458|
|2|2|--altitude-sun, --altitude-moon|altitude-chart.css:14、altitude-chart.css:19|
|2|2|font-size, padding|base.css:302、base.css:347|
|2|3|color, font-size|base.css:406、events.css:66、solar-cards.css:91|
|2|4|min-width, overflow-wrap|base.css:442、duration.css:41、holiday-dialog.css:22、holiday-dialog.css:250|
|2|2|--atlas-card-rgb, color|base.css:498、base.css:513|
|2|2|--atlas-card-rgb, color|base.css:502、base.css:517|
|2|2|outline, outline-offset|card-actions.css:23、solar-cards.css:219|
|2|2|--atlas-card-rgb, color|card-sky.css:85、card-sky.css:93|
|2|2|display, gap|city-settings.css:102、city-settings.css:136|
|2|2|padding, min-height|city-settings.css:106、city-settings.css:140|
|2|2|font-size, padding-inline|controls.css:108、time-dock.css:152|
|2|2|flex-wrap, justify-content|controls.css:117、time-dock.css:95|
|2|2|display, flex-direction|dialog-layout.css:13、standalone.css:123|
|2|4|width, height|dialog-layout.css:48、duration.css:53、duration.css:191、daylight.css:108|
|2|2|opacity, cursor|dropdown.css:28、picker.css:104|
|2|2|outline, outline-offset|holiday-dialog.css:82、meeting-planner.css:72|
|2|2|fill, background|meeting-chart.css:45、meeting-chart.css:167|
|2|2|outline, background|picker.css:241、picker.css:250|
|2|2|border-color, box-shadow|sharing.css:5、sharing.css:23|
|2|2|width, height|solar-cards.css:241、solar-cards.css:285|
|2|2|width, height|solar-cards.css:289、map.css:232|
|2|2|opacity, cursor|sorting.css:19、site.css:463|

</details>


## 附录 D · 复核方法

1. 取第 2 节提交及其完整历史，核对路径清单。依赖使用锁文件，依次运行 `npm ci`、`npm run check`、`npm test`、`npm run build`。只核对报告时无需发布。
2. TypeScript 5.9.3 通过 createSourceFile、forEachChild 遍历，以相对路径和源起点识别调用，按被调表达式末段名称和字面量首参分组。属性赋值计等号左侧以 on 加单词结尾的成员，含清理赋值。对非字面量构造、模板和动态导入另查调用方。Python 3.12 用 ast.parse，SVG 按 XML 节点，CSS 用 tinycss2 1.5.1、cssselect2 0.10.1 按第 5 节键分组。重算时不要扫描 dist 与 node_modules。
3. 使用 Playwright 1.62.0。指定可运行的 Chromium 路径到 CHROMIUM，独立执行第 3.1 节所列 `python tests/browser/脚本名.py .`。不要开启 TIMEATLAS_SMOKE_ONLY。若首个引擎抛出断言，分别驱动原 dialogs.exercise(browser, mobile)，保留失败结果。矩阵额外快照读取 #settings、#step、.atlas-dock-head、#hour-format 与 #offset-mode 的首项、#work-start input、.atlas-time-pair .atlas-drop、.atlas-profile-clock、#share-copy-times 及当前弹窗标题、正文和页脚。
4. CDP 样式使用跟踪只对同一导航有效，保持该次页面不刷新。另按第 3.3 节执行错误提示、慢加载和对照场景。独立探针与原始调试日志均留在仓库外，本次仅提交审计文档。
