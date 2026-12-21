"use client";

import { useEffect, useState } from "react";
import { ChartColumn, ChevronDown, LockKeyhole } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { GlassModal } from "@/components/ui/glass-modal";
import { GlassSelect } from "@/components/ui/glass-select";
import { Skeleton } from "@/components/ui/skeleton";
import { getStatistics, saveConsent } from "@/lib/statistics-service";
import type { Statistics, Scope } from "@/lib/schemas/statistics";
import { Report } from "./report";

const labels = { requests: "Mis solicitudes", guild: "Servidor", presence: "Mi presencia" };
const scopes: Scope[] = ["requests", "guild", "presence"];
const months = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1).padStart(2, "0"),
  label: new Date(2000, i, 1).toLocaleString("es", { month: "long" }),
}));

function Consent({ guild, enabled, refresh }: { guild: string; enabled: boolean; refresh: () => void }) {
  const [expanded, setExpanded] = useState(!enabled);
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function change() {
    if (enabled && !confirm) return setConfirm(true);
    if (pending) return;
    setFailed(false);
    setPending(true);
    const result = await saveConsent(guild, !enabled);
    if (result.ok) return refresh();
    setPending(false);
    setFailed(true);
  }
  return <section aria-label="Privacidad de mi presencia" className="space-y-3 rounded-xl border border-line bg-raised/50 p-4">
    <h3>
      <button type="button" className="ui-target flex w-full cursor-pointer flex-wrap items-center gap-2 text-sm font-semibold"
        aria-expanded={expanded} onClick={() => { setExpanded(!expanded); setConfirm(false); }}>
        <LockKeyhole size={16} /> Registro privado
        <span className="ml-auto rounded-lg border border-line bg-card px-2 py-1 text-xs font-medium">
          {enabled ? "Activo" : "Inactivo"}
        </span>
        <ChevronDown size={16} className={expanded ? "rotate-180" : ""} />
      </button>
    </h3>
    {expanded && <div className="space-y-3">
      <p className="text-sm leading-relaxed text-fg-2">
        Este ajuste solo afecta a tu cuenta en este servidor. Registra el tiempo de emisión mientras estás en el canal sin ensordecerte.
        No confirma que hayas escuchado el audio.
      </p>
      <p className="text-xs leading-relaxed text-fg-2">
        El bot guarda en su equipo hasta 10.000 temas con fecha y duración, sin grabar audio. El registro se actualiza al terminar cada tema.
        Solo tú puedes consultarlo en el panel. Quien administra el equipo del bot tiene acceso a los archivos.
      </p>
      {confirm && <p role="alert" className="text-sm text-danger">Se borrará tu historial de presencia en este servidor. Esta acción es irreversible.</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant={enabled ? "danger-soft" : "solid"} isLoading={pending} onPress={change}>
          {confirm ? "Confirmar borrado" : enabled ? "Desactivar y borrar" : "Activar registro privado"}
        </Button>
        {confirm && <Button isDisabled={pending} onPress={() => { setConfirm(false); setFailed(false); }}>Cancelar</Button>}
      </div>
      {failed && <p role="alert">No se pudo guardar el cambio. Inténtalo de nuevo.</p>}
    </div>}
  </section>;
}

interface Props { guild: string; scope: Scope; period: string; refresh: () => void }

function Results({ guild, scope, period, refresh }: Props) {
  const [data, setData] = useState<Statistics>();
  const [error, setError] = useState("");
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  useEffect(() => {
    const controller = new AbortController();
    void getStatistics(guild, scope, period, tz, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      if (result.ok) setData(result.data);
      else setError(result.status === 403 || result.status === 401 ?
        "Verifica tu sesión de Discord y tu acceso al servidor." :
        "No se pudieron cargar las estadísticas. Comprueba que el servicio esté actualizado y en línea.");
    });
    return () => controller.abort();
  }, [guild, scope, period, tz]);
  if (error) return <div className="space-y-3 rounded-xl border border-line p-6 text-center text-sm"><p role="alert">{error}</p><Button onPress={refresh}>Reintentar</Button></div>;
  if (!data) return <div role="status" aria-label="Cargando estadísticas" className="space-y-3">
    <Skeleton className="h-4 w-3/4" />
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[1,2,3,4].map(n => <Skeleton key={n} className="h-20 rounded-xl" />)}
    </div>
    <Skeleton className="h-4 w-2/3" />
    {period.length === 4 && <Skeleton className="h-10 w-52 rounded-lg" />}
    <Skeleton className="h-72 rounded-xl" />
  </div>;
  return <>
    {scope === "presence" && <Consent guild={guild} enabled={data.enabled} refresh={refresh} />}
    {(scope !== "presence" || data.enabled) && <Report data={data} scope={scope} label={labels[scope]} period={period} tz={tz} />}
  </>;
}

