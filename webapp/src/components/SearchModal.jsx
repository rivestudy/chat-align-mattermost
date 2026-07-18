import React, { useState, useEffect } from 'react';

// Client-side cache for full searches: channelId -> { posts, fetchedAt } with a 5-minute TTL
const fullSearchPostsCache = {};

export default function SearchModal({ store }) {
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
