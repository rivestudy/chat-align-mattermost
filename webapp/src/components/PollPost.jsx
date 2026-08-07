import React from 'react';

const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return '';
};

const countVotes = (votesMap, idx) => {
    let count = 0;
    Object.values(votesMap || {}).forEach((v) => {
        if (Array.isArray(v)) {
            if (v.includes(idx)) count++;
        } else if (v === idx) {
            count++;
        }
    });
    return count;
};

const formatPct = (count, total) => (total > 0 ? Math.round((count / total) * 100) : 0);

const PollPost = ({ post, store }) => {
    const [customOpen, setCustomOpen] = React.useState(false);
    const [customText, setCustomText] = React.useState('');
    const [sending, setSending] = React.useState(false);
    const [error, setError] = React.useState(null);

    const props = post.props || {};
    const question = props.poll_question || '';
    const options = props.poll_options || [];
    const pollType = props.poll_type || 'single';
    const allowCustom = !!props.poll_allow_custom;
    const votesMap = props.poll_votes || {};
    const customVotesMap = props.poll_custom_votes || {};

    const state = store.getState();
    const currentUserId = state.entities.users.currentUserId;
    const profiles = state.entities.users.profiles || {};

    const customIds = Object.keys(customVotesMap);
    const customCount = customIds.length;
    const counts = options.map((_, i) => countVotes(votesMap, i));
    const optionTotal = counts.reduce((a, b) => a + b, 0);
    const totalVotes = optionTotal + customCount;

    const myVote = votesMap[currentUserId];
    const myCustom = customVotesMap[currentUserId];

    const isSelected = (idx) => {
        if (Array.isArray(myVote)) return myVote.includes(idx);
        return myVote === idx;
    };

    const castVote = async (idx) => {
        if (sending) return;
        setSending(true);
        setError(null);
        const csrfToken = getCookie('MMCSRF');
        try {
            const resp = await fetch('/plugins/com.rivestudy.chat-setting/poll/vote', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-Token': csrfToken,
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    post_id: post.id,
                    poll_id: props.poll_id,
                    option_idx: idx,
                }),
            });
            if (!resp.ok) {
                const text = await resp.text();
                setError(`Vote failed: ${text}`);
            }
        } catch (err) {
            setError(`Network error: ${err.message}`);
        } finally {
            setSending(false);
        }
    };

    const submitCustom = async () => {
        const answer = customText.trim();
        if (!answer) return;
        if (sending) return;
        setSending(true);
        setError(null);
        const csrfToken = getCookie('MMCSRF');
        try {
            const resp = await fetch('/plugins/com.rivestudy.chat-setting/poll/custom', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-Token': csrfToken,
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    post_id: post.id,
                    poll_id: props.poll_id,
                    answer,
                }),
            });
            if (resp.ok) {
                setCustomText('');
                setCustomOpen(false);
            } else {
                const text = await resp.text();
                setError(`Submit failed: ${text}`);
            }
        } catch (err) {
            setError(`Network error: ${err.message}`);
        } finally {
            setSending(false);
        }
    };

    const typeLabel = pollType === 'multiple' ? 'Multiple choice' : 'Single choice';
    const brief = allowCustom ? `${typeLabel} · custom answers allowed` : typeLabel;

    const getUserLabel = (userId) => {
        const profile = profiles[userId];
        if (profile) {
            const fullName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
            return fullName ? `@${profile.username} (${fullName})` : `@${profile.username}`;
        }
        return '@user';
    };

    const renderOptionRow = (opt, i) => {
        const count = counts[i];
        const pct = formatPct(count, totalVotes);
        return (
            <div
                key={i}
                className="mm-poll-post-option"
                onClick={() => castVote(i)}
                style={{ cursor: sending ? 'default' : 'pointer' }}
            >
                <input
                    type={pollType === 'single' ? 'radio' : 'checkbox'}
                    checked={isSelected(i)}
                    readOnly
                />
                <div className="mm-poll-post-option-main">
                    <div className="mm-poll-post-option-row">
                        <span className="mm-poll-post-option-text">{opt}</span>
                        <span className="mm-poll-post-option-count">
                            {count} vote{count === 1 ? '' : 's'} · {pct}%
                        </span>
                    </div>
                    <div className="mm-poll-post-bar">
                        <div className="mm-poll-post-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="mm-poll-post">
            <div className="mm-poll-post-title">📊 {question}</div>
            <div className="mm-poll-post-brief">{brief}</div>

            <div className="mm-poll-post-options">
                {options.map((opt, i) => renderOptionRow(opt, i))}

                {allowCustom && !customOpen && (
                    <div
                        className="mm-poll-post-option"
                        onClick={() => setCustomOpen(true)}
                        style={{ cursor: sending ? 'default' : 'pointer' }}
                    >
                        <input
                            type={pollType === 'single' ? 'radio' : 'checkbox'}
                            checked={!!myCustom}
                            readOnly
                        />
                        <div className="mm-poll-post-option-main">
                            <div className="mm-poll-post-option-row">
                                <span className="mm-poll-post-option-text">✏️ Other</span>
                                <span className="mm-poll-post-option-count">
                                    {customCount} vote{customCount === 1 ? '' : 's'} · {formatPct(customCount, totalVotes)}%
                                </span>
                            </div>
                            <div className="mm-poll-post-bar">
                                <div className="mm-poll-post-bar-fill" style={{ width: `${formatPct(customCount, totalVotes)}%` }} />
                            </div>
                        </div>
                    </div>
                )}

                {allowCustom && customOpen && (
                    <div className="mm-poll-post-custom-row">
                        <input
                            type="text"
                            className="mm-poll-post-custom-input"
                            placeholder="Type your answer..."
                            value={customText}
                            autoFocus
                            onChange={(e) => setCustomText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') submitCustom();
                            }}
                        />
                        <button className="mm-poll-post-btn-primary" onClick={submitCustom} disabled={sending}>
                            Add
                        </button>
                        <button className="mm-poll-post-btn-cancel" onClick={() => setCustomOpen(false)} disabled={sending}>
                            Cancel
                        </button>
                    </div>
                )}
            </div>

            {customCount > 0 && (
                <div className="mm-poll-post-custom-list">
                    {customIds.map((userId) => (
                        <div key={userId} className="mm-poll-post-custom-item">
                            <span className="mm-poll-post-custom-quote">
                                &ldquo;{customVotesMap[userId]}&rdquo;
                            </span>
                            <span className="mm-poll-post-custom-user">{getUserLabel(userId)}</span>
                        </div>
                    ))}
                </div>
            )}

            {error && <div className="mm-poll-post-error">{error}</div>}

            <div className="mm-poll-post-footer">
                <span className="mm-poll-post-total">{totalVotes} vote{totalVotes === 1 ? '' : 's'}</span>
                <span className="mm-poll-post-brief-small">{brief}</span>
            </div>
        </div>
    );
};

export default PollPost;
