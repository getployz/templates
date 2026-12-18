<?php

$ployzDatabases = [];
foreach (getenv() as $key => $url) {
    if (!preg_match('~^DATABASE_URL_([A-Z0-9_]+)$~', $key, $match)) {
        continue;
    }
    $parts = parse_url($url);
    if (!is_array($parts) || !in_array(strtolower($parts['scheme'] ?? ''), ['mysql', 'mariadb'], true) || !isset($parts['host'])) {
        continue;
    }
    $ployzDatabases[strtolower($match[1])] = $parts;
}
ksort($ployzDatabases);

if (!$ployzDatabases) {
    header('Content-Type: text/html; charset=utf-8');
    echo "<!doctype html><title>phpMyAdmin</title><body style='font-family: sans-serif; max-width: 40em; margin: 4em auto'>"
        . "<h1>phpMyAdmin</h1><p>No databases yet. On this service's <b>Variables</b> in Ployz, add <code>DATABASE_URL_&lt;NAME&gt;</code> set to a reference to your MySQL or MariaDB database's URL, then deploy.</p>";
    exit;
}

$cfg['Servers'] = [];
$i = 0;
foreach ($ployzDatabases as $name => $parts) {
    $i++;
    $cfg['Servers'][$i] = [
        'verbose' => $name,
        'host' => $parts['host'],
        'port' => (string) ($parts['port'] ?? ''),
        'auth_type' => 'config',
        'user' => rawurldecode($parts['user'] ?? ''),
        'password' => rawurldecode($parts['pass'] ?? ''),
        'compress' => false,
        'AllowNoPassword' => true,
    ];
}
$cfg['AllowArbitraryServer'] = false;
$cfg['PmaNoRelation_DisableWarning'] = true;
