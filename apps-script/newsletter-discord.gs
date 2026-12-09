/**
 * Discord notification helper for newsletter signups.
 *
 * Setup in Google Apps Script:
 * 1. Project Settings -> Script Properties -> Add:
 *    - Name: DISCORD_WEBHOOK_URL
 *    - Value: your Discord channel webhook URL
 * 2. Call `notifyDiscord(email, timestamp)` inside your existing `handleRequest(e)`
 *    after saving the email to your Google Sheet.
 */

function notifyDiscord(email, timestamp) {
  var webhookUrl = PropertiesService.getScriptProperties().getProperty('DISCORD_WEBHOOK_URL');
  if (!webhookUrl) return;

  var payload = {
    embeds: [
      {
        title: 'New Newsletter Subscriber',
        color: 5763719,
        fields: [
          { name: 'Email', value: email, inline: false },
          { name: 'Time', value: timestamp || new Date().toISOString(), inline: false }
        ],
        footer: { text: 'Portfolio Website' }
      }
    ]
  };

  UrlFetchApp.fetch(webhookUrl, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
}
