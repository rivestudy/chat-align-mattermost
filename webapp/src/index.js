import React from 'react';
import './styles.css';

// Import custom PNG icons (loaded inline via Webpack)
import searchIconImg from '../asset/search.png';
import settingIconImg from '../asset/setting.png';

// Import modular components
import AlignmentMenu from './components/AlignmentMenu';
import SearchModal from './components/SearchModal';
import ForwardModal from './components/ForwardModal';
import PollModal from './components/PollModal';
import PollPost from './components/PollPost';

// Import settings store
import { settings } from './settings';

// Import DOM utilities
import {
    safeDomMutate,
    updateBodyClass,
    applyAlignmentStyles,
    handleEmptyMessages,
    updateSidebarUnreads
} from './utils/dom';

// Import Autolink utilities
import { autolinkMessage } from './utils/autolink';

let openForwardModalFn = null;
let openPollModalFn = null;

// Connected root component wrapper that manages modals dynamically
function PluginRoot({ store }) {
    const [forwardState, setForwardState] = React.useState({ show: false, postId: '' });
    const [showPollModal, setShowPollModal] = React.useState(false);
    const [enableChatAlign, setEnableChatAlign] = React.useState(true);

    React.useEffect(() => {
        openForwardModalFn = (postId) => {
            setForwardState({ show: true, postId });
        };
        openPollModalFn = () => {
            setShowPollModal(true);
        };

        const updateSettings = () => {
            const state = store.getState();
            const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
            setEnableChatAlign(pluginSettings.EnableChatAlign !== false);
        };

        updateSettings();
        const unsubscribe = store.subscribe(updateSettings);

        return () => {
            openForwardModalFn = null;
            openPollModalFn = null;
            unsubscribe();
        };
    }, [store]);

    return (
        <>
            {enableChatAlign && <AlignmentMenu store={store} />}
            {enableChatAlign && <SearchModal store={store} />}
            {forwardState.show && (
                <ForwardModal
                    postId={forwardState.postId}
                    store={store}
                    onClose={() => setForwardState({ show: false, postId: '' })}
                />
            )}
            {showPollModal && (
                <PollModal
                    store={store}
                    onClose={() => setShowPollModal(false)}
                />
            )}
        </>
    );
}

