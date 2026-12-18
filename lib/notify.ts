import "server-only";
/** Optional Telegram nudge. Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID. Silently does nothing when unset. */
export async function notify(text: string): Promise<boolean> {
  const t = process.env.TELEGRAM_BOT_TOKEN, c = process.env.TELEGRAM_CHAT_ID;
  if (!t || !c) return false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: c, text, disable_web_page_preview: true }), signal: AbortSignal.timeout(10000) });
    return r.ok;
  } catch { return false; }
}
