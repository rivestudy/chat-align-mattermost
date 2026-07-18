import { formatPostTime } from './time';

// Global performance guard to prevent infinite MutationObserver feedback loops
window.chatAlignIsMutating = false;

export function safeDomMutate(callback) {
    window.chatAlignIsMutating = true;
    try {
        callback();
    } finally {
        setTimeout(() => {
            window.chatAlignIsMutating = false;
        }, 0);
    }
}

export function updateBodyClass(alignment) {
    if (alignment === 'right') {
        document.body.classList.add('chat-align-right-enabled');
    } else {
        document.body.classList.remove('chat-align-right-enabled');
    }
}

export function updateBubbleClass(style) {
    if (style === 'bubble') {
        document.body.classList.add('chat-bubbles-enabled');
    } else {
        document.body.classList.remove('chat-bubbles-enabled');
    }
}

export function applyAlignmentStyles(alignment, store) {
    const posts = document.querySelectorAll('[id^="post_"]');
    if (posts.length === 0) return;

    const state = store.getState();
    const currentUserId = state.entities?.users?.currentUserId;
    if (!currentUserId) {
        return;
    }

    const postsMap = state.entities?.posts?.posts || {};

    posts.forEach((postEl) => {
        let isSelf = false;
        if (postEl.dataset.isSelfUser === currentUserId) {
            isSelf = postEl.dataset.isSelf === 'true';
        } else {
            const postId = postEl.id.replace('post_', '');
            const post = postsMap[postId];

            // 1. Direct class name check (highly reliable if classes are present)
            if (postEl.classList.contains('current--user') || postEl.classList.contains('post--self')) {
                isSelf = true;
            }
            
            // 2. Direct Redux store check
            if (!isSelf && post) {
                isSelf = post.user_id === currentUserId;
            }
            
            // 3. Fallback: Search for user-id in DOM data-user-id attribute
            if (!isSelf) {
                const userEl = postEl.querySelector('[data-user-id]') || postEl;
                if (userEl) {
                    const userId = userEl.getAttribute('data-user-id') || userEl.getAttribute('data-sender-id');
                    if (userId === currentUserId) {
                        isSelf = true;
                    }
                }
            }
            
            // 4. Fallback: Search for user avatar image URL
            if (!isSelf) {
                const imgEl = postEl.querySelector('img[src*="/users/"]');
                if (imgEl) {
                    const src = imgEl.getAttribute('src');
                    if (src && src.includes('/users/' + currentUserId + '/image')) {
                        isSelf = true;
                    }
                }
            }

            postEl.dataset.isSelf = isSelf ? 'true' : 'false';
            postEl.dataset.isSelfUser = currentUserId;
        }

        // Apply class with guard check
        if (isSelf && alignment === 'right') {
            if (!postEl.classList.contains('post--self-align-right')) {
                postEl.classList.add('post--self-align-right');
            }
        } else {
            if (postEl.classList.contains('post--self-align-right')) {
                postEl.classList.remove('post--self-align-right');
            }
        }
    });
}

export function applyTimeFormatStyles(timeFormat, store) {
    const posts = document.querySelectorAll('[id^="post_"]');
    if (posts.length === 0) return;

    const state = store.getState();
    const postsMap = state.entities?.posts?.posts || {};

    posts.forEach(postEl => {
        const postId = postEl.id.replace('post_', '');
        const post = postsMap[postId];
        if (!post) return;

        let timeEl = postEl._timeEl;
        if (timeEl === undefined) {
            timeEl = postEl.querySelector('time.post__time') || postEl.querySelector('.post__time') || postEl.querySelector('time') || null;
            postEl._timeEl = timeEl;
        }

        if (timeEl) {
            // Consecutive messages from the same sender (same--user) always format as time-only (hh_mm)
            const isSameUser = postEl.classList.contains('same--user');
            const targetFormat = isSameUser ? 'hh_mm' : timeFormat;
            
            const formattedTime = formatPostTime(post.create_at, targetFormat);
            if (formattedTime && timeEl.textContent !== formattedTime) {
                timeEl.textContent = formattedTime;
            }
        }
    });
}

export function handleEmptyMessages() {
    const postMessages = document.querySelectorAll('.post-message');
    postMessages.forEach(el => {
        let textEl = el._textEl;
        if (textEl === undefined) {
            textEl = el.querySelector('.post-message__text') || null;
            el._textEl = textEl;
        }
        if (textEl) {
            const text = textEl.textContent.trim();
            // Ensure messages containing inline media (like GIFs, emojis, or videos) are not marked as empty
            const hasMedia = textEl.querySelector('img, iframe, video, audio, canvas') !== null;
            if (text === '' && !hasMedia) {
                if (!el.classList.contains('post-message--empty')) {
                    el.classList.add('post-message--empty');
                }
            } else {
                if (el.classList.contains('post-message--empty')) {
                    el.classList.remove('post-message--empty');
                }
            }
        }
    });
}

export function updateSidebarUnreads(store) {
    const state = store.getState();
    const channels = state.entities?.channels?.channels;
    const myMembers = state.entities?.channels?.myMembers;
    if (!channels || !myMembers) return;

    const currentUserId = state.entities?.users?.currentUserId;
    if (!currentUserId) return;

    // Find all sidebar channel links using stable ID prefixes
    const links = document.querySelectorAll('a[id^="sidebarItem_"]');
    if (links.length === 0) return;

    links.forEach(link => {
        const nameOrId = link.id.replace('sidebarItem_', '');
        
        // Find the channel in Redux state matching the name or ID
        const channel = Object.values(channels).find(c => c.name === nameOrId || c.id === nameOrId);
        if (!channel) return;

        // Only handle standard public ('O') and private ('P') channels
        if (channel.type !== 'O' && channel.type !== 'P') return;

        // Calculate unread count purely from local Redux state
        const member = myMembers[channel.id];
        let unreadCount = 0;
        if (member) {
            unreadCount = Math.max(0, channel.total_msg_count - member.msg_count);
        }

        let badge = link._badgeEl;
        if (badge === undefined) {
            badge = link.querySelector('.custom-unread-channel-badge') || null;
            link._badgeEl = badge;
        }
        
        if (unreadCount > 0) {
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'badge custom-unread-channel-badge';
                badge.style.display = 'inline-flex';
                badge.style.alignItems = 'center';
                badge.style.justifyContent = 'center';
                badge.style.marginLeft = 'auto';
                badge.style.marginRight = '8px';
                badge.style.backgroundColor = 'var(--mention-bg, #4b7ce7)';
                badge.style.color = 'var(--mention-color, #ffffff)';
                badge.style.pointerEvents = 'none';
                
                // Position it relative to the menu buttons exactly like native DM badges
                const menuBtn = link.querySelector('.SidebarMenu');
                if (menuBtn) {
                    link.insertBefore(badge, menuBtn);
                } else {
                    link.appendChild(badge);
                }
                link._badgeEl = badge;
            }

            // Size it standard DM-badge style as a pill (height 18px, min-width 18px, rounded 9px, padding)
            badge.style.width = 'auto';
            badge.style.height = '18px';
            badge.style.minWidth = '18px';
            badge.style.padding = '0 6px';
            badge.style.borderRadius = '9px';
            badge.style.fontSize = '10px';
            badge.style.fontWeight = 'bold';
            badge.style.lineHeight = '1';
            
            const unreadStr = String(unreadCount);
            if (badge.textContent !== unreadStr) {
                badge.textContent = unreadStr;
            }
        } else {
            if (badge) {
                badge.remove();
                link._badgeEl = null;
            }
        }
    });
}
