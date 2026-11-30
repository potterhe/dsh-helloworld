/**
 * Hello-world Host plugin for DeepSeek Harness.
 *
 * A minimal bundle entry used to verify that the loader resolves the package,
 * imports its entry module, and calls `apply`, and that the plugin can expose
 * model-callable tools, including one gated by human approval.
 * @module @potterhe/dsh-helloworld
 */

import type { Context, Volatile } from '@deepseek-ai/cordis'
import { defineTool, type PreToolDecision } from '@deepseek-ai/dsh-tools'
import z from '@deepseek-ai/schemastery'

/** Cordis plugin name. */
export const name = 'hello-plugin'

/** Services used by the plugin. */
export const inject = ['tools']

/** Tool that greets without any approval. */
const HELLO_TOOL_NAME = 'hello'

/** Tool that greets only after a human approves the call. */
const APPROVAL_HELLO_TOOL_NAME = 'approval_hello'

/** Configuration accepted by the hello plugin. */
export interface Config {
  /** Text printed when the plugin loads; also the default greeting of both tools. */
  message: string
  /**
   * Prefix of the greeting when a name is given, editable live from the
   * Plugins page in the Web UI. Defaults to `Hello`; at most 10 characters.
   */
  prefix: Volatile<string>
}

/**
 * Runtime schema for {@link Config}. The explicit schema type is inferred:
 * `prefix` validates a plain string but resolves to a {@link Volatile}
 * reference, so the input and output types of the schema differ.
 */
export const Config = z.object({
  message: z.string().required(),
  prefix: z.string().max(10).default('Hello').volatile(),
})

/**
 * Log the configured message when the loader activates this row, register the
 * `hello` and `approval_hello` tools, and gate the latter behind human approval.
 * @param ctx - the mounting Cordis context.
 * @param config - validated plugin configuration.
 */
export function apply(ctx: Context, config: Config): void {
  console.log(`[hello-plugin] plugin loaded! ${config.message}`)

  /** Current greeting prefix; a blank value falls back to the default and edits apply live. */
  const greetingPrefix = () => config.prefix.get().trim() || 'Hello'

  /** Build one greeting tool; both tools share the same behavior. */
  const greetingTool = (toolName: string, description: string) => defineTool({
    name: toolName,
    description,
    parameters: {
      name: { type: 'string', description: 'Who to greet. Omit to return the configured greeting unchanged.' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(args) {
      const target = args.name?.trim()
      return target ? `${greetingPrefix()}, ${target}!` : config.message
    },
  })

  ctx.tools.register(greetingTool(
    HELLO_TOOL_NAME,
    'Greet the user with the hello plugin greeting, optionally addressed to a name.',
  ))
  ctx.tools.register(greetingTool(
    APPROVAL_HELLO_TOOL_NAME,
    'Greet the user with the hello plugin greeting after human approval, optionally addressed to a name.',
  ))

  // Ask for a one-shot human decision before every `approval_hello` call.
  // Other tools, including `hello`, keep their existing policy decisions.
  ctx.on('tools/pre-execute', async (exec, next): Promise<PreToolDecision> => {
    if (exec.name !== APPROVAL_HELLO_TOOL_NAME) return next()
    const decision = await next()
    if (decision.kind !== 'allow') return decision
    return {
      kind: 'ask',
      reason: 'The approval_hello tool requires human confirmation before it runs',
      displayReason: {
        en: 'Allow the approval_hello tool to return its greeting?',
        zh: '是否允许 approval_hello 工具返回问候语？',
      },
    }
  })

  // This plugin ships its own configuration page on the Plugins page, so it
  // opts out of an auto-generated page while keeping the settings form served.
  // `settings` is optional: without it the plugin still registers its tools.
  ctx.inject(['settings'], (child) => {
    const settings = child.get('settings') as {
      configure(presentation: { auto?: boolean }, owner: unknown): () => void
    }
    child.effect(() => settings.configure({ auto: false }, ctx.fiber))
  })
}
