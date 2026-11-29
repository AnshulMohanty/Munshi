import type { DocKind } from "../types";
import type { RenderedDoc, TemplateCtx } from "./base";
import { complaint138 } from "./complaint";
import { condonation } from "./condonation";
import { legalNotice } from "./notice";

export * from "./base";

export const DOC_LABEL: Record<DocKind, { hi: string; en: string }> = {
  notice: { hi: "विधिक नोटिस", en: "Legal notice" },
  complaint: { hi: "परिवाद पत्र", en: "Complaint" },
  condonation: { hi: "विलंब क्षमा", en: "Delay condonation" },
};

export function renderDoc(kind: DocKind, ctx: TemplateCtx): RenderedDoc {
  switch (kind) {
    case "complaint":
      return complaint138(ctx);
    case "condonation":
      return condonation(ctx);
    case "notice":
      return legalNotice(ctx);
  }
}
