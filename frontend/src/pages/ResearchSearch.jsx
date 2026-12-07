
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  BookOpen,
  ExternalLink,
  Calendar,
  User,
  LoaderCircle,
} from "lucide-react";

const searchCache = new Map();

const fetchPapers = async (query, year, signal) => {
  const fields = "title,author,published,container-title,URL,DOI,type,abstract";
  const cacheKey = `${query.toLowerCase()}|${year}`;
  if (searchCache.has(cacheKey)) return searchCache.get(cacheKey);

  const doi = query.match(/^10\.\d{4,9}\/\S+$/i)?.[0];
  const params = new URLSearchParams({
    query,
    rows: "20",
    select: fields,
  });
  if (year) {
    params.set("filter", `from-pub-date:${year}-01-01,until-pub-date:${year}-12-31`);
  }
  const url = doi
    ? `https://api.crossref.org/works/${encodeURIComponent(doi)}?select=${encodeURIComponent(fields)}`
    : `https://api.crossref.org/works?${params.toString()}`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Unable to search research papers.");

  const data = await response.json();
  const items = Array.isArray(data.message?.items)
    ? data.message.items
    : data.message
      ? [data.message]
      : [];
  if (searchCache.size >= 25) {
    searchCache.delete(searchCache.keys().next().value);
  }
  searchCache.set(cacheKey, items);
  return items;
};

const ResearchSearch = ({ initialQuery = "" }) => {
  const [query, setQuery] = useState(initialQuery);
  const [year, setYear] = useState("");
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const activeRequest = useRef(null);

  const runSearch = useCallback(async (searchTerm, selectedYear) => {
    const trimmedQuery = searchTerm.trim();
    if (!trimmedQuery) return;
    const requestedYear = selectedYear.trim();
    activeRequest.current?.abort();
    if (requestedYear && !/^\d{4}$/.test(requestedYear)) {
      activeRequest.current = null;
      setLoading(false);
      setError("Enter a four-digit publication year.");
      setPapers([]);
      setSearched(true);
      return;
    }

    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError("");
    setSearched(true);
    try {
      const items = await fetchPapers(trimmedQuery, requestedYear, controller.signal);
      if (activeRequest.current !== controller) return;
      setPapers(items);
    } catch (err) {
      if (err.name !== "AbortError" && activeRequest.current === controller) {
        setError(err instanceof Error ? err.message : "Unable to search research papers.");
        setPapers([]);
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!initialQuery.trim()) return undefined;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void runSearch(initialQuery, "");
    });
    return () => {
      cancelled = true;
      activeRequest.current?.abort();
    };
  }, [initialQuery, runSearch]);

  const searchPapers = (event) => {
    event.preventDefault();
    void runSearch(query, year);
  };

  const getYear = (paper) => {
    return (
      paper.published?.["date-parts"]?.[0]?.[0] ||
      "Year unavailable"
    );
  };

  const getAuthors = (paper) => {
    return (
      paper.author
        ?.map((author) =>
          [author.given, author.family].filter(Boolean).join(" ")
        )
        .join(", ") || "Author information unavailable"
    );
  };
  const getAbstract = (paper) =>
    String(paper.abstract || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

  return (
    <div className="page-content research-search-page">
      <div className="page-heading">
        <div>
          <h1>Research Paper Search</h1>
          <p>Discover academic papers, publications and research studies.</p>
        </div>
      </div>

      <form className="research-search-box" onSubmit={searchPapers}>
        <Search size={21} />
        <input
          type="text"
          placeholder="Search by title, author, topic, keyword, or DOI..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          required
        />
        <input
          type="number"
          min="1000"
          max={new Date().getFullYear() + 1}
          aria-label="Publication year filter"
          placeholder="Year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="w-24 rounded-lg border border-slate-200 px-2 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400"
        />
        <button type="submit" disabled={loading || !query.trim()}>
          Search
        </button>
      </form>

      <div className="research-search-info">
        <BookOpen size={17} />
        <span>Search academic publications using Crossref.</span>
      </div>

      {error && <div className="reference-error">{error}</div>}

      {loading && (
        <div className="research-loading">
          <LoaderCircle size={25} className="research-spinner" />
          <p>Searching research papers...</p>
        </div>
      )}

      {!loading && searched && papers.length === 0 && !error && (
        <div className="reference-empty">
          <BookOpen size={35} />
          <h3>No papers found</h3>
          <p>Try another keyword or research topic.</p>
        </div>
      )}

      {!loading && papers.length > 0 && (
        <>
          <div className="research-results-heading">
            <div>
              <h2>Search Results</h2>
              <p>{papers.length} publications found</p>
            </div>
          </div>

          <div className="research-results-list">
            {papers.map((paper, index) => (
              <article
                className="research-result-card"
                key={paper.DOI || index}
              >
                <div className="research-result-icon">
                  <BookOpen size={21} />
                </div>

                <div className="research-result-content">
                  <h3>
                    {paper.title?.[0] || "Untitled publication"}
                  </h3>

                  <p className="research-authors">
                    <User size={14} />
                    {getAuthors(paper)}
                  </p>

                  <div className="research-publication-details">
                    {paper["container-title"]?.[0] && (
                      <span>
                        {paper["container-title"][0]}
                      </span>
                    )}

                    <span>
                      <Calendar size={13} />
                      {getYear(paper)}
                    </span>
                  </div>

                  {paper.DOI && (
                    <p className="research-doi">DOI: {paper.DOI}</p>
                  )}
                  {getAbstract(paper) && (
                    <p className="mt-3 text-sm leading-6 text-slate-600">{getAbstract(paper)}</p>
                  )}

                  <a
                    href={paper.URL}
                    target="_blank"
                    rel="noreferrer"
                    className="research-open-link"
                  >
                    View Publication <ExternalLink size={14} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {!searched && (
        <div className="research-search-empty">
          <div className="research-empty-icon">
            <Search size={30} />
          </div>
          <h2>Explore Research Publications</h2>
          <p>
            Search topics such as Artificial Intelligence, Machine Learning,
            Cloud Computing or Data Science.
          </p>
        </div>
      )}
    </div>
  );
};

export default ResearchSearch;
