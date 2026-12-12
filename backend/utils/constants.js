module.exports = {
  ROLES: { OWNER: "owner", AUTHOR: "author", REVIEWER: "reviewer" },
  ASSESSMENT_STATUS: { DRAFT: "draft", PUBLISHED: "published", CLOSED: "closed" },
  QUESTION_STATUS: { DRAFT: "draft", PUBLISHED: "published", RETIRED: "retired" },
  SUBMISSION_STATUS: { QUEUED: "queued", ACCEPTED: "accepted", WRONG_ANSWER: "wrong_answer", ERROR: "error", TIME_LIMIT: "time_limit_exceeded" },
  ATTEMPT_STATUS: { STARTED: "started", FINISHED: "finished" },
  LANGUAGES: ["python", "javascript", "cpp", "java"],
  DOCKER_IMAGES: {
    python: "python:3.12-alpine",
    javascript: "node:20-alpine",
    cpp: "gcc:latest",
    java: "eclipse-temurin:21-alpine",
  },
}
