# Cloudflare 默认发布

用户于 2026-12-13 确认后续网站更新默认发布到此 Cloudflare Pages 项目。
网站修改完成并验证后默认发布；用户明确要求仅本地或暂不发布时除外。
GitHub 仓库仅作代码备份；后续发布同步备份源码，不使用旧网站地址。
GitHub Pages 已切换到无部署工作流的 `workflow` 模式，分支自动发布已停止。
旧部署当前仍可访问；官方关闭站点接口返回 422，需在仓库 Settings → Pages → 站点菜单点 `Unpublish site` 才能彻底下线。

## 已上线

- 部署日期：2026-12-13（北京时间）
- 项目：`huaichi`
- 固定生产地址：https://huaichi.pages.dev/
- 旧项目：`huaichi-portfolio`；首次部署快照：https://c2cce5f4.huaichi-portfolio.pages.dev/
- 2026-12-13 按用户要求迁移免费域名，后续发布固定使用 `huaichi` 项目。
- 新域名部署快照：https://03a92ea0.huaichi.pages.dev/
- 新域名首页已验证 HTTP 200，内容哈希与迁移前一致。
- 新域名已通过浏览器检查：开屏视频、工牌和九宫格偏转及闪卡、YS 动态封面、普通作品详情、二维码与头像；未捕获到脚本异常或资源 HTTP 错误。
- 旧项目 `huaichi-portfolio` 当前仅提供 301 跳转：`/* https://huaichi.pages.dev/:splat 301`。已验证首页、资源路径和查询参数跳转正确，后续不向旧项目发布完整网站。
- 对应 GitHub 发布版本：`070d7cdc3bcc15459ff6096093fcac6fd0f86495`（v54）
- 171 个公开文件；免费 Pages 托管，未购买套餐或绑定自定义域名。
- 已验证：首页 HTTP 200 且内容哈希与本地一致；首屏文字出场与首页视频；工牌头像与闪卡可加载且随鼠标偏转；作品卡片 hover 闪卡；YS 动态封面弹层；普通作品详情图；联系页二维码与中间头像；左右看场景和便利贴下半部分翻折。
- 本轮无捕获到的 JavaScript 异常或 HTTP 4xx/5xx 资源响应。
- 国内实际速度需要在访客网络实测；此部署不包含中国内地节点。

## 本地准备

- `python3 prepare-cloudflare.py`：独立生成当前发布资源到 `cloudflare-upload/`，排除 Git 数据、组件源码、备份脚本和本地工具。
- 单文件上限为 25 MiB，免费版通过 Wrangler 上传的文件数上限为 20,000。
- 当前资源已通过文件大小和 HTML 直接引用检查。
- `dev/cloudflare-site.zip` 是本次已准备的手动上传备选包；后续代码变化后需要重新生成。

## 授权和发布

在官方页面登录 Cloudflare，使用 Wrangler OAuth 授权，不在聊天中发送密码或令牌。

```sh
npm exec --yes --legacy-peer-deps --package wrangler@4.173.1 -- wrangler login
```

首次授权后，创建免费 Pages 项目（仅首次执行）：

```sh
npm exec --yes --legacy-peer-deps --package wrangler@4.173.1 -- \
  wrangler pages project create huaichi --production-branch main --force
```

后续更新执行：

```sh
zsh publish.sh
```

默认入口 `publish.sh` 调用 `publish-cloudflare.sh`，自动构建并打包，
更新既有项目 `huaichi` 的 `main` 生产分支，
然后调用 `backup-github.sh`，将组件源码、构建脚本及公开运行资源提交到 GitHub。
`publish-github-pages.sh` 为兼容旧命令保留，现仅执行代码备份。

当前 Wrangler 在首次创建时默认尝试转用 Workers；这里明确使用 Pages 路径，
所以首次创建加 `--force`。项目创建后，后续部署不加此参数。
项目名如已占用，以创建成功返回的实际项目名及地址为准，并同步修改发布脚本。
是否部署完成，以官方工具成功返回及线上验证结果为准；本说明本身不代表已上线。

## 官方文档

- https://developers.cloudflare.com/pages/get-started/direct-upload/
- https://developers.cloudflare.com/pages/platform/limits/
