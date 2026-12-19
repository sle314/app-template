import { useState } from "react";
import { nextCount } from "@/home/counter.helpers";

export function useCounter() {
  const [count, setCount] = useState(0);
  return { count, increment: () => setCount(nextCount) };
}
