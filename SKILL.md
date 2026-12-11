---
name: ascii-christmas-tree
description: 用内置模板创建、个性化或本地运行带摄像头手势控制、ASCII 金色祝福和自动演示的霓虹数字圣诞树网页。
compatibility: 生成脚本适用 Python 3.8+，也可用文件工具直接复制模板。交互页面需要支持 WebGL 的浏览器。
---

# 手势 ASCII 圣诞树

路径以本 SKILL.md 所在目录为基准。可通过宿主的 Agent Skills 发现机制加载，也可由用户指定本文件作为任务入口。

## 生成网站

使用 Python 3.8 或更新版本。在技能目录执行以下命令，将输出路径换成用户工作区中的新目录。姓名和祝福参数可省略。调用命令工具时将用户文本作为独立参数传入。

```sh
python3 scripts/create_site.py "/path/to/my-tree" --name "朋友" --wish "Merry Christmas"
```

Windows 可使用 `py -3` 代替 `python3`。脚本会打印生成目录，目标已存在时停止。若宿主仅提供文件工具，将 `assets/site/` 完整复制到目标目录，再按需更新副本 `config.js` 中的 `finaleConfig.defaults`。已有作品直接编辑副本。入口是 `index.html`，无需构建，模型、WASM 及许可证随 vendor 目录一起交付。

浏览器「定制祝福」可覆盖默认值，已有本地设置的浏览器优先显示已保存内容。姓名限 20 格，祝福语限 32 格，中文每字两格。

从副本目录运行 `python3 -m http.server 0 --bind 127.0.0.1`，读取实际端口，返回可打开的本机地址。用户希望给别人玩时，交付完整静态目录或压缩包；需要远程摄像头交互的托管使用 HTTPS。

点击「自动演示」可直接观看。摄像头模式下，开场张掌下移触发生长，撒盐触发飘雪，稍微放松后重新摊掌才启动旋转。旋转、音乐和祝福可见性分别控制。调试手势时检查 gestures.js 和 app.js 的阶段门控；显示画面使用美颜，识别使用原始视频。

修改交互后，在网页副本目录使用 Node.js 运行 `node tests/tracking.mjs`、`node tests/finale.mjs` 和 `node tests/space.mjs`。浏览器验证时区分模拟输入与真人实测。
