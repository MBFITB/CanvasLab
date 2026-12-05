import { useReducer } from "react";
import { newDesign, type Design } from "./model";
type History = { doc: Design; past: Design[]; future: Design[] };
type Action =
  | { type: "change"; fn: (d: Design) => Design }
  | { type: "open"; doc: Design }
  | { type: "undo" | "redo" };
function reduce(s: History, a: Action): History {
  switch (a.type) {
    case "open":
      return { doc: a.doc, past: [], future: [] };
    case "change": {
      const next = a.fn(s.doc);
      if (next === s.doc) return s;
      return {
        doc: { ...next, updated: Date.now() },
        past: [...s.past.slice(-59), s.doc],
        future: [],
      };
    }
    case "undo":
      return s.past.length
        ? {
            doc: s.past.at(-1)!,
            past: s.past.slice(0, -1),
            future: [s.doc, ...s.future],
          }
        : s;
    case "redo":
      return s.future.length
        ? {
            doc: s.future[0],
            past: [...s.past, s.doc],
            future: s.future.slice(1),
          }
        : s;
  }
}
export const useDesign = (title: string) =>
  useReducer(reduce, undefined, () => ({
    doc: newDesign("classic", title),
    past: [],
    future: [],
  }));
