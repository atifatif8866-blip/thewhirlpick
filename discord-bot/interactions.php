<?php
/*
 * Whirlpick Discord bot – interactions endpoint.
 *
 * Discord sends every slash command to this URL as an HTTP POST
 * (https://thewhirlpick.com/discord-bot/interactions.php). No server process or
 * gateway connection is needed: plain PHP on the existing Hostinger hosting.
 *
 * Commands: /spin /yesno /teams /number /truth-or-dare /help
 * Every answer has a "Spin again" button and a link to the same wheel on
 * thewhirlpick.com.
 */

declare(strict_types=1);

require __DIR__ . '/config.php';   // WHIRLPICK_DISCORD_PUBLIC_KEY, WHIRLPICK_DISCORD_APP_ID

const SITE        = 'https://thewhirlpick.com';
const BRAND_COLOR = 0x6d28d9;
const MAX_ENTRIES = 100;
const MAX_LABEL   = 80;
const MAX_WEIGHT  = 100;

// ---------------------------------------------------------------- transport

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    header('Location: ' . SITE . '/discord-bot/', true, 302);
    exit;
}

$body = file_get_contents('php://input') ?: '';
$sig  = $_SERVER['HTTP_X_SIGNATURE_ED25519'] ?? '';
$ts   = $_SERVER['HTTP_X_SIGNATURE_TIMESTAMP'] ?? '';

if (!verify_request($body, $sig, $ts)) {
    http_response_code(401);
    header('Content-Type: text/plain');
    echo 'invalid request signature';
    exit;
}

$in = json_decode($body, true);
if (!is_array($in)) {
    http_response_code(400);
    exit;
}

try {
    $out = handle($in);
} catch (Throwable $e) {
    debug_log('ERROR ' . get_class($e) . ': ' . $e->getMessage() . ' (line ' . $e->getLine() . ')', $body);
    $out = ['type' => 4, 'data' => ['content' => 'Sorry, something went wrong. Please try again in a minute.', 'flags' => 64]];
}
respond($out);

function verify_request(string $body, string $sig, string $ts): bool
{
    $key = WHIRLPICK_DISCORD_PUBLIC_KEY;
    $why = 'ok';
    if ($key === '') {
        $why = 'no public key saved yet';
    } elseif ($sig === '' || $ts === '') {
        $why = 'signature headers missing';
    } elseif (!ctype_xdigit($sig) || strlen($sig) !== 128 || !ctype_xdigit($key) || strlen($key) !== 64) {
        $why = 'malformed signature or key';
    } else {
        try {
            if (function_exists('sodium_crypto_sign_verify_detached')) {
                $ok = sodium_crypto_sign_verify_detached(hex2bin($sig), $ts . $body, hex2bin($key));
                $lib = 'native sodium';
            } else {
                // hosting without the sodium extension: pure-PHP fallback
                require_once __DIR__ . '/vendor/sodium_compat/autoload.php';
                ParagonIE_Sodium_Compat::$disableFallbackForUnitTests = true;   // always use the pure-PHP code here
                $ok = ParagonIE_Sodium_Compat::crypto_sign_verify_detached(hex2bin($sig), $ts . $body, hex2bin($key));
                $lib = 'sodium_compat';
            }
            $why = ($ok ? 'valid' : 'invalid') . " signature ($lib)";
        } catch (Throwable $e) {
            $ok = false;
            $why = 'verify error: ' . $e->getMessage();
        }
    }
    debug_log($why, $body);
    return $why !== 'ok' && strpos($why, 'valid signature') === 0;
}

/** keeps the last 30 requests (no message content) so the setup page can show what happened */
function debug_log(string $why, string $body): void
{
    $file = __DIR__ . '/debug.log';
    $type = json_decode($body, true)['type'] ?? '?';
    $line = gmdate('Y-m-d H:i:s') . " type=$type $why | PHP " . PHP_VERSION . "\n";
    $old = @file($file) ?: [];
    @file_put_contents($file, implode('', array_slice($old, -29)) . $line);
}

