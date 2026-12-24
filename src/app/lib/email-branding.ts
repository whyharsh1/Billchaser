const BILLCHASER_LOGO_URL = "https://www.billchaser.net/billchaser-email-logo.jpg";
const BILLCHASER_HOME_URL = "https://www.billchaser.net";

/**
 * Wrap reminder content in a simple, email-client-friendly BillChaser layout.
 * Uses table markup and inline styles for compatibility with Gmail and Outlook.
 */
export function renderBillChaserEmail(content: string) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>BillChaser payment reminder</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f5f7fb;font-family:Arial,Helvetica,sans-serif;color:#20242c;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;background-color:#f5f7fb;">
      <tr>
        <td align="center" style="padding:28px 14px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e7eaf0;border-radius:14px;">
            <tr>
              <td style="padding:24px 28px 18px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td valign="middle" style="padding-right:12px;">
                      <a href="${BILLCHASER_HOME_URL}" style="text-decoration:none;">
                        <img src="${BILLCHASER_LOGO_URL}" width="112" height="86" alt="BillChaser" style="display:block;width:112px;height:86px;object-fit:contain;border:0;outline:none;text-decoration:none;">
                      </a>
                    </td>
                    <td valign="middle">
                      <div style="font-size:21px;line-height:26px;font-weight:700;letter-spacing:-0.4px;color:#171a21;">BillChaser</div>
                      <div style="margin-top:3px;font-size:12px;line-height:18px;color:#737b89;">Automated invoice reminders</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 28px;">
                <div style="height:1px;background-color:#e9edf3;font-size:1px;line-height:1px;">&nbsp;</div>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 28px 30px;font-size:15px;line-height:1.7;color:#333b48;">
                ${content}
              </td>
            </tr>
            <tr>
              <td style="padding:17px 28px 20px;border-top:1px solid #edf0f4;text-align:center;font-size:12px;line-height:18px;color:#89919e;">
                Sent with <a href="${BILLCHASER_HOME_URL}" style="color:#2876d2;text-decoration:none;font-weight:600;">BillChaser</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
