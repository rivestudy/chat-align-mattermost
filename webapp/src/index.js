import React, { useState, useEffect, useRef } from 'react';
import './styles.css';

// Import custom PNG icons provided by user (loaded inline via Webpack)
import searchIconImg from '../asset/search.png';
import settingIconImg from '../asset/setting.png';

// SVG layout icons for settings menu
const LeftAlignIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="21" y1="6" x2="3" y2="6"></line>
        <line x1="15" y1="12" x2="3" y2="12"></line>
        <line x1="17" y1="18" x2="3" y2="18"></line>
    </svg>
);

const RightAlignIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="21" y1="6" x2="3" y2="6"></line>
        <line x1="21" y1="12" x2="9" y2="12"></line>
        <line x1="21" y1="18" x2="7" y2="18"></line>
    </svg>
);

// Global performance guard to prevent infinite MutationObserver feedback loops
window.chatAlignIsMutating = false;

// Global settings caches to prevent synchronous localStorage layout-blocking queries
let currentAlign = localStorage.getItem('chat_alignment') || 'left';
let currentTimeFormat = localStorage.getItem('chat_time_format') || 'hh_mm';
let currentBubbleStyle = localStorage.getItem('chat_bubble_style') || 'standard';

function safeDomMutate(callback) {
    window.chatAlignIsMutating = true;
    try {
        callback();
    } finally {
        setTimeout(() => {
            window.chatAlignIsMutating = false;
        }, 0);
    }
}

function updateBodyClass(alignment) {
    if (alignment === 'right') {
        document.body.classList.add('chat-align-right-enabled');
    } else {
        document.body.classList.remove('chat-align-right-enabled');
    }
}

function updateBubbleClass(style) {
    if (style === 'bubble') {
        document.body.classList.add('chat-bubbles-enabled');
    } else {
        document.body.classList.remove('chat-bubbles-enabled');
    }
}

