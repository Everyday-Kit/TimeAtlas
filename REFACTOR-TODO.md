# TimeAtlas 整改后续事项

F0–F7 的实现、决策与验证记录已归档至 [REFACTOR-REPORT.md](REFACTOR-REPORT.md)。[原计划](https://github.com/Everyday-Kit/TimeAtlas/blob/74bedd7f50cfefb48b3e2d2bf3cfa4ec30374d7f/REFACTOR-TODO.md)和[原始审计](PROJECT-AUDIT.md)保留可查。

- [ ] **P3-03 · 按计划暂缓。** 保留 Worker 和主线程各自的 5ms 切片调度。两端取消和回退语义不同，观测分块距原始上限仅 175 B。仅在有可测量的复用收益、现有性能预算内能通过双路径取消和失败回退测试时重评。
- [ ] **F7.2 · 移动真机复核。** 当前环境只能运行 Chromium 与 Linux WebKit。iOS Safari 和 Android Chrome 上的软键盘、焦点缩放、触屏手势、嵌套弹窗滚动和内存压力尚未验收。待有设备后按 [TODO.md](TODO.md) 的既有清单记录设备、系统、浏览器及结果，避免重复维护用例。