function respond(array $payload): void
{
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// ---------------------------------------------------------------- routing

function handle(array $in): array
{
    $type = (int)($in['type'] ?? 0);
    if ($type === 1) {                              // PING (endpoint check)
        return ['type' => 1];
    }
    $who = user_name($in);
    if ($type === 2) {                              // slash command
        $name = (string)($in['data']['name'] ?? '');
        $opts = [];
        foreach ($in['data']['options'] ?? [] as $o) {
            $opts[$o['name']] = $o['value'];
        }
        return ['type' => 4, 'data' => run_command($name, $opts, $who)];
    }
    if ($type === 3) {                              // button press
        $id = (string)($in['data']['custom_id'] ?? '');
        $data = respin($id, $in['message'] ?? [], $who);
        return $data ? ['type' => 4, 'data' => $data] : ['type' => 6];
    }
    return ['type' => 4, 'data' => ['content' => 'Unknown request.', 'flags' => 64]];
}

function run_command(string $name, array $o, string $who): array
{
    switch ($name) {
        case 'spin':
            $entries = parse_entries((string)($o['entries'] ?? ''));
            if (count($entries) < 2) {
                return ephemeral("Give me at least 2 entries, separated by commas.\nExample: `/spin entries: Pizza, Burger, Sushi`\nAdd `*3` after an entry to make it 3× more likely, for example `Grand prize *1, Try again *5`.");
            }
            $title = clip(trim((string)($o['title'] ?? '')), 60);
            $winners = max(1, min(10, (int)($o['winners'] ?? 1)));
            return spin_result($entries, $title, $winners, $who);
        case 'yesno':
            return yesno_result(clip(trim((string)($o['question'] ?? '')), 200), !empty($o['maybe']), $who);
        case 'teams':
            $names = array_map(fn($e) => $e['label'], parse_entries((string)($o['names'] ?? '')));
            $n = max(2, min(10, (int)($o['teams'] ?? 2)));
            if (count($names) < $n) {
                return ephemeral("I need at least $n names to make $n teams.\nExample: `/teams names: Ali, Sara, Omar, Lina teams: 2`");
            }
            return teams_result($names, $n, $who);
        case 'number':
            $min = (int)($o['min'] ?? 1);
            $max = (int)($o['max'] ?? 100);
            if ($min > $max) { [$min, $max] = [$max, $min]; }
            return number_result($min, $max, $who);
        case 'truth-or-dare':
            return td_result((string)($o['pick'] ?? ''), $who);
        case 'help':
        default:
            return help_message();
    }
}

// ---------------------------------------------------------------- results

function spin_result(array $entries, string $title, int $winners, string $who): array
{
    $winners = min($winners, count($entries));
    $won = pick_weighted($entries, $winners);
    $labels = array_map(fn($e) => '**' . md($e['label']) . '**', $won);
    $headline = $winners === 1 ? '🎉 The wheel landed on' : "🎉 The wheel picked $winners winners";
    $desc = "$headline\n# " . implode(', ', $labels);

    $url = wheel_url('/', ['t' => $title ?: 'Spin the Wheel', 'w' => [array_map('raw_entry', $entries)]]);
    $embed = [
        'title'       => '🎡 ' . ($title !== '' ? $title : 'Spin the Wheel'),
        'description' => $desc,
        'color'       => BRAND_COLOR,
        'fields'      => entries_fields($entries),
        'footer'      => footer($who),
    ];
    return message($embed, 'spin:' . $winners, $url, 'Open this wheel on Whirlpick');
}

function yesno_result(string $q, bool $maybe, string $who): array
{
    $opts = $maybe ? ['Yes', 'No', 'Maybe'] : ['Yes', 'No'];
    $a = $opts[random_int(0, count($opts) - 1)];
    $icon = ['Yes' => '✅', 'No' => '❌', 'Maybe' => '🤔'][$a];
    $embed = [
        'title'       => '🎡 Yes or No Wheel',
        'description' => ($q !== '' ? '> ' . md($q) . "\n" : '') . "# $icon **$a**",
        'color'       => ['Yes' => 0x16a34a, 'No' => 0xdc2626, 'Maybe' => 0xf59e0b][$a],
        'footer'      => footer($who),
    ];
    return message($embed, 'yesno:' . ($maybe ? 1 : 0), SITE . '/yes-or-no-wheel/', 'Yes or No Wheel on Whirlpick');
}

function teams_result(array $names, int $n, string $who): array
{
    shuffle_secure($names);
    $teams = array_fill(0, $n, []);
    foreach ($names as $i => $name) {
        $teams[$i % $n][] = $name;
    }
    $fields = [];
    foreach ($teams as $i => $t) {
        $fields[] = ['name' => 'Team ' . ($i + 1) . ' (' . count($t) . ')', 'value' => clip(implode("\n", array_map(fn($x) => '• ' . md($x), $t)), 1024), 'inline' => true];
    }
    $embed = [
        'title'       => '👥 Random Teams',
        'description' => count($names) . " names split into $n teams:",
        'color'       => BRAND_COLOR,
        'fields'      => $fields,
        'footer'      => footer($who),
    ];
    $url = wheel_url('/team-picker/', ['t' => 'Team Picker', 'w' => [$names]]);
    return message($embed, 'teams:' . $n, $url, 'Team Picker on Whirlpick');
}

function number_result(int $min, int $max, string $who): array
{
    $n = random_int($min, $max);
    $embed = [
        'title'       => '🔢 Random Number',
        'description' => "Between **$min** and **$max**:\n# **$n**",
        'color'       => BRAND_COLOR,
        'footer'      => footer($who),
    ];
    return message($embed, "number:$min:$max", SITE . '/random-number-wheel/', 'Number Wheel on Whirlpick');
}

function td_result(string $pick, string $who): array
{
    $truths = [
        'What is the most embarrassing song you secretly love?',
        'What is one thing you have never told anyone in this chat?',
        'Who in this server would you call first in a zombie apocalypse?',
        'What is the worst gift you have ever received?',
        'What is your most-used emoji, and why?',
        'What was your first username online?',
        'What is a weird food combo you actually enjoy?',
        'What is the last thing you searched for on the internet?',
        'What is a habit you are trying to break?',
        'Which game have you spent the most hours on?',
        'What is the funniest thing that happened to you at school or work?',
        'If you could swap lives with someone here for a day, who would it be?',
        'What is the strangest dream you remember?',
        'What is something you pretend to understand but do not?',
        'What is your guilty-pleasure TV show?',
    ];
    $dares = [
        'Change your nickname to something the group chooses for 1 hour.',
        'Send the 5th photo in your gallery (if it is safe to share).',
        'Type the next message using only emojis.',
        'Write a 4-line poem about the person above you.',
        'Use a pirate voice in voice chat for the next 3 minutes.',
        'Send a compliment to the last person who messaged.',
        'Share your current phone wallpaper.',
        'Do 10 push-ups (honour system!).',
        'Set your status to "I love spin wheels" for 30 minutes.',
        'Sing the chorus of any song in voice chat.',
        'Let the group pick your profile picture for an hour.',
        'Describe your day using only movie titles.',
        'Talk in rhymes until your next turn.',
        'Send a GIF that describes you right now.',
        'Tell a joke. If nobody laughs, do another dare.',
    ];
    $kind = $pick === 'truth' || $pick === 'dare' ? $pick : (random_int(0, 1) ? 'truth' : 'dare');
    $list = $kind === 'truth' ? $truths : $dares;
    $prompt = $list[random_int(0, count($list) - 1)];
    $embed = [
        'title'       => $kind === 'truth' ? '🔵 Truth' : '🔴 Dare',
        'description' => "# $prompt",
        'color'       => $kind === 'truth' ? 0x2563eb : 0xe11d48,
        'footer'      => footer($who),
    ];
    return message($embed, 'td:' . ($pick === 'truth' || $pick === 'dare' ? $pick : 'any'), SITE . '/truth-or-dare-wheel/', 'Truth or Dare Wheel on Whirlpick');
}

function help_message(): array
{
    $embed = [
        'title'       => '🎡 Whirlpick – spin the wheel in Discord',
        'description' => implode("\n", [
            '`/spin entries: Pizza, Burger, Sushi` – spin a wheel (add `*3` after an entry for 3× odds, `winners:` to pick more than one)',
            '`/yesno question: Should we play tonight?` – yes or no (turn on `maybe` for a third answer)',
            '`/teams names: Ali, Sara, Omar, Lina teams: 2` – split people into random teams',
            '`/number min: 1 max: 100` – random number',
            '`/truth-or-dare` – a truth or a dare',
            '',
            'Every result has a **Spin again** button and is drawn with a secure random generator. (We tested the website wheel with [9.19 million spins](' . SITE . '/spin-wheel-fairness-study/).)',
            '',
            'Want the big animated wheel for a stream or class? Use **[thewhirlpick.com](' . SITE . '/)** – free, no sign-up.',
        ]),
        'color'  => BRAND_COLOR,
        'footer' => ['text' => 'Whirlpick · thewhirlpick.com'],
    ];
    $buttons = [link_button('Open Whirlpick', SITE . '/')];
    if (WHIRLPICK_DISCORD_APP_ID !== '') {
        $buttons[] = link_button('Add to your server', SITE . '/discord-bot/invite.php');
    }
    return ['embeds' => [$embed], 'components' => [['type' => 1, 'components' => $buttons]]];
}

// ---------------------------------------------------------------- spin again

function respin(string $id, array $msg, string $who): ?array
{
    $p = explode(':', $id);
    switch ($p[0]) {
        case 'spin':
            $entries = entries_from_message($msg);
            if (count($entries) < 2) {
                return ephemeral('Could not read the entries of this wheel. Run `/spin` again.');
            }
            $title = (string)($msg['embeds'][0]['title'] ?? '');
            $title = trim(preg_replace('/^🎡\s*/u', '', $title));
            $title = $title === 'Spin the Wheel' ? '' : $title;
            return spin_result($entries, $title, max(1, min(10, (int)($p[1] ?? 1))), $who);
        case 'yesno':
            $q = '';
            if (preg_match('/^> (.+)$/mu', (string)($msg['embeds'][0]['description'] ?? ''), $m)) {
                $q = unmd($m[1]);
            }
            return yesno_result($q, ($p[1] ?? '0') === '1', $who);
        case 'teams':
            $names = [];
            foreach ($msg['embeds'][0]['fields'] ?? [] as $f) {
                foreach (explode("\n", (string)$f['value']) as $line) {
                    $line = preg_replace('/^•\s*/u', '', $line);
                    if ($line !== '') { $names[] = unmd($line); }
                }
            }
            $n = max(2, min(10, (int)($p[1] ?? 2)));
            return count($names) >= $n ? teams_result($names, $n, $who) : ephemeral('Run `/teams` again.');
        case 'number':
            return number_result((int)($p[1] ?? 1), (int)($p[2] ?? 10), $who);
        case 'td':
            return td_result(($p[1] ?? 'any') === 'any' ? '' : $p[1], $who);
    }
    return null;
}

function entries_from_message(array $msg): array
{
    // 1) the full list is in the link button's share URL (#w=…)
    foreach ($msg['components'] ?? [] as $row) {
        foreach ($row['components'] ?? [] as $c) {
            if (isset($c['url']) && preg_match('/#w=([A-Za-z0-9_-]+)/', $c['url'], $m)) {
                $d = json_decode((string)base64_decode(strtr($m[1], '-_', '+/')), true);
                if (isset($d['w'][0]) && is_array($d['w'][0])) {
                    return parse_entries(implode("\n", array_map('strval', $d['w'][0])));
                }
            }
        }
    }
    // 2) fallback: the "Entries" fields of the embed
    $field = implode("\n", array_map(fn($f) => (string)($f['value'] ?? ''), $msg['embeds'][0]['fields'] ?? []));
    $lines = [];
    foreach (explode("\n", $field) as $line) {
        if (strpos($line, '• ') !== 0) { continue; }
        $line = unmd(substr($line, strlen('• ')));
        $line = preg_replace('/ \(×(\d+(?:\.\d+)?)\)$/u', ' *$1', $line);
        $lines[] = $line;
    }
    return parse_entries(implode("\n", $lines));
}

// ---------------------------------------------------------------- helpers

/** "Pizza, Burger *3" or one per line -> [['label'=>'Pizza','w'=>1], ...] */
function parse_entries(string $text): array
{
    $parts = preg_split(strpos($text, "\n") !== false ? '/\n/' : '/[,;|]/', $text);
    $out = [];
    foreach ($parts as $p) {
        $p = trim(preg_replace('/\s+/u', ' ', $p));
        if ($p === '') { continue; }
        $w = 1.0;
        if (preg_match('/^(.*?)\s*\*\s*(\d+(?:\.\d+)?)$/u', $p, $m) && $m[1] !== '' && (float)$m[2] > 0) {
            $p = $m[1];
            $w = min(MAX_WEIGHT, (float)$m[2]);
        }
        $out[] = ['label' => clip($p, MAX_LABEL), 'w' => $w];
        if (count($out) >= MAX_ENTRIES) { break; }
    }
    return $out;
}

function raw_entry(array $e): string
{
    return $e['w'] == 1 ? $e['label'] : $e['label'] . ' *' . fmt_num($e['w']);
}

function fmt_num(float $n): string
{
    return rtrim(rtrim(number_format($n, 2, '.', ''), '0'), '.');
}

/** draw $k different entries, each with probability proportional to its weight */
function pick_weighted(array $entries, int $k): array
{
    $won = [];
    for ($i = 0; $i < $k && $entries; $i++) {
        $total = array_sum(array_column($entries, 'w'));
        $r = random_int(0, PHP_INT_MAX - 1) / PHP_INT_MAX * $total;
        foreach ($entries as $idx => $e) {
            $r -= $e['w'];
            if ($r < 0 || $idx === array_key_last($entries)) {
                $won[] = $e;
                unset($entries[$idx]);
                $entries = array_values($entries);
                break;
            }
        }
    }
    return $won;
}

function shuffle_secure(array &$a): void
{
    for ($i = count($a) - 1; $i > 0; $i--) {
        $j = random_int(0, $i);
        [$a[$i], $a[$j]] = [$a[$j], $a[$i]];
    }
}

/** the entries as embed fields (up to 5 × 1024 characters), so "Spin again" can read them back */
function entries_fields(array $entries): array
{
    $fields = [];
    $lines = [];
    $len = 0;
    foreach ($entries as $i => $e) {
        $line = '• ' . md($e['label']) . ($e['w'] != 1 ? ' (×' . fmt_num($e['w']) . ')' : '');
        if ($len + u_len($line) + 1 > 1024) {
            $fields[] = $lines;
            $lines = [];
            $len = 0;
            if (count($fields) === 5) {
                $fields[4][] = '…and ' . (count($entries) - $i) . ' more';
                break;
            }
        }
        $lines[] = $line;
        $len += u_len($line) + 1;
    }
    if ($lines && count($fields) < 5) {
        $fields[] = $lines;
    }
    $out = [];
    foreach ($fields as $k => $f) {
        $out[] = ['name' => $k === 0 ? 'Entries (' . count($entries) . ')' : "\u{200b}", 'value' => u_sub(implode("\n", $f), 0, 1024)];
    }
    return $out;
}

/** link to the same wheel on the site; Discord allows 512 characters in a button URL */
function wheel_url(string $path, array $data): string
{
    $hash = rtrim(strtr(base64_encode(json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)), '+/', '-_'), '=');
    $url = SITE . $path . '?utm_source=discord&utm_medium=bot#w=' . $hash;
    return strlen($url) <= 512 ? $url : SITE . $path . '?utm_source=discord&utm_medium=bot';
}