class Plugin {
    initialize(registry, store) {
        // Register Root Component
        registry.registerRootComponent(() => <PluginRoot store={store} />);

        // Register custom post type renderer for polls
        registry.registerPostTypeComponent('custom_poll', (props) => <PollPost {...props} store={store} />);

        // Register message formatting hook (Combines Chat Align formatting and Autolink bare domains)
        registry.registerMessageWillFormatHook((post, message) => {
            const state = store.getState();
            const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
            const enableChatAlign = pluginSettings.EnableChatAlign !== false;
            const enableAutolink = pluginSettings.EnableAutolink !== false;

            let formattedMessage = message;

            // 1. Process Autolink Domains if enabled
            if (enableAutolink) {
                formattedMessage = autolinkMessage(formattedMessage);
            }

            // 2. Process Chat Alignment layout updates if enabled
            if (enableChatAlign) {
                setTimeout(() => {
                    safeDomMutate(() => {
                        updateBodyClass(settings.currentAlign);
                        applyAlignmentStyles(settings.currentAlign, store);
                        handleEmptyMessages();
                    });
                }, 0);
            }

            return formattedMessage;
        });

        // Subscribe to store updates to update unread counts (conditional based on EnableChatAlign toggle)
        let subscribeTimeout = null;
        store.subscribe(() => {
            const state = store.getState();
            const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
            const enableChatAlign = pluginSettings.EnableChatAlign !== false;

            if (!enableChatAlign) return;

            if (subscribeTimeout) clearTimeout(subscribeTimeout);
            subscribeTimeout = setTimeout(() => {
                safeDomMutate(() => {
                    updateSidebarUnreads(store);
                });
            }, 50);
        });

        // ----------------------------------------------------
        // 1. HEADER BUTTON ACTIONS (Conditional on ChatAlign)
        // ----------------------------------------------------
        
        // Settings gear button (renders settings.png asset)
        const settingsIcon = (
            <span className="chat-align-header-button chat-align-header-button-icon" style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <img src={settingIconImg} style={{ width: '16px', height: '16px' }} alt="Settings" />
            </span>
        );

        registry.registerChannelHeaderButtonAction(
            settingsIcon,
            () => {
                const state = store.getState();
                const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
                if (pluginSettings.EnableChatAlign !== false) {
                    window.dispatchEvent(new CustomEvent('toggle-chat-align-menu'));
                }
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
                const state = store.getState();
                const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
                if (pluginSettings.EnableChatAlign !== false) {
                    window.dispatchEvent(new CustomEvent('toggle-chat-search-modal'));
                }
            },
            "Chat Search",
            "Search for text across all channels and direct messages"
        );

        // ----------------------------------------------------
        // 1b. HEADER BUTTON - POLL CREATOR
        // ----------------------------------------------------

        const pollIcon = (
            <span className="chat-poll-header-button" style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', padding: '0 4px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--center-channel-color, #ffffff)' }}>
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <line x1="8" y1="12" x2="16" y2="12" />
                    <line x1="12" y1="8" x2="12" y2="16" />
                </svg>
            </span>
        );

        registry.registerChannelHeaderButtonAction(
            pollIcon,
            () => {
                const state = store.getState();
                const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
                if (pluginSettings.EnablePoll !== false) {
                    if (openPollModalFn) {
                        openPollModalFn();
                    }
                }
            },
            "Create Poll",
            "Create a poll with single or multiple choice voting"
        );

        // ----------------------------------------------------
        // 2. DROPDOWN ACTIONS - MESSAGE FORWARDER
        // ----------------------------------------------------
        registry.registerPostDropdownMenuAction(
            '📎 Forward Message(s)',
            (postId) => {
                if (openForwardModalFn) {
                    openForwardModalFn(postId);
                }
            },
            (postId) => {
                const state = store.getState();
                const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
                return pluginSettings.EnableForwarder !== false;
            }
        );

        // ----------------------------------------------------
        // 3. DROPDOWN ACTIONS - ATTACHMENT DOWNLOADER
        // ----------------------------------------------------
        
        // Option A: Single file attachment direct download
        registry.registerPostDropdownMenuAction(
            '📥 Download Attachment',
            (postId) => {
                const state = store.getState();
                const post = state.entities?.posts?.posts?.[postId];
                if (post && post.file_ids && post.file_ids.length === 1) {
                    const downloadUrl = `/api/v4/files/${post.file_ids[0]}?download=1`;
                    const link = document.createElement('a');
                    link.href = downloadUrl;
                    link.setAttribute('download', '');
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                }
            },
            (postId) => {
                const state = store.getState();
                const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
                if (pluginSettings.EnableDownloader === false) return false;

                const post = state.entities?.posts?.posts?.[postId];
                return post && post.file_ids && post.file_ids.length === 1;
            }
        );

        // Option B: Multiple file attachments download as a ZIP archive
        registry.registerPostDropdownMenuAction(
            '📥 Download Attachments (ZIP)',
            (postId) => {
                const downloadUrl = `/plugins/com.rivestudy.chat-setting/download?post_id=${postId}`;
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.setAttribute('download', '');
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            },
            (postId) => {
                const state = store.getState();
                const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
                if (pluginSettings.EnableDownloader === false) return false;

                const post = state.entities?.posts?.posts?.[postId];
                return post && post.file_ids && post.file_ids.length > 1;
            }
        );

        // Option C: Multiple file attachments downloaded separately (multiple popups)
        registry.registerPostDropdownMenuAction(
            '📥 Download Attachments (Separately)',
            (postId) => {
                const state = store.getState();
                const post = state.entities?.posts?.posts?.[postId];
                if (post && post.file_ids) {
                    post.file_ids.forEach((fileId, index) => {
                        setTimeout(() => {
                            const downloadUrl = `/api/v4/files/${fileId}?download=1`;
                            const link = document.createElement('a');
                            link.href = downloadUrl;
                            link.setAttribute('download', '');
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        }, index * 150);
                    });
                }
            },
            (postId) => {
                const state = store.getState();
                const pluginSettings = state.entities?.plugins?.siteConfig?.PluginSettings?.Plugins?.['com.rivestudy.chat-setting'] || {};
                if (pluginSettings.EnableDownloader === false) return false;

                const post = state.entities?.posts?.posts?.[postId];
                return post && post.file_ids && post.file_ids.length > 1;
            }
        );
    }
}

window.registerPlugin('com.rivestudy.chat-setting', new Plugin());
console.log('Unified Chat Settings & Enhancements Plugin initialized successfully.');
