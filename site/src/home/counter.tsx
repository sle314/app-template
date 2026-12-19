"use client";

import { useTranslations } from "next-intl";
import { CounterRow, CounterText } from "@/home/counter.style";
import { useCounter } from "@/home/use-counter";
import { Button } from "@/shared/ui/button";

export function Counter() {
  const t = useTranslations("home");
  const { count, increment } = useCounter();
  return (
    <CounterRow>
      <Button onClick={increment}>{t("click")}</Button>
      <CounterText>{t("count", { count })}</CounterText>
    </CounterRow>
  );
}