// Locale-aware formatting helper for post times with multiple formats
function formatPostTime(timestamp, formatType) {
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

function applyTimeFormatStyles(timeFormat, store) {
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

function AlignmentMenu({ store }) {
    const [isOpen, setIsOpen] = useState(false);
    const [alignment, setAlignment] = useState(currentAlign);
    const [timeFormat, setTimeFormat] = useState(currentTimeFormat);
    const [bubbleStyle, setBubbleStyle] = useState(currentBubbleStyle);
    const [currentTime, setCurrentTime] = useState(Date.now());
    const menuRef = useRef(null);

    // Keep the live time updated in settings examples
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const handleSetAlignment = (align) => {
        currentAlign = align;
        setAlignment(align);
        localStorage.setItem('chat_alignment', align);
        safeDomMutate(() => {
            updateBodyClass(align);
            applyAlignmentStyles(align, store);
        });
    };

    const handleSetTimeFormat = (format) => {
        currentTimeFormat = format;
        setTimeFormat(format);
        localStorage.setItem('chat_time_format', format);
        safeDomMutate(() => {
            applyTimeFormatStyles(format, store);
        });
    };

    const handleSetBubbleStyle = (style) => {
        currentBubbleStyle = style;
        setBubbleStyle(style);
        localStorage.setItem('chat_bubble_style', style);
        safeDomMutate(() => {
            updateBubbleClass(style);
        });
    };

    useEffect(() => {
        // Run initial application
        safeDomMutate(() => {
            updateBodyClass(alignment);
            updateBubbleClass(bubbleStyle);
            applyAlignmentStyles(alignment, store);
            applyTimeFormatStyles(timeFormat, store);
            handleEmptyMessages();
            updateSidebarUnreads(store);
        });

        // Toggle handler
        const handleToggle = () => {
            setIsOpen(prev => !prev);
        };
        window.addEventListener('toggle-chat-align-menu', handleToggle);

        // Click outside handler
        const handleOutsideClick = (e) => {
            if (menuRef.current && 
                !menuRef.current.contains(e.target) && 
                !e.target.closest('.chat-align-header-button')) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);

        // Observe DOM for dynamic new posts and sidebar updates with debouncing and locks
        let observerTimeout = null;
        let frameRequested = false;
        const observer = new MutationObserver(() => {
            if (window.chatAlignIsMutating) return;

            // Run DOM alignment and time formatting debounced using requestAnimationFrame to prevent layout thrashing
            if (!frameRequested) {
                frameRequested = true;
                requestAnimationFrame(() => {
                    safeDomMutate(() => {
                        applyAlignmentStyles(currentAlign, store);
                        applyTimeFormatStyles(currentTimeFormat, store);
                        handleEmptyMessages();
                    });
                    frameRequested = false;
                });
            }

            if (observerTimeout) clearTimeout(observerTimeout);
            observerTimeout = setTimeout(() => {
                safeDomMutate(() => {
                    updateBodyClass(currentAlign);
                    updateBubbleClass(currentBubbleStyle);
                    updateSidebarUnreads(store);
                });
            }, 50);
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        return () => {
            window.removeEventListener('toggle-chat-align-menu', handleToggle);
            document.removeEventListener('mousedown', handleOutsideClick);
            observer.disconnect();
            if (observerTimeout) clearTimeout(observerTimeout);
        };
    }, [alignment, timeFormat, bubbleStyle, store]);

    if (!isOpen) return null;

    // Get position of the header button to align the menu right below it
    const buttonEl = document.querySelector('.chat-align-header-button');
    let menuStyle = {
        position: 'fixed',
        top: '55px',
        right: '15px',
        zIndex: 10000,
    };

    if (buttonEl) {
        const rect = buttonEl.getBoundingClientRect();
        menuStyle = {
            position: 'fixed',
            top: `${rect.bottom + 8}px`,
            right: `${window.innerWidth - rect.right}px`,
            zIndex: 10000,
        };
    }

    return (
        <div ref={menuRef} style={menuStyle} className="chat-align-menu-container">
            <div className="chat-align-menu-header">Chat Settings</div>
            
            <div className="chat-align-menu-subheader">Message Alignment</div>
            <div 
                className={`chat-align-menu-item ${alignment === 'left' ? 'active' : ''}`}
                onClick={() => handleSetAlignment('left')}
            >
                <span className="icon">
                    <LeftAlignIcon />
                </span>
                <span>Standard Layout</span>
                {alignment === 'left' && <span className="checkmark">✓</span>}
            </div>
            <div 
                className={`chat-align-menu-item ${alignment === 'right' ? 'active' : ''}`}
                onClick={() => handleSetAlignment('right')}
            >
                <span className="icon">
                    <RightAlignIcon />
                </span>
                <span>Split Layout (User Right)</span>
                {alignment === 'right' && <span className="checkmark">✓</span>}
            </div>

            <div className="chat-align-menu-subheader">Date Time Format</div>
            <div 
                className={`chat-align-menu-item ${timeFormat === 'hh_mm' ? 'active' : ''}`}
                onClick={() => handleSetTimeFormat('hh_mm')}
            >
                <span style={{ fontSize: '13px', fontWeight: 500 }}>
                    {formatPostTime(currentTime, 'hh_mm')}
                </span>
                {timeFormat === 'hh_mm' && <span className="checkmark">✓</span>}
            </div>
            <div 
                className={`chat-align-menu-item ${timeFormat === 'dddd_date_full_time' ? 'active' : ''}`}
                onClick={() => handleSetTimeFormat('dddd_date_full_time')}
            >
                <span style={{ fontSize: '13px', fontWeight: 500 }}>
                    {formatPostTime(currentTime, 'dddd_date_full_time')}
                </span>
                {timeFormat === 'dddd_date_full_time' && <span className="checkmark">✓</span>}
            </div>
            <div 
                className={`chat-align-menu-item ${timeFormat === 'date_full_time' ? 'active' : ''}`}
                onClick={() => handleSetTimeFormat('date_full_time')}
            >
                <span style={{ fontSize: '13px', fontWeight: 500 }}>
                    {formatPostTime(currentTime, 'date_full_time')}
                </span>
                {timeFormat === 'date_full_time' && <span className="checkmark">✓</span>}
            </div>
            <div 
                className={`chat-align-menu-item ${timeFormat === 'date_short_time' ? 'active' : ''}`}
                onClick={() => handleSetTimeFormat('date_short_time')}
            >
                <span style={{ fontSize: '13px', fontWeight: 500 }}>
                    {formatPostTime(currentTime, 'date_short_time')}
                </span>
                {timeFormat === 'date_short_time' && <span className="checkmark">✓</span>}
            </div>
            <div 
                className={`chat-align-menu-item ${timeFormat === 'dddd_date_short_time' ? 'active' : ''}`}
                onClick={() => handleSetTimeFormat('dddd_date_short_time')}
            >
                <span style={{ fontSize: '13px', fontWeight: 500 }}>
                    {formatPostTime(currentTime, 'dddd_date_short_time')}
                </span>
                {timeFormat === 'dddd_date_short_time' && <span className="checkmark">✓</span>}
            </div>

            <div className="chat-align-menu-subheader">Message Style</div>
            <div 
                className={`chat-align-menu-item ${bubbleStyle === 'standard' ? 'active' : ''}`}
                onClick={() => handleSetBubbleStyle('standard')}
            >
                <span className="icon">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="4" y1="9" x2="20" y2="9"></line>
                        <line x1="4" y1="15" x2="20" y2="15"></line>
                    </svg>
                </span>
                <span>Standard Layout</span>
                {bubbleStyle === 'standard' && <span className="checkmark">✓</span>}
            </div>
            <div 
                className={`chat-align-menu-item ${bubbleStyle === 'bubble' ? 'active' : ''}`}
                onClick={() => handleSetBubbleStyle('bubble')}
            >
                <span className="icon">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                </span>
                <span>Bubbled (Pill)</span>
                {bubbleStyle === 'bubble' && <span className="checkmark">✓</span>}
            </div>
        </div>
    );
}

// Client-side cache for full searches: channelId -> { posts, fetchedAt } with a 5-minute TTL
const fullSearchPostsCache = {};

// Unified Search Modal (All channels + DMs/GMs in batches of 20 with 150ms delay)
function SearchModal({ store }) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchPerformed, setSearchPerformed] = useState(false);
    const [searchProgress, setSearchProgress] = useState('');

    useEffect(() => {
        const handleToggle = () => {
            setIsOpen(prev => !prev);
            setResults([]);
            setSearchTerm('');
            setSearchPerformed(false);
            setSearchProgress('');
        };
        window.addEventListener('toggle-chat-search-modal', handleToggle);
        return () => {
            window.removeEventListener('toggle-chat-search-modal', handleToggle);
        };
    }, []);

    if (!isOpen) return null;

    const handleSearch = async () => {
        if (!searchTerm.trim()) return;
        setLoading(true);
        setSearchPerformed(true);
        setResults([]);

        try {
            const state = store.getState();
            const currentTeamId = state.entities.teams.currentTeamId;
            const currentUserId = state.entities.users.currentUserId;
            if (!currentTeamId) {
                setResults([]);
                setLoading(false);
                return;
            }

            const channels = state.entities.channels.channels || {};
            
            // Filter all public ('O') / private ('P') channels belonging to team,
            // as well as all loaded Direct Messages ('D') / Group Messages ('G')
            const channelIds = Object.keys(channels).filter(id => 
                (channels[id].team_id === currentTeamId && (channels[id].type === 'O' || channels[id].type === 'P')) ||
                (channels[id].type === 'D' || channels[id].type === 'G')
            );

            const totalChannels = channelIds.length;
            if (totalChannels === 0) {
                setResults([]);
                setLoading(false);
                return;
            }

            setSearchProgress(`Searching 0 / ${totalChannels} channels & messages...`);

            // Fetch in stages/chunks of 20 channels at a time with a 150ms delay in between
            const chunkSize = 20;
            const chunkDelay = 150;

            for (let i = 0; i < totalChannels; i += chunkSize) {
                const chunk = channelIds.slice(i, i + chunkSize);

                await Promise.all(chunk.map(async (id) => {
                    const cached = fullSearchPostsCache[id];
                    const isCacheValid = cached && (Date.now() - cached.fetchedAt < 5 * 60 * 1000);

                    if (!isCacheValid) {
                        try {
                            const res = await fetch(`/api/v4/channels/${id}/posts?page=0&per_page=60`);
                            if (res.ok) {
                                const data = await res.json();
                                if (data && data.posts) {
                                    fullSearchPostsCache[id] = {
                                        posts: Object.values(data.posts),
                                        fetchedAt: Date.now()
                                    };
                                }
                            }
                        } catch (err) {
                            console.error(`Failed to load posts for channel ${id}:`, err);
                        }
                    }
                }));

                const progressCount = Math.min(i + chunkSize, totalChannels);
                setSearchProgress(`Searching ${progressCount} / ${totalChannels} channels & DMs...`);

                // Wait between chunks to protect network pool
                if (i + chunkSize < totalChannels) {
                    await new Promise(resolve => setTimeout(resolve, chunkDelay));
                }
            }

            // Filter loaded posts locally using substring search
            const query = searchTerm.toLowerCase();
            let matched = [];

            channelIds.forEach(id => {
                const cached = fullSearchPostsCache[id];
                const posts = cached ? cached.posts : [];
                const channel = channels[id];
                
                // Determine display name
                let channelName = 'Channel';
                if (channel) {
                    if (channel.type === 'D') {
                        const otherUserId = channel.name.split('__').find(uid => uid !== currentUserId);
                        const otherUser = otherUserId ? state.entities.users.profiles[otherUserId] : null;
                        channelName = otherUser ? `@${otherUser.username}` : 'Direct Message';
                    } else if (channel.type === 'G') {
                        channelName = channel.display_name || 'Group Message';
                    } else {
                        channelName = channel.display_name || 'Channel';
                    }
                }

                posts.forEach(post => {
                    if (post.type && post.type.startsWith('system_')) return;
                    if (post.message && post.message.toLowerCase().includes(query)) {
                        matched.push({
                            ...post,
                            channelName: channelName
                        });
                    }
                });
            });

            matched.sort((a, b) => b.create_at - a.create_at);

            const seen = new Set();
            const uniqueMatched = matched.filter(post => {
                const duplicate = seen.has(post.id);
                seen.add(post.id);
                return !duplicate;
            });

            setResults(uniqueMatched);
        } catch (error) {
            console.error('Local search failed:', error);
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    const handleJump = (postId) => {
        const state = store.getState();
        const currentTeamId = state.entities.teams.currentTeamId;
        const teamName = state.entities.teams.teams[currentTeamId]?.name || 'channels';
        
        window.location.href = `/${teamName}/pl/${postId}`;
        setIsOpen(false);
    };

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleString();
    };

    const getUserName = (userId) => {
        const state = store.getState();
        const user = state.entities.users.profiles[userId];
        return user ? user.username : 'User';
    };

    const highlightText = (text, highlight) => {
        if (!highlight.trim()) return text;
        const parts = text.split(new RegExp(`(${highlight.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi'));
        return (
            <span>
                {parts.map((part, i) => 
                    part.toLowerCase() === highlight.toLowerCase() 
                        ? <mark key={i} style={{ backgroundColor: 'var(--mention-highlight-bg, #0d6e6e)', color: 'var(--mention-highlight-link, #a4f4f4)', padding: '0 2px', borderRadius: '3px' }}>{part}</mark> 
                        : part
                )}
            </span>
        );
    };

    return (
        <div className="chat-search-modal-backdrop" onClick={() => setIsOpen(false)}>
            <div className="chat-search-modal-container" onClick={e => e.stopPropagation()}>
                <div className="chat-search-modal-header">
                    <h3>Chat Search (Channels & DMs)</h3>
                    <button className="chat-search-modal-close" onClick={() => setIsOpen(false)}>×</button>
                </div>
                <div className="chat-search-modal-body">
                    <div className="chat-search-input-group">
                        <input 
                            type="text" 
                            placeholder="Search in channels and direct messages..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleSearch()}
                            autoFocus
                        />
                        <button onClick={handleSearch} disabled={loading}>
                            {loading ? 'Searching...' : 'Search'}
                        </button>
                    </div>
                    
                    {loading && (
                        <div className="chat-search-loading">
                            <div className="spinner"></div>
                            <p>{searchProgress}</p>
                        </div>
                    )}

                    {!loading && searchPerformed && results.length === 0 && (
                        <div className="chat-search-no-results">
                            No messages found containing "{searchTerm}".
                        </div>
                    )}

                    {!loading && results.length > 0 && (
                        <div className="chat-search-results-list">
                            {results.map(post => (
                                <div key={post.id} className="chat-search-result-item">
                                    <div className="result-meta">
                                        <span className="result-username">{getUserName(post.user_id)}</span>
                                        <span className="result-channel-name">{post.channelName}</span>
                                        <span className="result-time">{formatTime(post.create_at)}</span>
                                    </div>
                                    <div className="result-message">
                                        {highlightText(post.message, searchTerm)}
                                    </div>
                                    <button className="result-jump-btn" onClick={() => handleJump(post.id)}>
                                        Jump to Message
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function PluginRoot({ store }) {
    return (
        <>
            <AlignmentMenu store={store} />
            <SearchModal store={store} />
        </>
    );
}

function applyAlignmentStyles(alignment, store) {
    const posts = document.querySelectorAll('[id^="post_"]');
    if (posts.length === 0) return;

    const state = store.getState();
    const currentUserId = state.entities?.users?.currentUserId;
    if (!currentUserId) {
        return;
    }

    const postsMap = state.entities?.posts?.posts || {};

    posts.forEach((postEl, index) => {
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

        // Apply class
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

function handleEmptyMessages() {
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

function updateSidebarUnreads(store) {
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

class Plugin {
    initialize(registry, store) {
        // Register Root Component combining alignment menu and search modal
        registry.registerRootComponent(() => <PluginRoot store={store} />);

        // Register message formatting hook as a trigger for instant DOM alignment updates
        registry.registerMessageWillFormatHook((post, message) => {
            setTimeout(() => {
                safeDomMutate(() => {
                    updateBodyClass(currentAlign);
                    applyAlignmentStyles(currentAlign, store);
                    handleEmptyMessages();
                });
            }, 0);
            return message;
        });

        // Subscribe to store updates to update unread counts with 50ms debouncing
        let subscribeTimeout = null;
        store.subscribe(() => {
            if (subscribeTimeout) clearTimeout(subscribeTimeout);
            subscribeTimeout = setTimeout(() => {
                safeDomMutate(() => {
                    updateSidebarUnreads(store);
                });
            }, 50);
        });

        // Settings gear button (renders settings.png asset)
        const settingsIcon = (
            <span className="chat-align-header-button chat-align-header-button-icon" style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <img src={settingIconImg} style={{ width: '16px', height: '16px' }} alt="Settings" />
            </span>
        );

        registry.registerChannelHeaderButtonAction(
            settingsIcon,
            () => {
                window.dispatchEvent(new CustomEvent('toggle-chat-align-menu'));
            },
            "Chat Settings",
            "Configure message alignment and time format"
        );

        // Search button (renders search.png asset)
        const searchIcon = (
            <span className="chat-search-header-button chat-search-header-button-icon" style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <img src={searchIconImg} style={{ width: '16px', height: '16px' }} alt="Search" />
            </span>
        );

        registry.registerChannelHeaderButtonAction(
            searchIcon,
            () => {
                window.dispatchEvent(new CustomEvent('toggle-chat-search-modal'));
            },
            "Chat Search",
            "Search for text across all channels and direct messages"
        );
    }
}

window.registerPlugin('com.rivestudy.chat-setting', new Plugin());
