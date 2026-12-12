package oldservice

import (
	"net/http/httptest"
	"testing"
)

func TestStatus(t *testing.T) {
	w := httptest.NewRecorder()
	Status(w, httptest.NewRequest("GET", "/", nil))
	if w.Code != 204 {
		t.Fatalf("got %d", w.Code)
	}
}
