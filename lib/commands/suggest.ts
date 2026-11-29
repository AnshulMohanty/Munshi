import type { CaseFile } from "../types";

export interface Suggestion {
  label: string;
  /** text to submit, or a UI action */
  say?: string;
  action?: "import";
}

interface SuggestState {
  c: CaseFile;
  pendingKind: string | null;
  late: boolean;
}

/** The next thing an advocate would naturally say. Doubles as a guided demo. */
export function suggestions({ c, pendingKind, late }: SuggestState): Suggestion[] {
  if (!c.imported) return [{ label: "Import the client meeting", action: "import" }, { label: "Haan", say: "Haan" }];
  if (pendingKind === "confirm" || pendingKind === "send_note") {
    return [{ label: "Haan", say: "Haan" }, { label: "Nahi", say: "Nahi" }];
  }
  if (pendingKind === "delay_reason") {
    return [{ label: "Client 25 Nov se 5 Dec tak hospital mein tha", say: "Client 25 November se 5 December tak hospital mein tha" }];
  }
  if (pendingKind === "pick_case") {
    return [{ label: "Rakesh Sharma", say: "Rakesh" }, { label: "Vinod Sharma", say: "Vinod" }];
  }

  const has = (k: string) => c.docs.some((d) => d.kind === k);

  if (c.id === "vsharma") {
    return has("notice")
      ? [{ label: "Print karo", say: "Print karo" }, { label: "Aaj kitni peshiyan hain?", say: "Aaj kitni peshiyan hain?" }]
      : [{ label: "Legal notice bana do", say: "Is case ka legal notice bana do" }, { label: "Aaj kitni peshiyan hain?", say: "Aaj kitni peshiyan hain?" }];
  }
  if (c.id === "rsharma") {
    return [
      { label: "Rakesh Sharma case, agli tareekh 5 January, bahas", say: "Rakesh Sharma case, agli tareekh 5 January, bahas" },
      { label: "Sharma case, agli tareekh 22 December", say: "Sharma case, agli tareekh 22 December" },
    ];
  }
  if (!has("complaint")) {
    return [{
      label: "Iska 138 ka complaint bana do… notice 12… nahi, 14 October",
      say: "Iska 138 ka complaint bana do, Lucknow CJM court, notice 12 October… nahi, 14 October ko bheja tha, serve 18 ko hua.",
    }];
  }
  if (late && !c.delayReason) {
    return [{ label: "Client 25 Nov se 5 Dec tak hospital mein tha", say: "Client 25 November se 5 December tak hospital mein tha" }];
  }
  if (c.facts.amount.value === "350000") {
    return [
      { label: "Amount 3 lakh 75 hazaar karo", say: "Para 3 mein amount 3 lakh 75 hazaar karo" },
      { label: "Aakhri tareekh kya thi?", say: "Aakhri tareekh kya thi?" },
    ];
  }
  if (!c.hearings.length) {
    return [
      { label: "Print karo", say: "Print karo" },
      { label: "Gupta case, agli tareekh 14 January, gawahi", say: "Gupta case, agli tareekh 14 January, gawahi" },
    ];
  }
  return [
    { label: "Sharma case, agli tareekh 22 December", say: "Sharma case, agli tareekh 22 December, bahas" },
    { label: "420 IPC bhi laga do", say: "420 IPC bhi laga do" },
    { label: "Aaj kitni peshiyan hain?", say: "Aaj kitni peshiyan hain?" },
  ];
}

export const EXAMPLES = [
  "Iska 138 ka complaint bana do, Lucknow CJM court",
  "Amount 3 lakh 75 hazaar karo",
  "Gupta case, agli tareekh 14 January, gawahi",
];
