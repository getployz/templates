<?php

class AdminerPloyzDatabases extends Adminer\Plugin {
	protected $databases = array();

	function __construct() {
		$drivers = array("postgres" => "pgsql", "postgresql" => "pgsql", "mysql" => "server", "mariadb" => "server");
		foreach (getenv() as $key => $url) {
			if (!preg_match('~^DATABASE_URL_([A-Za-z0-9_]+)$~', $key, $match)) {
				continue;
			}
			$parts = parse_url($url);
			$driver = $drivers[strtolower($parts["scheme"] ?? "")] ?? null;
			if (!$driver || !isset($parts["host"])) {
				continue;
			}
			$this->databases[strtolower($match[1])] = array(
				"driver" => $driver,
				"server" => $parts["host"] . (isset($parts["port"]) ? ":$parts[port]" : ""),
				"username" => rawurldecode($parts["user"] ?? ""),
				"password" => rawurldecode($parts["pass"] ?? ""),
				"db" => rawurldecode(ltrim($parts["path"] ?? "", "/")),
			);
		}
		ksort($this->databases);
		if ($_POST["auth"]) {
			$database = $this->databases[$_POST["auth"]["server"]] ?? null;
			$_POST["auth"]["driver"] = $database["driver"] ?? "";
			$_POST["auth"]["username"] = $database["username"] ?? "";
			$_POST["auth"]["password"] = "";
			if (($_POST["auth"]["db"] ?? "") == "") {
				$_POST["auth"]["db"] = $database["db"] ?? "";
			}
		}
	}

	protected function selected() {
		$database = $this->databases[Adminer\SERVER] ?? null;
		return ($database && $database["driver"] == Adminer\DRIVER && $database["username"] === $_GET["username"] ? $database : null);
	}

	function credentials() {
		$database = $this->selected();
		return ($database ? array($database["server"], $database["username"], $database["password"]) : array("", "", ""));
	}

	function login($login, $password) {
		return ($this->selected() !== null);
	}

	function serverName($server) {
		return Adminer\h($server);
	}

	function loginFormField($name, $heading, $value) {
		if ($name == "driver" || $name == "username" || $name == "password") {
			return "";
		}
		if ($name == "server") {
			if (!$this->databases) {
				return "<tr><td colspan='2'>No databases yet. On this service's <b>Variables</b> in Ployz, add <code>DATABASE_URL_&lt;NAME&gt;</code> set to a reference to your database's URL, then deploy.\n";
			}
			return "<tr><th>Database server<td>" . Adminer\html_select("auth[server]", array_keys($this->databases), Adminer\SERVER) . "\n";
		}
	}
}

return new AdminerPloyzDatabases();
