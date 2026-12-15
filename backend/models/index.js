const User = require("./User")
const Organisation = require("./Organisation")
const Membership = require("./Membership")
const Question = require("./Question")
const TestCase = require("./TestCase")
const Submission = require("./Submission")
const CaseResult = require("./CaseResult")
const Assessment = require("./Assessment")
const AssessmentQuestion = require("./AssessmentQuestion")
const Invitation = require("./Invitation")
const Attempt = require("./Attempt")
const Draft = require("./Draft")
const IntegrityEvent = require("./IntegrityEvent")
const AssessmentPermission = require("./AssessmentPermission")
const AuditLog = require("./AuditLog")
const Solution = require("./Solution")
const SolutionComment = require("./SolutionComment")

Organisation.hasMany(Membership, { foreignKey: "org_id" })
Membership.belongsTo(Organisation, { foreignKey: "org_id" })
Membership.belongsTo(User, { foreignKey: "user_id" })
User.hasMany(Membership, { foreignKey: "user_id" })

Organisation.hasMany(Question, { foreignKey: "org_id" })
Question.belongsTo(Organisation, { foreignKey: "org_id" })

Question.hasMany(TestCase, { foreignKey: "question_id" })
TestCase.belongsTo(Question, { foreignKey: "question_id" })

User.hasMany(Submission, { foreignKey: "user_id" })
Submission.belongsTo(User, { foreignKey: "user_id" })
Question.hasMany(Submission, { foreignKey: "question_id" })
Submission.belongsTo(Question, { foreignKey: "question_id" })

Submission.hasMany(CaseResult, { foreignKey: "submission_id" })
CaseResult.belongsTo(Submission, { foreignKey: "submission_id" })
CaseResult.belongsTo(TestCase, { foreignKey: "case_id" })
TestCase.hasMany(CaseResult, { foreignKey: "case_id" })

Organisation.hasMany(Assessment, { foreignKey: "org_id" })
Assessment.belongsTo(Organisation, { foreignKey: "org_id" })

Assessment.hasMany(AssessmentQuestion, { foreignKey: "assessment_id" })
AssessmentQuestion.belongsTo(Assessment, { foreignKey: "assessment_id" })
AssessmentQuestion.belongsTo(Question, { foreignKey: "question_id" })
Question.hasMany(AssessmentQuestion, { foreignKey: "question_id" })

Assessment.hasMany(Invitation, { foreignKey: "assessment_id" })
Invitation.belongsTo(Assessment, { foreignKey: "assessment_id" })
Invitation.belongsTo(User, { foreignKey: "user_id" })

Assessment.hasMany(Attempt, { foreignKey: "assessment_id" })
Attempt.belongsTo(Assessment, { foreignKey: "assessment_id" })
Attempt.belongsTo(User, { foreignKey: "user_id" })
User.hasMany(Attempt, { foreignKey: "user_id" })

AuditLog.belongsTo(User, { foreignKey: "admin_id", as: "Admin" })

Question.hasMany(Solution, { foreignKey: "question_id" })
Solution.belongsTo(Question, { foreignKey: "question_id" })
User.hasMany(Solution, { foreignKey: "user_id" })
Solution.belongsTo(User, { foreignKey: "user_id" })

Solution.hasMany(SolutionComment, { foreignKey: "solution_id" })
SolutionComment.belongsTo(Solution, { foreignKey: "solution_id" })
User.hasMany(SolutionComment, { foreignKey: "user_id" })
SolutionComment.belongsTo(User, { foreignKey: "user_id" })

module.exports = { User, Organisation, Membership, Question, TestCase, Submission, CaseResult, Assessment, AssessmentQuestion, Invitation, Attempt, Draft, IntegrityEvent, AssessmentPermission, AuditLog, Solution, SolutionComment }
