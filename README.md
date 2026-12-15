# GapFinder

GapFinder is a quiz for the end of middle school. It shows where a student stands on what colleges look for, and their next steps.
Built from the design prototypes in [`prototype/`](prototype/) (kept for reference only).

It runs on AWS with **no servers and no Lambda functions**: CloudFront serves the site from S3, and API Gateway writes quiz answers and feedback straight into DynamoDB.

## What's in it

| Folder | What it is |
| --- | --- |
| `web/` | React + TypeScript app (Vite): the home page at `/`, the quiz at `/gapfinder`, and the signed-in `/admin` page. Saving is in `web/src/lib/gapfinderStore.ts`, the PDF in `gapfinderPdf.ts`, the admin CSV in `adminCsv.ts`. The site-wide design is in `web/src/styles/site.css` |
| `shared/` | The quiz itself: questions, notes and resource links (`gapfinderData.ts`), scoring (`gapfinderScore.ts`), the JSON schema every save is checked against (`schemas.ts`), and the feedback form's questions and schema (`feedback.ts`) |
| `infra/` | AWS CDK stack: S3, CloudFront, API Gateway, DynamoDB and Cognito. `lib/templates.ts` holds the API Gateway → DynamoDB mappings |
| `mock-api/` | A local stand-in for the AWS API, for development only. Never deployed |
| `scripts/deploy.mjs` | The deploy script |

### How it works

```
Browser → CloudFront ─┬─ /*      → S3 (the React app)
                      └─ /api/*  → API Gateway → DynamoDB
                                    └─ /api/admin/* needs a Cognito sign-in
```

Students don't sign up. Before the quiz they type their **first name only**. Each quiz gets a random id, and its answers are saved as the student goes (`PUT /api/sessions`, a moment after each answer). A copy is also kept in the browser, so they can stop and come back on the same device. The browser also keeps a second random id that proves the quiz is its own, so nobody else can overwrite it. That id is never shown to admins. API Gateway checks every save against the JSON schema in `shared/src/schemas.ts`: only real question keys and option numbers are accepted, and names are 1–30 characters. Then a mapping template turns the save into a DynamoDB call.

One DynamoDB table holds one item per quiz: the first name, the answers, how far the student got, and when they started, last saved and finished.

After their results, students are asked for **feedback**: 8 short questions, only the first required (`POST /api/feedback`, saved to a second table). If it can't be sent, the browser keeps it and sends it later. Details are in [`docs/feedback-api.md`](docs/feedback-api.md).

The **admin page** (`/admin`) lists every student, with a dot for each of the 8 areas (strong, partly there, missing, or not answered yet). It also shows totals by area and each student's answers. **Download CSV** exports the students shown, with each area's result and every answer. Names that look like spreadsheet formulas are defused. Admins can **delete** a student's quiz, for example when a family asks; their feedback is deleted with it. A **Feedback** section shows how students rated GapFinder, what they'd improve, and has its own CSV download.

Results can also be downloaded as a PDF by the student. It's built in the browser.

Old addresses still work: `/snapshot` redirects to `/gapfinder`, and `/tips`, `/mentors` and the other old pages redirect to the home page. The AWS stack and npm packages keep the older name `MyBigQuest` / `my-big-quest`, because renaming the stack would replace the live site.

## Run it locally

Needs Node 22+.

```bash
npm install
npm run dev:api
npm run dev:web
```

Open http://localhost:5173. `dev:api` runs the mock API, which keeps data in `.local/mock-db.json` (delete it to start fresh). Locally, `/admin` opens without signing in (`web/public/config.json` says `"mode": "dev"`).

Tests (no AWS needed):

```bash
npm test
```

They cover the quiz content and scoring, the save and feedback schemas, the mock API, the API Gateway mapping templates (rendered with a Velocity engine, including names with quotes, newlines and emoji), the admin CSV, and the PDF report.

## Deploy to AWS

Deploy with the script. It checks your AWS access, typechecks, tests, builds the web app, runs `cdk deploy`, uploads the site to S3, clears the CloudFront cache, then smoke-tests the live site:

```bash
npm run deploy -- staging --admin-email you@example.com
```

That's the first deploy. `--admin-email` creates the first admin, and Cognito emails them a temporary password. Later deploys leave it out. Add `--bootstrap` if the AWS account and region have never been set up for CDK. The first deploy takes about 5–10 minutes, mostly CloudFront.

For prod:

```bash
npm run deploy -- prod
```

Prod asks you to type `prod` to confirm, refuses uncommitted changes, and always runs the tests.

Prod asks you to type `prod` to confirm, refuses uncommitted changes, and always runs the tests. The prod table has deletion protection and point-in-time recovery, and is kept if the stack is deleted.

