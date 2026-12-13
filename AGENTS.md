# 网站设计约定

- 网页外形、布局、尺寸、圆角和字体以用户的 Figma 设计稿为准。
- 用户提供 HoloCard 等组件示例时，仅用它更新卡片表面光感。示例中的 radius、width 等外形参数不覆盖设计稿，除非用户明确要求修改外形。
- 当前工牌在 1440px 设计基准下宽 384px、高 528px、圆角 38.4px，并随布局等比缩放。
- 作品展示弹层外框居中，宽度为 min(1440px, 视口宽度 - 160px)，即左右至少各留 80px；内容区保留左右各 16px 内边距。
- 作品展示弹层上下距视口各 40px，高度为 calc(100dvh - 80px)；滚动条细窄，底槽透明。

# 默认发布约定

- 用户已于 2026-12-13 指定后续网站更新默认发布到 Cloudflare Pages。
- 固定项目为 `huaichi`，生产分支为 `main`，网址为 https://huaichi.pages.dev/ 。2026-12-13 按用户要求从 `huaichi-portfolio` 迁移。
- 旧 Cloudflare 项目 `huaichi-portfolio` 仅保留到新域名的 301 跳转，不再向旧项目发布完整网站；旧项目的历史部署快照保留。
- 后续网站修改完成并验证后，默认更新此 Cloudflare 站点；用户明确要求仅本地修改、暂不发布时遵从该要求。
- 默认发布命令为 `zsh publish.sh`：先调用 `publish-cloudflare.sh` 更新现有站点，再调用 `backup-github.sh` 同步代码备份。不重复创建 Cloudflare 项目。
- 用户已指定 GitHub 仅作代码备份，仓库为 `shouchang3-design/shouchang3-design.github.io`，不再使用旧网站地址。
- GitHub Pages 已从分支自动发布改为无部署工作流的 `workflow` 模式，备份推送不再触发旧站更新。旧部署仍可访问；官方 DELETE 接口对此仓库返回 422，彻底下线需在仓库 Settings → Pages 中手动点 `Unpublish site`。没有验证前不得声称旧网址已下线。
- 每次发布同时备份组件源码、构建脚本及运行所需公开资源；不提交依赖目录、凭据、本地工具或临时打包文件。不重新开启 GitHub Pages。
- Cloudflare 发布目录必须独立生成，仅包含公开运行资源，不能从包含源码的 GitHub 备份目录整体复制。
- 发布后验证线上内容与主要资源，向用户提供固定生产网址。
