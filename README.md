# 怀炽个人网站

个人作品集网站的代码备份仓库。

- 网站地址：https://huaichi-portfolio.pages.dev/
- GitHub 仅保存代码、运行所需资源和修改历史，GitHub Pages 的分支自动发布已停用。
- 旧网址不再使用。当前旧部署仍可访问；取消发布需在仓库 Settings → Pages → 站点菜单中点 `Unpublish site`。官方 DELETE 接口对此仓库返回 422，不能将此接口失败误报为已下线。
- 网站布局与视觉规范见 `AGENTS.md`。
- `specular-src/` 保存 React 交互组件源码；根目录保留已构建的网页文件。
- 不备份登录凭据、依赖目录、本地工具、临时打包文件及未使用的原始设计素材。

## 本地预览

需要 Python 3，直接运行：

```sh
python3 serve.py
```

如需修改并重新构建组件，需要 Node.js 和 npm：

```sh
npm ci --prefix specular-src
npm run build --prefix specular-src
```

## 发布及备份

本地先通过官方工具登录 Cloudflare Wrangler 和 GitHub CLI，授权信息保存在各工具的用户配置中，不提交至仓库。
首次在新电脑使用前，安装 GitHub CLI（`gh`）；本项目原电脑也支持 `.tools/gh`。

```sh
zsh publish.sh
```

该命令构建网站并更新既有 Cloudflare Pages 项目 `huaichi-portfolio`，
然后将组件源码、构建脚本、公开资源及文档备份到本 GitHub 仓库。
不会重新开启 GitHub Pages。

仅备份代码时执行：

```sh
zsh backup-github.sh
```

Cloudflare 部署细节见 `dev/cloudflare-deployment.md`。
