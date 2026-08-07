package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"github.com/google/uuid"
	"github.com/mattermost/mattermost-server/v6/model"
)

const pluginID = "com.rivestudy.chat-setting"
const pollPostType = "custom_poll"

type pollCreateRequest struct {
	ChannelId   string   `json:"channel_id"`
	Question    string   `json:"question"`
	Options     []string `json:"options"`
	PollType    string   `json:"poll_type"`
	AllowCustom bool     `json:"allow_custom"`
}

type pollVoteRequest struct {
	PostId    string `json:"post_id"`
	PollId    string `json:"poll_id"`
	OptionIdx int    `json:"option_idx"`
}

type pollCustomRequest struct {
	PostId string `json:"post_id"`
	PollId string `json:"poll_id"`
	Answer string `json:"answer"`
}

func (p *Plugin) handlePollCreate(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get("Mattermost-User-Id")
	if userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var req pollCreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if req.Question == "" {
		http.Error(w, "Question is required", http.StatusBadRequest)
		return
	}
	if len(req.Options) < 2 {
		http.Error(w, "At least 2 options are required", http.StatusBadRequest)
		return
	}
	if req.PollType != "single" && req.PollType != "multiple" {
		http.Error(w, "Poll type must be 'single' or 'multiple'", http.StatusBadRequest)
		return
	}

	votesMap := make(map[string]interface{})
	customVotesMap := make(map[string]interface{})

	props := model.StringInterface{
		"poll_id":           uuid.New().String(),
		"poll_type":         req.PollType,
		"poll_question":     req.Question,
		"poll_options":      req.Options,
		"poll_creator":      userID,
		"poll_votes":        votesMap,
		"poll_allow_custom": req.AllowCustom,
		"poll_custom_votes": customVotesMap,
	}

	post := &model.Post{
		UserId:    userID,
		ChannelId: req.ChannelId,
		Type:      pollPostType,
		Message:   buildPollFallbackMessage(props),
		Props:     props,
	}

	if _, appErr := p.API.CreatePost(post); appErr != nil {
		p.API.LogError("Failed to create poll post", "error", appErr.Error())
		http.Error(w, appErr.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{"poll_id": props["poll_id"].(string)})
}

func (p *Plugin) handlePollVote(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get("Mattermost-User-Id")
	if userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var req pollVoteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	if req.PollId == "" || req.PostId == "" {
		http.Error(w, "Missing poll context", http.StatusBadRequest)
		return
	}

	post, appErr := p.API.GetPost(req.PostId)
	if appErr != nil {
		p.API.LogError("Failed to get poll post", "error", appErr.Error())
		http.Error(w, appErr.Error(), http.StatusInternalServerError)
		return
	}

	if post.Props["poll_id"] != req.PollId {
		http.Error(w, "Poll ID mismatch", http.StatusBadRequest)
		return
	}

	props := model.StringInterface(post.Props)
	optionsRaw, _ := props["poll_options"].([]interface{})

	if req.OptionIdx < 0 || req.OptionIdx >= len(optionsRaw) {
		http.Error(w, "Invalid option index", http.StatusBadRequest)
		return
	}

	votesMap := getVotesMap(props["poll_votes"])
	customVotesMap := getVotesMap(props["poll_custom_votes"])

	pollType, _ := props["poll_type"].(string)
	if pollType == "single" {
		votesMap[userID] = float64(req.OptionIdx)
	} else {
		existingArr := getVoteList(votesMap[userID])
		found := false
		for i, v := range existingArr {
			if int(v.(float64)) == req.OptionIdx {
				existingArr = append(existingArr[:i], existingArr[i+1:]...)
				found = true
				break
			}
		}
		if !found {
			existingArr = append(existingArr, float64(req.OptionIdx))
		}
		if len(existingArr) == 0 {
			delete(votesMap, userID)
		} else {
			votesMap[userID] = existingArr
		}
	}

	// A custom answer and a standard vote are mutually exclusive.
	delete(customVotesMap, userID)

	props["poll_votes"] = votesMap
	props["poll_custom_votes"] = customVotesMap
	post.Message = buildPollFallbackMessage(props)

	if _, appErr := p.API.UpdatePost(post); appErr != nil {
		p.API.LogError("Failed to update poll post", "error", appErr.Error())
		http.Error(w, appErr.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(post)
}

func (p *Plugin) handlePollCustom(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get("Mattermost-User-Id")
	if userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var req pollCustomRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	if req.PollId == "" || req.PostId == "" {
		http.Error(w, "Missing poll context", http.StatusBadRequest)
		return
	}

	answer := strings.TrimSpace(req.Answer)
	if answer == "" {
		http.Error(w, "Answer is required", http.StatusBadRequest)
		return
	}

	post, appErr := p.API.GetPost(req.PostId)
	if appErr != nil {
		p.API.LogError("Failed to get poll post", "error", appErr.Error())
		http.Error(w, appErr.Error(), http.StatusInternalServerError)
		return
	}

	if post.Props["poll_id"] != req.PollId {
		http.Error(w, "Poll ID mismatch", http.StatusBadRequest)
		return
	}

	allowCustom, _ := post.Props["poll_allow_custom"].(bool)
	if !allowCustom {
		http.Error(w, "Custom answers are not allowed for this poll", http.StatusBadRequest)
		return
	}

	props := model.StringInterface(post.Props)
	votesMap := getVotesMap(props["poll_votes"])
	customVotesMap := getVotesMap(props["poll_custom_votes"])

	customVotesMap[userID] = answer
	// A custom answer and a standard vote are mutually exclusive.
	delete(votesMap, userID)

	props["poll_votes"] = votesMap
	props["poll_custom_votes"] = customVotesMap
	post.Message = buildPollFallbackMessage(props)

	if _, appErr := p.API.UpdatePost(post); appErr != nil {
		p.API.LogError("Failed to update poll post", "error", appErr.Error())
		http.Error(w, appErr.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(post)
}

func getVotesMap(raw interface{}) map[string]interface{} {
	if m, ok := raw.(map[string]interface{}); ok && m != nil {
		return m
	}
	return make(map[string]interface{})
}

func getVoteList(raw interface{}) []interface{} {
	if arr, ok := raw.([]interface{}); ok {
		return arr
	}
	return nil
}

// buildPollFallbackMessage produces a plain-text summary used as the post
// message. The full interactive poll UI is rendered by the webapp's custom
// post type component, so this is mainly a fallback for non-webapp clients.
func buildPollFallbackMessage(props model.StringInterface) string {
	question, _ := props["poll_question"].(string)
	if question == "" {
		return ""
	}

	pollType, _ := props["poll_type"].(string)
	optionsRaw, _ := props["poll_options"].([]interface{})
	allowCustom, _ := props["poll_allow_custom"].(bool)

	options := make([]string, len(optionsRaw))
	for i, raw := range optionsRaw {
		options[i], _ = raw.(string)
	}

	votesMap := getVotesMap(props["poll_votes"])
	customVotesMap := getVotesMap(props["poll_custom_votes"])

	voteCount := make([]int, len(options))
	standardTotal := 0
	for _, v := range votesMap {
		switch val := v.(type) {
		case float64:
			idx := int(val)
			if idx >= 0 && idx < len(voteCount) {
				voteCount[idx]++
				standardTotal++
			}
		case []interface{}:
			standardTotal++
			for _, optIdx := range val {
				idx := int(optIdx.(float64))
				if idx >= 0 && idx < len(voteCount) {
					voteCount[idx]++
				}
			}
		}
	}

	customTotal := len(customVotesMap)
	totalVotes := standardTotal + customTotal

	var msg strings.Builder
	msg.WriteString("## 📊 " + question + "\n\n")

	typeLabel := "Single choice"
	if pollType == "multiple" {
		typeLabel = "Multiple choice"
	}
	if allowCustom {
		typeLabel += " · custom answers allowed"
	}
	msg.WriteString("*" + typeLabel + "*  \n\n")

	for i, opt := range options {
		count := voteCount[i]
		var pct float64
		if totalVotes > 0 {
			pct = float64(count) / float64(totalVotes) * 100
		}
		barLen := int(pct / 10)
		if barLen < 1 && count > 0 {
			barLen = 1
		}
		bar := strings.Repeat("█", barLen)
		msg.WriteString(fmt.Sprintf("**%d.** %s  \n", i+1, opt))
		msg.WriteString(fmt.Sprintf("   %s %d vote(s) (%.0f%%)\n\n", bar, count, pct))
	}

	if customTotal > 0 {
		msg.WriteString(fmt.Sprintf("✏️ Custom answers: %d\n\n", customTotal))
	}

	msg.WriteString(fmt.Sprintf("*Total votes: %d*", totalVotes))

	return msg.String()
}
