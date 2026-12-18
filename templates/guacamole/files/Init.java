import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.stream.Stream;

class Init {
    public static void main(String[] args) throws Exception {
        String url = "jdbc:postgresql://" + System.getenv("POSTGRESQL_HOSTNAME") + ":" + System.getenv("POSTGRESQL_PORT") + "/" + System.getenv("POSTGRESQL_DATABASE");
        try (Connection db = DriverManager.getConnection(url, System.getenv("POSTGRESQL_USERNAME"), System.getenv("POSTGRESQL_PASSWORD"));
             Statement sql = db.createStatement()) {
            try (ResultSet found = sql.executeQuery("SELECT to_regclass('public.guacamole_user') IS NOT NULL")) {
                found.next();
                if (found.getBoolean(1)) {
                    System.out.println("Guacamole's tables already exist.");
                    return;
                }
            }
            db.setAutoCommit(false);
            try (Stream<Path> files = Files.list(Path.of("/opt/guacamole/extensions/guacamole-auth-jdbc/postgresql/schema"))) {
                for (Path file : files.filter(f -> f.toString().endsWith(".sql")).sorted().toList()) {
                    sql.execute(Files.readString(file));
                }
            }
            sql.executeUpdate("UPDATE guacamole_user SET expired = TRUE FROM guacamole_entity WHERE guacamole_user.entity_id = guacamole_entity.entity_id AND guacamole_entity.name = 'guacadmin'");
            db.commit();
            System.out.println("Created Guacamole's tables and the guacadmin account.");
        }
    }
}
