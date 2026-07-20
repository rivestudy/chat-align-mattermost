package main

import (
	"net/http"
	"sync"

	"github.com/mattermost/mattermost-server/v6/plugin"
)

type Plugin struct {
	plugin.MattermostPlugin

	// configurationLock synchronizes access to the configuration.
	configurationLock sync.RWMutex

	// configuration is the active plugin configuration.
	configuration *Configuration
}

func (p *Plugin) OnActivate() error {
	p.API.LogInfo("Successfully activated Unified Chat Settings & Enhancements Plugin.")
	return nil
}

func (p *Plugin) ServeHTTP(c *plugin.Context, w http.ResponseWriter, r *http.Request) {
	config := p.getConfiguration()

	// 1. Route: POST /forward (Message Forwarder)
	if r.Method == http.MethodPost && r.URL.Path == "/forward" {
		if !config.EnableForwarder {
			http.Error(w, "Message Forwarding is disabled in System settings", http.StatusForbidden)
			return
		}
		p.handleForward(w, r)
		return
	}

	// 2. Route: GET /download (Attachment Downloader)
	if r.Method == http.MethodGet && r.URL.Path == "/download" {
		if !config.EnableDownloader {
			http.Error(w, "Attachment Downloader is disabled in System settings", http.StatusForbidden)
			return
		}
		p.handleDownload(w, r)
		return
	}

	http.NotFound(w, r)
}
