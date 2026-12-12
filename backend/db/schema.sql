CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text NOT NULL DEFAULT 'temp',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  statement text NOT NULL,
  difficulty text NOT NULL DEFAULT 'easy',
  status text NOT NULL DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE test_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES questions(id),
  position int NOT NULL,
  input text NOT NULL,
  expected_output text NOT NULL,
  hidden boolean NOT NULL DEFAULT false,
  UNIQUE (question_id, position)
);
CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  question_id uuid NOT NULL REFERENCES questions(id),
  language text NOT NULL,
  code text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  verdict text,
  passed_count int,
  total_count int,
  score_fraction numeric,
  received_at timestamptz NOT NULL DEFAULT now(),
  judged_at timestamptz
);
CREATE TABLE case_results (
  submission_id uuid NOT NULL REFERENCES submissions(id),
  case_id uuid NOT NULL REFERENCES test_cases(id),
  status text NOT NULL,
  stdout text,
  stderr text,
  time_ms int,
  PRIMARY KEY (submission_id, case_id)
);
