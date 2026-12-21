import { useState, useEffect, useRef, useCallback } from "react";

export const ADVICE_URL = "https://www.myavoidantex.com/relationship-advice/";

export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    if (typeof window === "undefined") return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.warn(`Error setting localStorage key "${key}":`, error);
    }
  };

  return [storedValue, setValue];
}

// An explicit choice starts the delay. Restoring a saved answer or going Back never does.
export function useQuestionNavigation({
  questionId, currentIndex, totalQuestions, selected,
  setAnswersById, setCurrentIndex, setShowResult,
}) {
  const timer = useRef(null);
  const cancelAdvance = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  // Cancel a pending choice when the question changes or the quiz closes.
  useEffect(() => cancelAdvance, [cancelAdvance, questionId]);

  function advance() {
    cancelAdvance();
    if (currentIndex + 1 >= totalQuestions) setShowResult(true);
    else setCurrentIndex(currentIndex + 1);
  }

  function handleSelect(value) {
    if (!questionId) return;
    cancelAdvance();
    setAnswersById((prev) => ({ ...prev, [questionId]: value }));
    timer.current = window.setTimeout(advance, 300);
  }

  function handleNext() {
    if (selected != null) advance();
  }

  function handleBack() {
    if (currentIndex === 0) return;
    cancelAdvance();
    setCurrentIndex(currentIndex - 1);
  }

  return { handleSelect, handleNext, handleBack, cancelAdvance };
}

export function useKeyboardNav({ onNext, onBack, onSelect, options, selectedValue }) {
  useEffect(() => {
    // Each question mounts once. Reveal longer cards below the site's sticky
    // header without letting Back or Next float over the last choice.
    const host = document.getElementById("mae-quiz-app");
    if (!host) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const bounds = host.getBoundingClientRect();
      if (bounds.bottom <= window.innerHeight) return;
      const header = document.querySelector("header .shrinker");
      const bar = document.getElementById("wpadminbar");
      const adminHeight = bar && getComputedStyle(bar).position === "fixed" ? bar.offsetHeight : 0;
      const inset = (header?.offsetHeight || 0) + adminHeight + 6;
      const delta = Math.min(bounds.top - inset, bounds.bottom - window.innerHeight);
      if (delta > 1) window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      // The website has its own navigation and controls outside the quiz.
      const path = e.composedPath();
      const host = document.getElementById("mae-quiz-app");
      if (host && !path.includes(host) && e.target !== document.body) return;
      const target = path[0] ?? e.target;
      if (target.closest?.('input, textarea, select, summary, [contenteditable="true"]')) return;
      if (e.key === "Enter") {
        // Let the browser activate the focused answer, Back, or Next button.
        if (target.closest?.("button, a[href]")) return;
        e.preventDefault();
        onNext();
      } else if (e.key === "ArrowLeft" || e.key === "Backspace") {
        e.preventDefault();
        onBack();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!options || options.length === 0) return;
        
        const currentIndex = options.findIndex((o) => o.value === selectedValue);
        let nextIndex;
        
        if (e.key === "ArrowDown") {
          nextIndex = currentIndex < options.length - 1 ? currentIndex + 1 : 0;
        } else {
          nextIndex = currentIndex > 0 ? currentIndex - 1 : options.length - 1;
        }
        
        onSelect(options[nextIndex].value);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onNext, onBack, onSelect, options, selectedValue]);
}
