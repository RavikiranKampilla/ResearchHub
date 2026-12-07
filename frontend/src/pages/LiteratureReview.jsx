
import { useState } from "react";
import { Search, BookOpen, Sparkles, LoaderCircle } from "lucide-react";
import { apiRequest } from "../services/api";

const LiteratureReview = () => {
  const [topic, setTopic] = useState("");
  const [papers, setPapers] = useState([]);
  const [review, setReview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateReview = async (e) => {
    e.preventDefault();

    if (!topic.trim()) return;

    try {
      setLoading(true);
      setError("");
      setReview("");
      setPapers([]);

      const response = await fetch(
        `https://api.crossref.org/works?query=${encodeURIComponent(topic)}&rows=10&select=title,author,published,container-title,DOI`
      );

      if (!response.ok) throw new Error("Paper search failed.");

      const data = await response.json();
      const results = data.message.items || [];

      if (results.length === 0) {
        throw new Error("No research papers found. Try another topic.");
      }

      const paperList = results.map((paper) => ({
        title: paper.title?.[0] || "Untitled",
        authors: (paper.author || [])
          .map((a) => [a.given, a.family].filter(Boolean).join(" "))
          .join(", "),
        year: paper.published?.["date-parts"]?.[0]?.[0] || "Unknown",
        journal: paper["container-title"]?.[0] || "Unknown",
        doi: paper.DOI || "",
      }));

      setPapers(paperList);

      const prompt = `
You are an academic literature review assistant.

Research topic: ${topic}

Analyze the following publication metadata:
${JSON.stringify(paperList, null, 2)}

Create a structured preliminary literature review with:
1. Introduction to the topic.
2. Main research themes visible in the publications.
3. Comparison of the available publication details.
4. Possible research gaps to investigate.
5. Suggested future research directions.

Important:
Only use information supported by the supplied metadata.
Do not invent paper findings, methodologies, abstracts or citations.
Clearly state that research gaps and themes are preliminary.
Explain that full papers must be reviewed to verify findings.
`;

      const aiData = await apiRequest("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          messages: [{ role: "user", text: prompt }],
        }),
      });

      setReview(aiData.reply);
    } catch (err) {
      setError(err.message || "Unable to generate literature review.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <h1>AI Literature Review</h1>
          <p>Discover related publications and generate a preliminary review.</p>
        </div>
      </div>

      <form className="research-search-box" onSubmit={generateReview}>
        <Search size={20} />
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter research topic..."
        />
        <button disabled={loading || !topic.trim()}>
          {loading ? "Generating..." : "Generate Review"}
        </button>
      </form>

      {error && <div className="reference-error">{error}</div>}

      {loading && (
        <div className="research-loading">
          <LoaderCircle className="research-spinner" />
          Finding papers and generating your review...
        </div>
      )}

      {papers.length > 0 && (
        <section className="literature-section">
          <h2><BookOpen size={19} /> Related Publications</h2>
          <p>{papers.length} publications retrieved from Crossref</p>

          <div className="literature-papers">
            {papers.map((paper, index) => (
              <article className="literature-paper" key={paper.doi || index}>
                <h3>{paper.title}</h3>
                <p>{paper.authors || "Authors unavailable"}</p>
                <span>{paper.journal} · {paper.year}</span>
                {paper.doi && <small>DOI: {paper.doi}</small>}
              </article>
            ))}
          </div>
        </section>
      )}

      {review && (
        <section className="literature-review">
          <h2><Sparkles size={20} /> Generated Literature Review</h2>
          <div className="literature-review-content">{review}</div>
          <p className="literature-disclaimer">
            Preliminary AI-generated analysis based on publication metadata,
            not a verified full-text literature review.
          </p>
        </section>
      )}
    </div>
  );
};

export default LiteratureReview;
