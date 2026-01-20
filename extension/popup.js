// ===== popup.js =====
// Gmail Scanner Chrome Extension with UI

/***********************
 * KEYWORD RULES
 ***********************/
const INTERVIEW_KEYWORDS = [
  "interview",
  "next round",
  "schedule",
  "technical",
  "call",
  "assessment",
  "onsite",
  "screening",
  "meet",
  "discussion"
];

const REJECTION_KEYWORDS = [
  "unfortunately",
  "regret to inform",
  "not moving forward",
  "other candidates",
  "position has been filled",
  "declined",
  "rejected",
  "we will not be proceeding"
];

/***********************
 * CLASSIFIER
 ***********************/
function classifyEmail(text) {
  const content = text.toLowerCase();

  for (let word of INTERVIEW_KEYWORDS) {
    if (content.includes(word)) return "Interview";
  }

  for (let word of REJECTION_KEYWORDS) {
    if (content.includes(word)) return "Rejection";
  }

  return "Neutral";
}

/***********************
 * GMAIL API HELPERS
 ***********************/
async function fetchEmails(token) {
  const res = await fetch(
    "https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=15",
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await res.json();
  return data.messages || [];
}

async function fetchEmailDetails(token, messageId) {
  const res = await fetch(
    `https://www.googleapis.com/gmail/v1/users/me/messages/${messageId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return await res.json();
}

function getHeader(headers, name) {
  const header = headers.find((h) => h.name === name);
  return header ? header.value : "";
}

/***********************
 * UI ELEMENTS
 ***********************/
const interviewCountEl = document.getElementById("interviewCount");
const rejectionCountEl = document.getElementById("rejectionCount");
const neutralCountEl = document.getElementById("neutralCount");
const emailListEl = document.getElementById("emailList");

/***********************
 * MAIN CLICK HANDLER
 ***********************/
document.getElementById("scanBtn").addEventListener("click", () => {
  console.clear();
  console.log("🔍 Scanning emails...");

  // Clear UI
  emailListEl.innerHTML = "";
  interviewCountEl.textContent = "0";
  rejectionCountEl.textContent = "0";
  neutralCountEl.textContent = "0";

  chrome.identity.getAuthToken({ interactive: true }, async (token) => {
    if (chrome.runtime.lastError) {
      console.error("Auth error:", chrome.runtime.lastError);
      return;
    }

    console.log("✅ OAuth token received");

    const messages = await fetchEmails(token);
    console.log(`📨 Found ${messages.length} emails`);

    let counts = {
      Interview: 0,
      Rejection: 0,
      Neutral: 0
    };

    for (let msg of messages) {
      const details = await fetchEmailDetails(token, msg.id);
      const headers = details.payload.headers;

      const subject = getHeader(headers, "Subject");
      const from = getHeader(headers, "From");

      const category = classifyEmail(`${subject} ${from}`);
      counts[category]++;

      // Add to popup UI
      const li = document.createElement("li");
      li.textContent = `[${category}] ${subject}`;
      emailListEl.appendChild(li);

      console.log(`📧 [${category}] ${subject}`);
    }

    // Update counts in popup
    interviewCountEl.textContent = counts.Interview;
    rejectionCountEl.textContent = counts.Rejection;
    neutralCountEl.textContent = counts.Neutral;

    console.log("📊 Summary:", counts);
  });
});