function Dashboard({ guild }: { guild: string }) {
  const [today] = useState(() => new Date());
  const [scope, setScope] = useState<Scope>("requests");
  const [year, setYear] = useState(String(today.getFullYear()));
  const [month, setMonth] = useState("");
  const [version, setVersion] = useState(0);
  const period = month && year !== "all" ? year + "-" + month : year;
  const years = Array.from({length: today.getFullYear() - 1999}, (_, i) => {
    const value = String(today.getFullYear() - i);
    return { value, label: value };
  });
  const currentMonth = String(today.getMonth() + 1).padStart(2, "0");
  const isCurrent = year === String(today.getFullYear()) && month === currentMonth;
  return <div className="space-y-4">
    <div role="group" aria-label="Ámbito y periodo" className="space-y-3 border-b border-line pb-4">
      <div role="group" aria-label="Ámbito" className="grid grid-cols-[1.2fr_0.85fr_1fr] gap-1 rounded-xl bg-raised p-1 sm:flex">
        {scopes.map(id => <button type="button" key={id} aria-pressed={id === scope}
          className="ui-target min-w-0 flex-1 cursor-pointer rounded-lg px-1 py-2 text-xs font-medium text-fg-2 hover:text-fg aria-pressed:bg-card aria-pressed:text-accent aria-pressed:shadow-sm sm:px-3 sm:text-sm"
          onClick={() => setScope(id)}>{labels[id]}</button>)}
      </div>
      <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[minmax(9rem,12rem)_minmax(9rem,12rem)_auto]">
        <div className={"min-w-0 space-y-1 " + (year === "all" ? "col-span-2 sm:col-span-1" : "")}>
          <p className="text-xs font-medium text-fg-2">Año</p>
          <GlassSelect title="Año" value={year} options={[...years, {value:"all",label:"Todo el historial"}]}
            onChange={value => { setYear(value); setMonth(""); }} />
        </div>
        {year !== "all" && <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-fg-2">Mes</p>
          <GlassSelect title="Mes" value={month || "full"} options={[{value:"full",label:"Todo el año"}, ...months]}
            onChange={value => setMonth(value === "full" ? "" : value)} />
        </div>}
        <Button size="md" className="col-span-2 sm:col-span-1 sm:justify-self-start" aria-pressed={isCurrent}
          variant={isCurrent ? "solid" : "outline"} onPress={() => {
            setYear(String(today.getFullYear())); setMonth(currentMonth);
          }}>Este mes</Button>
      </div>
    </div>
    <Results key={[scope, period, version].join("/")} guild={guild} scope={scope} period={period}
      refresh={() => setVersion(value => value + 1)} />
  </div>;
}

export function StatisticsButton() {
  const [open, setOpen] = useState(false);
  const { selectedGuildId, user, guilds } = useAuth();
  const guild = guilds.find(item => item.id === selectedGuildId);
  return <>
    <Button aria-label="Estadísticas" onPress={() => setOpen(true)} className="ui-tool ml-auto shrink-0">
      <ChartColumn size={15} /><span className="hidden sm:inline">Estadísticas</span>
    </Button>
    {open && <GlassModal isOpen onClose={() => setOpen(false)} title="Estadísticas" subtitle={guild?.name}
      maxWidth="4xl" icon={<ChartColumn size={20} />}>
      {selectedGuildId && user ? <Dashboard key={selectedGuildId + user.id} guild={selectedGuildId} /> :
        <p className="py-5">Conecta el bot y selecciona un servidor para ver tus estadísticas.</p>}
    </GlassModal>}
  </>;
}
