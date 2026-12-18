<?php
// Asks PHP-FPM on 127.0.0.1:9000 for OpnForm's /healthcheck over FastCGI, as nginx does, and exits 0 only when
// Laravel answers that the database and Redis are reachable. The image has no FastCGI client of its own.
$params = [
    'GATEWAY_INTERFACE' => 'FastCGI/1.0',
    'REQUEST_METHOD' => 'GET',
    'SCRIPT_FILENAME' => '/usr/share/nginx/html/public/index.php',
    'SCRIPT_NAME' => '/index.php',
    'REQUEST_URI' => '/healthcheck',
    'QUERY_STRING' => '',
    'SERVER_NAME' => 'localhost',
    'SERVER_PORT' => '80',
    'SERVER_PROTOCOL' => 'HTTP/1.1',
    'REMOTE_ADDR' => '127.0.0.1',
];
$socket = @fsockopen('127.0.0.1', 9000, $errno, $error, 3);
if ($socket === false) {
    exit(1);
}
stream_set_timeout($socket, 4);
$record = fn (int $type, string $content): string => pack('CCnnCx', 1, $type, 1, strlen($content), 0) . $content;
$length = fn (int $n): string => $n < 128 ? chr($n) : pack('N', $n | 0x80000000);
$pairs = '';
foreach ($params as $name => $value) {
    $pairs .= $length(strlen($name)) . $length(strlen($value)) . $name . $value;
}
fwrite($socket, $record(1, pack('nCx5', 1, 0)) . $record(4, $pairs) . $record(4, '') . $record(5, ''));
$stdout = '';
while (strlen($header = (string) fread($socket, 8)) === 8) {
    $r = unpack('Cversion/Ctype/nid/nlength/Cpadding/Creserved', $header);
    $content = $r['length'] > 0 ? (string) stream_get_contents($socket, $r['length']) : '';
    if ($r['padding'] > 0) {
        fread($socket, $r['padding']);
    }
    if ($r['type'] === 6) {
        $stdout .= $content;
    }
    if ($r['type'] === 3) {
        break;
    }
}
exit(str_contains($stdout, '"status":"ok"') ? 0 : 1);
