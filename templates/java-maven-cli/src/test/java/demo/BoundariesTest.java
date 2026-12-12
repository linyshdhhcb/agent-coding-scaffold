package demo;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import org.junit.jupiter.api.Test;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
class BoundariesTest {
    @Test void domainIsIndependent() {
        noClasses().that().resideInAPackage("..domain..").should().dependOnClassesThat()
            .resideInAnyPackage("demo", "demo.web..", "org.springframework..")
            .check(new ClassFileImporter().importPackages("demo.domain"));
    }
}
