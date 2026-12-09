import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/db/client';
import { getInsights } from '@/core/insights';
import { requireAdmin } from '@/lib/session';

export const metadata: Metadata = { title: 'Insights' };

const PERIODS = [30, 90, 365];

function hours(h: number | null) {
  if (h === null) return '—';
  if (h < 48) return `${Math.round(h)} h`;
  return `${Math.round(h / 24)} d`;
}

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const actor = await requireAdmin();
  const requested = Number((await searchParams).days);
  const days = PERIODS.includes(requested) ? requested : 30;
  const data = await getInsights(await getDb(), actor, new Date(), days);
  const { totals } = data;
  const maxWeek = Math.max(1, ...data.weekly.flatMap((w) => [w.created, w.resolved]));
  const maxCat = Math.max(1, ...data.byCategory.map((c) => c.created));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Insights</h1>
          <p className="mt-1 text-slate-600">How fast problems get fixed, and which teams need help.</p>
        </div>
        <nav className="flex gap-1 rounded-lg border border-slate-200 bg-white p-1 text-sm" aria-label="Period">
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={`/staff/admin/insights?days=${p}`}
              aria-current={p === days ? 'page' : undefined}
              className={`rounded-md px-3 py-1 font-medium ${p === days ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              {p === 365 ? '1 year' : `${p} days`}
            </Link>
          ))}
        </nav>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={`Reported (${days}d)`} value={totals.created} />
        <Stat label={`Resolved (${days}d)`} value={totals.resolved} tone="good" />
        <Stat label="Open now" value={totals.open} />
        <Stat label="Overdue now" value={totals.overdue} tone={totals.overdue ? 'bad' : undefined} />
        <Stat label="Median time to fix" value={hours(totals.medianHoursToResolve)} />
        <Stat label="Fixed within deadline" value={totals.resolvedOnTimePct === null ? '—' : `${Math.round(totals.resolvedOnTimePct)}%`} />
        <Stat
          label="Duplicates avoided"
          value={totals.joined}
          hint={totals.reports ? `${Math.round((100 * totals.joined) / totals.reports)}% of ${totals.reports} reports joined an existing issue` : undefined}
        />
        <Stat label={`Confidential (${days}d)`} value={totals.sensitive} hint="Counts only; handled by the grievance committee" />
      </dl>

      <section className="card p-5">
        <h2 className="font-semibold">Reported vs resolved, by week</h2>
        <div className="mt-4 flex h-40 items-end gap-1.5 overflow-x-auto" role="img" aria-label="Weekly reported and resolved issues">
          {data.weekly.map((w) => (
            <div key={w.week} className="flex min-w-8 flex-1 flex-col items-center gap-1">
              <div className="flex h-32 w-full items-end justify-center gap-0.5">
                <div className="w-1/2 rounded-t bg-brand-500" style={{ height: `${(100 * w.created) / maxWeek}%` }} title={`${w.created} reported`} />
                <div className="w-1/2 rounded-t bg-emerald-500" style={{ height: `${(100 * w.resolved) / maxWeek}%` }} title={`${w.resolved} resolved`} />
              </div>
              <span className="text-[10px] whitespace-nowrap text-slate-500">{w.week}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 flex gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-sm bg-brand-500" /> Reported
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-sm bg-emerald-500" /> Resolved
          </span>
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card overflow-x-auto">
          <h2 className="px-5 pt-5 font-semibold">By team</h2>
          <table className="mt-3 w-full min-w-[520px] text-sm">
            <thead className="border-y border-slate-200 bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-2">Team</th>
                <th className="px-3 py-2 text-right">Reported</th>
                <th className="px-3 py-2 text-right">Resolved</th>
                <th className="px-3 py-2 text-right">Open</th>
                <th className="px-3 py-2 text-right">Overdue</th>
                <th className="px-5 py-2 text-right">Median fix</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.byTeam.map((t) => (
                <tr key={t.team}>
                  <td className="px-5 py-2.5 font-medium text-slate-800">{t.team}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{t.created}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{t.resolved}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{t.open}</td>
                  <td className={`px-3 py-2.5 text-right tabular-nums ${t.overdue ? 'font-semibold text-rose-700' : ''}`}>{t.overdue}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums">{hours(t.medianHoursToResolve)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Most reported ({days}d)</h2>
          {data.byCategory.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No reports in this period.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.byCategory.map((c) => (
                <li key={c.category} className="text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-700">{c.category}</span>
                    <span className="tabular-nums text-slate-500">{c.created}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-brand-500" style={{ width: `${(100 * c.created) / maxCat}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, tone, hint }: { label: string; value: number | string; tone?: 'good' | 'bad'; hint?: string }) {
  const color = tone === 'bad' ? 'text-rose-700' : tone === 'good' ? 'text-emerald-700' : 'text-slate-900';
  return (
    <div className="card px-4 py-3" title={hint}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`text-2xl font-bold tabular-nums ${color}`}>{value}</dd>
      {hint && <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{hint}</p>}
    </div>
  );
}
