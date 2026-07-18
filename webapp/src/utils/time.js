// Locale-aware formatting helper for post times with multiple formats
export function formatPostTime(timestamp, formatType) {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return '';

    const pad = (num) => num.toString().padStart(2, '0');
    
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const yearFull = date.getFullYear();
    const yearShort = date.getFullYear().toString().slice(-2);
    
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dddd = days[date.getDay()];

    switch (formatType) {
        case 'dddd_date_full_time': // dddd, DD/MM/YYYY - hh.mm
            return `${dddd}, ${day}/${month}/${yearFull} - ${hours}.${minutes}`;
        case 'date_full_time': // DD/MM/YYYY - hh.mm
            return `${day}/${month}/${yearFull} - ${hours}.${minutes}`;
        case 'date_short_time': // DD/MM/YY - hh.mm
            return `${day}/${month}/${yearShort} - ${hours}.${minutes}`;
        case 'dddd_date_short_time': // dddd. DD/MM - hh.mm
            return `${dddd}. ${day}/${month} - ${hours}.${minutes}`;
        case 'hh_mm': // hh:mm
        default:
            return `${hours}:${minutes}`;
    }
}
