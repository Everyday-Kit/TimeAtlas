# CSS 候选处置账本

基线为 74bedd7，复算对象为 5e93c14 的生产源文件。位置均指基线声明或规则起始行。site、daylight 和 map 位于 src/styles，其余位于 src/styles/atlas。行号可与 [原报告](../PROJECT-AUDIT.md) 附录 B、C 交叉核对。每表独立编号，同一个声明可能出现在多张表内。

## 同条件重复属性 · 101 组

| ID | 条件和选择器 | 属性 | 基线位置 | 结果与依据 |
| --- | --- | --- | --- | --- |
| D001 | 常规 `.annual-key-seasons` | `gap` | altitude-chart.css:261 / altitude-chart.css:288 | 合并。区分共享声明与最终局部值，保留 .annual-key-seasons 的实际 gap |
| D002 | 常规 `.atlas-actions` | `display` | base.css:86 / toolbar-settings.css:38 | 合并。保留顶栏安全区和左排，分组输入行默认不折行 |
| D003 | 常规 `.atlas-ruler-controls` | `display` | base.css:86 / playback.css:2 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D004 | 常规 `.atlas-card-actions` | `align-items` | base.css:86 / base.css:249 | 保留。城市卡片定位和交互区域受 P4-01 保护 |
| D005 | 常规 `.atlas-ruler-controls` | `align-items` | base.css:86 / playback.css:2 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D006 | 常规 `.atlas-ruler-controls` | `gap` | base.css:86 / playback.css:2 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D007 | 常规 `.atlas-actions` | `flex-wrap` | base.css:86 / toolbar-settings.css:38 | 合并。保留顶栏安全区和左排，分组输入行默认不折行 |
| D008 | 常规 `.atlas-card-actions` | `flex-wrap` | base.css:86 / base.css:249 | 保留。城市卡片定位和交互区域受 P4-01 保护 |
| D009 | 常规 `.atlas-offset` | `font-weight` | base.css:220 / base.css:226 | 保留。城市卡片时差排版受 P4-01 保护 |
| D010 | 常规 `.atlas-dock-head` | `display` | base.css:295 / controls.css:90 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D011 | 常规 `.atlas-dock-head` | `justify-content` | base.css:295 / controls.css:90 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D012 | 常规 `.atlas-dock-head` | `align-items` | base.css:295 / controls.css:90 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D013 | 常规 `.atlas-dock-head` | `gap` | base.css:295 / controls.css:39 / controls.css:90 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D014 | 常规 `.atlas-dock-head` | `flex-wrap` | base.css:295 / controls.css:90 / time-dock.css:136 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D015 | 常规 `.atlas-dock-head .atlas-btn` | `font-size` | base.css:302 / controls.css:44 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D016 | 常规 `.atlas-dock-head .atlas-btn` | `padding` | base.css:302 / controls.css:76 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D017 | 常规 `.atlas-ruler` | `height` | base.css:311 / time-dock.css:31 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D018 | 常规 `.atlas-ruler:after` | `height` | base.css:332 / time-dock.css:53 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D019 | 常规 `.atlas-dialog .field` | `min-width` | base.css:361 / dialog-fields.css:6 | 合并。普通字段、双列和日历格分层，保持字段排版和日历格间距 |
| D020 | 常规 `.atlas-dialog .city-option` | `display` | base.css:426 / sorting.css:23 | 合并。city-settings 保留 40dvh、滚动约束，sorting 保留选项网格 |
| D021 | 常规 `.atlas-dialog .city-option` | `align-items` | base.css:426 / sorting.css:23 | 合并。city-settings 保留 40dvh、滚动约束，sorting 保留选项网格 |
| D022 | `@media (max-width: 700px)` `.atlas-dock-head` | `gap` | base.css:478 / controls.css:80 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D023 | `@media (max-width: 700px)` `.atlas-dock-head .atlas-btn` | `padding` | base.css:481 / controls.css:83 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D024 | `@media (max-width: 700px)` `.atlas-dock-head .atlas-btn` | `font-size` | base.css:481 / controls.css:83 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D025 | 常规 `.atlas-card[data-period="dusk"] .atlas-dusk-art` | `opacity` | card-sky.css:24 / card-sky.css:81 | 保留。城市卡片日照或插画层受 P4-01 保护 |
| D026 | 常规 `#city-dialog .city-results` | `max-height` | city-settings.css:124 / dialog-layout.css:75 | 合并。city-settings 保留 40dvh、滚动约束，sorting 保留选项网格 |
| D027 | 常规 `#city-dialog .city-results` | `overflow-y` | city-settings.css:124 / controls.css:28 | 合并。city-settings 保留 40dvh、滚动约束，sorting 保留选项网格 |
| D028 | 常规 `.atlas-home-offset-amount` | `white-space` | clock-line.css:38 / typography.css:174 | 保留。城市卡片时差排版受 P4-01 保护 |
| D029 | 常规 `.atlas-compact .atlas-card .atlas-sky` | `opacity` | compact-cards.css:18 / solar-cards.css:40 | 保留。城市卡片日照或插画层受 P4-01 保护 |
| D030 | 常规 `.atlas-dock-head .atlas-live` | `white-space` | controls.css:101 / time-dock.css:139 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D031 | `@media (max-width: 390px)` `.atlas-dock-head` | `gap` | controls.css:105 / time-dock.css:84 / time-dock.css:149 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D032 | `@media (max-width: 390px)` `.atlas-dock-head .atlas-live` | `font-size` | controls.css:112 / time-dock.css:159 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D033 | `@media (max-width: 330px)` `.atlas-dock-head` | `flex-wrap` | controls.css:117 / time-dock.css:167 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D034 | 常规 `.atlas-time-pair` | `grid-template-columns` | dialog-fields.css:11 / groups-profiles.css:146 | 合并。普通字段、双列和日历格分层，保持字段排版和日历格间距 |
| D035 | 常规 `.atlas-work-status` | `display` | dialog-fields.css:33 / groups-profiles.css:115 | 保留。城市卡片状态换行与基线受 P4-01 保护 |
| D036 | 常规 `.atlas-work-status` | `white-space` | dialog-fields.css:33 / groups-profiles.css:115 | 保留。城市卡片状态换行与基线受 P4-01 保护 |
| D037 | 常规 `.atlas-work-status` | `line-height` | dialog-fields.css:33 / groups-profiles.css:115 | 保留。城市卡片状态换行与基线受 P4-01 保护 |
| D038 | 常规 `.atlas-meeting-graph-head` | `padding-inline` | dialog-scroll.css:2 / meeting-chart.css:102 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D039 | 常规 `.atlas-meeting-graphic figcaption` | `padding-inline` | dialog-scroll.css:2 / meeting-chart.css:152 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D040 | 常规 `.atlas-meeting-legend` | `padding-inline` | dialog-scroll.css:2 / meeting-chart.css:134 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D041 | 常规 `.duration-chevron` | `width` | duration.css:45 / duration.css:53 | 合并。保留小箭头与独立区块最终尺寸，区分总计和时间点 |
| D042 | 常规 `.duration-chevron` | `height` | duration.css:45 / duration.css:53 | 合并。保留小箭头与独立区块最终尺寸，区分总计和时间点 |
| D043 | 常规 `.duration-block` | `padding` | duration.css:62 / duration.css:80 | 合并。保留小箭头与独立区块最终尺寸，区分总计和时间点 |
| D044 | 常规 `.duration-block` | `border-radius` | duration.css:62 / duration.css:80 | 合并。保留小箭头与独立区块最终尺寸，区分总计和时间点 |
| D045 | 常规 `.duration-block` | `background` | duration.css:62 / duration.css:80 | 合并。保留小箭头与独立区块最终尺寸，区分总计和时间点 |
| D046 | 常规 `.duration-block` | `margin` | duration.css:62 / duration.css:80 | 合并。保留小箭头与独立区块最终尺寸，区分总计和时间点 |
| D047 | 常规 `.atlas-home:empty` | `display` | group-navigation.css:7 / solar-cards.css:174 | 保留。城市卡片定位和交互区域受 P4-01 保护 |
| D048 | 常规 `.holiday-tools` | `align-items` | holiday-dialog.css:11 / holiday-dialog.css:105 | 合并。holiday-dialog 保留行内 3px 间距与紧凑操作，年度导航仍为 12px |
| D049 | 常规 `.holiday-tools .atlas-btn` | `padding` | holiday-dialog.css:108 / holiday-dialog.css:178 | 合并。holiday-dialog 保留行内 3px 间距与紧凑操作，年度导航仍为 12px |
| D050 | 常规 `.holiday-tools .atlas-btn` | `font-size` | holiday-dialog.css:108 / holiday-dialog.css:178 | 合并。holiday-dialog 保留行内 3px 间距与紧凑操作，年度导航仍为 12px |
| D051 | 常规 `.holiday-row` | `gap` | holiday-dialog.css:148 / holiday-dialog.css:173 | 合并。holiday-dialog 保留行内 3px 间距与紧凑操作，年度导航仍为 12px |
| D052 | 常规 `.atlas-meeting-graphic` | `margin` | meeting-chart.css:2 / meeting-chart.css:90 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D053 | 常规 `.atlas-meeting-graphic` | `display` | meeting-chart.css:2 / meeting-chart.css:90 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D054 | 常规 `.atlas-meeting-graphic` | `gap` | meeting-chart.css:2 / meeting-chart.css:90 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D055 | 常规 `.atlas-meeting-graphic` | `min-width` | meeting-chart.css:2 / meeting-chart.css:90 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D056 | 常规 `.atlas-schedule-work` | `fill` | meeting-chart.css:33 / meeting-chart.css:155 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D057 | 常规 `.atlas-schedule-work` | `background` | meeting-chart.css:33 / meeting-chart.css:155 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D058 | 常规 `.atlas-schedule-contact` | `fill` | meeting-chart.css:37 / meeting-chart.css:159 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D059 | 常规 `.atlas-schedule-contact` | `background` | meeting-chart.css:37 / meeting-chart.css:159 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D060 | 常规 `.atlas-schedule-rest` | `fill` | meeting-chart.css:41 / meeting-chart.css:163 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D061 | 常规 `.atlas-schedule-rest` | `background` | meeting-chart.css:41 / meeting-chart.css:163 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D062 | 常规 `.atlas-schedule-off` | `fill` | meeting-chart.css:45 / meeting-chart.css:167 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D063 | 常规 `.atlas-schedule-off` | `background` | meeting-chart.css:45 / meeting-chart.css:167 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D064 | 常规 `.atlas-schedule-meeting` | `fill` | meeting-chart.css:49 / meeting-chart.css:128 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D065 | 常规 `.atlas-schedule-meeting` | `fill-opacity` | meeting-chart.css:49 / meeting-chart.css:128 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D066 | 常规 `.atlas-schedule-meeting` | `stroke` | meeting-chart.css:49 / meeting-chart.css:128 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D067 | 常规 `.atlas-schedule-meeting` | `stroke-width` | meeting-chart.css:49 / meeting-chart.css:128 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D068 | 常规 `.atlas-meeting-legend .atlas-schedule-meeting` | `background` | meeting-chart.css:56 / meeting-chart.css:171 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D069 | 常规 `.atlas-meeting-graph-head` | `display` | meeting-chart.css:63 / meeting-chart.css:102 / meeting-planner.css:136 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D070 | 常规 `.atlas-meeting-graph-head` | `justify-content` | meeting-chart.css:63 / meeting-chart.css:102 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D071 | 常规 `.atlas-meeting-graph-head` | `flex-wrap` | meeting-chart.css:63 / meeting-chart.css:102 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D072 | 常规 `.atlas-meeting-graph-head` | `gap` | meeting-chart.css:63 / meeting-chart.css:102 / meeting-planner.css:136 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D073 | 常规 `.atlas-meeting-graph-head` | `font-size` | meeting-chart.css:63 / meeting-chart.css:102 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D074 | 常规 `.atlas-meeting-graph-head` | `align-items` | meeting-chart.css:102 / meeting-planner.css:136 | 合并至 meeting-chart，保留最终配色、图头网格、滚动和非缩放描边 |
| D075 | 常规 `.atlas-dialog .picker-trigger` | `font-size` | picker.css:6 / picker.css:31 | 合并。普通字段、双列和日历格分层，保持字段排版和日历格间距 |
| D076 | 常规 `.atlas-dialog .picker-trigger` | `line-height` | picker.css:6 / picker.css:31 | 合并。普通字段、双列和日历格分层，保持字段排版和日历格间距 |
| D077 | 常规 `.picker-days` | `gap` | picker.css:56 / picker.css:75 | 合并。普通字段、双列和日历格分层，保持字段排版和日历格间距 |
| D078 | 常规 `.atlas-cards` | `position` | sky-motion.css:2 / solar-cards.css:314 | 保留。城市卡片定位和交互区域受 P4-01 保护 |
| D079 | 常规 `#sky-moon-events dd` | `font-size` | solar-cards.css:96 / solar-cards.css:108 | 合并。月升落保留 clamp 字号 |
| D080 | 常规 `.atlas-standalone .atlas-main` | `padding-top` | standalone.css:2 / standalone.css:94 | 合并。保留顶栏安全区和左排，分组输入行默认不折行 |
| D081 | 常规 `.atlas-standalone .atlas-title-row` | `margin` | standalone.css:11 / standalone.css:91 | 合并。保留顶栏安全区和左排，分组输入行默认不折行 |
| D082 | `@media (min-width: 701px)` `.atlas-standalone .atlas-head` | `grid-template-columns` | standalone.css:34 / standalone.css:101 | 合并。保留顶栏安全区和左排，分组输入行默认不折行 |
| D083 | `@media (min-width: 701px)` `.atlas-standalone .atlas-title-row` | `grid-column` | standalone.css:43 / standalone.css:104 | 合并。保留顶栏安全区和左排，分组输入行默认不折行 |
| D084 | 常规 `.atlas-ruler-selected` | `font-variant-numeric` | time-dock.css:35 / typography.css:40 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D085 | 常规 `.atlas-collapsed-time` | `font-variant-numeric` | time-dock.css:66 / typography.css:40 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D086 | `@media (max-width: 390px)` `.atlas-dock-head #dock-date` | `font-size` | time-dock.css:87 / time-dock.css:152 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D087 | 常规 `.atlas-actions` | `justify-content` | toolbar-settings.css:2 / toolbar-settings.css:38 | 合并。保留顶栏安全区和左排，分组输入行默认不折行 |
| D088 | 常规 `.atlas-group-create` | `flex-wrap` | toolbar-settings.css:142 / toolbar-settings.css:153 | 合并。保留顶栏安全区和左排，分组输入行默认不折行 |
| D089 | 常规 `html[lang="zh-CN"] :is(.atlas-main, .atlas-dock, .atlas-dialog, .drop-panel)` | `font-family` | typography.css:20 / typography.css:103 | 合并。time-dock 管几何，playback 管播放行，typography 管等宽数字 |
| D090 | 常规 `.forecast-strip:after` | `border-left` | daylight.css:154 / daylight.css:161 | 合并。区分共享声明与最终局部值，保留 .forecast-strip:after 的实际 border-left |
| D091 | 常规 `.day-info` | `display` | map.css:14 / map.css:167 | 保留。地图共享基础行与局部网格信息区，不改手势区域 |
| D092 | 常规 `#daylight .day-head` | `gap` | map.css:14 / map.css:23 | 保留。地图共享基础行与局部工具栏分行策略，不改手势区域 |
| D093 | 常规 `.day-info` | `gap` | map.css:14 / map.css:167 | 保留。地图共享基础行与局部网格信息区，不改手势区域 |
| D094 | 常规 `.day-key` | `gap` | map.css:14 / map.css:108 | 保留。地图共享基础行与局部图例不拆行，不改手势区域 |
| D095 | 常规 `.day-key > span` | `gap` | map.css:14 / map.css:115 | 保留。地图共享基础行与局部图例不拆行，不改手势区域 |
| D096 | 常规 `.day-key > span` | `flex-wrap` | map.css:14 / map.css:115 | 保留。地图共享基础行与局部图例不拆行，不改手势区域 |
| D097 | 常规 `.day-sun` | `border` | map.css:61 / map.css:98 | 保留。地图共享基础行与局部太阳描边、圆点定位，不改手势区域 |
| D098 | 常规 `.map-bar` | `gap` | map.css:285 / map.css:296 | 保留。地图共享基础行与局部工具栏分行策略，不改手势区域 |
| D099 | 常规 `.offset-key` | `gap` | map.css:285 / map.css:351 | 保留。地图共享基础行与局部刻度色带，不改手势区域 |
| D100 | 常规 `.map-bar` | `flex-wrap` | map.css:285 / map.css:296 | 保留。地图共享基础行与局部工具栏分行策略，不改手势区域 |
| D101 | 常规 `h1` | `margin` | site.css:138 / site.css:144 | 合并。区分共享声明与最终局部值，保留 h1 的实际 margin |

