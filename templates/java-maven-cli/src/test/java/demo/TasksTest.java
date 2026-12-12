package demo;
import demo.domain.Tasks;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class TasksTest {
    @Test void normalizesAndStoresTitles() {
        var tasks = new Tasks();
        assertEquals(new Tasks.Task(1, "learn"), tasks.add(" learn "));
        assertEquals(1, tasks.list().size());
        assertThrows(IllegalArgumentException.class, () -> tasks.add(" "));
    }
}
