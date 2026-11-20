"use client";

import { translate } from "@/i18n/runtime";
import { getModelKind } from "@/shared/constants/models";
import { getProviderCustomModelRows } from "@/shared/utils/providerCustomModels";
import ModelRow from "./ModelRow";
import CompatibleModelsSection from "./CompatibleModelsSection";

// Renders the "Available Models" card body: either the OpenAI/Anthropic-compatible
// catalog, or the hardcoded + Kilo-free + custom model chip grid with
// alias/disable/test/Qoder-Cline-import actions.
export default function ModelsSection({
  isCompatible,
  providerStorageAlias,
  providerDisplayAlias,
  modelAliases,
  customModels,
  copied,
  onCopy,
  handleSetAlias,
  handleDeleteAlias,
  handleAddCustomModel,
  handleDeleteCustomModel,
  connections,
  isAnthropicCompatible,
  models,
  kiloFreeModels,
  disabledModelIds,
  providerId,
  modelTestResults,
  isFreeNoAuth,
  testingModelIds,
  getCaps,
  resolveThinkingSuffix,
  handleTestModel,
  handleDisableModel,
  setShowAddCustomModel,
  importingQoderModels,
  handleImportQoderModels,
  importingClineModels,
  handleImportClineModels,
  suggestedModels,
  handleEnableModel,
}) {
  if (isCompatible) {
    return (
      <CompatibleModelsSection
        providerStorageAlias={providerStorageAlias}
        providerDisplayAlias={providerDisplayAlias}
        modelAliases={modelAliases}
        customModels={customModels}
        copied={copied}
        onCopy={onCopy}
        onSetAlias={handleSetAlias}
        onDeleteAlias={handleDeleteAlias}
        onAddCustomModel={(modelId) => handleAddCustomModel(modelId, "llm", providerStorageAlias)}
        onDeleteCustomModel={(modelId) => handleDeleteCustomModel(modelId, "llm", providerStorageAlias)}
        connections={connections}
        isAnthropic={isAnthropicCompatible}
      />
    );
  }
  // Combine hardcoded models with Kilo free models (deduplicated)
  // Exclude non-llm models (embedding, tts, etc.) — they have dedicated pages under media-providers
  const allModels = [
    ...models,
    ...kiloFreeModels.filter((fm) => !models.some((m) => m.id === fm.id)),
  ].filter((m) => { const k = getModelKind(m); return !k || k === "llm"; });
  const disabledSet = new Set(disabledModelIds);
  const displayModels = allModels.filter((m) => !disabledSet.has(m.id));
  const disabledDisplayModels = allModels.filter((m) => disabledSet.has(m.id));
  const customModelRows = getProviderCustomModelRows({
    customModels,
    modelAliases,
    providerAlias: providerStorageAlias,
    builtInModels: models,
    type: "llm",
  });

  return (
    <div className="flex flex-wrap gap-3">
      {/* Custom models first */}
      {customModelRows.map((model) => (
        <ModelRow
          key={`${model.source}-${model.fullModel}`}
          model={{ id: model.id, name: model.name }}
          fullModel={`${providerDisplayAlias}/${model.id}`}
          alias={model.alias}
          copied={copied}
          onCopy={onCopy}
          onSetAlias={() => {}}
          onDeleteAlias={() => {
            if (model.source === "custom") {
              handleDeleteCustomModel(model.id, "llm", providerStorageAlias);
            } else {
              handleDeleteAlias(model.alias);
            }
          }}
          testStatus={modelTestResults[model.id]}
          onTest={connections.length > 0 || isFreeNoAuth ? () => handleTestModel(model.id) : undefined}
          isTesting={testingModelIds.has(model.id)}
          isCustom
          isFree={false}
          caps={getCaps(`${providerId}/${model.id}`)}
          thinkingSuffix={resolveThinkingSuffix(model.id)}
        />
      ))}

      {displayModels.map((model) => {
        const fullModel = `${providerStorageAlias}/${model.id}`;
        const oldFormatModel = `${providerId}/${model.id}`;
        const existingAlias = Object.entries(modelAliases).find(
          ([, m]) => m === fullModel || m === oldFormatModel
        )?.[0];
        return (
          <ModelRow
            key={model.id}
            model={model}
            fullModel={`${providerDisplayAlias}/${model.id}`}
            alias={existingAlias}
            copied={copied}
            onCopy={onCopy}
            onSetAlias={(alias) => handleSetAlias(model.id, alias, providerStorageAlias)}
            onDeleteAlias={() => handleDeleteAlias(existingAlias)}
            testStatus={modelTestResults[model.id]}
            onTest={connections.length > 0 || isFreeNoAuth ? () => handleTestModel(model.id) : undefined}
            isTesting={testingModelIds.has(model.id)}
            isFree={model.isFree}
            onDisable={() => handleDisableModel(model.id)}
            caps={getCaps(`${providerId}/${model.id}`)}
            thinkingSuffix={resolveThinkingSuffix(model.id)}
          />
        );
      })}

      {/* Add model button — inline, same style as model chips */}
      <button
        onClick={() => setShowAddCustomModel(true)}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-primary/40 px-3 py-2 text-xs text-primary transition-colors hover:border-primary hover:bg-primary/5 sm:w-auto"
      >
        <span className="material-symbols-outlined text-sm">add</span>
        Add Model
      </button>

      {/* Import Qoder models button — only show for qoder/qoder-cn provider */}
      {(providerId === "qoder" || providerId === "qoder-cn") && connections.some((conn) => conn.isActive !== false) && (
        <button
          onClick={handleImportQoderModels}
          disabled={importingQoderModels}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-blue-500/40 px-3 py-2 text-xs text-blue-600 dark:text-blue-400 transition-colors hover:border-blue-500 hover:bg-blue-500/5 sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-sm" style={importingQoderModels ? { animation: "spin 1s linear infinite" } : undefined}>
            {importingQoderModels ? "progress_activity" : "download"}
          </span>
          {importingQoderModels ? translate("Fetching...") : translate("Fetch Qoder Models")}
        </button>
      )}

      {/* Import Cline /models catalog button — only show for cline and clinepass providers */}
      {(providerId === "cline" || providerId === "clinepass") && connections.some((conn) => conn.isActive !== false) && (
        <button
          onClick={handleImportClineModels}
          disabled={importingClineModels}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-blue-500/40 px-3 py-2 text-xs text-blue-600 dark:text-blue-400 transition-colors hover:border-blue-500 hover:bg-blue-500/5 sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-sm" style={importingClineModels ? { animation: "spin 1s linear infinite" } : undefined}>
            {importingClineModels ? "progress_activity" : "download"}
          </span>
          {importingClineModels ? translate("Fetching...") : translate("Import from /models")}
        </button>
      )}

      {/* Suggested models from provider API — show only models not yet added */}
      {suggestedModels.length > 0 && (() => {
        const addedFullModels = new Set([
          ...Object.values(modelAliases),
          ...customModelRows.map((model) => model.fullModel),
        ]);
        const hardcodedIds = new Set(models.map((m) => m.id));
        const notAdded = suggestedModels.filter(
          (m) => !addedFullModels.has(`${providerStorageAlias}/${m.id}`) && !hardcodedIds.has(m.id)
        );
        if (notAdded.length === 0) return null;
        return (
          <div className="w-full mt-2">
            <p className="text-xs text-text-muted mb-2">Suggested free models (≥200k context):</p>
            <div className="flex flex-wrap gap-2">
              {notAdded.map((m) => (
                <button
                  key={m.id}
                  onClick={async () => {
                    await handleAddCustomModel(m.id, "llm", providerStorageAlias);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/10 text-xs text-text-muted hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors"
                  title={`${m.name} · ${(m.contextLength / 1000).toFixed(0)}k ctx`}
                >
                  <span className="material-symbols-outlined text-[13px]">add</span>
                  {m.id.split("/").pop()}
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Disabled models — restorable */}
      {disabledDisplayModels.length > 0 && (
        <div className="w-full mt-2">
          <p className="text-xs text-text-muted mb-2">Disabled models ({disabledDisplayModels.length}):</p>
          <div className="flex flex-wrap gap-2">
            {disabledDisplayModels.map((m) => (
              <button
                key={m.id}
                onClick={() => handleEnableModel(m.id)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-black/10 dark:border-white/10 text-xs text-text-muted hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-colors"
                title="Restore model"
              >
                <span className="material-symbols-outlined text-[13px]">add</span>
                {m.id}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
