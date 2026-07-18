import React, { useState, useEffect, useRef } from 'react';
import { settings } from '../settings';
import { LeftAlignIcon, RightAlignIcon } from './Icons';
import { formatPostTime } from '../utils/time';
import {
    safeDomMutate,
    updateBodyClass,
    updateBubbleClass,
    applyAlignmentStyles,
    applyTimeFormatStyles,
    handleEmptyMessages,
    updateSidebarUnreads
} from '../utils/dom';

export default function AlignmentMenu({ store }) {
    const [isOpen, setIsOpen] = useState(false);
    const [alignment, setAlignment] = useState(settings.currentAlign);
    const [timeFormat, setTimeFormat] = useState(settings.currentTimeFormat);
    const [bubbleStyle, setBubbleStyle] = useState(settings.currentBubbleStyle);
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
        settings.currentAlign = align;
        setAlignment(align);
        localStorage.setItem('chat_alignment', align);
        safeDomMutate(() => {
            updateBodyClass(align);
            applyAlignmentStyles(align, store);
        });
    };

    const handleSetTimeFormat = (format) => {
        settings.currentTimeFormat = format;
        setTimeFormat(format);
        localStorage.setItem('chat_time_format', format);
        safeDomMutate(() => {
            applyTimeFormatStyles(format, store);
        });
    };

    const handleSetBubbleStyle = (style) => {
        settings.currentBubbleStyle = style;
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
                        applyAlignmentStyles(settings.currentAlign, store);
                        applyTimeFormatStyles(settings.currentTimeFormat, store);
                        handleEmptyMessages();
                    });
                    frameRequested = false;
                });
            }

            if (observerTimeout) clearTimeout(observerTimeout);
            observerTimeout = setTimeout(() => {
                safeDomMutate(() => {
                    updateBodyClass(settings.currentAlign);
                    updateBubbleClass(settings.currentBubbleStyle);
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
