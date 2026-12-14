type ScriptConfig = { jsonformsExtended?: { security?: { allowScriptEvaluation?: unknown } } };

export function allowsScriptEvaluation(config: unknown) {
  return (
    (config as ScriptConfig | undefined)?.jsonformsExtended?.security?.allowScriptEvaluation ===
    true
  );
}
