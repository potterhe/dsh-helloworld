# dsh-helloworld

### 项目结构

```
.
├── src/index.ts        # Host 插件源码（name + Config + apply + hello / approval_hello 工具）
├── client.js           # Web 端半边：Plugins 页面该行的配置表单
├── lib/                # tsc 构建产物，随仓库提交
├── locale/             # 插件标题/描述元数据（en.json、zh.json）
├── cordis.patch.yml    # bundle 层：插入 preset 和插件行
├── tsconfig.json       # TypeScript 构建配置
└── skills/roll-dice/   # 示例 skill
```

### 开发

```sh
npm install
npm run build      # src/index.ts -> lib/
npm run typecheck
```

`package.json` 的 `main`/`types` 分别指向 `lib/index.js` 与 `lib/index.d.ts`。`lib/` 是生成产物，但 git/Gitee 安装不会执行构建脚本，因此修改 `src/` 后必须重新构建并提交 `lib/`。`client.js` 是纯浏览器模块，不参与 tsc 构建、不引入新的 npm 依赖，修改后随包生效（安装或更新后需刷新页面）。`@deepseek-ai/cordis` 仅用于类型导入，声明为 peer/dev 依赖；`@deepseek-ai/schemastery` 用于声明插件配置 schema，声明为运行时依赖。

### 版本兼容

插件用 `engines.dsh` 声明兼容的 DSH 版本：存在 `engines.dsh` 时 DSH 只看这个范围，不再逐个检查 `@deepseek-ai/dsh-*` peer；没有它时，`peerDependencies` 中每个 `@deepseek-ai/dsh*` 范围都必须匹配运行中的 DSH 版本（预发布版本参与匹配）。

| 字段 | 当前值 | 说明 |
| --- | --- | --- |
| `engines.dsh` | `^0.2.3-alpha.2` | 兼容的 DSH 版本；升级 DSH 后同步修改 |
| `peerDependencies["@deepseek-ai/dsh-tools"]` | `^0.2.3-alpha.2` | 由运行中的 dsh 提供，仅用于类型检查与构建 |
| `peerDependencies["@deepseek-ai/cordis"]` | `~4.2.0-alpha.1` | 与 `dsh-tools@0.2.3-alpha.2` 要求的 cordis 版本一致 |

升级 DSH 后，把 `engines.dsh` 与两个 peer 一起改到新版本，重新 `npm install`、`npm run build`、`npm run typecheck`，再重装 bundle，否则会出现 `incompatible-version` 拒绝。

### 配置

`hello-plugin` 支持两个配置项：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `message` | `string` | 是 | 插件加载时打印的字符串；同时作为两个工具省略 `name` 时的回复 |
| `prefix` | `string` | 否 | 工具带 `name` 时返回 `<prefix>, <name>!` 的前缀；默认 `Hello`，最长 10 个字符（按 UTF-16 长度计，中文 1、emoji 2），省略或为空白时回退 `Hello` |

在 `cordis.patch.yml` 的插件行中通过 `config` 设置：

```yaml
- insert:
    - id: hello
      name: '@potterhe/dsh-helloworld'
      config:
        message: Hello, world!
        prefix: Hello
```

loader 的覆盖语义是整体替换 `config`，因此在 profile 的 `cordis.patch.yml` 中覆盖 `hello` 行时也必须提供 `message`。修改 bundle 内的值后需要重装并重启，覆盖 profile 配置则由 loader 重新加载。

#### 在 Web UI 中修改 `prefix`

`prefix` 声明为 volatile 配置，可在 Plugins 页面在线修改，保存后立即作用于两个工具，不需要重启插件：

1. 打开 Plugins 页面，进入 `@potterhe/dsh-helloworld` 的详情页。
2. 在 `hello` 行点击“配置”（齿轮）。
3. 修改“问候前缀”后点击“保存”。留空会回退为 `Hello`；超过 10 个字符会被配置校验拒绝，页面提示保存失败。

