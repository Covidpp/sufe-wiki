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
| 深色模式 | 导航栏右侧切换，偏好保存在本地；也支持 `?theme=dark` 直接进入 |
| 在线投稿 | 填表实时预览，一键导出符合规范的 `.md` 文件，或跳转 Issue 表单 |
| 零构建 | 单个 `index.html`，无打包步骤、无外部依赖，GitHub Pages 直接托管 |

## 目录结构

```text
sufe-wiki/
├── index.html                                  # 站点（含样式、路由、渲染与搜索逻辑）
├── README.md                                   # 本文件
├── CONTRIBUTING.md                             # 投稿规范（字段要求与流程）
├── .github/ISSUE_TEMPLATE/
│   └── article-submission.yml                  # GitHub Issue 词条投稿表单
└── docs/                                       # 词条库：docs/<大分区>/<小分区>/<词条>.md
    ├── introduction/about/about-sufe.md
    ├── introduction/websites/common-websites.md
    ├── information-service/network-vpn/webvpn-guide.md
    ├── information-service/campus-card/campus-card.md
    ├── undergraduate/library-databases/library-guide.md
    ├── undergraduate/courses/undergrad-course-template.md
    ├── graduate/research-data/grad-databases.md
    ├── graduate/degree/grad-degree-template.md
    └── life/campus-facilities/campus-overview.md
```

## 本地预览

页面是纯静态的，直接双击 `index.html` 即可（也可用本地服务器）：

```bash
python -m http.server 8080
# 打开 http://localhost:8080
```

## 新增或修改词条

站点为了保持「零构建、可离线打开」，把词条内容内联在 `index.html` 的 `ARTICLES` 数组里，`docs/` 目录存放同一份内容的 Markdown 镜像。因此一次内容更新涉及两处：

1. **`docs/<大分区>/<小分区>/<词条>.md`**：按 [CONTRIBUTING.md](./CONTRIBUTING.md) 的字段规范撰写，含 YAML Frontmatter；这是仓库级的可读存档。
2. **`index.html`** 两处：
   - `ARTICLES` 数组：新增一个对象（`id / category / subcategory / title / contributors / updated / tags / summary / links / md`）；
   - `SECTIONS` 数组：在对应分区的 `items` 中把该条目从 `todo: true` 改为 `doc: '<id>'`，占位条目即变为正式词条。

> 不想动代码也可以：用站内「在线投稿」导出 `.md`，或提交 [Issue 表单](https://github.com/Covidpp/sufe-wiki/issues/new?template=article-submission.yml)，由维护者合并。

## 部署

站点通过 GitHub Pages 发布在 `main` 分支根目录：

1. 仓库 **Settings → Pages**；
2. **Source** 选 `Deploy from a branch`，分支 `main`、目录 `/ (root)`；
3. 仓库根目录的 `.nojekyll` 会阻止 Jekyll 处理 `docs/*.md`，保证 Markdown 原文可按原路径访问。

## 使用与授权

本仓库的内容面向**上海财经大学在校学生**开放使用，规则如下。

**允许：**

- 自行**实时抓取或读取**本仓库内容（网页、`docs/*.md` 原文、GitHub API 均可），并部署到**你自己的网站、软件、小程序、公众号或课程作业**中使用。
- 在你自己的项目中二次排版、做索引或做检索界面，无需事先申请。
- 在课程群、社团内部等校内场景自由分享站点链接。

**禁止：**

- **禁止修改后对外发布**：不得篡改、删改、拼接词条正文与贡献者署名后再对外分发；引用时请保留来源标注（`SUFE Wiki · https://github.com/Covidpp/sufe-wiki`）。发现内容有误，请走 [贡献指南](./CONTRIBUTING.md) 提 PR / Issue，由仓库统一修订。
- **禁止任何形式的盈利**：包括但不限于付费订阅、广告变现、售卖数据集、打包进商业产品或用于商业咨询交付。
- 禁止将内容用于伪造官方信息、招生诈骗等误导性用途。

> 本仓库未采用开源许可证，默认保留所有权利（All rights reserved）。上述「允许」条款仅针对本校学生的非商业个人使用；超出范围的使用需联系仓库维护者获得书面许可。

## 免责说明

内容由社区贡献，处于试运行阶段。校内政策、开放时间与联系方式可能随学期调整，涉及办事决策时请以学校官方最新通知为准。
