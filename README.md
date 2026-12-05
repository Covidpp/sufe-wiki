# SUFE Wiki · 上海财经大学校园百科

**SUFE Wiki** 是一个面向上海财经大学师生的开放式校园百科平台，采用蓝白色调设计，内容分层参考 [SJTU Wiki](https://sjtu.wiki/)（本科生学习 / 研究生学习 / 生活服务 / 信息服务）。

## 快速启用 GitHub Pages

1. 将本仓库文件推送或上传至 GitHub `sufe-wiki` 仓库的 `main` 分支根目录。
2. 在仓库中进入 **Settings → Pages**。
3. **Source** 选择 `Deploy from a branch`，分支选择 `main`、目录选择 `/ (root)`，保存即可通过 GitHub Pages 访问蓝白主题 Wiki 站点。

## 目录结构

```text
sufe-wiki/
├── index.html                          # 蓝白主题 SUFE Wiki 静态站点（开箱即用）
├── README.md                           # 仓库说明与部署指引
├── CONTRIBUTING.md                     # 投稿规范（含必填字段与模板）
├── .github/ISSUE_TEMPLATE/
│   └── article-submission.yml          # GitHub Issue 词条投稿表单模板
└── docs/                               # 按「大分区 / 小分区」分层的 Markdown 词条库
    ├── undergraduate/library-databases/library-guide.md
    ├── graduate/research-data/databases.md
    ├── life/campus-facilities/campus-overview.md
    └── information-service/network-vpn/webvpn-guide.md
```

## 参与投稿

请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) 了解完整字段要求（**大分区、小分区、标题、贡献者、正文**）与 PR / Issue 投稿流程。
