# SUFE Wiki · 上海财经大学校园百科

**SUFE Wiki** 是一个面向上海财经大学师生的开放式校园百科平台。内容分层参考 [SJTU Wiki](https://sjtu.wiki/)，按「学校简介 / 信息服务 / 本科生学习 / 研究生学习 / 生活服务 / 校园文化 / 个人成长」组织，站点版式也沿用其文档站布局：顶部导航、左侧分区侧边栏、右侧本页目录。

- **在线访问**：[covidpp.github.io/sufe-wiki](https://covidpp.github.io/sufe-wiki/)
- **使用规则**：本校学生可实时抓取网站数据进行使用与结构上的重组，**禁止修改原数据与文本后以本站名义二次发布、禁止盈利、使用内容请注明数据来源**，详见[使用与授权](#使用与授权)。

## 站点特性

| 特性 | 说明 |
| :--- | :--- |
| 左侧分区侧边栏 | 大分区可折叠，小分区直接跳转；当前词条高亮 |
| 本页目录 | 正文 `## / ###` 自动生成右侧大纲，滚动自动高亮 |
| 站内搜索 | `Ctrl / ⌘ + K` 或点击导航栏搜索框，支持标题、分区、标签、正文检索 |
| 深色模式 | 跟随系统偏好，可在导航栏右侧切换；也支持 `?theme=dark` 直接进入 |
| 在线投稿 | 填表实时预览（草稿自动保存在本地），一键导出符合规范的 `.md` 文件 |
| 上传即上线 | 通过 Issue 表单提交新词条，机器人自动生成文件并发布，无需等待审核 |
| 合并即上线 | 推送到 `main` 后 GitHub Actions 自动构建校验并发布，无需手动操作 |
| 零依赖 | 运行时没有第三方库与 CDN，页面加载一个 `index.html` 和一份 `data.js` |

## 目录结构

```text
sufe-wiki/
├── index.html                        # 站点：样式、路由、渲染与搜索逻辑
├── nav.json                          # 侧边栏结构：大分区顺序、词条排序、待共建条目
├── docs/                             # 唯一内容源：docs/<大分区>/<小分区>/<词条>.md
│   ├── introduction/about/about-sufe.md
│   ├── introduction/websites/common-websites.md
│   ├── information-service/network-vpn/webvpn-guide.md
│   ├── information-service/campus-card/campus-card.md
│   ├── undergraduate/library-databases/library-guide.md
│   ├── undergraduate/courses/undergrad-course-template.md
│   ├── undergraduate/transfer-minor/transfer-minor.md
│   ├── graduate/research-data/grad-databases.md
│   ├── graduate/degree/grad-degree-template.md
│   └── life/campus-facilities/campus-overview.md
├── scripts/
│   ├── build.mjs                     # 解析 docs/ 与 nav.json，生成 data.js（含字段校验）
│   ├── check.mjs                     # 发布前自检：数据完整性、脚本语法、必要文件
│   ├── frontmatter.mjs               # Frontmatter 解析（构建与投稿机器人共用）
│   └── issue-to-doc.mjs              # 投稿机器人：把 Issue 投稿转换成词条文件
├── .github/
│   ├── workflows/deploy.yml          # 构建并发布到 GitHub Pages
│   ├── workflows/publish-issue.yml   # 监听投稿 Issue，自动上线
│   └── ISSUE_TEMPLATE/article-submission.yml
├── CONTRIBUTING.md                   # 投稿规范（字段要求与流程）
└── README.md
```

`data.js` 是构建产物，不提交到仓库，由 CI 或本地脚本生成。

## 投稿即上线（面向所有同学）

不需要 Git，也不需要等待审核：

1. 打开 [投稿表单](https://github.com/Covidpp/sufe-wiki/issues/new?template=article-submission.yml)，投稿类型选「新词条」。
2. 填写大分区、小分区、标题和正文。
3. 提交后机器人（`publish-issue.yml`）自动生成 `docs/` 文件、登记 `nav.json`、校验、提交并发布，**约 1–3 分钟上线**，Issue 自动关闭并附上链接。

规则如下，由 `scripts/issue-to-doc.mjs` 实现：

| 投稿 | 处理方式 |
| :--- | :--- |
| 新词条 | 自动上线，文件名取自标题，重名时追加 Issue 编号 |
| 修正本人词条（同一 GitHub 账号，或署名中包含该账号） | 自动生效，只能改正文，不能改标题 |
| 修正他人词条 | 不改动任何文件，Issue 打上 `needs-review`，等待维护者审核 |
| 维护者修正任意词条 | 自动生效 |
| 内容不合规（分区无效、正文为空、超过 30000 字符等） | 不上线，Issue 打上 `invalid` 并说明原因 |

也就是说：**所有人都能上传新词条，但只有作者本人和维护者能修改它**。

> 任何人只要有 GitHub 账号就能投稿并即时上线，目前没有人工审核。如发现不当内容，维护者可直接删除对应 `docs/` 文件并从 `nav.json` 的 `order` 中移除，推送后下线。

## 修改词条（维护者 / 熟悉 Git 的同学）

**只改 `docs/` 下的 Markdown，推送即可上线**：

1. 编辑对应的 `docs/<大分区>/<小分区>/<词条>.md`，更新 `updated` 日期。
2. 提交到 `main`（或提 PR）。
3. GitHub Actions 自动运行 `build.mjs` 与 `check.mjs`，通过后约 1–3 分钟发布。

**新增一篇词条**，多一步登记排序：

1. 在合适的分区目录下新建小写短横线命名的 `.md` 文件，字段规范见 [CONTRIBUTING.md](./CONTRIBUTING.md)。
2. 打开 `nav.json`，把**文件名（不含 `.md`）**加进对应分区的 `order` 列表。构建脚本发现漏登记会直接报错并指出位置。
3. 推送。如果这个词条原本是侧边栏里的「征集中」占位条目，记得从该分区的 `todos` 里删掉它。

**新增一个大分区或占位条目**：只改 `nav.json`。`todos` 里的每一项都会生成一个「征集中」页面，展示 `hints` 并提供预填好的投稿入口。

不想动代码也可以：用站内「在线投稿」导出 `.md`，或提交 [Issue 表单](https://github.com/Covidpp/sufe-wiki/issues/new?template=article-submission.yml)，新词条上传即上线。

## 本地预览

需要 Node.js 18 或更高版本：

```bash
node scripts/build.mjs     # 生成 data.js
node scripts/check.mjs     # 可选：自检
```

之后直接双击 `index.html` 即可；要调试相对路径的图片时建议起一个本地服务器：

```bash
python -m http.server 8080
```

## 部署

站点通过 **GitHub Actions** 发布（`.github/workflows/deploy.yml`），仓库 **Settings → Pages** 的 Source 应为 `GitHub Actions`。推送到 `main` 触发构建与发布；PR 只构建校验、不发布。校验失败时 Actions 标红，线上保持上一版本。

## 使用与授权

本仓库的内容面向**上海财经大学在校学生**开放使用，规则如下。

**允许：**

- 自行**实时抓取或读取**本仓库内容（网页、`docs/*.md` 原文、`data.js`、GitHub API 均可），并部署到**你自己的网站、软件、小程序、公众号或课程作业**中使用。
- 对内容做**使用与结构上的重组**：重新排版、建立索引、做检索界面、拆分或合并展示，无需事先申请。
- 在课程群、社团内部等校内场景自由分享站点链接。

**禁止：**

- **禁止修改原数据与文本后以本站名义二次发布**：可以重组，但不要在改动词条正文或贡献者署名之后，仍以「SUFE Wiki」或本站的名义对外发布。发现内容有误，请走 [贡献指南](./CONTRIBUTING.md) 提 PR / Issue，由仓库统一修订。
- **禁止任何形式的盈利**：包括但不限于付费订阅、广告变现、售卖数据集、打包进商业产品或用于商业咨询交付。
- 禁止将内容用于伪造官方信息、招生诈骗等误导性用途。

**使用内容请注明数据来源**：`SUFE Wiki · https://github.com/Covidpp/sufe-wiki`。

> 本仓库未采用开源许可证，默认保留所有权利（All rights reserved）。上述「允许」条款仅针对本校学生的非商业个人使用；超出范围的使用需联系仓库维护者获得书面许可。

## 免责说明

内容由社区贡献，处于试运行阶段。校内政策、开放时间与联系方式可能随学期调整，涉及办事决策时请以学校官方最新通知为准。
