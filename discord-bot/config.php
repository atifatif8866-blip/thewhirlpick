<?php
// Whirlpick Discord bot settings. Both values are public (shown in the Discord
// Developer Portal and in the invite link); the bot token is never stored.
// The one-time setup page saves them to settings.json on the server (not in Git).
$__whirlpick_saved = @json_decode((string)@file_get_contents(__DIR__ . '/settings.json'), true) ?: [];
define('WHIRLPICK_DISCORD_APP_ID', (string)($__whirlpick_saved['app_id'] ?? ''));
define('WHIRLPICK_DISCORD_PUBLIC_KEY', (string)($__whirlpick_saved['public_key'] ?? ''));
unset($__whirlpick_saved);
