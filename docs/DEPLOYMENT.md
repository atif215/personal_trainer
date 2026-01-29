# DEPLOYMENT - FitTrainer Platform

Production deployment guide for Staging, Production, and Monitoring.

---

## 🚀 Deployment Architecture

```
┌─────────────────┐
│   Git Repo      │
│  (GitHub/GitLab)│
└────────┬────────┘
         │
         ▼
┌─────────────────────────┐
│   CI/CD Pipeline        │
│  (GitHub Actions/GitLab)│
└────────┬────────────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌──────────┐ ┌──────────────┐
│ Staging  │ │  Production  │
│  (AWS)   │ │    (AWS)     │
└────┬─────┘ └──────┬───────┘
     │              │
     ▼              ▼
  ECS Container   ECS Container
  Auto-scaled     Auto-scaled
```

---

## 📋 Prerequisites

### AWS Account Setup

```bash
# Install AWS CLI
brew install awscli              # macOS
choco install awscliv2           # Windows
apt-get install awscli           # Linux

# Configure credentials
aws configure
# Enter: Access Key ID, Secret Access Key, Default Region (us-east-1)

# Verify setup
aws ec2 describe-regions
```

### Other Requirements

- [ ] Docker installed (`docker --version`)
- [ ] Terraform or CloudFormation knowledge
- [ ] Domain name registered
- [ ] SSL certificate (or use AWS Certificate Manager)
- [ ] Monitoring tool set up (CloudWatch/Datadog)

---

## 🐳 Docker Setup

### 1. Create Dockerfile

`Dockerfile` in backend directory:

```dockerfile
# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Runtime stage
FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY src/ ./src/
COPY .env .env

EXPOSE 5000
ENV NODE_ENV=production
CMD ["node", "src/index.js"]
```

### 2. Create docker-compose.yml

```yaml
version: '3.8'

services:
  api:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=fittrainer_db
      - DB_USER=postgres
      - DB_PASSWORD=${DB_PASSWORD}
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - postgres
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  postgres:
    image: postgres:16-alpine
    environment:
      - POSTGRES_DB=fittrainer_db
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - db_data:/var/lib/postgresql/data
      - ./backend/src/db/schema.sql:/docker-entrypoint-initdb.d/schema.sql
    ports:
      - "5432:5432"

volumes:
  db_data:
```

### 3. Build & Test Locally

```bash
# Build image
docker build -t fittrainer:latest ./backend

# Run container
docker run -p 5000:5000 \
  -e DB_HOST=localhost \
  -e JWT_SECRET=your_secret \
  fittrainer:latest

# Test
curl http://localhost:5000/health
```

---

## 🔧 AWS Deployment (ECS)

### 1. Push Image to ECR

```bash
# Create ECR repository
aws ecr create-repository --repository-name fittrainer-api

# Login to ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Tag and push image
docker tag fittrainer:latest YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fittrainer-api:latest
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fittrainer-api:latest
```

### 2. Create RDS Database

```bash
# Create PostgreSQL RDS instance
aws rds create-db-instance \
  --db-instance-identifier fittrainer-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --engine-version 16 \
  --master-username postgres \
  --master-user-password YOUR_SECURE_PASSWORD \
  --allocated-storage 100 \
  --vpc-security-group-ids sg-xxxxx \
  --db-name fittrainer_db \
  --publicly-accessible false

# Wait for creation (5-10 minutes)
aws rds describe-db-instances --db-instance-identifier fittrainer-db
```

### 3. Configure ECS Task

Create `task-definition.json`:

```json
{
  "family": "fittrainer-api",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "fittrainer-api",
      "image": "YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fittrainer-api:latest",
      "portMappings": [
        {
          "containerPort": 5000,
          "hostPort": 5000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        },
        {
          "name": "DB_HOST",
          "value": "fittrainer-db.xxxxx.us-east-1.rds.amazonaws.com"
        },
        {
          "name": "DB_NAME",
          "value": "fittrainer_db"
        },
        {
          "name": "DB_USER",
          "value": "postgres"
        }
      ],
      "secrets": [
        {
          "name": "DB_PASSWORD",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:ACCOUNT_ID:secret:fittrainer/db-password"
        },
        {
          "name": "JWT_SECRET",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:ACCOUNT_ID:secret:fittrainer/jwt-secret"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/fittrainer-api",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      },
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:5000/health || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3
      }
    }
  ]
}
```

