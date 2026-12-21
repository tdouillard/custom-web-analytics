/* The dashboard: filters, the overview of all sites or the summary of one site, and (admins) the Sites card. Only mounted once signed in with access. */
import { ALL_SITES, OVERVIEW_TOP, STORAGE_KEYS, TOP_N, type RangeId } from "../config";
import { h } from "../dom";
import { language, t } from "../i18n";
import { fetchSummary, listSites, type DataClient, type Site, type Summary } from "./api";
import { breakdownGrid } from "./breakdown";
import { chartCard } from "./chart-card";
import { filtersBar } from "./filters";
import { kpiRow } from "./kpi";
import { overviewNodes } from "./overview";
import { fillSeries, rangeOf, type Range } from "./range";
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

/* The summary of one site as body nodes: headline figures, the chart, then the breakdowns. */
function summaryNodes(summary: Summary, tz: string, period: Range): HTMLElement[] {
  const lang = language();
  const points = fillSeries(summary.series, period.from, period.to, period.bucket, tz);
  return [kpiRow(summary, lang), chartCard(points, period.bucket, lang), breakdownGrid(summary, lang)];
}

type SummaryOf = (site: string, top: number) => Promise<Summary>;

/* Mounts the dashboard in `root` (replacing its content) and starts loading. Requests are numbered: a late answer is dropped. */
export function mountDashboard(root: HTMLElement, deps: DashboardDeps): void {
  const { client } = deps;
  let sites: Site[] = [];
  // The overview of all sites is the default on a device that has not picked a site yet.
  let siteId = readStored(STORAGE_KEYS.site) ?? ALL_SITES;
  let range: RangeId = storedRange();
  let request = 0;

  const body = h("div", { class: "stats-body", "aria-live": "polite" });
  const showBody = (...nodes: HTMLElement[]): void => body.replaceChildren(...nodes);
  /* The Sites card shows the snippet of the selected site; on the overview there is none. */
  const snippetSite = (): string => (siteId === ALL_SITES ? "" : siteId);

  function selectSite(id: string): void {
    siteId = id;
    writeStored(STORAGE_KEYS.site, id);
    sitesCard?.update(sites, snippetSite());
    void load();
  }

  const filters = filtersBar({
    onSite: selectSite,
    onRange: (id) => {
      range = id;
      writeStored(STORAGE_KEYS.range, id);
      filters.setRange(id);
      void load();
    },
    onRefresh: () => void refreshSites(),
  });
  const sitesCard = deps.isAdmin ? sitesPanel(client, () => void refreshSites()) : null;

  /* One summary per site, without breakdown rows, asked in parallel. A card opens its site, and the picker follows. */
  async function overview(period: Range, tz: string, summaryOf: SummaryOf): Promise<HTMLElement[]> {
    const summaries = await Promise.all(sites.map((site) => summaryOf(site.id, OVERVIEW_TOP)));
    const entries = sites.map((site, i) => {
      const summary = summaries[i] as Summary;
      return { site, summary, points: fillSeries(summary.series, period.from, period.to, period.bucket, tz) };
    });
    return overviewNodes(entries, period.bucket, language(), (id) => {
      filters.setSites(sites, id);
      selectSite(id);
      // The card may be far down the page: bring the site's figures into view.
      filters.el.scrollIntoView?.({ block: "start" });
    });
  }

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
    const summaryOf: SummaryOf = (site, top) =>
      fetchSummary(client, { site, from: period.from, to: period.to, bucket: period.bucket, tz, top });
    try {
      const nodes =
        siteId === ALL_SITES
          ? await overview(period, tz, summaryOf)
          : summaryNodes(await summaryOf(siteId, TOP_N), tz, period);
      if (mine !== request) return;
      showBody(...nodes);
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
    if (siteId !== ALL_SITES && !sites.some((s) => s.id === siteId)) {
      siteId = ALL_SITES;
      writeStored(STORAGE_KEYS.site, siteId);
    }
    filters.setSites(sites, siteId);
    sitesCard?.update(sites, snippetSite());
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
