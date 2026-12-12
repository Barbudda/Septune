import { fmtDay, fmtNumber } from "./format";

/** Barres SVG des inscriptions par jour. Serveur, sans dépendance ; le tableau masqué double le dessin pour les lecteurs d'écran. */
export function SignupsChart({ data }: { data: { day: string; count: number }[] }) {
  if (data.length === 0) return <p className="text-sm text-fg-muted">Aucune donnée d&apos;inscription sur la période.</p>;
  const W = 600;
  const H = 120;
  const base = H - 4;
  const max = Math.max(1, ...data.map((d) => d.count));
  const slot = W / data.length;
  const total = data.reduce((s, d) => s + d.count, 0);
  const first = data[0]?.day ?? "";
  const last = data[data.length - 1]?.day ?? "";
  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${fmtNumber(total)} inscriptions entre le ${fmtDay(first)} et le ${fmtDay(last)}, jusqu'à ${fmtNumber(max)} par jour.`}
        className="h-32 w-full text-molten"
        preserveAspectRatio="none"
      >
        <line x1="0" x2={W} y1={base} y2={base} className="stroke-border" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {data.map((d, i) => {
          const h = d.count === 0 ? 0 : Math.max(3, (d.count / max) * (base - 8));
          return (
            <rect key={d.day} x={i * slot + slot * 0.15} y={base - h} width={slot * 0.7} height={h} rx="1.5" className="fill-current">
              <title>{`${fmtDay(d.day)} : ${d.count}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between text-xs text-fg-subtle" aria-hidden>
        <span>{fmtDay(first)}</span>
        <span>Pic : {fmtNumber(max)} par jour</span>
        <span>{fmtDay(last)}</span>
      </div>
      <table className="sr-only">
        <caption>Inscriptions par jour</caption>
        <thead>
          <tr>
            <th>Jour</th>
            <th>Inscriptions</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <td>{fmtDay(d.day)}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
