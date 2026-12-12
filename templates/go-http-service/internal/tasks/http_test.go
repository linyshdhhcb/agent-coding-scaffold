package tasks

import (
	"net/http/httptest"
	"strings"
	"testing"
)

func TestCreateAndList(t *testing.T) {
	h := Handler()
	for _, tc := range []struct {
		method, body string
		status       int
	}{{"POST", `{"title":" "}`, 400}, {"POST", `{"title":" learn "}`, 201}, {"GET", "", 200}} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest(tc.method, "/tasks", strings.NewReader(tc.body)))
		if w.Code != tc.status {
			t.Fatalf("got %d, want %d", w.Code, tc.status)
		}
		if tc.method == "GET" && strings.TrimSpace(w.Body.String()) != `["learn"]` {
			t.Fatal(w.Body.String())
		}
	}
}