## 等值候选 · 218 条

| ID | 基线 | 条件和选择器 | 声明 | 结果与依据 |
| --- | --- | --- | --- | --- |
| T001 | altitude-chart.css:28 | 常规 `.atlas-altitude-heading` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T002 | altitude-chart.css:31 | 常规 `.atlas-altitude-heading h3` | `font-size: 14px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T003 | altitude-chart.css:39 | 常规 `.atlas-altitude-legend` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T004 | altitude-chart.css:109 | 常规 `.atlas-altitude-readout` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T005 | altitude-chart.css:139 | 常规 `.astro-controls label` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T006 | altitude-chart.css:140 | 常规 `.astro-controls label` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T007 | altitude-chart.css:172 | 常规 `.astro-values, #astro-panel .hint` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T008 | altitude-chart.css:177 | 常规 `.astro-values` | `font-weight: 600` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T009 | altitude-chart.css:189 | 常规 `.annual-legend` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T010 | altitude-chart.css:190 | 常规 `.annual-legend` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T011 | altitude-chart.css:243 | 常规 `.annual-status` | `border-radius: 8px` | 保留。图表、地图、会议摘要或观测内容的信息面板圆角独立于普通表单 |
| T012 | altitude-chart.css:244 | 常规 `.annual-status` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T013 | altitude-chart.css:259 | 常规 `.annual-chart-key` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T014 | altitude-chart.css:304 | 常规 `.rise-set-label, #sky-events dt, #sky-moon-events dt` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T015 | base.css:100 | 常规 `.atlas-btn` | `border-radius: 10px` | 保留。旧按钮基值，普通操作另用 token，隔离卡片 |
| T016 | base.css:103 | 常规 `.atlas-btn` | `font-weight: 600` | 保留。旧按钮基值，普通操作另用 token，隔离卡片 |
| T017 | base.css:197 | 常规 `.atlas-time` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T018 | base.css:206 | 常规 `.atlas-time small` | `font-weight: 500` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T019 | base.css:222 | 常规 `.atlas-date, .atlas-offset` | `font-size: 13px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T020 | base.css:223 | 常规 `.atlas-date, .atlas-offset` | `font-weight: 500` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T021 | base.css:258 | 常规 `.atlas-landmark` | `font-weight: 400` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T022 | base.css:270 | 常规 `.atlas-home` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T023 | base.css:277 | 常规 `.atlas-note` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T024 | base.css:303 | 常规 `.atlas-dock-head .atlas-btn` | `font-size: 13px` | 替换或合并。普通按钮字号 token |
| T025 | base.css:307 | 常规 `.atlas-live` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T026 | base.css:309 | 常规 `.atlas-live` | `font-weight: 500` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T027 | base.css:348 | 常规 `.atlas-ruler-controls button` | `font-size: 13px` | 合并。由对应普通按钮、单选或窄屏规则继承 |
| T028 | base.css:365 | 常规 `.atlas-dialog .field` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T029 | base.css:408 | 常规 `.atlas-dialog .hint` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T030 | base.css:421 | 常规 `.atlas-dialog .city-results` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T031 | base.css:436 | 常规 `.atlas-dialog .city-option small` | `font-weight: 400` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T032 | base.css:439 | 常规 `.atlas-dialog button:disabled` | `opacity: 0.5` | 替换。control-disabled-opacity |
| T033 | base.css:448 | 常规 `.atlas-status` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T034 | base.css:479 | `@media (max-width: 700px)` `.atlas-dock-head` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T035 | base.css:484 | `@media (max-width: 700px)` `.atlas-dock-head .atlas-btn, .atlas-ruler-controls button` | `font-size: 12px` | 替换或合并。紧凑按钮字号 token |
| T036 | card-actions.css:56 | 常规 `.atlas-swipe-delete` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T037 | card-actions.css:88 | 常规 `.atlas-order button` | `font-size: 12px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T038 | card-actions.css:89 | 常规 `.atlas-order button` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T039 | city-settings.css:90 | 常规 `#city-dialog .atlas-home-source-panel` | `gap: 6px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T040 | city-settings.css:104 | 常规 `#city-dialog #home-nearby` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T041 | city-settings.css:133 | 常规 `#city-dialog #home-locate` | `font-size: 13px` | 替换或合并。普通按钮字号 token |
| T042 | city-settings.css:138 | 常规 `#city-dialog #home-browser-cities` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T043 | clock-line.css:5 | 常规 `.atlas-clock-line` | `gap: 6px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T044 | clock-line.css:14 | 常规 `.atlas-time:has(> small:first-child)` | `gap: 4px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T045 | clock-line.css:27 | 常规 `.atlas-home-time-offset` | `font-size: 12px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T046 | clock-line.css:30 | 常规 `.atlas-home-time-offset` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T047 | clock-line.css:64 | `@container (max-width:370px)` `.atlas-clock-line` | `gap: 4px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T048 | clock-line.css:182 | `@media (min-width: 600px)` `.atlas-meeting-quick .atlas-btn` | `font-size: 12px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T049 | compact-cards.css:38 | 常规 `.atlas-compact .atlas-date, .atlas-compact .atlas-offset` | `font-size: 12px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T050 | controls.css:95 | 常规 `.atlas-dock-head` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T051 | controls.css:106 | `@media (max-width: 390px)` `.atlas-dock-head` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T052 | dialog-layout.css:131 | 常规 `.atlas-dialog-status` | `font-size: 14px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T053 | dropdown.css:76 | 常规 `.drop-panel` | `border-radius: 10px` | 保留。浮层与禁用选项区别于禁用按钮 |
| T054 | dropdown.css:116 | 常规 `.drop-panel [aria-disabled="true"]` | `opacity: 0.5` | 保留。浮层与禁用选项区别于禁用按钮 |
| T055 | duration.css:4 | 常规 `#duration-body` | `font-size: 14px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T056 | duration.css:76 | 常规 `.duration-total .duration-actions` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T057 | duration.css:177 | 常规 `#duration-body .hint` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T058 | events.css:6 | 常规 `#events-body` | `font-size: 14px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T059 | events.css:69 | 常规 `.event-reference, .event-row time` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T060 | events.css:110 | 常规 `.event-key` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T061 | events.css:173 | 常规 `#event-education-dialog .atlas-dialog-body` | `font-size: 14px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T062 | events.css:191 | 常规 `.event-education-figure` | `border-radius: 10px` | 保留。图表、地图、会议摘要或观测内容的信息面板圆角独立于普通表单 |
| T063 | events.css:202 | 常规 `.event-education-figure figcaption` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T064 | events.css:221 | 常规 `.observation-heading, .obs-line, .observation .atlas-btn:not(.primary)` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T065 | events.css:240 | 常规 `.observation` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T066 | events.css:253 | 常规 `.obs-location, .obs-summary` | `border-radius: 10px` | 保留。图表、地图、会议摘要或观测内容的信息面板圆角独立于普通表单 |
| T067 | events.css:260 | 常规 `.obs-location` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T068 | events.css:272 | 常规 `.observation summary` | `font-weight: 600` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T069 | events.css:312 | 常规 `.obs-window .obs-use` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T070 | events.css:328 | 常规 `.event-preview` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T071 | events.css:349 | 常规 `.view-controls, .view-legend` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T072 | events.css:399 | 常规 `.event-rating` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T073 | events.css:402 | 常规 `.event-rating` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T074 | events.css:409 | 常规 `.event-type-group summary` | `font-weight: 600` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T075 | group-navigation.css:26 | 常规 `.atlas-share-duration-options label > span` | `font-size: 13px` | 合并。由对应普通按钮、单选或窄屏规则继承 |
| T076 | group-navigation.css:38 | 常规 `.atlas-share-duration-summary` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T077 | group-navigation.css:53 | 常规 `.atlas-time-offset, .atlas-collapsed-offset` | `font-weight: 500` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T078 | group-navigation.css:119 | 常规 `.atlas-city-section-title` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T079 | groups-profiles.css:21 | 常规 `.atlas-settings-buttons .atlas-btn` | `font-size: 13px` | 合并。由对应普通按钮、单选或窄屏规则继承 |
| T080 | groups-profiles.css:33 | 常规 `.atlas-update-notice` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T081 | groups-profiles.css:39 | 常规 `.atlas-update-notice .atlas-btn` | `font-size: 12px` | 替换或合并。紧凑按钮字号 token |
| T082 | groups-profiles.css:90 | 常规 `.atlas-group-label` | `font-size: 14px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T083 | groups-profiles.css:96 | 常规 `.atlas-city-note` | `font-size: 12px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T084 | groups-profiles.css:97 | 常规 `.atlas-city-note` | `font-weight: 500` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T085 | groups-profiles.css:120 | 常规 `.atlas-work-status` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T086 | groups-profiles.css:163 | 常规 `.atlas-weekdays label` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T087 | holiday-dialog.css:14 | 常规 `.holiday-tools, .city-year` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T088 | holiday-dialog.css:49 | 常规 `#profile-dialog .atlas-weekdays` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T089 | holiday-dialog.css:72 | 常规 `#profile-dialog .atlas-weekdays label > span` | `border-radius: 8px` | 替换。control-radius |
| T090 | holiday-dialog.css:88 | 常规 `.holiday-settings` | `border-radius: 10px` | 保留。信息容器圆角，独立于按钮 |
| T091 | holiday-dialog.css:112 | 常规 `.holiday-tools .atlas-btn` | `font-size: 13px` | 合并。后置 12px 紧凑动作生效 |
| T092 | holiday-dialog.css:140 | 常规 `.holiday-check` | `gap: 6px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T093 | holiday-dialog.css:142 | 常规 `.holiday-check` | `font-size: 14px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T094 | holiday-dialog.css:156 | 常规 `.year-view, .holiday-row, .holiday-info` | `font-size: 14px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T095 | holiday-dialog.css:166 | 常规 `.year-view small` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T096 | holiday-dialog.css:171 | 常规 `.holiday-info` | `border-radius: 10px` | 保留。信息容器圆角，独立于按钮 |
| T097 | holiday-dialog.css:188 | 常规 `.holiday-row .holiday-jump, .holiday-info .next-holiday` | `font-size: 13px` | 替换或合并。普通按钮字号 token |
| T098 | holiday-dialog.css:204 | 常规 `.holiday-info .next-holiday > span` | `font-weight: 500` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T099 | holiday-dialog.css:212 | 常规 `.holiday-details > summary` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T100 | holiday-dialog.css:231 | 常规 `.holiday-edit-fields .field` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T101 | holiday-dialog.css:240 | 常规 `.holiday-source summary` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T102 | install-and-dock.css:9 | 常规 `.atlas-install-guide` | `font-size: 13px` | 保留。安装说明的步骤示意与提示 |
| T103 | install-and-dock.css:17 | 常规 `.atlas-install-platform` | `font-size: 12px` | 保留。安装说明的步骤示意与提示 |
| T104 | install-and-dock.css:19 | 常规 `.atlas-install-steps li` | `font-size: 12px` | 保留。安装说明的步骤示意与提示 |
| T105 | install-and-dock.css:20 | 常规 `.atlas-install-step-icon` | `height: 40px` | 保留。安装说明的步骤示意与提示 |
| T106 | install-and-dock.css:20 | 常规 `.atlas-install-step-icon` | `border-radius: 10px` | 保留。安装说明的步骤示意与提示 |
| T107 | install-and-dock.css:21 | 常规 `.atlas-install-hint` | `font-size: 12px` | 保留。安装说明的步骤示意与提示 |
| T108 | install-and-dock.css:23 | 常规 `#atlas-install-native` | `gap: 6px` | 保留。安装说明的步骤示意与提示 |
| T109 | meeting-chart.css:68 | 常规 `.atlas-meeting-graph-head` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T110 | meeting-chart.css:108 | 常规 `.atlas-meeting-graph-head` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T111 | meeting-planner.css:15 | 常规 `.atlas-meeting-slider-heading output` | `font-size: 14px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T112 | meeting-planner.css:99 | 常规 `.atlas-char-count` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T113 | meeting-planner.css:140 | 常规 `.atlas-meeting-graph-head` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T114 | meeting-planner.css:164 | 常规 `.atlas-meeting-date-tag` | `font-weight: 400` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T115 | meeting-planner.css:182 | `@media (max-width: 360px)` `.atlas-meeting-graph-head` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T116 | meeting-planner.css:185 | `@media (max-width: 360px)` `.atlas-meeting-local-details` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T117 | meeting-slots.css:4 | 常规 `.atlas-meeting-cities` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T118 | meeting-slots.css:9 | 常规 `.atlas-meeting-cities label` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T119 | meeting-slots.css:10 | 常规 `.atlas-meeting-cities label` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T120 | meeting-slots.css:18 | 常规 `.atlas-meeting-slot` | `border-radius: 10px` | 保留。图表、地图、会议摘要或观测内容的信息面板圆角独立于普通表单 |
| T121 | meeting-slots.css:27 | 常规 `.atlas-meeting-slot p` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T122 | meeting-summary.css:4 | 常规 `.atlas-meeting-summary` | `border-radius: 8px` | 保留。图表、地图、会议摘要或观测内容的信息面板圆角独立于普通表单 |
| T123 | meeting-summary.css:16 | 常规 `.atlas-meeting-summary-head` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T124 | picker.css:12 | 常规 `.atlas-picker button:where(:not(.atlas-drop, .picker-period)), .atlas-dialog .picker-trigger` | `font-size: 14px` | 替换或合并。字段排版 token |
| T125 | picker.css:34 | 常规 `.atlas-dialog .picker-trigger` | `gap: 4px` | 保留。日历网格、箭头或时段提示的局部排版 |
| T126 | picker.css:61 | 常规 `.picker-nav, .picker-days, .picker-options:not(:empty)` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T127 | picker.css:81 | 常规 `.picker-days span` | `font-size: 12px` | 保留。日历网格、箭头或时段提示的局部排版 |
| T128 | picker.css:88 | 常规 `.picker-days button` | `font-weight: 500` | 保留。日历网格、箭头或时段提示的局部排版 |
| T129 | picker.css:276 | 常规 `.picker-time-row > span` | `font-size: 14px` | 保留。日历网格、箭头或时段提示的局部排版 |
| T130 | picker.css:277 | 常规 `.picker-time-row > span` | `font-weight: 600` | 保留。日历网格、箭头或时段提示的局部排版 |
| T131 | picker.css:282 | 常规 `.picker-error:not(:empty)` | `font-size: 13px` | 保留。日历网格、箭头或时段提示的局部排版 |
| T132 | playback.css:8 | 常规 `.atlas-ruler-controls` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T133 | playback.css:41 | `@media (max-width: 360px)` `.atlas-ruler-controls` | `gap: 4px` | 替换。相同职责使用 control-gap-small，按宿主保留响应式差异 |
| T134 | schedule.css:6 | 常规 `.atlas-position:not([hidden]), .schedule-options` | `gap: 6px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T135 | schedule.css:18 | 常规 `.atlas-position-count` | `font-weight: 400` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T136 | schedule.css:23 | 常规 `.atlas-position-actions` | `gap: 4px` | 替换。相同职责使用 control-gap-small，按宿主保留响应式差异 |
| T137 | schedule.css:49 | 常规 `.schedule-options [role="status"]` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T138 | schedule.css:50 | 常规 `.schedule-options [role="status"]` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T139 | segmented-radio.css:8 | 常规 `.atlas-duration-field legend` | `font-size: 14px` | 替换或合并。字段排版 token |
| T140 | segmented-radio.css:17 | 常规 `.atlas-duration-options` | `border-radius: 10px` | 保留。分段外壳和两端 10px 匹配 |
| T141 | shared-view.css:34 | 常规 `.atlas-shared-meeting p` | `font-size: 13px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T142 | shared-view.css:39 | 常规 `.atlas-meeting-end` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T143 | sharing.css:9 | 常规 `.atlas-share-choice-text strong` | `font-size: 14px` | 保留。分享说明、预览插画或卡片缩略图比例 |
| T144 | sharing.css:10 | 常规 `.atlas-share-choice-text small` | `font-size: 12px` | 保留。分享说明、预览插画或卡片缩略图比例 |
| T145 | sharing.css:24 | 常规 `.atlas-png-layout-title` | `font-weight: 600` | 保留。分享说明、预览插画或卡片缩略图比例 |
| T146 | sharing.css:31 | 常规 `.atlas-png-preview-sky` | `height: 34px` | 保留。分享说明、预览插画或卡片缩略图比例 |
| T147 | sharing.css:33 | 常规 `.atlas-png-preview-solar` | `font-weight: 600` | 保留。分享说明、预览插画或卡片缩略图比例 |
| T148 | solar-cards.css:53 | 常规 `#sky-summary .atlas-phase` | `height: 34px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T149 | solar-cards.css:57 | 常规 `#sky-summary span` | `font-size: 14px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T150 | solar-cards.css:94 | 常规 `#sky-events dt, #sky-moon-events dt` | `font-size: 13px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T151 | solar-cards.css:99 | 常规 `#sky-events dd, #sky-moon-events dd` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T152 | solar-cards.css:129 | 常规 `#sky-sun table` | `font-size: 13px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T153 | solar-cards.css:141 | 常规 `#sky-sun th:first-child` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T154 | solar-cards.css:145 | 常规 `#sky-sun thead th:not(:first-child)` | `font-weight: 500` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T155 | solar-cards.css:152 | 常规 `#sky-sun tbody th` | `font-weight: 500` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T156 | solar-cards.css:159 | `@media (max-width: 400px)` `#sky-sun table` | `font-size: 12px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T157 | solar-cards.css:189 | 常规 `.atlas-solar` | `font-size: 12px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T158 | solar-cards.css:190 | 常规 `.atlas-solar` | `font-weight: 600` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T159 | solar-cards.css:359 | 常规 `#sky-moon-events > .moon-phase-event dd` | `font-size: 13px` | 保留。卡片、提示或天文读数独立排版，P4-01 |
| T160 | standalone.css:26 | 常规 `.atlas-standalone #atlas-preferences` | `font-size: 14px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T161 | standalone.css:75 | 常规 `#share-status:not(:empty)` | `font-size: 14px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T162 | time-dock.css:16 | 常规 `.atlas-day-relation` | `font-weight: 600` | 保留。时间读数、日期标识或刻度线尺寸独立，窄屏头部间距受可用宽度约束 |
| T163 | time-dock.css:46 | 常规 `.atlas-ruler-selected` | `font-size: 12px` | 保留。时间读数、日期标识或刻度线尺寸独立，窄屏头部间距受可用宽度约束 |
| T164 | time-dock.css:54 | 常规 `.atlas-ruler:after` | `height: 34px` | 保留。时间读数、日期标识或刻度线尺寸独立，窄屏头部间距受可用宽度约束 |
| T165 | time-dock.css:68 | 常规 `.atlas-collapsed-time` | `font-size: 14px` | 保留。时间读数、日期标识或刻度线尺寸独立，窄屏头部间距受可用宽度约束 |
| T166 | time-dock.css:85 | `@media (max-width: 390px)` `.atlas-dock-head` | `gap: 4px` | 保留。时间读数、日期标识或刻度线尺寸独立，窄屏头部间距受可用宽度约束 |
| T167 | time-dock.css:150 | `@media (max-width: 390px)` `.atlas-dock-head` | `gap: 4px` | 保留。时间读数、日期标识或刻度线尺寸独立，窄屏头部间距受可用宽度约束 |
| T168 | time-dock.css:157 | `@media (max-width: 390px)` `.atlas-dock-collapsed #dock-date` | `font-size: 12px` | 合并。由对应普通按钮、单选或窄屏规则继承 |
| T169 | time-dock.css:163 | `@media (max-width: 390px)` `.atlas-collapsed-time` | `font-size: 13px` | 保留。时间读数、日期标识或刻度线尺寸独立，窄屏头部间距受可用宽度约束 |
| T170 | toolbar-settings.css:69 | `@media (max-width: 365px)` `.atlas-actions` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T171 | toolbar-settings.css:133 | 常规 `.atlas-group-row-name small` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T172 | toolbar-settings.css:137 | 常规 `.atlas-group-current` | `font-size: 12px` | 保留。组标题、说明、状态或数值文字的层级，独立于输入值和操作标签 |
| T173 | toolbar-settings.css:150 | 常规 `.atlas-group-row .atlas-btn` | `font-size: 12px` | 替换或合并。紧凑按钮字号 token |
| T174 | toolbar-settings.css:167 | 常规 `.atlas-reset-options .check` | `min-height: 40px` | 保留。复选行或示意图命中范围，独立于普通按钮 |
| T175 | typography.css:123 | 常规 `.atlas-typography-legend` | `font-size: 13px` | 保留。字体样板和图例展示其实际字重 |
| T176 | typography.css:124 | 常规 `.atlas-typography-legend` | `font-weight: 600` | 保留。字体样板和图例展示其实际字重 |
| T177 | typography.css:129 | 常规 `.atlas-typography-options .check` | `font-weight: 500` | 保留。字体样板和图例展示其实际字重 |
| T178 | typography.css:140 | 常规 `.atlas-typography-preview` | `border-radius: 10px` | 保留。字体样板和图例展示其实际字重 |
| T179 | typography.css:155 | 常规 `.atlas-typography-clock` | `font-weight: 600` | 保留。字体样板和图例展示其实际字重 |
| T180 | typography.css:170 | 常规 `.atlas-typography-offset` | `font-size: 12px` | 保留。字体样板和图例展示其实际字重 |
| T181 | zone-clocks.css:4 | 常规 `.atlas-clock-category` | `gap: 4px` | 保留。宿主列表、字段分组或工具栏断点间距，区别于按钮内部图文 gap |
| T182 | daylight.css:8 | `@media (max-width: 380px)` `.atlas-standalone #atlas-preferences` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T183 | daylight.css:20 | 常规 `.clock-tools` | `font-size: 14px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T184 | daylight.css:64 | 常规 `.map-tools` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T185 | daylight.css:172 | 常规 `.forecast details summary` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T186 | daylight.css:206 | 常规 `.clock-change .clock-change-row` | `font-weight: 400` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T187 | daylight.css:217 | 常规 `.clock-next` | `border-radius: 10px` | 保留。图表、地图、会议摘要或观测内容的信息面板圆角独立于普通表单 |
| T188 | daylight.css:225 | 常规 `.duration-actions` | `gap: 6px` | 替换。相同职责使用 control-gap-normal，按宿主保留响应式差异 |
| T189 | daylight.css:226 | 常规 `.duration-actions .atlas-btn` | `font-size: 13px` | 合并。由对应普通按钮、单选或窄屏规则继承 |
| T190 | map.css:8 | 常规 `#daylight` | `font-size: 14px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T191 | map.css:29 | 常规 `#daylight .day-head` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T192 | map.css:32 | 常规 `#daylight h2` | `font-size: 18px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T193 | map.css:40 | 常规 `#daylight time` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T194 | map.css:111 | 常规 `.day-key` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T195 | map.css:116 | 常规 `.day-key > span` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T196 | map.css:211 | `@media (max-width: 720px)` `#daylight` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T197 | map.css:226 | `@media (max-width: 720px)` `.day-more` | `padding-inline: 8px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T198 | map.css:289 | 常规 `.map-bar, .offset-key` | `gap: 4px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T199 | map.css:299 | 常规 `.map-bar` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T200 | map.css:336 | 常规 `.zone-data` | `font-size: 13px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T201 | map.css:360 | 常规 `.offset-key span` | `font-size: 12px` | 保留。图表、地图、会议摘要或观测内容的信息层级与图例排版独立于普通表单 |
| T202 | map.css:392 | `@media (min-width: 920px) and (max-height: 1000px)` `#daylight:has(.zone-data:not([hidden])) .day-info` | `gap: 6px` | 保留。图表、地图、会议摘要或观测内容的内部间距独立于普通表单 |
| T203 | site.css:113 | 常规 `.navlinks` | `font-size: 14px` | 删除。旧工具或作品列表无入口，见下表 |
| T204 | site.css:121 | 常规 `.control` | `border-radius: 8px` | 保留。站点基础层单独控制全局元素 |
| T205 | site.css:132 | 常规 `.eyebrow` | `font-size: 12px` | 删除。旧工具或作品列表无入口，见下表 |
| T206 | site.css:278 | 常规 `.project .kind` | `font-size: 13px` | 删除。旧工具或作品列表无入口，见下表 |
| T207 | site.css:291 | 常规 `.features` | `font-size: 14px` | 删除。旧工具或作品列表无入口，见下表 |
| T208 | site.css:316 | 常规 `.links` | `font-size: 13px` | 删除。旧工具或作品列表无入口，见下表 |
| T209 | site.css:326 | 常规 `.principles h3` | `font-size: 18px` | 删除。旧工具或作品列表无入口，见下表 |
| T210 | site.css:337 | 常规 `footer` | `font-size: 13px` | 保留。站点基础层单独控制全局元素 |
| T211 | site.css:437 | 常规 `.tool-main textarea, .tool-main input[type="text"]` | `border-radius: 8px` | 删除。旧工具或作品列表无入口，见下表 |
| T212 | site.css:454 | 常规 `.tool-main button` | `border-radius: 8px` | 删除。旧工具或作品列表无入口，见下表 |
| T213 | site.css:500 | 常规 `.tool-main .small` | `font-size: 13px` | 删除。旧工具或作品列表无入口，见下表 |
| T214 | site.css:519 | 常规 `.tool-main th` | `font-size: 13px` | 删除。旧工具或作品列表无入口，见下表 |
| T215 | site.css:525 | 常规 `.tool-main .status` | `font-size: 13px` | 删除。旧工具或作品列表无入口，见下表 |
| T216 | site.css:554 | 常规 `.tool-main .privacy` | `font-size: 13px` | 删除。旧工具或作品列表无入口，见下表 |
| T217 | site.css:581 | 常规 `.tool-card p` | `font-size: 14px` | 删除。旧工具或作品列表无入口，见下表 |
| T218 | site.css:586 | 常规 `.tool-card a` | `font-size: 14px` | 删除。旧工具或作品列表无入口，见下表 |

