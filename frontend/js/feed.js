// feed.js — Browse Viral tab: fetch, filter, render.
const ViralFeed = (() => {
  const PLATFORM_ICON = {
    twitter: "🐦", facebook: "📘", whatsapp: "💬", youtube: "▶️",
    telegram: "✈️", instagram: "📷", reddit: "👽",
  };
  const STATUS_LABEL = {
    debunked: "DEBUNKED", active: "ACTIVE THREAT", unverified: "UNVERIFIED",
    partly_false: "PARTLY FALSE", evolving: "EVOLVING",
  };

  let state = {
    items: [],
    filters: { platform: "", category: "", status: "", severity: "" },
    sort: "latest",
    pagination: { offset: 0, limit: 12, total: 0, has_more: false },
    isLoading: false,
    autoRefreshTimer: null,
  };

  let els = {};

  function init() {
    els = {
      cardsContainer: document.getElementById("feedCards"),
      statsContainer: document.getElementById("feedStats"),
      metaContainer: document.getElementById("feedMeta"),
      loadMoreBtn: document.getElementById("feedLoadMore"),
      loadMoreWrap: document.getElementById("feedLoadMoreWrap"),
      platformFilter: document.getElementById("filterPlatform"),
      categoryFilter: document.getElementById("filterCategory"),
      statusFilter: document.getElementById("filterStatus"),
      sortFilter: document.getElementById("filterSort"),
      refreshBtn: document.getElementById("feedRefreshBtn"),
    };
    attachFilterListeners();
    els.loadMoreBtn?.addEventListener("click", onLoadMore);
    els.refreshBtn?.addEventListener("click", async () => {
      els.refreshBtn.disabled = true;
      els.refreshBtn.innerHTML = `<span class="spinner"></span> Refreshing…`;
      try {
        await BeconAPI.refreshFeed();
        await Promise.all([fetchFeed(false), fetchStats()]);
      } catch (e) {
        console.error(e);
      } finally {
        els.refreshBtn.disabled = false;
        els.refreshBtn.innerHTML = "↻ Refresh";
      }
    });
  }

  function attachFilterListeners() {
    [els.platformFilter, els.categoryFilter, els.statusFilter, els.sortFilter].forEach((el) => {
      el?.addEventListener("change", applyFilters);
    });
  }

  function applyFilters() {
    state.filters = {
      platform: els.platformFilter?.value || "",
      category: els.categoryFilter?.value || "",
      status: els.statusFilter?.value || "",
      severity: "",
    };
    state.sort = els.sortFilter?.value || "latest";
    state.pagination.offset = 0;
    fetchFeed(false);
  }

  async function fetchFeed(append = false) {
    if (state.isLoading) return;
    state.isLoading = true;
    if (!append) {
      els.cardsContainer.innerHTML = `<div class="notice notice--info">Loading viral feed…</div>`;
    }
    try {
      const data = await BeconAPI.getFeed({
        ...state.filters,
        sort: state.sort,
        offset: state.pagination.offset,
        limit: state.pagination.limit,
      });
      state.items = append ? state.items.concat(data.items) : data.items;
      state.pagination = data.pagination;
      renderFeedCards();
      if (els.metaContainer) {
        const age = data.meta?.cache_age_minutes;
        els.metaContainer.textContent = data.meta?.last_refresh
          ? `Last updated: ${BeconUtils.relativeTime(data.meta.last_refresh)}`
          : "Not yet refreshed";
      }
      if (els.loadMoreWrap) els.loadMoreWrap.style.display = state.pagination.has_more ? "block" : "none";
    } catch (e) {
      els.cardsContainer.innerHTML = `<div class="notice notice--error">Could not load the feed: ${BeconUtils.escapeHtml(e.message)}</div>`;
    } finally {
      state.isLoading = false;
    }
  }

  async function fetchStats() {
    try {
      const data = await BeconAPI.getFeedStats();
      renderStats(data.stats);
    } catch (e) {
      console.error("Feed stats failed", e);
    }
  }

  function renderStats(stats) {
    if (!els.statsContainer) return;
    const tiles = [
      { label: "Active Threats", value: stats.active_threats },
      { label: "Debunked Today", value: stats.debunked_today },
      { label: "Shares Today", value: BeconUtils.formatNumber(stats.total_shares_today) },
      { label: "Detect Rate", value: `${stats.detection_rate}%` },
    ];
    els.statsContainer.innerHTML = tiles
      .map((t) => `<div class="stat-tile"><div class="stat-tile__value">${t.value}</div><div class="stat-tile__label">${t.label}</div></div>`)
      .join("");
  }

  function renderFeedCards() {
    if (!state.items.length) {
      els.cardsContainer.innerHTML = `<div class="notice notice--info">No items match these filters yet.</div>`;
      return;
    }
    els.cardsContainer.innerHTML = state.items.map((item, i) => createFeedCard(item, i)).join("");
    BeconUtils.qsa(".feed-card", els.cardsContainer).forEach((card, i) => {
      card.style.animationDelay = `${Math.min(i * 50, 400)}ms`;
      card.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        onCardClick(state.items[i]);
      });
    });
  }

  function createFeedCard(item, index) {
    const sevClass = item.status === "unverified" ? "unverified" : (item.severity || "low");
    const platforms = (item.platforms || [])
      .map((p) => `<span class="platform-chip">${PLATFORM_ICON[p.icon] || "🔗"} ${BeconUtils.escapeHtml(p.name)} · ${BeconUtils.formatNumber(p.shares)}</span>`)
      .join(" ");
    const verdictLabel = item.status === "unverified"
      ? "UNVERIFIED"
      : (STATUS_LABEL[item.status] || (item.becon_analysis?.label || "").toUpperCase());
    const verdictClass = item.status || (item.becon_analysis?.label || "").toLowerCase();
    const sampleTag = item.is_sample_data
      ? `<span title="Illustrative sample item, not a real fact-check" style="opacity:0.6;">· sample</span>`
      : "";
    const sourcesText = (item.external_sources || []).length
      ? `Referenced by: ${item.external_sources.map((s) => BeconUtils.escapeHtml(s.org)).join(", ")}`
      : "";

    return `
      <article class="feed-card feed-card--${sevClass}" data-id="${item.id}">
        <div class="feed-card__top">
          <span class="severity-badge"><span class="severity-dot severity-dot--${item.severity}"></span>${(item.severity || "").toUpperCase()} SEVERITY</span>
          <span>${BeconUtils.relativeTime(item.first_detected)} ${sampleTag}</span>
        </div>
        <h3 class="feed-card__title">${BeconUtils.escapeHtml(item.title)}</h3>
        <p class="feed-card__summary">${BeconUtils.escapeHtml(item.summary)}</p>
        <div class="feed-card__metrics">
          ${platforms}
          <span>Total shares: <strong>${BeconUtils.formatNumber(item.total_shares)}</strong></span>
        </div>
        <div class="feed-card__footer">
          <div>
            <span class="verdict-badge verdict-badge--${verdictClass}">${verdictLabel}</span>
            ${item.becon_analysis?.confidence ? `<span style="font-family:var(--font-mono);font-size:0.75rem;color:var(--text-muted);margin-left:8px;">Confidence: ${item.becon_analysis.confidence}%</span>` : ""}
          </div>
          <span class="feed-card__sources">${sourcesText}</span>
        </div>
      </article>`;
  }

  function onCardClick(item) {
    const detail = `${item.title}\n\n${item.full_text}\n\nStatus: ${item.status}\nCategory: ${item.category}`;
    alert(detail); // lightweight inline expand — a full modal is a natural next iteration
  }

  function onLoadMore() {
    state.pagination.offset += state.pagination.limit;
    fetchFeed(true);
  }

  function startAutoRefresh() {
    if (state.autoRefreshTimer) clearInterval(state.autoRefreshTimer);
    state.autoRefreshTimer = setInterval(() => {
      fetchFeed(false);
      fetchStats();
    }, 5 * 60 * 1000);
  }

  function activate() {
    if (state.items.length === 0) {
      fetchFeed(false);
      fetchStats();
      startAutoRefresh();
    }
  }

  return { init, activate, fetchFeed, fetchStats };
})();
