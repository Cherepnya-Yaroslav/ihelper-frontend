export function stripHtml(html: string) {
    if (!html) return "";
    const withoutScripts = html.replace(/<script[\s\S]*?<\/script>/gi, "");
    const withoutStyles = withoutScripts.replace(/<style[\s\S]*?<\/style>/gi, "");
    const text = withoutStyles.replace(/<[^>]*>/g, " ");
    return text.replace(/\s+/g, " ").trim();
}

export function countWords(text: string) {
    if (!text) return 0;
    const tokens = text.match(/[\p{L}\p{N}’'-]+/gu);
    return tokens ? tokens.length : 0;
}

export function estimateReadingTimeMinutes(htmlOrText: string, avgWPM = 220) {
    const text = /</.test(htmlOrText) ? stripHtml(htmlOrText) : htmlOrText;
    const words = countWords(text);
    const minutes = Math.round(words / avgWPM);
    return { minutes, words };
}
