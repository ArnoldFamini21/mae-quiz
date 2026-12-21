import React, { useState, useEffect, lazy, Suspense } from "react";

const Home = lazy(() => import("./pages/Home"));
const QuickQuiz = lazy(() => import("./pages/QuickQuiz"));
const FullAssessment = lazy(() => import("./pages/FullAssessment"));

function PageFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFDFE]">
      <div className="text-xs font-bold uppercase tracking-[0.3em] text-slate-400">
        Loading…
      </div>
    </div>
  );
}

function EmbedHeightReporter() {
  useEffect(() => {
    if (window.parent === window) return undefined;

    const reportHeight = () => {
      const height = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
        document.body.offsetHeight,
        document.documentElement.offsetHeight,
      );
      window.parent.postMessage({ source: "mae-quiz", type: "resize", height }, "*");
    };

    const observer = new ResizeObserver(reportHeight);
    observer.observe(document.documentElement);
    window.addEventListener("load", reportHeight);
    reportHeight();

    return () => {
      observer.disconnect();
      window.removeEventListener("load", reportHeight);
    };
  }, []);

  return null;
}

function quizRoute() {
  const hash = window.location.hash.slice(1);
  return ["quick-quiz", "full-assessment"].includes(hash) ? hash : "home";
}

function App({ onSite = false }) {
  const isEmbedded = onSite || new URLSearchParams(window.location.search).has("embed");
  const [page, setPage] = useState(quizRoute);

  useEffect(() => {
    const handleHash = () => {
      setPage(quizRoute());
      if (["#quick-quiz", "#full-assessment", "#home", ""].includes(window.location.hash)) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  const navigate = (target) => {
    window.location.hash = target;
  };

  return (
    <Suspense fallback={<PageFallback />}>
      {!onSite && <EmbedHeightReporter />}
      {page === "home" && <Home onNavigate={navigate} isEmbedded={isEmbedded} />}
      {page === "quick-quiz" && <QuickQuiz onNavigate={navigate} />}
      {page === "full-assessment" && <FullAssessment onNavigate={navigate} />}
    </Suspense>
  );
}

export default App;