**Stacks deployed before GapFinder** still have the old `QuizSessions`, `Feedback` and `MentorRequests` tables. GapFinder stores answers in a different shape, so it uses a new table, and the next deploy removes the old ones from the stack. The script warns you first. On staging they are deleted with their data. On prod they were set to be kept, so they stay in the account outside the stack until you delete them by hand. Export any data you need first. Admin accounts are kept: it's the same Cognito user pool.

| Option | What it does |
| --- | --- |
| `--admin-email <email>` | First deploy only: invite the first admin |
| `--profile <name>` / `--region <region>` | Which AWS profile and region to use |
| `--dry-run` | Checks, tests, build and `cdk synth` only. Makes no AWS calls |
| `--yes` | No confirmation prompt; approves IAM changes automatically (for CI) |
| `--skip-tests` | Skip typecheck and tests (staging only) |
| `--allow-dirty` | Let prod deploy with uncommitted changes |

Run `npm run deploy -- --help` for the full list. The stack's outputs are saved to `.local/outputs-<stage>.json`, and the deploy prints the site and admin URLs.

Cost at low traffic is close to $0: DynamoDB, API Gateway and CloudFront are pay-per-request, and Cognito is free for a handful of admins.

The site's S3 bucket is kept if the stack is deleted (emptying it automatically would need a Lambda). Empty and delete it by hand if you tear a stage down.

### Deploy from your own computer

Anyone in the `mbq-deployers` IAM group can deploy. The group's `MyBigQuestDeploy` policy only lets them run CDK's deploy and upload roles, read the app's stack templates (CDK compares them before deploying), upload the site, and clear the CloudFront cache. It deliberately doesn't allow CDK's lookup role, which can read every table. They can't read the student data, sign in to the AWS console, or touch anything else in the account.

**One-time setup:**

1. Install [Node.js 22+](https://nodejs.org), [Git](https://git-scm.com), and the [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html).
2. Save the access key you were sent as an AWS profile. Paste the key ID and secret when asked, enter `us-east-1` for the region, and `json` for the output format:
   ```bash
   aws configure --profile mbq
   ```
3. Check that it works. It should print an ARN ending in your user name:
   ```bash
   aws sts get-caller-identity --profile mbq
   ```
4. Get the code:
   ```bash
   git clone https://github.com/kssatishkumar/Gapfinder
   cd Gapfinder
   npm install
   ```

**Each deploy:**

```bash
git pull
npm install
npm run deploy -- staging --profile mbq
```

Always `git pull` first. A deploy from an older copy puts staging back to that older version. Keep the access key secret: don't commit it, paste it into chat, or put it in a `.env` file in the repo.

**To give someone access** (needs an account admin):

```bash
aws iam create-user --user-name <name> --tags Key=project,Value=my-big-quest
```

```bash
aws iam add-user-to-group --group-name mbq-deployers --user-name <name>
```

Then in the IAM console, open **Users** → the user → **Security credentials** → **Create access key**, choose **Command Line Interface (CLI)**, and send them the key privately. To remove access, delete the user's access key or the user.

### Admin sign-in

Admins sign in with Amazon Cognito at `<site>/admin`. Everyone in the stage's Cognito user pool is an admin, and there's no sign-up, so admins have to be invited:

1. Open the Cognito console, then the user pool named `my-big-quest-admins-<stage>`.
2. **Create user**: enter their email and choose **Send an email invitation**.

Or with the AWS CLI:

```bash
aws cognito-idp admin-create-user --user-pool-id <UserPoolId> --username person@example.com --user-attributes Name=email,Value=person@example.com Name=email_verified,Value=true --desired-delivery-mediums EMAIL
```

On first sign-in they set their own password. Admins can turn on an authenticator-app code (MFA) in Cognito. To remove someone, delete or disable their user.

API Gateway checks the Cognito sign-in on every `/api/admin/*` request. The admin page sends its token in an `X-Auth` header, which CloudFront forwards to API Gateway.

## Not done yet

- Privacy: the quiz tells students that their first name and answers are saved for the GapFinder team. Feedback has a free-text box, which may hold personal details despite the form asking students not to. Before using it with a school, check the school's or district's rules for student data (most students are under 13, so a parent notice may be needed), and decide how long to keep it. There's no automatic deletion yet; admins delete by hand.
- The admin page reads the whole table in one request (up to 1 MB, roughly a few thousand quizzes). Paging will be needed past that.
- Custom domain: the site uses the CloudFront `*.cloudfront.net` address until a domain and certificate are added.
- CI/CD (GitHub Actions) for automatic deploys.
