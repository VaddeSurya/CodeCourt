const config = require("../config")
const https = require("https")

function sendBrevoEmail(to, subject, htmlContent) {
  return new Promise((resolve, reject) => {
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
          console.log(`Email sent to ${to}: ${subject}`)
          resolve(true)
        } else {
          console.error(`Email failed to ${to}:`, body)
          resolve(false)
        }
      })
    })

    req.on("error", (err) => { console.error(`Email error:`, err.message); resolve(false) })
    req.write(data)
    req.end()
  })
}

async function sendAssessmentInvite(email, assessmentTitle, orgName) {
  const subject = `You're invited to "${assessmentTitle}" on CodeCourt`
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid lightgray; border-radius: 8px; overflow: hidden;">
      <div style="background: darkslateblue; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">CodeCourt</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: black;">You've been invited!</h2>
        <p style="color: gray; font-size: 16px;">You have been invited to take the assessment <strong>"${assessmentTitle}"</strong> by <strong>${orgName}</strong>.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="http://localhost:5173/my-assessments" style="background: royalblue; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: bold;">View Assessment</a>
        </div>
        <p style="color: darkgray; font-size: 14px;">Log in with your CodeCourt account to start.</p>
      </div>
      <div style="padding: 15px; text-align: center; color: darkgray; font-size: 12px;">CodeCourt - Online Coding Assessment Platform</div>
    </div>`
  return sendBrevoEmail(email, subject, html)
}

async function sendOrgInvite(email, orgName, role) {
  const subject = `You've been added to "${orgName}" on CodeCourt`
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid lightgray; border-radius: 8px; overflow: hidden;">
      <div style="background: darkslateblue; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">CodeCourt</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: black;">Welcome to ${orgName}!</h2>
        <p style="color: gray; font-size: 16px;">You have been added as <strong>${role}</strong> in <strong>"${orgName}"</strong>.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="http://localhost:5173/orgs" style="background: royalblue; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: bold;">View Organisation</a>
        </div>
      </div>
      <div style="padding: 15px; text-align: center; color: darkgray; font-size: 12px;">CodeCourt - Online Coding Assessment Platform</div>
    </div>`
  return sendBrevoEmail(email, subject, html)
}

async function sendResultsReady(email, assessmentTitle) {
  const subject = `Your results for "${assessmentTitle}" are ready`
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid lightgray; border-radius: 8px; overflow: hidden;">
      <div style="background: darkslateblue; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">CodeCourt</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: black;">Results Available</h2>
        <p style="color: gray; font-size: 16px;">Your results for <strong>"${assessmentTitle}"</strong> are now available.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="http://localhost:5173/my-assessments" style="background: royalblue; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: bold;">View Results</a>
        </div>
      </div>
      <div style="padding: 15px; text-align: center; color: darkgray; font-size: 12px;">CodeCourt - Online Coding Assessment Platform</div>
    </div>`
  return sendBrevoEmail(email, subject, html)
}

async function sendWelcome(email, name) {
  const subject = "Welcome to CodeCourt!"
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid lightgray; border-radius: 8px; overflow: hidden;">
      <div style="background: darkslateblue; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">CodeCourt</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: black;">Welcome, ${name}!</h2>
        <p style="color: gray; font-size: 16px;">Your account has been created successfully. Start practicing coding problems and take assessments.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="http://localhost:5173" style="background: royalblue; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: bold;">Start Coding</a>
        </div>
      </div>
      <div style="padding: 15px; text-align: center; color: darkgray; font-size: 12px;">CodeCourt - Online Coding Assessment Platform</div>
    </div>`
  return sendBrevoEmail(email, subject, html)
}

async function sendAssessmentClosed(email, assessmentTitle) {
  const subject = "Assessment '" + assessmentTitle + "' has been closed"
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid lightgray; border-radius: 8px; overflow: hidden;">
      <div style="background: darkslateblue; color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0;">CodeCourt</h1>
      </div>
      <div style="padding: 30px;">
        <h2 style="color: black;">Assessment Closed</h2>
        <p style="color: gray; font-size: 16px;">The assessment <strong>"${assessmentTitle}"</strong> has been closed. No more submissions are accepted.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="http://localhost:5173/my-assessments" style="background: royalblue; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: bold;">View My Assessments</a>
        </div>
      </div>
      <div style="padding: 15px; text-align: center; color: darkgray; font-size: 12px;">CodeCourt - Online Coding Assessment Platform</div>
    </div>`
  return sendBrevoEmail(email, subject, html)
}

module.exports = { sendBrevoEmail, sendWelcome, sendAssessmentClosed, sendAssessmentInvite, sendOrgInvite, sendResultsReady }
