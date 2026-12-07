<?php
/*
 * One-time setup for the Whirlpick Discord bot (private, unlinked URL).
 *
 * Paste the bot token from the Discord Developer Portal. This server then:
 *   1. reads the app's ID and public key and saves them to settings.json,
 *   2. registers the slash commands from commands.json,
 *   3. points Discord at interactions.php and sets description, tags,
 *      install settings, app icon and bot avatar.
 * The token is used for these requests only and is never saved.
 * Once set up, the page only accepts a token for the same app.
 */

declare(strict_types=1);
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');

const API  = 'https://discord.com/api/v10';
const SITE = 'https://thewhirlpick.com';

function discord(string $method, string $path, string $token, ?array $body = null): array
{
    $ch = curl_init(API . $path);
    $headers = ['Authorization: Bot ' . $token, 'User-Agent: DiscordBot (https://thewhirlpick.com, 1.0)'];
    if ($body !== null) {
        $headers[] = 'Content-Type: application/json';
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST  => $method,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 30,
    ]);
    $raw = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    return [$code, json_decode((string)$raw, true), $err ?: (string)$raw];
}

function step(array &$log, string $what, array $res): bool
{
    [$code, , $raw] = $res;
    $ok = $code >= 200 && $code < 300;
    $log[] = [$ok, $what, $ok ? 'done' : "failed (HTTP $code): " . mb_substr($raw, 0, 300)];
    return $ok;
}

$settingsFile = __DIR__ . '/settings.json';
$saved = @json_decode((string)@file_get_contents($settingsFile), true) ?: [];
$log = [];
$appId = '';

