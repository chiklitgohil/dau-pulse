import { sql } from 'drizzle-orm';
import type { Db } from '@/db/client';
import { rowsOf } from '@/db/util';
import { UserError } from './errors';
import { isAdmin } from './permissions';
import type { Actor } from './types';

/**
 * Numbers for the administration: is the system working, and which teams need help?
 * Admin-only. Sensitive issues are counted but never itemised here.
 */
export type Insights = {
  days: number;
  totals: {
    created: number;
    resolved: number;
    open: number;
    overdue: number;
    triage: number;
    sensitive: number;
    reports: number;
    /** Reports that joined an existing issue instead of creating a duplicate. */
    joined: number;
    medianHoursToResolve: number | null;
    resolvedOnTimePct: number | null;
  };
  byTeam: Array<{
    team: string;
    created: number;
    resolved: number;
    open: number;
    overdue: number;
    medianHoursToResolve: number | null;
  }>;
  byCategory: Array<{ category: string; created: number }>;
  weekly: Array<{ week: string; created: number; resolved: number }>;
};

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Math.round(Number(v) * 10) / 10);

export async function getInsights(db: Db, actor: Actor, now: Date, days: number): Promise<Insights> {
  if (!isAdmin(actor)) throw new UserError('forbidden', 'Admins only.');
  const since = new Date(now.getTime() - days * 86_400_000).toISOString();
  const nowIso = now.toISOString();

  const [t] = rowsOf<Record<string, unknown>>(
    await db.execute(sql`
      select
        count(*) filter (where created_at >= ${since}) as created,
        count(*) filter (where status = 'resolved' and resolved_at >= ${since}) as resolved,
        count(*) filter (where status in ('open','in_progress')) as open,
        count(*) filter (where status in ('open','in_progress') and due_at < ${nowIso}) as overdue,
        count(*) filter (where status in ('open','in_progress') and needs_triage) as triage,
        count(*) filter (where created_at >= ${since} and is_sensitive) as sensitive,
        percentile_cont(0.5) within group (order by extract(epoch from resolved_at - created_at) / 3600)
          filter (where status = 'resolved' and resolved_at >= ${since}) as median_hours,
        100.0 * count(*) filter (where status = 'resolved' and resolved_at >= ${since} and resolved_at <= due_at)
          / nullif(count(*) filter (where status = 'resolved' and resolved_at >= ${since}), 0) as on_time_pct
      from issues
      where merged_into_id is null
    `),
  );

  const [r] = rowsOf<Record<string, unknown>>(
    await db.execute(sql`
      select count(*) as reports,
             count(*) - count(distinct issue_id) as joined
      from reports where created_at >= ${since}
    `),
  );

  const byTeam = rowsOf<Record<string, unknown>>(
    await db.execute(sql`
      select d.name as team,
        count(i.id) filter (where i.created_at >= ${since}) as created,
        count(i.id) filter (where i.status = 'resolved' and i.resolved_at >= ${since}) as resolved,
        count(i.id) filter (where i.status in ('open','in_progress')) as open,
        count(i.id) filter (where i.status in ('open','in_progress') and i.due_at < ${nowIso}) as overdue,
        percentile_cont(0.5) within group (order by extract(epoch from i.resolved_at - i.created_at) / 3600)
          filter (where i.status = 'resolved' and i.resolved_at >= ${since}) as median_hours
      from departments d
      left join issues i on i.department_id = d.id and i.merged_into_id is null
      group by d.name
      order by count(i.id) filter (where i.status in ('open','in_progress') and i.due_at < ${nowIso}) desc,
               count(i.id) filter (where i.status in ('open','in_progress')) desc, d.name
    `),
  );

  const byCategory = rowsOf<Record<string, unknown>>(
    await db.execute(sql`
      select c.name as category, count(*) as created
      from issues i join categories c on c.id = i.category_id
      where i.created_at >= ${since} and i.merged_into_id is null
      group by c.name order by count(*) desc limit 10
    `),
  );

  const weeks = Math.min(Math.ceil(days / 7), 26);
  const weekly = rowsOf<Record<string, unknown>>(
    await db.execute(sql`
      with w as (
        select generate_series(date_trunc('week', ${nowIso}::timestamptz) - (${weeks - 1} * interval '1 week'),
                               date_trunc('week', ${nowIso}::timestamptz), interval '1 week') as week
      )
      select to_char(w.week, 'DD Mon') as week,
        (select count(*) from issues i where i.merged_into_id is null and date_trunc('week', i.created_at) = w.week) as created,
        (select count(*) from issues i where i.status = 'resolved' and date_trunc('week', i.resolved_at) = w.week) as resolved
      from w order by w.week
    `),
  );

  return {
    days,
    totals: {
      created: num(t.created),
      resolved: num(t.resolved),
      open: num(t.open),
      overdue: num(t.overdue),
      triage: num(t.triage),
      sensitive: num(t.sensitive),
      reports: num(r.reports),
      joined: num(r.joined),
      medianHoursToResolve: numOrNull(t.median_hours),
      resolvedOnTimePct: numOrNull(t.on_time_pct),
    },
    byTeam: byTeam.map((x) => ({
      team: String(x.team),
      created: num(x.created),
      resolved: num(x.resolved),
      open: num(x.open),
      overdue: num(x.overdue),
      medianHoursToResolve: numOrNull(x.median_hours),
    })),
    byCategory: byCategory.map((x) => ({ category: String(x.category), created: num(x.created) })),
    weekly: weekly.map((x) => ({ week: String(x.week), created: num(x.created), resolved: num(x.resolved) })),
  };
}
