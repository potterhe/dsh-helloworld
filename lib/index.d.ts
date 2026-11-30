/**
 * Hello-world Host plugin for DeepSeek Harness.
 *
 * A minimal bundle entry used to verify that the loader resolves the package,
 * imports its entry module, and calls `apply`, and that the plugin can expose
 * model-callable tools, including one gated by human approval.
 * @module @potterhe/dsh-helloworld
 */
import type { Context, Volatile } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
/** Cordis plugin name. */
export declare const name = "hello-plugin";
/** Services used by the plugin. */
export declare const inject: string[];
/** Configuration accepted by the hello plugin. */
export interface Config {
    /** Text printed when the plugin loads; also the default greeting of both tools. */
    message: string;
    /**
     * Prefix of the greeting when a name is given, editable live from the
     * Plugins page in the Web UI. Defaults to `Hello`; at most 10 characters.
     */
    prefix: Volatile<string>;
}
/**
 * Runtime schema for {@link Config}. The explicit schema type is inferred:
 * `prefix` validates a plain string but resolves to a {@link Volatile}
 * reference, so the input and output types of the schema differ.
 */
export declare const Config: z<Schemastery.ObjectS<NoInfer<{
    message: z<string, string, "defined">;
    prefix: z<string, string, "volatile-defined">;
}>>, Schemastery.ObjectT<NoInfer<{
    message: z<string, string, "defined">;
    prefix: z<string, string, "volatile-defined">;
}>>, "plain">;
/**
 * Log the configured message when the loader activates this row, register the
 * `hello` and `approval_hello` tools, and gate the latter behind human approval.
 * @param ctx - the mounting Cordis context.
 * @param config - validated plugin configuration.
 */
export declare function apply(ctx: Context, config: Config): void;
//# sourceMappingURL=index.d.ts.map