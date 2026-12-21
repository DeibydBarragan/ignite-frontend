"use client";
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/auth-context";
import { useDevMode } from "@/features/auth/hooks/use-dev-mode";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { VoiceCatalogSkeleton, VoiceViewSkeleton } from "@/components/ui/view-skeletons";
import {
  fetchGuildVoiceSettings,
  updateGuildVoiceSettings,
} from "../services/voice-service";
import type { GuildVoiceSettings, VoiceBinding } from "../types/voice-types";
import { VoiceRecognition } from "./voice-recognition";
import { VoiceWakeCard } from "./voice-wake-card";
import { VoiceSpeechCard } from "./voice-speech-card";
import { VoiceBindingsCard } from "./voice-bindings-card";
import { VoiceCommandsCatalog } from "./voice-commands-catalog";
import { VoiceDevConsole } from "./voice-dev-console";
import { Save, AlertCircle, Bot, Mic, Terminal, ListMusic } from "lucide-react";
const VALID_TABS = ["general", "comandos", "consola"] as const;
type VoiceTab = (typeof VALID_TABS)[number];
export function VoiceView() {
  const { selectedGuildId, isBotOnline } = useAuth();
  const { isDevMode, isDevUser } = useDevMode();
  const canEditVoice = isDevUser && isDevMode;
  const { toast } = useToast();
  const [activeTab, setActiveTabState] = useState<VoiceTab>("general");
  const setActiveTab = (tab: string) => {
    if (VALID_TABS.includes(tab as VoiceTab)) setActiveTabState(tab as VoiceTab);
  };
  const [settings, setSettings] = useState<GuildVoiceSettings | null>(null);
  const [savedSettings, setSavedSettings] = useState<GuildVoiceSettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    if (!selectedGuildId) return;
    let isMounted = true;
    void (async () => {
      try {
        const res = await fetchGuildVoiceSettings(selectedGuildId);
        if (!isMounted) return;
        if (res.ok) {
          setSettings(res.data);
          setSavedSettings(res.data);
        } else {
          toast(res.error || "No se pudieron cargar los ajustes de voz", "error");
        }
      } catch {
        if (isMounted) {
          toast("Error de conexión al cargar la configuración de voz", "error");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [selectedGuildId, toast]);
  // Check dirty state
  const isDirty = useMemo(() => {
    if (!settings || !savedSettings) return false;
    return JSON.stringify(settings) !== JSON.stringify(savedSettings);
  }, [settings, savedSettings]);
  // Save handler
  const handleSave = async () => {
    if (!selectedGuildId || !settings || isSaving) return;
    setIsSaving(true);
    try {
      const res = await updateGuildVoiceSettings(selectedGuildId, settings);
      if (res.ok) {
        setSettings(res.data);
        setSavedSettings(res.data);
        toast("Ajustes de comandos de voz guardados con éxito", "success");
      } else {
        toast(res.error || "Error al guardar ajustes de voz", "error");
      }
    } catch {
      toast("Error de conexión al guardar", "error");
    } finally {
      setIsSaving(false);
    }
  };
  if (!selectedGuildId) {
    return (
      <div className="glass-card mx-auto my-12 flex max-w-lg flex-col items-center p-10 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-raised text-fg-2">
          <Bot size={24} strokeWidth={1.5} />
        </div>
        <h2 className="mb-2 text-base font-medium text-fg">Selecciona un servidor</h2>
        <p className="text-sm leading-relaxed text-fg-2">
          {canEditVoice
            ? "Para personalizar los comandos de voz y la palabra de activación, selecciona un servidor en la barra superior."
            : "Selecciona un servidor en la barra superior para ver sus comandos de voz y la palabra de activación."}
        </p>
      </div>
    );
  }
  if (isLoading || !settings) {
    return canEditVoice ? <VoiceViewSkeleton /> : <VoiceCatalogSkeleton />;
  }
  const active = savedSettings ?? settings;
  const recognition = (
    <VoiceRecognition key={selectedGuildId + active.enabled + isBotOnline} guildId={selectedGuildId}
      enabled={active.enabled} online={Boolean(isBotOnline)} wakeWord={active.wake_word} />
  );
  if (!canEditVoice) {
    return (
      <div className="space-y-5 pb-12">
        {recognition}
        <VoiceCommandsCatalog wakeWord={settings.wake_word} bindings={settings.bindings} />
      </div>
    );
  }
  // "consola" only exists in dev mode; fall back to general if dev mode is off
  const effectiveTab: VoiceTab = activeTab === "consola" && !isDevMode ? "general" : activeTab;
  const tabs = [
    { id: "general", label: "General", icon: <Mic size={14} strokeWidth={1.5} /> },
    { id: "comandos", label: "Comandos", icon: <ListMusic size={14} strokeWidth={1.5} /> },
    ...(isDevMode ? [{ id: "consola", label: "Consola", icon: <Terminal size={14} strokeWidth={1.5} /> }] : []),
  ];
  // Flechas, Inicio y Fin mueven entre pestañas (foco itinerante, como el componente Tabs compartido).
  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const ids = tabs.map((tab) => tab.id);
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const next = dir
      ? ids[(ids.indexOf(effectiveTab) + dir + ids.length) % ids.length]
      : e.key === "Home" ? ids[0] : e.key === "End" ? ids[ids.length - 1] : undefined;
    if (!next) return;
    e.preventDefault();
    setActiveTab(next);
    document.getElementById(`${next}-tab`)?.focus();
  };
  return (
    <div className="space-y-5 pb-12">
      {recognition}
      <div>
        <p className="mb-2 text-xs leading-relaxed text-fg-2">Al guardar, las palabras de activación, frases y respuestas se aplican a todo el servidor.</p>
        <div className="glass-card flex flex-wrap items-center gap-x-3 gap-y-2 p-2">
          <nav
            role="tablist"
            aria-label="Secciones de comandos de voz"
            onKeyDown={onTabKeyDown}
            className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-line bg-raised p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((tab) => {
              const isSelected = effectiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`${tab.id}-tab`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`${tab.id}-panel`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  className={`ui-target flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border px-3 text-xs transition-colors ${
                    isSelected ? "border-line bg-card font-medium text-fg" : "border-transparent text-fg-2 hover:text-fg"
                  }`}
                >
                  <span className={isSelected ? "text-accent" : "text-fg-3"}>{tab.icon}</span>
                  {tab.label}
                </button>
              );
            })}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
            {isDirty ? (
              <span className="text-xs text-warning">Cambios sin guardar</span>
            ) : (
              <span className="text-xs text-positive">Sincronizado</span>
            )}
            <label className="flex cursor-pointer select-none items-center gap-2">
              <span className="text-xs font-medium text-fg">{settings.enabled ? "Módulo activado" : "Módulo pausado"}</span>
              <span className="relative inline-flex items-center">
                <input type="checkbox" checked={settings.enabled} onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })} className="sr-only peer" />
                <span className="h-6 w-11 rounded-full border border-line bg-raised after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-fg-3 after:transition-transform after:content-[''] peer-checked:border-accent peer-checked:bg-accent peer-checked:after:translate-x-full peer-checked:after:bg-accent-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30" />
              </span>
            </label>
            <Button variant="solid" size="sm" onClick={handleSave} isLoading={isSaving} isDisabled={!isDirty || isSaving} className="ui-target px-4">
              <Save size={14} strokeWidth={1.5} />
              <span>Guardar</span>
            </Button>
          </div>
        </div>
      </div>
      {/* Aviso de bot desconectado: solo cuando no se puede actuar */}
      {!isBotOnline && (
        <div className="flex items-start gap-3 rounded-xl border border-line bg-raised p-3 text-fg-2">
          <AlertCircle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-warning" />
          <p className="text-xs"><span className="font-medium text-fg">Ignite Music está desconectado.</span> Los cambios se guardan, pero el reconocimiento de voz no responderá hasta que el bot vuelva en línea.</p>
        </div>
      )}
      {/* General: wake words + recognition language + confirmation voice/switch */}
      {effectiveTab === "general" && (
        <div role="tabpanel" id="general-panel" aria-labelledby="general-tab" className="grid items-start gap-5 lg:grid-cols-2">
          <VoiceWakeCard
            wakeWord={settings.wake_word}
            onWakeWordChange={(wake_word) => setSettings({ ...settings, wake_word })}
          />
          <VoiceSpeechCard
            language={settings.language}
            onLanguageChange={(language) => setSettings({ ...settings, language })}
            ttsVoice={settings.tts_voice || "es-MX-DaliaNeural"}
            onTtsVoiceChange={(tts_voice) => setSettings({ ...settings, tts_voice })}
            ttsPitch={settings.tts_pitch ?? 1.0}
            onTtsPitchChange={(tts_pitch) => setSettings({ ...settings, tts_pitch })}
            ttsRate={settings.tts_rate ?? 1.0}
            onTtsRateChange={(tts_rate) => setSettings({ ...settings, tts_rate })}
            ttsEnabled={settings.tts_feedback_enabled}
            onTtsEnabledChange={(tts_feedback_enabled) => setSettings({ ...settings, tts_feedback_enabled })}
          />
        </div>
      )}
      {/* Comandos: command/phrase bindings + per-command reply template */}
      {effectiveTab === "comandos" && (
        <div role="tabpanel" id="comandos-panel" aria-labelledby="comandos-tab" className="space-y-5">
          <VoiceBindingsCard
            bindings={settings.bindings}
            onBindingsChange={(bindings: VoiceBinding[]) => setSettings({ ...settings, bindings })}
            wakeWord={settings.wake_word}
            templates={settings.tts_templates || {}}
            onTemplatesChange={(tts_templates) => setSettings({ ...settings, tts_templates })}
            ttsEnabled={settings.tts_feedback_enabled}
            onSave={handleSave}
            isSaving={isSaving}
            isDirty={isDirty}
          />
        </div>
      )}
      {/* Consola: developer-only live voice console */}
      {effectiveTab === "consola" && isDevMode && (
        <div role="tabpanel" id="consola-panel" aria-labelledby="consola-tab">
          <VoiceDevConsole guildId={selectedGuildId} />
        </div>
      )}
    </div>
  );
}