### 4. Create ECS Service

```bash
# Register task definition
aws ecs register-task-definition --cli-input-json file://task-definition.json

# Create ECS cluster
aws ecs create-cluster --cluster-name fittrainer

# Create service
aws ecs create-service \
  --cluster fittrainer \
  --service-name fittrainer-api \
  --task-definition fittrainer-api:1 \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxxxx,subnet-yyyyy],securityGroups=[sg-xxxxx],assignPublicIp=ENABLED}" \
  --load-balancers targetGroupArn=arn:aws:elasticloadbalancing:us-east-1:ACCOUNT_ID:targetgroup/fittrainer/xxxxx,containerName=fittrainer-api,containerPort=5000
```

---

## 🌐 Load Balancer & Auto-scaling

### 1. Create Application Load Balancer

```bash
aws elbv2 create-load-balancer \
  --name fittrainer-alb \
  --subnets subnet-xxxxx subnet-yyyyy \
  --security-groups sg-xxxxx \
  --scheme internet-facing

# Create target group
aws elbv2 create-target-group \
  --name fittrainer-targets \
  --protocol HTTP \
  --port 5000 \
  --vpc-id vpc-xxxxx
```

### 2. Configure Auto-scaling

```bash
# Create auto-scaling group
aws autoscaling create-auto-scaling-group \
  --auto-scaling-group-name fittrainer-asg \
  --min-size 2 \
  --max-size 10 \
  --desired-capacity 3 \
  --launch-template LaunchTemplateName=fittrainer,Version=\$Latest \
  --load-balancer-names fittrainer-alb

# Scale based on CPU
aws autoscaling put-scaling-policy \
  --auto-scaling-group-name fittrainer-asg \
  --policy-name cpu-scaling \
  --policy-type TargetTrackingScaling \
  --target-tracking-configuration TargetValue=70.0,PredefinedMetricSpecification={PredefinedMetricType=ASGAverageCPUUtilization}
```

---

## 🔐 Domain & SSL Setup

### 1. Point Domain to Load Balancer

```bash
# Get Load Balancer DNS
aws elbv2 describe-load-balancers --names fittrainer-alb \
  --query 'LoadBalancers[0].DNSName' --output text
# Output: fittrainer-alb-XXXXX.us-east-1.elb.amazonaws.com

# In DNS provider (GoDaddy, Route53, etc.):
# Create CNAME or A record pointing to this DNS
```

### 2. Add SSL Certificate

```bash
# Request certificate from AWS Certificate Manager
aws acm request-certificate \
  --domain-name fittrainer.com \
  --subject-alternative-names www.fittrainer.com \
  --validation-method DNS

# Approve in Certificate Manager console, then:
aws elbv2 modify-listener \
  --listener-arn arn:aws:elasticloadbalancing:us-east-1:ACCOUNT_ID:listener/app/fittrainer-alb/xxxxx/yyyyy \
  --protocol HTTPS \
  --port 443 \
  --certificates CertificateArn=arn:aws:acm:us-east-1:ACCOUNT_ID:certificate/xxxxx
```

---

## 🗄️ Database Backup & Recovery

### 1. Automated Backups

```bash
# Modify RDS to enable automated backups
aws rds modify-db-instance \
  --db-instance-identifier fittrainer-db \
  --backup-retention-period 30 \
  --preferred-backup-window "03:00-04:00" \
  --preferred-maintenance-window "mon:04:00-mon:05:00"
```

### 2. Manual Snapshot

```bash
# Create snapshot
aws rds create-db-snapshot \
  --db-instance-identifier fittrainer-db \
  --db-snapshot-identifier fittrainer-db-backup-2024-01-15

# List snapshots
aws rds describe-db-snapshots

# Restore from snapshot
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier fittrainer-db-restored \
  --db-snapshot-identifier fittrainer-db-backup-2024-01-15
```

---

## 📊 Monitoring & Alerts

### 1. CloudWatch Setup

```bash
# Create alarm for high CPU
aws cloudwatch put-metric-alarm \
  --alarm-name fittrainer-api-high-cpu \
  --alarm-description "Alert when CPU exceeds 80%" \
  --metric-name CPUUtilization \
  --namespace AWS/ECS \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1 \
  --alarm-actions arn:aws:sns:us-east-1:ACCOUNT_ID:fittrainer-alerts
```