## 未找到静态消费者的类名 · 22 项

核对 Vite 单页入口、4 个懒模板、TS 动态拼接、public 与打包后的非 CSS 文件。仓库没有单独发布 site.css 的入口，发布资源使用内容哈希。旧构建自带对应版本的样式。保留通用 header、nav、footer、语言、主题、焦点及减少动效规则。按字面匹配遗漏的 work、contact、rest、off 均由会议运行时生成，未列入删除。

| ID | 名称 | 结果与依据 |
| --- | --- | --- |
| C01 | `atlas-dawn-art` | 保留。卡片插画分支受 P4-01 保护 |
| C02 | `atlas-dusk-art` | 保留。卡片插画分支受 P4-01 保护 |
| C03 | `atlas-schedule-tick` | 删除。真实网格由 schedule-grid、midnight 和 label 生成，动态色条代码不含 tick |
| C04 | `brand` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C05 | `event-rating-note` | 删除。calendar-layout 使用 event-reference 和 event-rating-status |
| C06 | `eyebrow` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C07 | `hero` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C08 | `input-heading` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C09 | `lede` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C10 | `legacy-note` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C11 | `navlinks` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C12 | `principles` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C13 | `project-top` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C14 | `result-heading` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C15 | `section-head` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C16 | `sql` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C17 | `table-wrap` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C18 | `tool-card` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C19 | `tool-heading` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C20 | `tool-main` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C21 | `tools-grid` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |
| C22 | `visual-top` | 删除。旧作品展示或工具页面未作为构建入口，模板和动态拼接均未生成该类 |

