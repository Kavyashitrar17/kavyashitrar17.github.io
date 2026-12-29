// "Ask about my work": a small BM25 search over the facts on this page.
// To teach it something new, add an entry to FACTS.
//   text  = what the visitor sees      from/at = source name and page section
//   also  = extra words people might use when asking (searched, never shown)
const FACTS = [
  { from: "Bharti Airtel internship", at: "experience", text: "At Bharti Airtel I compared the voicebot's predicted intents with call transcripts to find where it misunderstood prepaid customers, and shared the recurring failure patterns with the team.", also: "airtel intern internship internship work experience job company telecom call analytics" },
  { from: "1Stop.ai internship", at: "experience", text: "At 1Stop.ai I built reusable React and Tailwind CSS components, connected them to REST APIs and tested endpoints in Postman.", also: "frontend front end web ui javascript intern internship work experience job" },
  { from: "Airtel FAQ Assistant", at: "faq", text: "I built a chatbot that answers Airtel support questions in English and Hinglish from 340 FAQs, using a local LLM.", also: "rag project ai language hindi generative genai llama ollama bot built" },
  { from: "Airtel FAQ Assistant", at: "faq", text: "I evaluate on questions the system has never seen. When my first benchmark scored 98%, I audited it, found the test was too easy, and rebuilt it.", also: "evaluation evaluating test testing measure accuracy metrics quality ai systems mistake failure challenge learned proud trust" },
  { from: "Airtel FAQ Assistant", at: "faq", text: "Hybrid search with FAISS and BM25, followed by reranking, put the right FAQ in the top 3 for 78.6% of 56 unseen questions.", also: "retrieval vector semantic rag accuracy results embeddings cross encoder" },
  { from: "Beauty product analysis", at: "beauty", text: "I built a Python and SQL pipeline that cleans 1.09 million Sephora reviews and loads them into a PostgreSQL star schema.", also: "data engineering analyst analytics etl database pandas postgres dataset big sql modelling project" },
  { from: "Beauty product analysis", at: "beauty", text: "I presented the findings in a 4-page Power BI dashboard that flags 83 products to fix and 153 to promote.", also: "powerbi bi dax visualisation visualization report reporting business insights analyst data" },
  { from: "IntelliVault", at: "intellivault", text: "IntelliVault answers questions about uploaded PDFs with page citations. Better retrieval raised its hit rate from 62% to 90%.", also: "rag document search ai project llm accuracy results generative" },
  { from: "IntelliVault", at: "intellivault", text: "I built IntelliVault in a team of two. It runs in Docker with 149 automated tests in GitHub Actions.", also: "teamwork collaboration collaborate group ci cd devops deployment containers testing" },
  { from: "Skills", at: "skills", text: "I write Python, SQL and JavaScript, and build APIs with FastAPI.", also: "programming coding code languages language tech stack backend skills skill technologies tools develop" },
  { from: "Skills", at: "skills", text: "I've used PostgreSQL, MySQL and MongoDB, including joins, CTEs, window functions and indexing.", also: "database databases sql nosql postgres query queries" },
  { from: "Skills", at: "skills", text: "I know AWS fundamentals, Docker, Git and GitHub Actions.", also: "cloud cloud devops amazon deployment version control" },
  { from: "Education", at: "education", text: "I'm studying for a B.Tech in Computer Science and Engineering at Manipal University Jaipur, with a CGPA of 8.03 out of 10.", also: "education degree college study gpa grades marks btech cse student course" },
  { from: "Education", at: "education", text: "I expect to graduate from Manipal University Jaipur in 2027.", also: "graduation graduating when finish available availability start join year" },
  { from: "Education", at: "education", text: "I hold certificates in retrieval augmented generation (Duke University), AI and machine learning (Google Cloud) and AWS Cloud Fundamentals.", also: "certification certifications certified courses ml" },
  { from: "Contact", at: "contact", text: "I'm based in Jaipur and open to relocating to Bengaluru or Mumbai.", also: "location located live relocate relocation bangalore move city where india" },
  { from: "Contact", at: "contact", text: "Email is the best way to reach me: trarkavyashi@gmail.com.", also: "contact hire hiring interview phone linkedin message touch talk" },
  { from: "Introduction", at: "contact", text: "I'm a final-year computer science student who builds AI search and data pipelines. I'm looking for roles in AI engineering and data.", also: "role job looking seeking position opportunity want interested career yourself introduce introduction background summary" },
];

