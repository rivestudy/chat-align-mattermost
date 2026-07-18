// Memory-cached settings to prevent layout-blocking synchronous localStorage lookups in hot paths (DOM MutationObserver callbacks)
export const settings = {
    currentAlign: localStorage.getItem('chat_alignment') || 'left',
    currentTimeFormat: localStorage.getItem('chat_time_format') || 'hh_mm',
    currentBubbleStyle: localStorage.getItem('chat_bubble_style') || 'standard'
};
