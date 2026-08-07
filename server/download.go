package main

import (
	"archive/zip"
	"fmt"
	"net/http"
	"strings"
)

func (p *Plugin) handleDownload(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get("Mattermost-User-Id")
	if userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	postID := r.URL.Query().Get("post_id")
	if postID == "" {
		http.Error(w, "Missing post_id parameter", http.StatusBadRequest)
		return
	}

	post, err := p.API.GetPost(postID)
	if err != nil {
		p.API.LogError(fmt.Sprintf("Failed to fetch post %s: %v", postID, err))
		http.Error(w, "Failed to retrieve message", http.StatusInternalServerError)
		return
	}

	if len(post.FileIds) == 0 {
		http.Error(w, "No attachments found on this message", http.StatusBadRequest)
		return
	}

	if len(post.FileIds) == 1 {
		fileID := post.FileIds[0]
		fileInfo, fileInfoErr := p.API.GetFileInfo(fileID)
		if fileInfoErr != nil {
			p.API.LogError(fmt.Sprintf("Failed to get file info for file ID %s: %v", fileID, fileInfoErr))
			http.Error(w, "Failed to retrieve attachment info", http.StatusInternalServerError)
			return
		}

		content, fileErr := p.API.GetFile(fileID)
		if fileErr != nil {
			p.API.LogError(fmt.Sprintf("Failed to get content for file ID %s: %v", fileID, fileErr))
			http.Error(w, "Failed to retrieve attachment content", http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", fileInfo.MimeType)
		w.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=\"%s\"", fileInfo.Name))
		w.Header().Set("Content-Length", fmt.Sprintf("%d", len(content)))
		w.WriteHeader(http.StatusOK)
		w.Write(content)
		return
	}

	w.Header().Set("Content-Type", "application/zip")
	w.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=\"attachments_%s.zip\"", postID))
	w.WriteHeader(http.StatusOK)

	zipWriter := zip.NewWriter(w)
	defer zipWriter.Close()

	seenNames := make(map[string]int)

	for _, fileID := range post.FileIds {
		fileInfo, fileInfoErr := p.API.GetFileInfo(fileID)
		if fileInfoErr != nil {
			p.API.LogError(fmt.Sprintf("Failed to get file info for file ID %s: %v", fileID, fileInfoErr))
			continue
		}

		content, fileErr := p.API.GetFile(fileID)
		if fileErr != nil {
			p.API.LogError(fmt.Sprintf("Failed to retrieve content for file ID %s: %v", fileID, fileErr))
			continue
		}

		filename := fileInfo.Name
		if count, exists := seenNames[filename]; exists {
			seenNames[filename] = count + 1
			baseName := filename
			ext := ""
			if idx := strings.LastIndexByte(filename, '.'); idx != -1 {
				baseName = filename[:idx]
				ext = filename[idx:]
			}
			filename = fmt.Sprintf("%s (%d)%s", baseName, count, ext)
		} else {
			seenNames[filename] = 1
		}

		zipEntry, zipErr := zipWriter.Create(filename)
		if zipErr != nil {
			p.API.LogError(fmt.Sprintf("Failed to create zip entry for %s: %v", filename, zipErr))
			continue
		}

		if _, writeErr := zipEntry.Write(content); writeErr != nil {
			p.API.LogError(fmt.Sprintf("Failed to write content of %s to zip: %v", filename, writeErr))
			continue
		}
	}
}
