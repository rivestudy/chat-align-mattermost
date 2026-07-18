import React from 'react';
import './styles.css';

// Import custom PNG icons (loaded inline via Webpack)
import searchIconImg from '../asset/search.png';
import settingIconImg from '../asset/setting.png';

// Import modular components
import AlignmentMenu from './components/AlignmentMenu';
import SearchModal from './components/SearchModal';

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

function PluginRoot({ store }) {
    return (
        <>
            <AlignmentMenu store={store} />
            <SearchModal store={store} />
        </>
    );
}

class Plugin {
    initialize(registry, store) {
        // Register Root Component combining alignment menu and search modal
        registry.registerRootComponent(() => <PluginRoot store={store} />);

        // Register message formatting hook as a trigger for instant DOM alignment updates
        registry.registerMessageWillFormatHook((post, message) => {
            setTimeout(() => {
                safeDomMutate(() => {
                    updateBodyClass(settings.currentAlign);
                    applyAlignmentStyles(settings.currentAlign, store);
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
