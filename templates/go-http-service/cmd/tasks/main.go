package main

import (
	"example.org/tasks/internal/tasks"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"time"
)

func main() {
	h := tasks.Handler()
	if len(os.Args) > 1 && os.Args[1] == "--smoke" {
		srv := httptest.NewServer(h)
		defer srv.Close()
		resp, err := srv.Client().Get(srv.URL + "/tasks")
		if err != nil {
			log.Fatal(err)
		}
		defer resp.Body.Close()
		data, err := io.ReadAll(resp.Body)
		if err != nil || resp.StatusCode != 200 || strings.TrimSpace(string(data)) != "[]" {
			log.Fatal("unexpected task list")
		}
		fmt.Println("HTTP_SMOKE_OK")
		return
	}
	server := http.Server{Addr: ":8080", Handler: h, ReadHeaderTimeout: 5 * time.Second}
	log.Fatal(server.ListenAndServe())
}
