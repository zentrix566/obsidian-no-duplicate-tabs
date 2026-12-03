# No Duplicate Tabs

[English](README.md)

让 Obsidian 桌面端默认在新标签页打开文件，保留当前标签页。再次打开同一文件时，切换到工作区主区域中已有的标签页。

## 安装

需要 Obsidian 桌面端 1.13.0 或更新版本。

1. 从 [GitHub 最新发布](https://github.com/zentrix566/obsidian-no-duplicate-tabs/releases/latest) 下载 `main.js` 和 `manifest.json`。
2. 在笔记库的 `.obsidian/plugins/` 下创建 `no-duplicate-tabs` 目录，把两个文件放进去。如果笔记库使用自定义配置目录，请替换路径中的 `.obsidian`。
3. 在 Obsidian 的「设置 → 第三方插件」中启用 **No Duplicate Tabs**。

## 使用方式

- 从文件列表、内部链接、快速切换器或搜索结果正常打开文件时，插件优先复用已打开的标签页，其次使用当前空白标签页，最后才新建标签页。
- 复用标签页时，标题、块引用等链接定位参数会继续传给目标标签页。
- 通过修饰键、中键或菜单显式打开新标签页、分屏或浮窗时，使用 Obsidian 原生行为。浮窗中的导航、文件列表方向键预览和链接标签页也由 Obsidian 管理。
- 禁用插件会恢复默认打开行为，已打开的标签页会保留。建议测试时先禁用旧的 Open in New Tab，避免两个插件同时包装打开流程。

## 开发

从源码构建需要 Node.js 22 和 npm。

```bash
npm ci
npm run build
```

把构建生成的 `main.js` 和项目根目录的 `manifest.json` 复制到测试库的 `.obsidian/plugins/no-duplicate-tabs/`。随后在 Obsidian 的「设置 → 第三方插件」中启用 **No Duplicate Tabs**。如果测试库使用了自定义配置目录，请将 `.obsidian` 替换为该目录。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 按锁文件安装构建工具。 |
| `npm run dev` | 监听源码并重新生成带源码映射的插件。 |
| `npm run build` | 检查 TypeScript 并构建发布用的 `main.js`。 |
| `npm run lint` | 使用 Obsidian 的 ESLint 规则检查源码。 |
| `npm test` | 运行标签页路由和卸载回归测试。 |

## 兼容与隐私

插件在工作区布局就绪后包装公开的 `Workspace.getLeaf` 与 `WorkspaceLeaf.openFile`，以便在文件替换前选择目标标签页。调用其他打开路径的第三方插件，或同样包装这些方法的第三方插件，可能影响兼容性。插件在本地使用工作区的标签状态，无网络请求、遥测或自定义配置文件。

## 发布

在测试库中核验文件列表、带标题或块引用的双链、快速切换器、搜索结果、固定标签页、分屏及浮窗。首次发布时，在公开 GitHub 仓库的默认分支保留源代码、`manifest.json`、`versions.json` 和许可证。创建与清单版本一致的 GitHub Release（例如 `1.0.0`），单独上传 `main.js` 和 `manifest.json`。最后将 GitHub 账号绑定到 Obsidian Community，在目录提交仓库。提交前核对插件名称和 ID 的可用性。

[Obsidian 官方提交指南](https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin) · [社区插件要求](https://docs.obsidian.md/community-directory/submission-requirements-for-plugins)

GitHub Actions 从发布标签重新构建 `main.js`，核对 SHA-256 与发布附件一致后生成构建来源证明。下载附件后，可以运行 `gh attestation verify main.js --repo zentrix566/obsidian-no-duplicate-tabs` 验证。

## 作者与许可证

作者为 zentrix566。项目采用 [MIT 许可证](LICENSE)。
