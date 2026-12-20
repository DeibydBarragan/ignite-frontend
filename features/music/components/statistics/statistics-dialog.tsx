"use client";

import { useEffect, useState } from "react";
import { ChartColumn, LockKeyhole } from "lucide-react";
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
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function change() {
    if (enabled && !confirm) return setConfirm(true);
    setPending(true);
    const result = await saveConsent(guild, !enabled);
    if (result.ok) return refresh();
    setPending(false);
    setFailed(true);
  }
  return <section className="space-y-3 rounded-xl border border-line p-4">
    <h3 className="flex items-center gap-2 font-semibold"><LockKeyhole size={15} />Registro privado · {enabled ? "Activo" : "Inactivo"}</h3>
    <p className="text-xs leading-relaxed text-fg-2">Cuenta el audio emitido mientras estás en el canal sin ensordecerte.
      No confirma que lo oigas. El bot guarda localmente hasta 10.000 temas con fecha y tiempo por servidor, sin audio.
      Solo tú puedes consultarlos en el panel. Se actualiza al terminar cada tema.</p>
    {confirm && <p role="alert">Se borrará tu historial de presencia en este servidor. Esta acción es irreversible.</p>}
    <div className="flex flex-wrap gap-2">
      <Button variant={enabled ? "danger-soft" : "solid"} isLoading={pending} onPress={change}>
        {confirm ? "Confirmar borrado" : enabled ? "Desactivar y borrar" : "Activar registro privado"}
      </Button>
      {confirm && <Button isDisabled={pending} onPress={() => setConfirm(false)}>Cancelar</Button>}
    </div>
    {failed && <p role="alert">No se pudo guardar el cambio. Inténtalo de nuevo.</p>}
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
  if (error) return <div className="space-y-3 py-6 text-center"><p role="alert">{error}</p><Button onPress={refresh}>Reintentar</Button></div>;
  if (!data) return <div role="status" aria-label="Cargando estadísticas" className="space-y-3">
    <Skeleton className="h-24" /><Skeleton className="h-48" /><Skeleton className="h-40" />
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
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-1 rounded-xl bg-raised p-1">
      {scopes.map(id => <Button key={id} className="flex-1 whitespace-nowrap" aria-pressed={id === scope}
        variant={id === scope ? "solid" : "ghost"} onPress={() => setScope(id)}>{labels[id]}</Button>)}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <GlassSelect title="Año" size="sm" value={year} options={[...years, {value:"all",label:"Todo el historial"}]}
        onChange={value => { setYear(value); setMonth(""); }} />
      {year !== "all" && <GlassSelect title="Mes" value={month || "full"} size="sm"
        options={[{ value: "full", label: "Todo el año" }, ...months]} onChange={value => setMonth(value === "full" ? "" : value)} />}
      <Button variant="ghost" onPress={() => {
        setYear(String(today.getFullYear())); setMonth(String(today.getMonth() + 1).padStart(2, "0"));
      }}>Este mes</Button>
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
    <Button aria-label="Estadísticas" title="Estadísticas" onPress={() => setOpen(true)} className="ml-auto shrink-0">
      <ChartColumn size={15} /><span className="hidden sm:inline">Estadísticas</span>
    </Button>
    {open && <GlassModal isOpen onClose={() => setOpen(false)} title="Estadísticas" subtitle={guild?.name}
      maxWidth="4xl" icon={<ChartColumn size={20} />}>
      {selectedGuildId && user ? <Dashboard key={selectedGuildId + user.id} guild={selectedGuildId} /> :
        <p className="py-5">Conecta el bot y selecciona un servidor para ver tus estadísticas.</p>}
    </GlassModal>}
  </>;
}
