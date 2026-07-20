export function autolinkMessage(message) {
    if (!message) {
        return message;
    }

    // Regex breakdown:
    // - Group 1 (Ignore): Code blocks, markdown links, HTML tags, full URLs with protocols (http/https/ftp/file)
    // - Group 2 (Target): Bare domains not preceded by @, with common Indonesian and global TLDs, and optional path/query parameters
    const regex = /(```[\s\S]*?```|`[^`]*`|\[[^\]]*\]\([^\)]*\)|<a\b[^>]*>[\s\S]*?<\/a>|<[^>]+>|(?:https?|ftp|file):\/\/[^\s]+)|((?<!@)\b(?:[a-zA-Z0-9-]+\.)+(?:co\.id|web\.id|my\.id|ac\.id|sch\.id|go\.id|or\.id|biz\.id|net\.id|desa\.id|ponpes\.id|mil\.id|id|com|net|org|edu|gov|mil|co|io|info|biz|xyz|me|tv|cc|asia|us|uk|jp|sg)(?:\/[^\s`'"\)\}\]]*)?\b)/gi;

    return message.replace(regex, (match, ignore, target) => {
        if (ignore) {
            return ignore;
        }

        // We have a bare domain target!
        let url = target;
        let trailing = '';

        // Strip trailing punctuation so it doesn't get included in the URL
        const trailingPunctuationRegex = /[.,!?;:]+$/;
        const trailingMatch = url.match(trailingPunctuationRegex);
        if (trailingMatch) {
            trailing = trailingMatch[0];
            url = url.slice(0, -trailing.length);
        }

        return `[${url}](http://${url})${trailing}`;
    });
}
