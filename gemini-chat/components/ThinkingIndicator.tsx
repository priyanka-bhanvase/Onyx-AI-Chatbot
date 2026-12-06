// components/ThinkingIndicator.tsx
"use client";
import { useEffect, useState } from "react";

export default function ThinkingIndicator() {
  const [dots, setDots] = useState(1);

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((d) => (d % 3) + 1);
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-gray-800 w-fit max-w-xs">
      <span className="text-sm text-gray-300 font-medium">Onyx AI is thinking</span>
      <span className="text-gray-400 font-bold tracking-widest w-6 inline-block">
        {".".repeat(dots)}
      </span>
    </div>
  );
}