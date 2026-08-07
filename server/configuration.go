package main

import (
	"fmt"
)

type Configuration struct {
	EnableChatAlign   bool `json:"EnableChatAlign"`
	EnableForwarder   bool `json:"EnableForwarder"`
	EnableDownloader  bool `json:"EnableDownloader"`
	EnableAutolink    bool `json:"EnableAutolink"`
	EnablePoll        bool `json:"EnablePoll"`
}

func (p *Plugin) OnConfigurationChange() error {
	var configuration = new(Configuration)

	// Load configuration
	if err := p.API.LoadPluginConfiguration(configuration); err != nil {
		return fmt.Errorf("failed to load plugin configuration: %w", err)
	}

	p.setConfiguration(configuration)
	return nil
}

func (p *Plugin) getConfiguration() *Configuration {
	p.configurationLock.RLock()
	defer p.configurationLock.RUnlock()

	if p.configuration == nil {
		return &Configuration{
			EnableChatAlign:   true,
			EnableForwarder:   true,
			EnableDownloader:  true,
			EnableAutolink:    true,
			EnablePoll:        true,
		}
	}

	return p.configuration
}

func (p *Plugin) setConfiguration(configuration *Configuration) {
	p.configurationLock.Lock()
	defer p.configurationLock.Unlock()

	p.configuration = configuration
}
