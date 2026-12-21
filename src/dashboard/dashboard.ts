/* The dashboard: filters, the summary of the selected site and period, and (admins) the Sites card. Only mounted once signed in with access. */
import { STORAGE_KEYS, TOP_N, type Bucket, type RangeId } from "../config";
import { h } from "../dom";
import { language, t } from "../i18n";
import { fetchSummary, listSites, type DataClient, type Site, type Summary } from "./api";
import { breakdownGrid } from "./breakdown";
import { chartCard } from "./chart-card";
import { filtersBar } from "./filters";
import { kpiRow } from "./kpi";
import { fillSeries, rangeOf } from "./range";
import { readStored, storedRange, writeStored } from "./storage";
import { sitesPanel } from "./sites-panel";
import { emptyCard, errorCard, errorText, loadingCard } from "./states";

export interface DashboardDeps {
  client: DataClient;
  isAdmin: boolean;
}

function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

/* The summary as body nodes: headline figures, the chart, then the breakdowns. */
function summaryNodes(summary: Summary, tz: string, bucket: Bucket, from: string, to: string): HTMLElement[] {
  const lang = language();
  const points = fillSeries(summary.series, from, to, bucket, tz);
  return [kpiRow(summary, lang), chartCard(points, bucket, lang), breakdownGrid(summary, lang)];
}

/* Mounts the dashboard in `root` (replacing its content) and starts loading. Requests are numbered: a late answer is dropped. */
export function mountDashboard(root: HTMLElement, deps: DashboardDeps): void {
  const { client } = deps;
  let sites: Site[] = [];
  let siteId = readStored(STORAGE_KEYS.site) ?? "";
  let range: RangeId = storedRange();
  let request = 0;

  const body = h("div", { class: "stats-body", "aria-live": "polite" });
  const showBody = (...nodes: HTMLElement[]): void => body.replaceChildren(...nodes);

  const filters = filtersBar({
    onSite: (id) => {
      siteId = id;
      writeStored(STORAGE_KEYS.site, id);
      sitesCard?.update(sites, siteId);
      void load();
    },
    onRange: (id) => {
      range = id;
      writeStored(STORAGE_KEYS.range, id);
      filters.setRange(id);
      void load();
    },
    onRefresh: () => void refreshSites(),
  });
  const sitesCard = deps.isAdmin ? sitesPanel(client, () => void refreshSites()) : null;

  async function load(): Promise<void> {
    const mine = ++request;
    if (sites.length === 0) {
      showBody(
        deps.isAdmin
          ? emptyCard(t("sitesEmpty.admin.title"), t("sitesEmpty.admin.text"))
          : emptyCard(t("sites.none"), t("sitesEmpty.member.text")),
      );
      return;
    }
    showBody(loadingCard());
    const tz = browserTimeZone();
    const period = rangeOf(range, new Date(), tz);
    try {
      const summary = await fetchSummary(client, {
        site: siteId,
        from: period.from,
        to: period.to,
        bucket: period.bucket,
        tz,
        top: TOP_N,
      });
      if (mine !== request) return;
      showBody(...summaryNodes(summary, tz, period.bucket, period.from, period.to));
    } catch (error) {
      if (mine !== request) return;
      showBody(errorCard(t("error.action", { message: errorText(error) }), () => void load()));
    }
  }

  async function refreshSites(): Promise<void> {
    try {
      sites = await listSites(client);
    } catch (error) {
      showBody(errorCard(t("error.action", { message: errorText(error) }), () => void refreshSites()));
      return;
    }
    if (!sites.some((s) => s.id === siteId)) {
      siteId = sites[0]?.id ?? "";
      writeStored(STORAGE_KEYS.site, siteId);
    }
    filters.setSites(sites, siteId);
    sitesCard?.update(sites, siteId);
    await load();
  }

  filters.setRange(range);
  root.replaceChildren(
    h(
      "section",
      { class: "pb-view stats-dashboard" },
      h(
        "header",
        { class: "pb-view__head" },
        h("h1", { class: "pb-view__title" }, t("view.title")),
        h("p", { class: "pb-view__sub" }, t("view.sub")),
      ),
      filters.el,
      body,
      sitesCard?.el ?? null,
    ),
  );
  void refreshSites();
}
