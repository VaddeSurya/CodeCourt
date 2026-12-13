const config = require("../config")
const https = require("https")
const frontendUrl = config.frontendUrl

function sendBrevoEmail(to, subject, htmlContent) {
  return new Promise((resolve, reject) => {
    if (!config.brevo.apiKey) {
      console.log("Brevo API key not set, skipping email to", to)
      return resolve(false)
    }
    const data = JSON.stringify({
      sender: { email: config.brevo.senderEmail, name: config.brevo.senderName },
      to: [{ email: to }],
      subject,
      htmlContent
    })
    const options = {
      hostname: "api.brevo.com",
      path: "/v3/smtp/email",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": config.brevo.apiKey,
        "Content-Length": Buffer.byteLength(data)
      }
    }
    const req = https.request(options, (res) => {
      let body = ""
      res.on("data", chunk => body += chunk)
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log("Email sent to " + to + ": " + subject)
          resolve(true)
        } else {
          console.error("Email failed to " + to + ":", body)
          resolve(false)
        }
      })
    })
    req.on("error", (err) => { console.error("Email error:", err.message); resolve(false) })
    req.write(data)
    req.end()
  })
}

function emailTemplate(title, body) {
  return '<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid lightgray;border-radius:8px;overflow:hidden">' +
    '<div style="background:darkslateblue;color:white;padding:20px;text-align:center"><h1 style="margin:0">CodeCourt</h1></div>' +
    '<div style="padding:30px">' + body + '</div>' +
    '<div style="padding:15px;text-align:center;color:darkgray;font-size:12px">CodeCourt - Online Coding Assessment Platform</div></div>'
}

function emailButton(text, path) {
  return '<div style="text-align:center;margin:30px 0"><a href="' + frontendUrl + path + '" style="background:royalblue;color:white;padding:12px 30px;border-radius:6px;text-decoration:none;font-weight:bold">' + text + '</a></div>'
}

async function sendAssessmentInvite(email, assessmentTitle, orgName) {
  return sendBrevoEmail(email,
    "You're invited to \"" + assessmentTitle + "\" on CodeCourt",
    emailTemplate("You've been invited!",
      '<h2 style="color:black">You\'ve been invited!</h2>' +
      '<p style="color:gray;font-size:16px">You have been invited to take the assessment <strong>"' + assessmentTitle + '"</strong> by <strong>' + orgName + '</strong>.</p>' +
      emailButton("View Assessment", "/my-assessments") +
      '<p style="color:darkgray;font-size:14px">Log in with your CodeCourt account to start.</p>'))
}

async function sendOrgInvite(email, orgName, role) {
  return sendBrevoEmail(email,
    "You've been added to \"" + orgName + "\" on CodeCourt",
    emailTemplate("Welcome!",
      '<h2 style="color:black">Welcome to ' + orgName + '!</h2>' +
      '<p style="color:gray;font-size:16px">You have been added as <strong>' + role + '</strong> in <strong>"' + orgName + '"</strong>.</p>' +
      emailButton("View Organisation", "/orgs")))
}

async function sendResultsReady(email, assessmentTitle) {
  return sendBrevoEmail(email,
    "Your results for \"" + assessmentTitle + "\" are ready",
    emailTemplate("Results Available",
      '<h2 style="color:black">Results Available</h2>' +
      '<p style="color:gray;font-size:16px">Your results for <strong>"' + assessmentTitle + '"</strong> are now available.</p>' +
      emailButton("View Results", "/my-assessments")))
}

async function sendWelcome(email, name) {
  return sendBrevoEmail(email,
    "Welcome to CodeCourt!",
    emailTemplate("Welcome!",
      '<h2 style="color:black">Welcome, ' + name + '!</h2>' +
      '<p style="color:gray;font-size:16px">Your account has been created successfully. Start practicing coding problems and take assessments.</p>' +
      emailButton("Start Coding", "")))
}

async function sendAssessmentClosed(email, assessmentTitle) {
  return sendBrevoEmail(email,
    "Assessment '" + assessmentTitle + "' has been closed",
    emailTemplate("Assessment Closed",
      '<h2 style="color:black">Assessment Closed</h2>' +
      '<p style="color:gray;font-size:16px">The assessment <strong>"' + assessmentTitle + '"</strong> has been closed. No more submissions are accepted.</p>' +
      emailButton("View My Assessments", "/my-assessments")))
}

module.exports = { sendBrevoEmail, sendWelcome, sendAssessmentClosed, sendAssessmentInvite, sendOrgInvite, sendResultsReady, sendPasswordReset }

async function sendPasswordReset(email, name, token) {
  var resetUrl = frontendUrl + "/reset-password?token=" + token
  return sendBrevoEmail(email,
    "Reset your CodeCourt password",
    emailTemplate("Reset Password",
      '<h2 style="color:black">Hi ' + name + ',</h2>' +
      '<p style="color:gray;font-size:16px">You requested a password reset. Click the button below to set a new password. This link expires in 1 hour.</p>' +
      '<div style="text-align:center;margin:30px 0"><a href="' + resetUrl + '" style="background:royalblue;color:white;padding:12px 30px;border-radius:6px;text-decoration:none;font-weight:bold">Reset Password</a></div>' +
      '<p style="color:darkgray;font-size:12px">If you didn\'t request this, ignore this email.</p>'))
}