function message(array $embed, string $againId, string $url, string $label): array
{
    return [
        'embeds'     => [$embed],
        'components' => [[
            'type'       => 1,
            'components' => [
                ['type' => 2, 'style' => 1, 'label' => 'Spin again', 'emoji' => ['name' => '🔄'], 'custom_id' => $againId],
                link_button($label, $url),
            ],
        ]],
        'allowed_mentions' => ['parse' => []],
    ];
}

function link_button(string $label, string $url): array
{
    return ['type' => 2, 'style' => 5, 'label' => $label, 'url' => $url];
}

function ephemeral(string $text): array
{
    return ['content' => $text, 'flags' => 64, 'allowed_mentions' => ['parse' => []]];
}

function footer(string $who): array
{
    return ['text' => ($who !== '' ? "Spun by $who · " : '') . 'Whirlpick · thewhirlpick.com'];
}

function user_name(array $in): string
{
    $u = $in['member']['user'] ?? $in['user'] ?? [];
    return clip((string)($in['member']['nick'] ?? $u['global_name'] ?? $u['username'] ?? ''), 40);
}

function clip(string $s, int $max): string
{
    return u_len($s) > $max ? u_sub($s, 0, $max - 1) . '…' : $s;
}

/** UTF-8 length/substring that also work on hosting without the mbstring extension */
function u_len(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : (int)preg_match_all('/./us', $s);
}

function u_sub(string $s, int $start, int $len): string
{
    if (function_exists('mb_substr')) {
        return mb_substr($s, $start, $len, 'UTF-8');
    }
    preg_match_all('/./us', $s, $m);
    return implode('', array_slice($m[0], $start, $len));
}

/** escape Discord markdown */
function md(string $s): string
{
    return preg_replace('/([\\\\*_~`|>#\[\]()-])/u', '\\\\$1', $s);
}

function unmd(string $s): string
{
    return preg_replace('/\\\\(.)/u', '$1', $s);
}
