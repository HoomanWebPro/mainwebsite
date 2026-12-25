<?php
/**
 * DrWebPro | api/contact.php
 * FA: دریافت فرم تماس روی هاست اشتراکی PHP و ارسال ایمیل؛ قراردادش با سرور Node یکسان است.
 * EN: Contact endpoint for PHP shared hosting; same contract as the Node API.
 */
const MAIL_TO = 'hooman.salehy@gmail.com';
const MAX_PER_HOUR = 5;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// پاسخ JSON و پایان
function reply($code, $error = '') {
  http_response_code($code);
  echo json_encode($error === '' ? ['ok' => true] : ['ok' => false, 'error' => $error]);
  exit;
}
// طول متن فارسی بدون نیاز به mbstring
function len($s) { return (int) preg_match_all('/./us', $s); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(405, 'invalid');
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
  header('Content-Type: text/plain; charset=utf-8');
  http_response_code(415);
  exit('جاوااسکریپت را فعال کنید یا ایمیل بزنید / Enable JavaScript or email: ' . MAIL_TO);
}
// فقط درخواست از همین دامنه
$host = $_SERVER['HTTP_HOST'] ?? '';
if (!empty($_SERVER['HTTP_ORIGIN'])) {
  $o = parse_url($_SERVER['HTTP_ORIGIN']);
  $from = ($o['host'] ?? '') . (isset($o['port']) ? ':' . $o['port'] : '');
  if (strcasecmp($from, $host) !== 0) reply(403, 'invalid');
}
$raw = file_get_contents('php://input', false, null, 0, 20481);
if (strlen($raw) > 20480) reply(413, 'invalid');
$d = json_decode($raw, true);
if (!is_array($d)) reply(400, 'invalid');

$str = function ($k) use ($d) { return isset($d[$k]) && is_string($d[$k]) ? trim($d[$k]) : ''; };
$line = function ($k) use ($str) { return preg_replace('/[\r\n\t]+/', ' ', $str($k)); }; // ضد تزریق سرآیند

if ($str('company') !== '') reply(200);   // تله‌ی اسپم
$name = $line('name'); $contact = $line('contact'); $type = $line('type'); $message = $str('message');
$isMail = (bool) preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $contact);
if ($name === '' || len($name) > 80 || len($contact) < 5 || len($contact) > 120
    || (strpos($contact, '@') > 0 && !$isMail) || len($message) < 15 || len($message) > 3000
    || ($d['consent'] ?? false) !== true
    || !in_array($type, ['', 'web', 'seo', 'windows', 'it', 'training', 'other'], true)
    || !is_numeric($d['t'] ?? null) || $d['t'] < 3) reply(422, 'invalid');

// محدودیت ارسال با فایل موقت
$fp = @fopen(sys_get_temp_dir() . '/dwp-rate-' . md5(($_SERVER['REMOTE_ADDR'] ?? '') . __DIR__), 'c+');
if ($fp && flock($fp, LOCK_EX)) {
  $hits = array_filter(explode("\n", stream_get_contents($fp)), function ($t) { return (int) $t > time() - 3600; });
  if (count($hits) >= MAX_PER_HOUR) reply(429, 'rate');
  $hits[] = time();
  ftruncate($fp, 0); rewind($fp); fwrite($fp, implode("\n", $hits)); fclose($fp);
}

$domain = preg_replace(['/:\d+$/', '/^www\./', '/[^a-z0-9.\-]/i'], '', $host);
$headers = ["From: DrWebPro <no-reply@$domain>", 'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit'];
if ($isMail) $headers[] = "Reply-To: $contact";
$subject = '=?UTF-8?B?' . base64_encode("درخواست جدید از DrWebPro: $name") . '?=';
$body = "Name: $name\nContact: $contact\nType: $type\nLang: " . $line('lang') . "\nPage: " . $line('page')
  . "\n\n$message\n\nCampaign: " . json_encode($d['campaign'] ?? [], JSON_UNESCAPED_UNICODE);

mail(MAIL_TO, $subject, $body, implode("\r\n", $headers)) ? reply(200) : reply(500, 'server');
