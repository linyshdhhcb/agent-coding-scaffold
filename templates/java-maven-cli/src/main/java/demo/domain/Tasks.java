package demo.domain;

import java.util.ArrayList;
import java.util.List;

public final class Tasks {
    public record Task(int id, String title) {}
    private final List<Task> entries = new ArrayList<>();

    public synchronized Task add(String title) {
        if (title == null || title.isBlank()) throw new IllegalArgumentException("Title is required");
        var entry = new Task(entries.size() + 1, title.strip());
        entries.add(entry);
        return entry;
    }

    public synchronized List<Task> list() {
        return List.copyOf(entries);
    }
}
