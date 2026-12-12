package demo;
import demo.web.Endpoints;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
class EndpointTest {
    @Test void createListAndReject() {
        var api = new Endpoints();
        assertEquals("up", api.health().get("status"));
        assertEquals(api.add("one"), api.list().getFirst());
        assertEquals(400, assertThrows(ResponseStatusException.class, () -> api.add(" ")).getStatusCode().value());
    }
}