### 2. Enable Logging

```bash
# Create CloudWatch log group
aws logs create-log-group --log-group-name /ecs/fittrainer-api

# View logs
aws logs tail /ecs/fittrainer-api --follow

# Inspect specific error
aws logs filter-log-events \
  --log-group-name /ecs/fittrainer-api \
  --filter-pattern "ERROR"
```

---

## 🚀 Staging Environment

Create a separate staging environment before production:

```bash
# Apply same steps with:
# - Cluster: fittrainer-staging
# - Database: fittrainer-staging-db
# - Domain: staging.fittrainer.com
# - Smaller instance types (t3.small instead of t3.medium)
# - 1 running instance (scale to 2 on demand)
```

---

## ✅ Pre-Production Checklist

### Code
- [ ] All tests pass (`npm test`)
- [ ] Code reviewed and approved
- [ ] No console.log() in production code
- [ ] Error handling is comprehensive
- [ ] No hardcoded credentials

### Database
- [ ] Schema migrations tested
- [ ] Backups configured
- [ ] Indexes verified for performance
- [ ] Connection pooling configured

### Security
- [ ] JWT secret is strong
- [ ] 2FA enabled for admin
- [ ] SSL certificate installed
- [ ] Rate limiting active
- [ ] CORS configured correctly
- [ ] Audit logging enabled

### Infrastructure
- [ ] Load balancer configured
- [ ] Auto-scaling policies set
- [ ] CloudWatch alarms set
- [ ] Log rotation configured
- [ ] Disaster recovery plan documented

### Monitoring
- [ ] Application monitoring (DataDog, New Relic)
- [ ] Uptime monitoring configured
- [ ] Alert notifications working
- [ ] Metrics dashboard created
- [ ] Performance baselines established

---

## 🔄 Rollback Plan

If deployment fails:

```bash
# Revert to previous task definition
aws ecs update-service \
  --cluster fittrainer \
  --service fittrainer-api \
  --task-definition fittrainer-api:PREVIOUS_VERSION

# Rollback database (if schema changed)
# 1. Restore from backup
# 2. Test thoroughly
# 3. Redeploy application
```

---

## 🔄 Continuous Deployment

### GitHub Actions Pipeline

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Test
        run: |
          npm install
          cd backend && npm install && npm test
      
      - name: Build Docker image
        run: docker build -t fittrainer:${{ github.sha }} ./backend
      
      - name: Push to ECR
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        run: |
          aws ecr get-login-password | docker login --username AWS --password-stdin YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com
          docker tag fittrainer:${{ github.sha }} YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fittrainer-api:latest
          docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/fittrainer-api:latest
      
      - name: Update ECS Service
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        run: |
          aws ecs update-service --cluster fittrainer --service fittrainer-api --force-new-deployment
```

---

## 📈 Scaling Considerations

### Horizontal Scaling
- Load Balancer distributes traffic
- Auto-scaling adds/removes instances
- Database read replicas for high load

### Vertical Scaling
- Upgrade instance types (t3.small → t3.medium → t3.large)
- Increase database storage
- Increase memory allocation

### Caching
- Redis for session data
- CloudFront for static assets
- Database query caching

---

## 🆘 Troubleshooting

### Container won't start
```bash
# Check logs
aws logs tail /ecs/fittrainer-api --follow

# Common issues:
# - Database credentials wrong
# - Port 5000 already in use
# - Missing environment variables
```

### Database connection timeout
```bash
# Verify RDS is accessible
psql -h fittrainer-db.xxxxx.rds.amazonaws.com -U postgres

# Check security groups
aws ec2 describe-security-groups --group-ids sg-xxxxx
```

### High latency
```bash
# Check CloudWatch metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/ECS \
  --metric-name CPUUtilization \
  --start-time 2024-01-15T10:00:00Z \
  --end-time 2024-01-15T11:00:00Z \
  --period 60 \
  --statistics Average
```

---

## 📞 Support & Escalation

For issues during deployment:
1. Check CloudWatch logs first
2. Verify all prerequisites are met
3. Test in staging environment
4. Contact AWS Support (for infrastructure)
5. Review code/database changes

---

**Last Updated:** When production cleanup was completed  
**Status:** ✅ Production Ready  
**Tested On:** AWS, Docker, ECS, RDS
