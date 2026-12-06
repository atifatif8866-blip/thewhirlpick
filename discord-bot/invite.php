<?php
// "Add to Discord" link: sends people to Discord's install page for the Whirlpick app.
require __DIR__ . '/config.php';
$to = WHIRLPICK_DISCORD_APP_ID !== ''
    ? 'https://discord.com/oauth2/authorize?client_id=' . rawurlencode(WHIRLPICK_DISCORD_APP_ID) . '&scope=applications.commands'
    : 'https://thewhirlpick.com/discord-bot/';
header('Cache-Control: no-store');
header('Location: ' . $to, true, 302);
