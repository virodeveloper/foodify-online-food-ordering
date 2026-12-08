# Foodify — Deployment guide

Foodify runs as three Docker containers (nginx, the Node.js API and MongoDB)
described in [`docker-compose.yml`](../docker-compose.yml). The same file is
used on a laptop and on AWS.

- [Current live deployment](#current-live-deployment)
- [A. Run it locally with Docker](#a-run-it-locally-with-docker)
- [B. Deploy to AWS with CloudFormation](#b-deploy-to-aws-with-cloudformation)
- [C. Update, inspect and remove the AWS deployment](#c-update-inspect-and-remove-the-aws-deployment)
- [D. Run without Docker (development)](#d-run-without-docker-development)

## Current live deployment

| | |
| --- | --- |
| Customer website | http://54.79.73.197/ |
| Admin dashboard | http://54.79.73.197/admin/ |
| API health check | http://54.79.73.197/api/health |
| AWS region | `ap-southeast-2` (Sydney) |
| CloudFormation stack | `foodify`, created 8 December 2026, `CREATE_COMPLETE` in about 7 minutes |
| Resources | EC2 `t3.micro` (Amazon Linux 2023), Elastic IP, security group (port 80 only), IAM role + instance profile |

Evidence from the AWS CLI is in
[`docs/test-results/7-aws-deployment.txt`](test-results/7-aws-deployment.txt):

![AWS deployment evidence](screenshots/tests-7-aws-deployment.png)

The admin login for this deployment is kept in
`deploy/aws/admin-credentials.local` on the deployer's machine. That file is
git-ignored and is not part of this repository.

## A. Run it locally with Docker

Requirements: Docker Desktop.

```bash
cp .env.example .env          # then put a random value in JWT_SECRET
docker compose up -d --build
```

| URL | What |
| --- | --- |
| http://localhost:8080/ | Customer website |
| http://localhost:8080/admin/ | Admin dashboard (login = `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`) |
| http://localhost:8080/api/health | API health check |

On first start the API fills the empty database with the demo menu, three
promo codes (`WELCOME10`, `FLAT200`, `FREEDEL`) and the admin account.

Stop with `docker compose down` (add `-v` to also delete the database).

## B. Deploy to AWS with CloudFormation

The template [`deploy/aws/cloudformation.yml`](../deploy/aws/cloudformation.yml)
creates everything: a security group (port 80 only), an IAM role for Systems
Manager, one EC2 instance and an Elastic IP. On first boot the instance
installs Docker, clones this repository, writes a `.env` with a freshly
generated `JWT_SECRET`, builds the images and starts the stack. CloudFormation
waits until `http://<ip>/api/health` answers before it reports success.

### Requirements

1. An AWS account and the AWS CLI configured (`aws configure`) with a user that
   may create EC2, IAM and CloudFormation resources.
2. This repository pushed to a **public** GitHub URL (the server clones it).
3. A region with a default VPC (every new account has one).

### Create the stack

```bash
aws cloudformation deploy \
  --stack-name foodify \
  --template-file deploy/aws/cloudformation.yml \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides \
      RepositoryUrl=https://github.com/<your-user>/<your-repo>.git \
      AdminEmail=<admin-email> \
      AdminPassword=<admin-password>
```

This takes about 8 to 12 minutes (most of it is building the images on the
instance). Then print the public URLs:

```bash
aws cloudformation describe-stacks --stack-name foodify \
  --query "Stacks[0].Outputs[].[OutputKey,OutputValue]" --output table
```

The same template can be uploaded in the AWS console instead:
CloudFormation → Create stack → Upload a template file → fill in the three
parameters → tick "I acknowledge that AWS CloudFormation might create IAM
resources" → Submit. The URLs appear in the stack's **Outputs** tab.

### Cost

`t3.micro`, 20 GB of gp3 storage and one Elastic IP attached to a running
instance are covered by the AWS free tier on eligible accounts. Outside the
free tier the stack costs roughly USD 0.40 per day. Delete the stack when the
project has been graded (see below) so nothing keeps running.

## C. Update, inspect and remove the AWS deployment

There is no SSH key and port 22 is closed. Use Systems Manager instead:

```bash
INSTANCE=$(aws cloudformation describe-stacks --stack-name foodify \
  --query "Stacks[0].Outputs[?OutputKey=='InstanceId'].OutputValue" --output text)

# open a shell on the server (needs the Session Manager plugin)
aws ssm start-session --target "$INSTANCE"

# or run one command without a shell: ship the latest commit
aws ssm send-command --instance-ids "$INSTANCE" \
  --document-name AWS-RunShellScript \
  --parameters 'commands=["cd /opt/foodify && git pull && bash deploy/aws/deploy.sh"]'
```

Useful on the server:

```bash
cd /opt/foodify
sudo docker compose ps               # container status and health
sudo docker compose logs -f api      # API logs
sudo cat /var/log/foodify-setup.log  # first-boot installation log
```

Remove everything (instance, IP, security group, role and all data):

```bash
aws cloudformation delete-stack --stack-name foodify
```

## D. Run without Docker (development)

Requirements: Node.js 20+ and a MongoDB server (local or Atlas).

```bash
# 1. API on http://localhost:4000
cd Backend
cp .env.example .env      # set DB_URI if MongoDB is not on localhost
npm install
npm run dev

# 2. Customer site on http://localhost:5173
cd Frontend && npm install && npm run dev

# 3. Admin dashboard on http://localhost:5174/admin/
cd Admin && npm install && npm run dev
```

The Vite dev servers proxy `/api` to `http://localhost:4000`, so no CORS setup
or URL configuration is needed.

## Environment variables

| Variable | Used by | Default | Meaning |
| --- | --- | --- | --- |
| `JWT_SECRET` | API | none (required in production) | Signs login tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | API | none | First administrator, created on start if missing |
| `DB_URI` | API | `mongodb://127.0.0.1:27017/foodify` | MongoDB connection string |
| `PORT` | API | `4000` | API port |
| `CORS_ORIGINS` | API | empty | Extra allowed browser origins (not needed behind nginx) |
| `DELIVERY_FEE` | API | `150` | Delivery fee in rupees |
| `MIN_ORDER_AMOUNT` | API | `300` | Smallest subtotal that can be ordered |
| `RATE_LIMIT_ENABLED` | API | `true` in production | Limits login attempts per IP |
| `SEED_ON_START` | API | `false` (`true` in Docker) | Insert demo data into an empty database |
| `WEB_PORT` | Compose | `8080` | Host port for the website (`80` on AWS) |
