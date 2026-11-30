/**
 * WhatsApp Cloud API error codes, translated into advice an advocate can act on.
 * Source: developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes
 * Pure module (no secrets, no network) so the UI can import it too.
 */

export interface WaErrorInfo {
  message: string;
  hint: string;
}

const TOKEN_HINT =
  "The access token expired or was revoked — generate a new one in Meta's dashboard (a System User token does not expire every few hours) and update WHATSAPP_TOKEN.";
const PERMISSION_HINT =
  "The access token is missing WhatsApp permissions — regenerate it with whatsapp_business_messaging and whatsapp_business_management, and give the system user access to this WhatsApp account.";
const RATE_HINT = "WhatsApp is limiting how fast this number can send — wait a minute and try again.";
const RESTRICTED_HINT =
  "The WhatsApp Business account is restricted or locked by Meta — open WhatsApp Manager to see why. Nothing can be sent until Meta lifts it.";
const REGISTER_HINT =
  "The business phone number is not registered on the WhatsApp Cloud API — register it in Meta's dashboard, then try again.";
const RETRY_HINT = "WhatsApp had a temporary problem — try again in a minute.";

/** Known codes → [default message, advocate-facing hint]. */
const TABLE: Record<number, [string, string]> = {
  0: ["Could not authenticate with WhatsApp", TOKEN_HINT],
  190: ["WhatsApp access token expired or invalid", TOKEN_HINT],
  3: ["Missing permission for this WhatsApp action", PERMISSION_HINT],
  10: ["Permission not granted or removed", PERMISSION_HINT],
  131005: ["Permission not granted or removed", PERMISSION_HINT],
  4: ["Too many API calls", RATE_HINT],
  80007: ["WhatsApp Business account rate limit reached", RATE_HINT],
  130429: ["Message throughput limit reached", RATE_HINT],
  100: [
    "Invalid parameter",
    "WhatsApp rejected the request as malformed — check WHATSAPP_PHONE_NUMBER_ID, the recipient number and the message contents.",
  ],
  368: ["WhatsApp Business account restricted", RESTRICTED_HINT],
  131031: ["WhatsApp Business account locked or restricted", RESTRICTED_HINT],
  131000: ["Message failed to send (unknown WhatsApp error)", RETRY_HINT],
  131016: ["WhatsApp service temporarily unavailable", RETRY_HINT],
  131057: ["WhatsApp Business account is in maintenance mode", RETRY_HINT],
  131008: [
    "Required parameter missing",
    "Something the message needs was left out — check that the number, text or file is filled in.",
  ],
  131009: [
    "Parameter value is not valid",
    "One of the values (usually the phone number, message ID or media ID) is not valid — check it and try again.",
  ],
  131021: [
    "Sender and recipient are the same number",
    "That is the business number itself — send to the client's own WhatsApp number instead.",
  ],
  131026: [
    "Message undeliverable",
    "This number may not be on WhatsApp, or the client needs to update WhatsApp or accept its new terms — confirm the number with the client by phone.",
  ],
  131030: [
    "Recipient not in the allowed list",
    "The business number is still a test number: add this recipient under WhatsApp → API Setup in Meta's dashboard (up to 5 numbers) and verify it with the code WhatsApp sends.",
  ],
  131037: [
    "Business display name not approved",
    "The business display name is still awaiting approval — set or fix it in WhatsApp Manager.",
  ],
  131042: [
    "Business payment issue",
    "There is a billing problem on the WhatsApp Business account — add or fix the payment method in WhatsApp Manager.",
  ],
  131045: ["Business phone number not registered", REGISTER_HINT],
  133010: ["Business phone number not registered", REGISTER_HINT],
  131047: [
    "24-hour customer-service window is closed",
    "Send any message from this phone to the business number first, then try again within 24 hours. Outside that window only an approved template can be sent.",
  ],
  131048: [
    "Sending restricted because of spam reports",
    "Too many messages from this number were blocked or reported — check its quality rating in WhatsApp Manager and slow down.",
  ],
  131049: [
    "Message withheld by WhatsApp",
    "WhatsApp held back this marketing-style message — try again later, or send it as a utility template.",
  ],
  131050: [
    "Recipient opted out of marketing messages",
    "This client has turned off marketing messages from you — do not retry; contact them another way.",
  ],
  131051: [
    "Unsupported message type",
    "WhatsApp does not support this kind of message — send it as text, audio or a document.",
  ],
  131052: [
    "Could not download the media the user sent",
    "WhatsApp could not fetch the file that was sent — ask the sender to send it again.",
  ],
  131053: [
    "Media upload failed",
    "WhatsApp did not accept the file — voice notes must be OGG/Opus mono (up to 16 MB), documents PDF or DOCX (up to 100 MB), and the file type must match its name.",
  ],
  131056: [
    "Too many messages to the same recipient",
    "Too many messages went to this client in a short time — wait a few minutes before sending again. Other clients are not affected.",
  ],
  132000: [
    "Template parameter count mismatch",
    "The template expects a different number of fill-in values — send exactly one value for each {{1}}, {{2}}… placeholder.",
  ],
  132001: [
    "Template does not exist or is not approved",
    "That template is not approved in this language — check the template name and language code (for example hi or en) in WhatsApp Manager.",
  ],
  132005: [
    "Template text too long after filling in values",
    "The filled-in template is too long — shorten the values you are sending.",
  ],
  132007: [
    "Template violates WhatsApp policy",
    "Meta rejected the template content — edit the template in WhatsApp Manager.",
  ],
  132012: [
    "Template parameter format mismatch",
    "A fill-in value does not match the format the template expects — check the template's placeholders.",
  ],
  132015: [
    "Template paused for low quality",
    "Meta paused this template because people reported it — edit it in WhatsApp Manager and wait for approval.",
  ],
  132016: [
    "Template permanently disabled",
    "This template was paused too many times and is now disabled — create a new template.",
  ],
  132018: [
    "Template parameter validation error",
    "A fill-in value was rejected — remove line breaks, tabs and long runs of spaces from template values.",
  ],
};

const FALLBACK_HINT =
  "WhatsApp rejected the request. Try again; if it keeps failing, check WhatsApp Manager for account or template problems.";

/** Plain-English message + hint for a Cloud API error code. Unknown codes get a generic hint. */
export function describeError(code?: number, message?: string): WaErrorInfo {
  const known = code !== undefined ? TABLE[code] : undefined;
  if (known) return { message: message?.trim() || known[0], hint: known[1] };
  if (code !== undefined && code >= 200 && code <= 299) {
    return { message: message?.trim() || "Permission error", hint: PERMISSION_HINT };
  }
  return {
    message: message?.trim() || (code !== undefined ? `WhatsApp error ${code}` : "WhatsApp request failed"),
    hint: FALLBACK_HINT,
  };
}

/** True when the code means the free-form window is closed and only a template can go out. */
export function isWindowClosed(code?: number): boolean {
  return code === 131047;
}

/** True when retrying later might succeed (rate limits, temporary outages). */
export function isRetryable(code?: number): boolean {
  return code === 4 || code === 80007 || code === 130429 || code === 131000 || code === 131016 || code === 131056 || code === 131057;
}