$dblLog = [];
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['dbl_token'])) {
    // discordbotlist.com: send the slash-command list (docs.discordbotlist.com/commands-list)
    $dbl = preg_replace('/^Bot\s+/i', '', trim((string)$_POST['dbl_token']));
    if (empty($saved['app_id'])) {
        $dblLog[] = [false, 'discordbotlist.com', 'set up the Discord bot first'];
    } elseif ($dbl === '') {
        $dblLog[] = [false, 'discordbotlist.com', 'empty – paste the token from your bot\'s Edit page'];
    } else {
        $ch = curl_init('https://discordbotlist.com/api/v1/bots/' . rawurlencode($saved['app_id']) . '/commands');
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => (string)file_get_contents(__DIR__ . '/commands.json'),
            CURLOPT_HTTPHEADER     => ['Authorization: Bot ' . $dbl, 'Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 30,
        ]);
        $raw = (string)curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $ok = $code >= 200 && $code < 300;
        $dblLog[] = [$ok, 'Send command list to discordbotlist.com', $ok ? 'done – reload your bot page there' : "failed (HTTP $code): " . mb_substr($raw, 0, 300)];
    }
} elseif (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    $token = trim((string)($_POST['token'] ?? ''));
    $token = preg_replace('/^Bot\s+/i', '', $token);
    if ($token === '') {
        $log[] = [false, 'Token', 'empty – paste the token from Bot → Reset Token'];
    } else {
        $res = discord('GET', '/applications/@me', $token);
        if (step($log, 'Check the token with Discord', $res)) {
            $app = $res[1];
            $appId = (string)$app['id'];
            if (!empty($saved['app_id']) && $saved['app_id'] !== $appId) {
                $log[] = [false, 'Safety check', 'this website is already connected to a different Discord app; nothing was changed'];
            } else {
                $ok = @file_put_contents($settingsFile, json_encode(['app_id' => $appId, 'public_key' => (string)$app['verify_key']], JSON_PRETTY_PRINT)) !== false;
                $log[] = [$ok, 'Save app ID and public key on the website', $ok ? 'done' : 'failed – the folder is not writable'];

                $cmds = json_decode((string)file_get_contents(__DIR__ . '/commands.json'), true);
                step($log, 'Register slash commands (/spin /yesno /teams /number /truth-or-dare /help)',
                    discord('PUT', "/applications/$appId/commands", $token, $cmds));

                $connected = step($log, 'Connect Discord to thewhirlpick.com/discord-bot/interactions.php', discord('PATCH', '/applications/@me', $token, [
                    'interactions_endpoint_url' => SITE . '/discord-bot/interactions.php',
                ]));
                if (!$connected) {
                    $debug = trim(implode('', array_slice(@file(__DIR__ . '/debug.log') ?: [], -6)));
                    $log[] = [false, 'What the bot saw', $debug !== '' ? $debug : 'no request from Discord reached interactions.php (blocked before PHP)'];
                }
                step($log, 'Set description and tags', discord('PATCH', '/applications/@me', $token, [
                    'description' => "Spin a wheel, pick random winners, make fair teams, answer yes or no and play truth or dare – free, no sign-up.\n\nMore wheels: https://thewhirlpick.com/",
                    'tags' => ['spin wheel', 'random picker', 'giveaway', 'teams', 'fun'],
                ]));
                $png = @file_get_contents(dirname(__DIR__) . '/icon-512.png');
                if ($png !== false) {
                    $uri = 'data:image/png;base64,' . base64_encode($png);
                    step($log, 'Set the app icon', discord('PATCH', '/applications/@me', $token, ['icon' => $uri]));
                    step($log, 'Set the bot picture', discord('PATCH', '/users/@me', $token, ['avatar' => $uri]));
                }
            }
        }
    }
}
$sodium = function_exists('sodium_crypto_sign_verify_detached') ? 'native' : 'built-in fallback';
$allOk = $log && !in_array(false, array_column($log, 0), true);
$h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Whirlpick Discord bot – setup</title>
<style>
body{font:16px/1.5 system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 16px;color:#1f2937}
h1{font-size:1.5rem}input[type=password]{width:100%;padding:12px;font-size:16px;border:1px solid #d1d5db;border-radius:10px;box-sizing:border-box}
button,.btn{display:inline-block;margin-top:12px;padding:12px 20px;border:0;border-radius:999px;background:#6d28d9;color:#fff;font-weight:700;font-size:16px;cursor:pointer;text-decoration:none}
li{margin:6px 0}.ok{color:#15803d}.bad{color:#b91c1c}.box{background:#f3f4f6;border-radius:12px;padding:12px 16px;margin:16px 0}
</style>
</head>
<body>
<h1>Whirlpick Discord bot – setup</h1>
<p style="color:#6b7280;font-size:13px">PHP <?= $h(PHP_VERSION) ?> · signature check: <?= $h($sodium) ?> · mbstring: <?= extension_loaded('mbstring') ? 'yes' : 'no' ?> · curl: <?= extension_loaded('curl') ? 'yes' : 'no' ?></p>
<?php if ($log): ?>
  <div class="box"><ul>
  <?php foreach ($log as [$ok, $what, $msg]): ?>
    <li class="<?= $ok ? 'ok' : 'bad' ?>"><?= $ok ? '✔' : '✘' ?> <?= $h($what) ?>: <?= nl2br($h($msg)) ?></li>
  <?php endforeach; ?>
  </ul></div>
  <?php if ($allOk): ?>
    <p><strong>All done!</strong> The bot is live. Add it to a server and type <code>/spin</code>:</p>
    <p><a class="btn" href="https://discord.com/oauth2/authorize?client_id=<?= $h($appId) ?>&amp;scope=applications.commands">Add Whirlpick to Discord</a></p>
    <p>Public page for the bot: <a href="<?= SITE ?>/discord-bot/"><?= SITE ?>/discord-bot/</a></p>
  <?php endif; ?>
<?php endif; ?>
<?php if (!$allOk): ?>
  <form method="post" autocomplete="off">
    <p>Paste your bot token (Discord Developer Portal → your app → <strong>Bot</strong> → <strong>Reset Token</strong> → <strong>Copy</strong>), then click the button. The token is only sent to Discord and is not saved.</p>
    <input type="password" name="token" placeholder="Bot token" required>
    <button type="submit">Set up the bot</button>
  </form>
<?php endif; ?>
<?php if (!empty($saved['app_id'])): ?>
<h2 style="font-size:1.1rem;margin-top:40px">discordbotlist.com command list</h2>
<?php if ($dblLog): ?><div class="box"><ul>
  <?php foreach ($dblLog as [$ok, $what, $msg]): ?>
    <li class="<?= $ok ? 'ok' : 'bad' ?>"><?= $ok ? '✔' : '✘' ?> <?= $h($what) ?>: <?= $h($msg) ?></li>
  <?php endforeach; ?>
</ul></div><?php endif; ?>
<form method="post" autocomplete="off">
  <p>Paste the token from your bot's <strong>Edit</strong> page on discordbotlist.com, then click the button. It is only sent to discordbotlist.com and is not saved.</p>
  <input type="password" name="dbl_token" placeholder="discordbotlist.com token" required>
  <button type="submit">Send commands to discordbotlist.com</button>
</form>
<?php endif; ?>
<?php $recent = array_slice(@file(__DIR__ . '/debug.log') ?: [], -10); if ($recent): ?>
<h2 style="font-size:1rem;margin-top:32px">Last requests from Discord</h2>
<pre style="background:#f3f4f6;padding:12px;border-radius:8px;white-space:pre-wrap;font-size:12px"><?= $h(implode('', $recent)) ?></pre>
<?php endif; ?>
</body>
</html>
