import React from 'react';

const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return '';
};

const themeStyles = `
    .mm-poll-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background-color: rgba(0, 0, 0, 0.65);
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .mm-poll-modal {
        width: 520px;
        max-height: 90vh;
        background-color: var(--center-channel-bg, #1e1e24);
        color: var(--center-channel-color, #ffffff);
        border: 1px solid var(--center-channel-color-12, rgba(127, 127, 127, 0.15)) !important;
        border-radius: 16px;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.3);
        display: flex;
        flex-direction: column;
        font-family: inherit;
        overflow: hidden;
    }
    .mm-poll-header {
        padding: 16px 24px;
        border-bottom: 1px solid var(--center-channel-color-08, rgba(127, 127, 127, 0.1)) !important;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .mm-poll-header-title {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--center-channel-color, #ffffff);
    }
    .mm-poll-close-btn {
        background: transparent;
        border: 0;
        color: var(--center-channel-color, #ffffff);
        opacity: 0.4;
        cursor: pointer;
        font-size: 24px;
        padding: 0;
        line-height: 1;
        transition: opacity 0.2s;
    }
    .mm-poll-close-btn:hover {
        opacity: 1;
    }
    .mm-poll-body {
        padding: 24px;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-height: 0;
    }
    .mm-poll-label {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--center-channel-color, #ffffff);
        opacity: 0.55;
    }
    .mm-poll-input {
        width: 100%;
        background-color: var(--center-channel-color-04, rgba(127, 127, 127, 0.04)) !important;
        border: 1px solid var(--center-channel-color-12, rgba(127, 127, 127, 0.15)) !important;
        color: var(--center-channel-color, #ffffff) !important;
        border-radius: 8px;
        padding: 8px 12px;
        font-size: 14px;
        box-sizing: border-box;
        transition: border-color 0.2s;
    }
    .mm-poll-input:focus {
        border-color: var(--button-bg, #7c3aed) !important;
        outline: none;
    }
    .mm-poll-option-row {
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .mm-poll-option-row .mm-poll-input {
        flex: 1;
    }
    .mm-poll-remove-btn {
        background: transparent;
        border: none;
        color: var(--center-channel-color, #ffffff);
        opacity: 0.35;
        cursor: pointer;
        font-size: 18px;
        padding: 4px;
        line-height: 1;
        transition: opacity 0.2s;
        flex-shrink: 0;
    }
    .mm-poll-remove-btn:hover {
        opacity: 1;
    }
    .mm-poll-add-btn {
        background: transparent;
        border: 1px dashed var(--center-channel-color-12, rgba(127, 127, 127, 0.15)) !important;
        color: var(--button-bg, #7c3aed) !important;
        border-radius: 8px;
        padding: 8px 16px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.2s;
        width: 100%;
    }
    .mm-poll-add-btn:hover {
        background-color: var(--center-channel-color-04, rgba(127, 127, 127, 0.04));
    }
    .mm-poll-type-group {
        display: flex;
        gap: 16px;
    }
    .mm-poll-type-option {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        font-size: 14px;
    }
    .mm-poll-type-option input[type="radio"],
    .mm-poll-custom-check input[type="checkbox"] {
        accent-color: var(--button-bg, #7c3aed);
        cursor: pointer;
        width: 16px;
        height: 16px;
    }
    .mm-poll-custom-check {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        font-size: 14px;
        margin-top: 12px;
    }
    .mm-poll-footer {
        padding: 16px 24px;
        border-top: 1px solid var(--center-channel-color-08, rgba(127, 127, 127, 0.1)) !important;
        background-color: rgba(0, 0, 0, 0.01);
        display: flex;
        justify-content: flex-end;
        gap: 12px;
    }
    .mm-poll-btn-primary {
        padding: 10px 24px;
        background: var(--button-bg, #7c3aed) !important;
        color: var(--button-color, #ffffff) !important;
        border: 0;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        transition: opacity 0.2s;
    }
    .mm-poll-btn-primary:hover {
        opacity: 0.9;
    }
    .mm-poll-btn-primary:disabled {
        opacity: 0.3 !important;
        cursor: not-allowed;
    }
    .mm-poll-cancel-btn {
        padding: 10px 20px;
        background: transparent;
        border: 1px solid var(--center-channel-color-12, rgba(127, 127, 127, 0.15)) !important;
        color: var(--center-channel-color, #ffffff) !important;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: background-color 0.2s;
    }
    .mm-poll-cancel-btn:hover:not(:disabled) {
        background-color: var(--center-channel-color-08, rgba(127, 127, 127, 0.08));
    }
    .mm-poll-alert {
        padding: 12px 16px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 500;
        border: 1px solid;
    }
    .mm-poll-alert-success {
        background-color: rgba(16, 185, 129, 0.1);
        border-color: rgba(16, 185, 129, 0.2);
        color: #34d399;
    }
    .mm-poll-alert-error {
        background-color: rgba(239, 68, 68, 0.1);
        border-color: rgba(239, 68, 68, 0.2);
        color: #f87171;
    }
`;

