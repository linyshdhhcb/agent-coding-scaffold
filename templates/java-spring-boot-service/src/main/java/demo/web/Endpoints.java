package demo.web;
import demo.domain.Tasks;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
@RestController
public class Endpoints {
    private final Tasks tasks = new Tasks();
    @GetMapping("/health") public Map<String,String> health() { return Map.of("status","up"); }
    @GetMapping("/tasks") public List<Tasks.Task> list() { return tasks.list(); }
    @PostMapping("/tasks") @ResponseStatus(HttpStatus.CREATED)
    public Tasks.Task add(@RequestBody String title) {
        try { return tasks.add(title); }
        catch (IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage()); }
    }
}
