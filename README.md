# 专注训练馆 · Focus Arcade

[打开训练大厅](https://kurorinto.github.io/focus-arcade/) · [舒尔特方格](https://kurorinto.github.io/focus-arcade/schulte/) · [反应速度](https://kurorinto.github.io/focus-arcade/reaction/) · [成长记录](https://kurorinto.github.io/focus-arcade/#growth)

一个纯静态的中文训练小游戏合集，支持电脑和触屏。无需注册，不依赖外部脚本或统计服务。

## 训练与记录

- **舒尔特方格**支持 4×4 到 9×9、五种布局、五种查找规则、两种配色。可用直尺校准方格边长，进入专注全屏。按空格开始或重开。
- **反应速度**在信号出现时点击或按空格。每局取 5 个有效样本的中位数，抢点记为误点并重试。浏览器、显示器和设备延迟都会影响成绩。
- **成长记录**按游戏和模式分组。舒尔特按规格、形状、顺序、颜色分组，反应速度按输入方式分组。折线从左到右按局次排列，虚线为最近 5 局的滚动均值。选定范围至少有 10 局时比较开头与结尾各 5 局。速度和误点都应结合来看。
- **数据管理**通过 JSON 导出或合并导入全量成绩。同一条记录重复导入只保留一份。数据保存在当前浏览器的 localStorage 中，清除站点数据会丢失记录，没有云端同步。请定期导出备份，备份中包含训练时间和成绩，勿提交到公开仓库。

## 舒尔特方格音效

在「训练设置」中点「音效设置」，可以分别试听、导入或恢复点对、点错和完成提示音。默认音效在浏览器中合成，不依赖外部录音。连点时新声音会打断上一声。页面顶部的扬声器控制训练音效开关。

自选短音效只保存在当前浏览器的 IndexedDB，不会上传或写入成绩备份。清除网站数据或换设备后需重新导入。

## 开发与发布

从仓库根目录运行 `python -m http.server 8000 --directory docs --bind 127.0.0.1`，访问 [本地首页](http://127.0.0.1:8000/)。运行 `node --test tests/history.test.cjs` 验证记录读写。线上使用 GitHub Pages 的 main 分支 /docs 目录，无需构建。

新增游戏时，在 `docs/游戏ID/` 放置入口页和逻辑，在 `docs/游戏ID.svg` 放置封面，在 `docs/arcade.js` 的 games 中登记游戏和模式的显示、分组、校验规则。页面引入共享脚本，完成一局后调用 `Arcade.add(游戏ID, 记录)`，字段包括 date（Unix 毫秒时间戳）、ms（正整数毫秒）、errors（非负整数）及游戏专属字段。当前图表适用于时间越短越好的计时类游戏，其他指标需扩展比较规则和详情列。

舒尔特玩法参考 [ToolOnline](https://toolonline.net/shult-grid)，界面与代码独立实现。成绩用于个人练习与复盘。

## 手机使用与测试

手机竖屏可在设置下方直接开始，横屏可在方格旁操作。点「专注全屏」进入专注模式，点右上角退出。浏览器如果不提供系统全屏，页面会保留地址栏。成长图表支持轻点或滑动查看单局数据，点图表外部关闭提示。

可选的触屏回归测试使用独立浏览器上下文。在已安装 Chrome 的开发环境中运行 `npm install --no-save --no-package-lock playwright-core` 和 `npx playwright-core install webkit`，再启动上面的本地服务器，运行 `node --test tests/mobile.cjs`。可以通过环境变量 `APP_URL` 指向以斜杠结尾的站点地址。