表单读写的是 profile 的 `cordis.patch.yml`：首次保存会在其中新增或更新 `hello` 行的 `config`（包含 `message` 与 `prefix`）。如果 home 级 patch 或 `--patch` overlay 覆盖了同名字段，Host 会拒绝写入，页面保留草稿并提示失败。`message` 不是 volatile 字段，仍只能修改配置文件，改后重载插件生效。安装或更新 bundle 后需要刷新页面，Web 端配置页才会出现。

### 工具（Tool）

插件加载时向模型注册两个行为相同、审批策略不同的工具：

| 工具 | 参数 | 行为 | 人工确认 |
| --- | --- | --- | --- |
| `hello` | `name`（`string`，可选） | 返回 `<prefix>, <name>!`（默认 `Hello, <name>!`）；省略或为空白时返回配置的 `message` | 否 |
| `approval_hello` | 同上 | 与 `hello` 完全相同 | 是：每次调用先弹审批，允许后才执行 |

两个工具都返回一个字符串，并以文本块呈现给模型；`name` 为问候对象，`prefix` 为可在线修改的问候前缀（默认 `Hello`），省略或为空白时返回配置的 `message`（默认 `Hello, world!`）。注册发生在 `apply` 执行时；由于 `hello` 行挂在 profile 根组合（见下方 bundle 说明），这些工具是全局注册，profile 下所有 preset 的模型都能看到并调用。

在会话中可直接要求模型调用，例如：

```text
用 hello 工具跟 Ada 打个招呼
用 approval_hello 工具跟 Ada 打个招呼
```

第一条直接得到 `Hello, Ada!`；第二条会先出现审批卡片，点击允许后才得到 `Hello, Ada!`。

`approval_hello` 的访问控制由 `tools/pre-execute` 返回 `ask` 实现：DSH 通过审批通道（Web 的审批卡片）询问一次，只有 `allowed-once` 才执行。拒绝时工具结果为 `the user rejected tool "approval_hello"`（`APPROVAL_REJECTED`）；取消为 `APPROVAL_CANCELLED`；没有可用审批通道或审批策略为 `never`（如 `danger-full-access` 权限模式）时失败关闭（`APPROVAL_UNAVAILABLE`）。PTC 调用（`tools.approval_hello(...)`）与子代理内的调用同样经过这套审批，每次调用独立确认。

工具定义只依赖 `@deepseek-ai/dsh-tools` 的 `defineTool`、`ctx.tools.register` 与 `tools/pre-execute`。`@deepseek-ai/dsh-tools` 由运行中的 dsh 安装提供，仓库内只把它声明为 peer/dev 依赖，用于类型检查与构建。修改 `src/index.ts` 后必须重新 `npm run build`，并重装 bundle、重启 dsh 才会生效（git/Gitee 安装不执行构建脚本）。

### Preset

会话级组合能力


### 组合包（bundle）

[Agent Note: profile 插件组合包取代固定的表层 overlay](https://github.com/deepseek-ai/deepseek-harness/blob/master/.agents/notes/implemented/architecture/2026-08-05-profile-plugin-bundles.zh.md)

生效配置的完整叠加顺序是：

1. Profile 的 dsh.profile.bundles 列表所列各 bundle 的 patch（按顺序）
1. Profile 自己的 cordis.patch.yml
1. home 级的 $DSH_HOME/cordis.patch.yml
1. 每个 --patch <path> overlay（按命令行参数顺序）


### Skills

- [Agent Skills](https://agentskills.io/)
- [DeepSeek Harness Skills](https://deepseek-harness.github.io/deepseek-harness/reference/subsystems/skills)
- Skills 只对特定 Preset 可见，官方内置的[创造模式（cordis preset）](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/bundle/web-app/presets/cordis.patch.yml)是一个样例，Skills的定义在[agent-preset](https://github.com/deepseek-ai/deepseek-harness/tree/dsh-v0.2.2-rc.3/packages/preset/agent-preset)
- preset 不配置“@deepseek-ai/dsh-tool-skill”时，对话框中使用'/'能展示skills，但模型看不到。修复方法，preset 的 plugin 里添加 tool-skill

```yaml
- id: tool-skill
  name: '@deepseek-ai/dsh-tool-skill'
```
