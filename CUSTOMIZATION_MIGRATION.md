# 定制版迁移记录

这份文件用于记录当前 fork 相对上游 Cherry Studio 的本地定制项。以后基于
`upstream/main` 或 v2 架构重做定制时，按这里逐项检查。

## 需要保留

### NWAFUER 品牌化

- 应用展示名改为 `西农er's Cherry Studio`。
- 替换默认应用 logo 和默认用户头像。
- 将 CherryIN 在界面中的展示名改为 `NWAFUER`。
- 关于页、GitHub、releases 链接指向 fork：`https://github.com/guoruqiang/cherry-studio`。
- 默认用户名使用 `西农er`。

### NWAFUER 接入地址

- CherryIN/NWAFUER 默认 API Host 使用 `https://api.nwafu-ai.cn`。
- OAuth、token、docs、pricing、官网链接使用 `https://gpt.nwafu-ai.cn`。
- OAuth allowed hosts 保留：
  - `https://gpt.nwafu-ai.cn`
  - `https://api.nwafu-ai.cn`

### 默认模型策略

- 默认聊天模型使用 `cherryin / deepseek-chat`。
- 默认话题命名模型使用 `cherryin / deepseek-chat`。
- 默认翻译模型使用 `cherryin / deepseek-chat`。
- 默认快捷助手模型使用 `cherryin / deepseek-chat`。
- 确保 CherryIN/NWAFUER 系统 provider 预置 `deepseek-chat`。

### CherryAI 行为

- 定制版不要自动启用上游 CherryAI provider。
- provider 列表里不要自动拼接 CherryAI provider。
- 避免在预期使用 NWAFUER 默认模型时，静默回退到 CherryAI 免费模型。

### 更新机制

- 定制版默认关闭自动下载更新。
- 保持 `autoInstallOnAppQuit` 关闭。
- `setAutoUpdate()` 不应重新启用自动下载。
- Windows portable 版本跳过更新检查。
- 只有显式设置 `CHERRY_STUDIO_ENABLE_UPDATES=true` 时才允许检查更新。
- 关于页的“检查更新”改为手动更新提示，引导用户去 fork 的 release 页面。

### 发布 workflow

- 保留 fork 自己的 tag push / 手动触发 release 流程。
- release 构建 checkout `main`。
- pnpm 版本按定制发布流程固定。
- 除非 fork 后续需要，不恢复上游基于 PR 的 release trigger。
- 如果以后恢复 macOS 签名/公证流程，需要重新确认 secrets。

### UI 裁剪

- Launchpad 移除或隐藏定制版不需要的入口。
- 保留简化后的关于页：
  - fork GitHub 链接
  - fork releases 链接
  - 不展示上游 docs / website / enterprise / careers / feedback / debug 等入口，除非后续明确恢复
  - 不展示上游自动更新和测试通道控制
- 如果视频教程仍是定制版支持/引导流程的一部分，保留视频教程入口。

### 选择工具默认开启

- selection toolbar 默认开启。

### Provider URL 规范化

- 如果 v2 迁移后仍需要，保留 NWAFUER/CherryIN 的 OpenAI、Gemini、Anthropic-compatible endpoint 规范化逻辑。
- 更新 provider registry 后，要重点重测 `/v1`、`/v1beta`、Anthropic-compatible base URL 的拼接。

### Provider / 模型列表健壮性

- 需要时保留对异常 provider 记录的防御性过滤。
- provider 缺少或为空 `apiHost` 时不能崩溃。
- 旧版关于 provider/model hooks stale dependency 的修复，需要对照 v2 Data API 重新判断是否还需要。

