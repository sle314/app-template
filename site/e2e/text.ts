import { createTranslator } from "next-intl";
import { messages } from "../src/i18n/messages";

/** The site's interface text, so tests find elements by what a visitor reads. */
export const t = createTranslator({ locale: "en", messages });