const PollModal = ({ store, onClose }) => {
    const [question, setQuestion] = React.useState('');
    const [options, setOptions] = React.useState(['', '']);
    const [pollType, setPollType] = React.useState('single');
    const [allowCustom, setAllowCustom] = React.useState(false);
    const [loading, setLoading] = React.useState(false);
    const [statusMessage, setStatusMessage] = React.useState(null);

    const addOption = () => {
        if (options.length < 10) {
            setOptions([...options, '']);
        }
    };

    const removeOption = (index) => {
        if (options.length > 2) {
            const updated = [...options];
            updated.splice(index, 1);
            setOptions(updated);
        }
    };

    const updateOption = (index, value) => {
        const updated = [...options];
        updated[index] = value;
        setOptions(updated);
    };

    const handleCreate = async () => {
        const trimmedQuestion = question.trim();
        const trimmedOptions = options.map(o => o.trim()).filter(o => o);

        if (!trimmedQuestion) {
            setStatusMessage({ type: 'error', text: 'Please enter a question.' });
            return;
        }
        if (trimmedOptions.length < 2) {
            setStatusMessage({ type: 'error', text: 'Please add at least 2 options.' });
            return;
        }

        setLoading(true);
        setStatusMessage(null);

        const state = store.getState();
        const channelId = state.entities.channels.currentChannelId;
        const csrfToken = getCookie('MMCSRF');

        try {
            const resp = await fetch('/plugins/com.rivestudy.chat-setting/poll/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-Token': csrfToken,
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    channel_id: channelId,
                    question: trimmedQuestion,
                    options: trimmedOptions,
                    poll_type: pollType,
                    allow_custom: allowCustom,
                }),
            });

            if (resp.ok) {
                setStatusMessage({ type: 'success', text: 'Poll created!' });
                setTimeout(onClose, 1200);
            } else {
                const text = await resp.text();
                setStatusMessage({ type: 'error', text: `Failed: ${text}` });
            }
        } catch (err) {
            setStatusMessage({ type: 'error', text: `Network error: ${err.message}` });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mm-poll-overlay" onClick={onClose}>
            <style dangerouslySetInnerHTML={{ __html: themeStyles }} />
            <div className="mm-poll-modal" onClick={(e) => e.stopPropagation()}>
                <div className="mm-poll-header">
                    <h1 className="mm-poll-header-title">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--button-bg, #7c3aed)' }}>
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                            <line x1="8" y1="12" x2="16" y2="12" />
                            <line x1="12" y1="8" x2="12" y2="16" />
                        </svg>
                        Create Poll
                    </h1>
                    <button className="mm-poll-close-btn" onClick={onClose}>&times;</button>
                </div>

                <div className="mm-poll-body">
                    <div>
                        <label className="mm-poll-label">Question</label>
                        <input
                            type="text"
                            className="mm-poll-input"
                            placeholder="What is your question?"
                            value={question}
                            onChange={(e) => setQuestion(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="mm-poll-label">Options ({options.length}/10)</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {options.map((opt, i) => (
                                <div key={i} className="mm-poll-option-row">
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--button-bg, #7c3aed)', minWidth: '20px' }}>
                                        {i + 1}.
                                    </span>
                                    <input
                                        type="text"
                                        className="mm-poll-input"
                                        placeholder={`Option ${i + 1}`}
                                        value={opt}
                                        onChange={(e) => updateOption(i, e.target.value)}
                                    />
                                    {options.length > 2 && (
                                        <button
                                            className="mm-poll-remove-btn"
                                            onClick={() => removeOption(i)}
                                            title="Remove option"
                                        >
                                            &times;
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                        {options.length < 10 && (
                            <button className="mm-poll-add-btn" onClick={addOption} style={{ marginTop: '8px' }}>
                                + Add Option
                            </button>
                        )}
                    </div>

                    <div>
                        <label className="mm-poll-label">Poll Type</label>
                        <div className="mm-poll-type-group">
                            <label className="mm-poll-type-option">
                                <input
                                    type="radio"
                                    name="pollType"
                                    value="single"
                                    checked={pollType === 'single'}
                                    onChange={() => setPollType('single')}
                                />
                                Single Choice
                            </label>
                            <label className="mm-poll-type-option">
                                <input
                                    type="radio"
                                    name="pollType"
                                    value="multiple"
                                    checked={pollType === 'multiple'}
                                    onChange={() => setPollType('multiple')}
                                />
                                Multiple Choice
                            </label>
                        </div>
                        <label className="mm-poll-custom-check">
                            <input
                                type="checkbox"
                                checked={allowCustom}
                                onChange={(e) => setAllowCustom(e.target.checked)}
                            />
                            Allow custom answers (users can type their own)
                        </label>
                    </div>

                    {statusMessage && (
                        <div className={`mm-poll-alert ${statusMessage.type === 'success' ? 'mm-poll-alert-success' : 'mm-poll-alert-error'}`}>
                            {statusMessage.text}
                        </div>
                    )}
                </div>

                <div className="mm-poll-footer">
                    <button className="mm-poll-cancel-btn" onClick={onClose} disabled={loading}>
                        Cancel
                    </button>
                    <button className="mm-poll-btn-primary" onClick={handleCreate} disabled={loading}>
                        {loading ? 'Creating...' : 'Create Poll'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PollModal;
