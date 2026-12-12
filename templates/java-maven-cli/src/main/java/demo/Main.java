package demo;
import demo.domain.Tasks;
public final class Main {
    public static void main(String[] args) {
        var tasks = new Tasks();
        for (String title : args) tasks.add(title);
        for (var task : tasks.list()) System.out.println(task.id() + " " + task.title());
    }
}
