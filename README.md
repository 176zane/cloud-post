# 折纸飞机飞越教室 · 抖音小站

竖屏 Canvas 2D 互动内容，目标是[抖音小站 Doubridge](https://creator.douyin.com/doubridge/)。`cloud-post/` 是工程根目录，不能直接压缩源码投稿。

点一下让折纸飞机上升，松手后自然下落。穿过课桌和文具间隙得 1 分，碰到障碍或落地立即结束。每得 5 分提高飞行速度并收窄间隙。Feed 里可点按试飞，点「开始飞行」进入详情页完整游玩。最高分走云存档。画面采用奶油色方格笔记本纸、钢笔线稿与课桌文具涂鸦。

## 开发与交付

先按[官方创作指引](https://creator.douyin.com/doubridge/portal/guide)安装并授权 CLI。下列命令从仓库根目录执行。本工程不依赖 npm 或 CDN。

```sh
node --test test/cloud-post.test.mjs
douyin-interact-bridge-cli check cloud-post --json
douyin-interact-bridge-cli pack cloud-post --json
douyin-interact-bridge-cli preview cloud-post --selftest-browser auto --scene feed --actions test/cloud-post.json --dpr both --json
douyin-interact-bridge-cli preview cloud-post --selftest-browser auto --scene detail --dpr both --json
```

交互试玩可用 `douyin-interact-bridge-cli preview cloud-post`。上传和投稿是两个独立步骤；投稿前请用真机检查画面、点按、声音、安全区和最高分。

## 目录

- `cloud-post/flight.js`：飞行、碰撞、计分和难度
- `cloud-post/scenes/feed.js`、`cloud-post/scenes/detail.js`：Feed 与详情页
- `cloud-post/art/`、`cloud-post/audio/`：原创卡通素材和离线 44.1 kHz MP3
- `cloud-post/fonts/`：Noto Sans SC 字形子集及许可
- `cloud-post-cover.png`：作品封面
- `test/`：物理回归和模拟器操作用例