原无消费者的 --control-padding-wide 现用于宽工具操作和大屏时间尺。--safe-* 由下拉组件拼名读取，保留。

## 高权重选择器 · 39 项

| ID | 位置 | 选择器和条件 | 处置 |
| --- | --- | --- | --- |
| H01 | altitude-chart.css:182 | 常规 `#sky-dialog.annual-view :is(#sky-sun, #sky-moon, #sky-date)` | 保留。交互状态、主题或专题布局只覆盖相应宿主 |
| H02 | altitude-chart.css:200 | 常规 `#astro-panel #annual-year` | 保留。交互状态、主题或专题布局只覆盖相应宿主 |
| H03 | altitude-chart.css:310 | 常规 `#sky-dialog #sky-date` | 保留。交互状态、主题或专题布局只覆盖相应宿主 |
| H04 | base.css:121 | `@media (hover: hover)` `:is(.atlas-btn.primary, .atlas-group-tab[aria-pressed="true"], .atlas-clock-category .atlas-btn[aria-pressed="true"]):enabled:hover` | 保留。交互状态、主题或专题布局只覆盖相应宿主 |
| H05 | base.css:125 | 常规 `:is(.atlas-btn.primary, .atlas-group-tab[aria-pressed="true"], .atlas-clock-category .atlas-btn[aria-pressed="true"]):enabled:active` | 保留。交互状态、主题或专题布局只覆盖相应宿主 |
| H06 | base.css:506 | 常规 `:root[data-theme="dark"] .atlas-card[data-period="day"] .atlas-sky` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| H07 | base.css:509 | 常规 `:root[data-theme="dark"] .atlas-card[data-period="dusk"] .atlas-sky` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| H08 | base.css:521 | `@media (prefers-color-scheme: dark)` `:root:not([data-theme]) .atlas-card[data-period="day"] .atlas-sky` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| H09 | base.css:524 | `@media (prefers-color-scheme: dark)` `:root:not([data-theme]) .atlas-card[data-period="dusk"] .atlas-sky` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| H10 | card-sky.css:89 | 常规 `:root[data-theme="dark"] .atlas-card[data-period="dawn"] .atlas-sky` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| H11 | card-sky.css:97 | `@media (prefers-color-scheme: dark)` `:root:not([data-theme]) .atlas-card[data-period="dawn"] .atlas-sky` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| H12 | city-settings.css:85 | 常规 `#city-dialog #home-source` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H13 | city-settings.css:96 | 常规 `#city-dialog #home-browser-zone` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H14 | city-settings.css:99 | 常规 `#city-dialog #home-browser-city` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H15 | city-settings.css:102 | 常规 `#city-dialog #home-nearby` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H16 | city-settings.css:106 | 常规 `#city-dialog #home-nearby .city-option` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H17 | city-settings.css:110 | 常规 `#city-dialog #home-location-result` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H18 | city-settings.css:114 | 常规 `#city-dialog #home-location-result:empty` | 保留。隐藏状态优先于宿主 grid 或 flex |
| H19 | city-settings.css:117 | 常规 `#city-dialog #city-manual` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H20 | city-settings.css:121 | 常规 `#city-dialog #city-manual > .field` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H21 | city-settings.css:129 | 常规 `#city-dialog #home-locate` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H22 | city-settings.css:136 | 常规 `#city-dialog #home-browser-cities` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H23 | city-settings.css:140 | 常规 `#city-dialog #home-browser-cities .city-option` | 保留。城市来源、定位、手选面板覆盖通用字段与列表规则 |
| H24 | clock-line.css:121 | 常规 `.atlas-clock-line:has(> .atlas-time > small:first-child:not(:empty)) > .atlas-time > small` | 保留。隐藏状态优先于宿主 grid 或 flex |
| H25 | clock-line.css:126 | 常规 `.atlas-clock-line:has(> .atlas-time > small:first-child:not(:empty)) > .atlas-time > span` | 保留。隐藏状态优先于宿主 grid 或 flex |
| H26 | clock-line.css:131 | 常规 `.atlas-clock-line:has(> .atlas-time > small:not(:empty)):has( > .atlas-home-time-offset:not([hidden]) )` | 保留。隐藏状态优先于宿主 grid 或 flex |
| H27 | clock-line.css:136 | 常规 `.atlas-clock-line:has(> .atlas-time > small:not(:empty)) > .atlas-home-time-offset:not([hidden])` | 保留。隐藏状态优先于宿主 grid 或 flex |
| H28 | duration.css:111 | 常规 `#duration-body .duration-point > .duration-actions:first-child > button` | 保留。名称左排与时间数值独立于普通操作 |
| H29 | duration.css:116 | 常规 `#duration-body .duration-point > .duration-actions:nth-child(2) > button` | 保留。名称左排与时间数值独立于普通操作 |
| H30 | events.css:184 | 常规 `#event-education-dialog .atlas-dialog-body > section:last-child > p:last-child` | 保留。交互状态、主题或专题布局只覆盖相应宿主 |
| H31 | holiday-dialog.css:40 | 常规 `#profile-dialog #details-panel > .profile-section:last-child > .field:last-child` | 降低权重。保留 details-panel 作用域与源顺序 |
| H32 | install-and-dock.css:30 | `@media screen` `#cards:not(.atlas-sort-mode) > .atlas-card:nth-child(n + 9)` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| H33 | playback.css:91 | 常规 `.atlas-playing .atlas-clock-line:has(> .atlas-time > small:not(:empty)):has( > .atlas-home-time-offset:not([hidden]) )` | 保留。隐藏状态优先于宿主 grid 或 flex |
| H34 | schedule.css:57 | `@media (max-width: 360px)` `#profile-dialog #details-panel .profile-section` | 降低权重。保留 details-panel 作用域与源顺序 |
| H35 | schedule.css:61 | `@media (max-width: 360px)` `#profile-dialog #details-panel .profile-section h3` | 降低权重。保留 details-panel 作用域与源顺序 |
| H36 | sharing.css:15 | 常规 `.atlas-png-stage.atlas-compact .atlas-solar:not([data-ready]):not([data-phase-ready])` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| H37 | sharing.css:59 | 常规 `#share-dialog .atlas-share-actions .atlas-btn[hidden]` | 删除局部覆盖。普通隐藏和对话框隐藏已覆盖 |
| H38 | solar-cards.css:154 | 常规 `#sky-sun #sky-photo th:first-child` | 保留。交互状态、主题或专题布局只覆盖相应宿主 |
| H39 | map.css:391 | `@media (min-width: 920px) and (max-height: 1000px)` `#daylight:has(.zone-data:not([hidden])) .day-info` | 保留。隐藏状态优先于宿主 grid 或 flex |