const STOP = new Set("a an the and or but of to in on at for with from by is are was were be been am do does did done has have had you your she her he his they their i i'm i've me my we it its this that these those what which who whom how why can could would will should tell about know knows any some there into as if so than then not no out up kavyashi trar use used using work worked works working ever much many please".split(" "));

const stem = (w) => w
  .replace(/(ations?|ating|ates?|ated)$/, "at")
  .replace(/(ing|ies|es|ed|s|e)$/, (m) => (w.length - m.length >= 3 ? "" : m));

function tokens(text) {
  return (text.toLowerCase().replace(/’/g, "'").replace(/'s\b/g, "").match(/[a-z0-9+#']+/g) || [])
    .filter((w) => !STOP.has(w)).map(stem);
}

const docs = FACTS.map((f) => {
  const tf = {};
  const words = tokens(`${f.text} ${f.also} ${f.from}`);
  words.forEach((w) => (tf[w] = (tf[w] || 0) + 1));
  return { tf, length: words.length };
});
const avgLength = docs.reduce((n, d) => n + d.length, 0) / docs.length;
const idf = (w) => {
  const n = docs.filter((d) => d.tf[w]).length;
  return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
};

// Returns the best fact, or null when too little of the question is covered.
function search(question) {
  const all = [...new Set(tokens(question))];
  // "RAG experience" should search for RAG; "experience" alone still counts.
  const specific = all.filter((t) => t !== stem("experience"));
  const terms = specific.length ? specific : all;
  if (!terms.length) return null;
  const total = terms.reduce((n, t) => n + idf(t), 0);
  let best = null;
  docs.forEach((d, i) => {
    let score = 0, covered = 0;
    terms.forEach((t) => {
      const tf = d.tf[t];
      if (!tf) return;
      covered += idf(t);
      score += (idf(t) * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * d.length) / avgLength));
    });
    if (covered / total >= 0.4 && (!best || score > best.score)) best = { score, fact: FACTS[i], terms };
  });
  return best;
}

if (typeof document !== "undefined") {
  const answer = document.getElementById("answer");
  const input = document.getElementById("q");
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };

  function ask(question) {
    const hit = search(question);
    const quote = el("blockquote");
    const source = el("p");
    const link = el("a");
    if (hit) {
      hit.fact.text.split(/(\s+)/).forEach((part) => {
        const match = tokens(part).some((t) => hit.terms.includes(t));
        quote.append(match ? el("mark", part) : part);
      });
      link.href = `#${hit.fact.at}`;
      link.textContent = hit.fact.from;
      source.append("Source: ", link);
    } else {
      quote.textContent = "Nothing on my resume answers that, so I won’t guess.";
      link.href = "mailto:trarkavyashi@gmail.com";
      link.textContent = "Email me the question";
      source.append(link);
    }
    answer.replaceChildren(el("p", question, "asked"), quote, source);
  }

  document.getElementById("ask-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (input.value.trim()) ask(input.value.trim());
    else input.focus();
  });
  document.getElementById("suggest").addEventListener("click", (e) => {
    if (e.target.tagName !== "BUTTON") return;
    input.value = e.target.textContent;
    ask(input.value);
  });
  document.querySelector(".ask").hidden = false;
  ask("How do you evaluate your AI systems?");
}
if (typeof module !== "undefined") module.exports = { search };