## 重要声明 · 37 项

| ID | 位置 | 选择器和条件 | 处置 |
| --- | --- | --- | --- |
| I01 | altitude-chart.css:4 | 常规 `#sky-altitude-section[hidden], #sky-altitude-use[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I02 | altitude-chart.css:180 | 常规 `#sky-dialog [hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I03 | base.css:417 | 常规 `.atlas-dialog [hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I04 | calendar.css:3 | 常规 `.atlas-countdown[hidden], .atlas-minimal .atlas-countdown` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I05 | calendar.css:90 | 常规 `#compact[hidden], .atlas-minimal .atlas-card-actions` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I06 | city-settings.css:46 | 常规 `#home-source[hidden], #home-browser[hidden], #home-location[hidden], #city-manual[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I07 | clock-line.css:57 | 常规 `.atlas-home-time-offset[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I08 | dialog-layout.css:88 | 常规 `#shared-meeting-description[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I09 | group-navigation.css:46 | 常规 `#share-duration-field[hidden], #share-duration-summary[hidden], #share-calendar[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I10 | group-navigation.css:100 | 常规 `#atlas-time-offset[hidden], #atlas-collapsed-offset[hidden], #group-tabs[hidden], #group-select[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I11 | groups-profiles.css:36 | 常规 `.atlas-update-notice[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I12 | groups-profiles.css:113 | 常规 `.atlas-city-note:empty, .atlas-city-contacts:empty, .atlas-work-status[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I13 | holiday-dialog.css:8 | 常规 `#profile-dialog [hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I14 | install-and-dock.css:2 | 常规 `#collapsed-play-time[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I15 | install-and-dock.css:8 | 常规 `.atlas-install-guide[hidden], #atlas-install-native[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I16 | meeting-slots.css:32 | 常规 `#meeting-results:empty` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I17 | playback.css:26 | 常规 `.atlas-play-btn[aria-pressed="false"] .atlas-pause-icon, .atlas-play-btn[aria-pressed="true"] .atlas-play-icon` `display: none` | 保留。播放、锁定分享或导航状态覆盖基础规则 |
| I18 | shared-view.css:8 | 常规 `.atlas-locked-share .atlas-actions :is(#settings, #sort, #add, #groups-toggle, #meeting-open,#duration-open), .atlas-locked-share #group-bar, .atlas-locked-share .atlas-dock` `display: none` | 保留。名称左排与时间数值独立于普通操作 |
| I19 | shared-view.css:27 | 常规 `.atlas-shared-meeting[hidden], .atlas-shared-meeting button[hidden], .atlas-meeting-end[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I20 | shared-view.css:53 | 常规 `#shared-notice[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I21 | sharing.css:11 | 常规 `#share-export-png[hidden], #share-send[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I22 | sharing.css:14 | 常规 `.atlas-png-stage .atlas-card` `transition: none` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| I23 | sharing.css:19 | 常规 `.atlas-png-layout[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I24 | sharing.css:59 | 常规 `#share-dialog .atlas-share-actions .atlas-btn[hidden]` `display: none` | 删除局部覆盖。普通隐藏和对话框隐藏已覆盖 |
| I25 | sky-motion.css:13 | 常规 `.atlas-clock-change[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I26 | sky-motion.css:57 | `@media (prefers-reduced-motion: no-preference)` `.atlas-sky-paused .atlas-clouds, .atlas-sky-paused .atlas-star` `animation-play-state: paused` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| I27 | solar-cards.css:8 | 常规 `.atlas-card .atlas-sky` `color: inherit` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| I28 | solar-cards.css:20 | 常规 `.atlas-card .atlas-sky :is( .atlas-day-art, .atlas-dawn-art, .atlas-dusk-art, .atlas-night-art, .atlas-sky-moon )` `color: inherit` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| I29 | solar-cards.css:23 | 常规 `.atlas-card[data-solar] .atlas-clouds` `opacity: var(--sky-cloud)` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| I30 | solar-cards.css:32 | 常规 `.atlas-card[data-solar] .atlas-sky :is(.atlas-day-art, .atlas-night-art)` `display: inline` | 保留。卡片、暂停、拖动或导出层独立于普通控件 |
| I31 | sorting.css:42 | 常规 `.atlas-dialog .atlas-city-check[hidden]` `display: block` | 保留。不可见勾选仍为最后一列占位 |
| I32 | time-dock.css:29 | 常规 `.atlas-day-relation[hidden], #collapsed-time[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I33 | toolbar-settings.css:7 | 常规 `.atlas-group-bar[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I34 | toolbar-settings.css:182 | 常规 `#sort[hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I35 | map.css:12 | 常规 `#daylight [hidden]` `display: none` | 保留。隐藏状态优先于宿主 grid 或 flex |
| I36 | site.css:93 | 常规 `nav` `padding-block: 12px` | 保留。播放、锁定分享或导航状态覆盖基础规则 |
| I37 | site.css:548 | 常规 `.tool-main [hidden]` `display: none` | 随旧工具入口规则删除 |
