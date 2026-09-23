# ☁️ AWS Cloud Integration Guide for Smart Bin

This folder contains everything needed to link your **Smart Bin** frontend directly to **Amazon Web Services (AWS)** using a serverless architecture:

```
Smart Bin Frontend (Browser) 
   │ (HTTPS REST API with CORS)
   ▼
Amazon API Gateway 
   │
   ▼
AWS Lambda (Python 3.11 Microservice)
   │
   ▼
Amazon DynamoDB (SmartBinUsers, SmartBinDisposals, SmartBinRedemptions)
```

---

## 🚀 Quick Deployment Option 1: Using AWS SAM CLI (Recommended)

If you have the [AWS CLI](https://aws.amazon.com/cli/) and [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) installed:

1. Open PowerShell / Terminal in this `aws/` directory:
   ```powershell
   cd "c:\Users\lenovo\OneDrive\Desktop\Smart bin\aws"
   ```

2. Build and deploy:
   ```bash
   sam build
   sam deploy --guided
   ```

3. Provide simple prompts:
   - **Stack Name**: `smart-bin-backend`
   - **AWS Region**: e.g., `us-east-1` (or your nearest region)
   - Allow SAM CLI to create IAM roles: `Y`
   - Allow unauthenticated API invocations: `Y` (for web client access)

4. Once finished, SAM will output:
   ```
   Outputs:
   SmartBinApiEndpoint = https://abcdef1234.execute-api.us-east-1.amazonaws.com/Prod
   ```

5. Copy this URL, open the Smart Bin website, go to the **AWS Cloud** tab, paste the endpoint, and click **Save Settings** & **Test Connection**!

---

## 🛠️ Quick Deployment Option 2: AWS Management Console (No CLI needed)

If you prefer using the AWS Web Console:

### Step 1: Create DynamoDB Tables
1. Go to **AWS DynamoDB Console** -> **Create Table**.
2. Table 1:
   - Table name: `SmartBinUsers`
   - Partition key: `userId` (String)
3. Table 2:
   - Table name: `SmartBinDisposals`
   - Partition key: `userId` (String)
   - Sort key: `timestamp` (String)
4. Table 3:
   - Table name: `SmartBinRedemptions`
   - Partition key: `userId` (String)
   - Sort key: `voucherCode` (String)

### Step 2: Create Lambda Function
1. Go to **AWS Lambda Console** -> **Create Function**.
2. Choose **Author from scratch**.
3. Runtime: **Python 3.11**.
4. Paste the code from `aws/lambda_handler.py`.
5. Under **Configuration** -> **Permissions**, attach the `AmazonDynamoDBFullAccess` policy to the Lambda execution role.

### Step 3: Create API Gateway
1. Go to **API Gateway** -> **Create API** -> **REST API** (Public).
2. Create resources and link to your Lambda function:
   - `ANY /{proxy+}` or individual paths (`/health`, `/disposal`, `/redeem`, `/user`).
3. Click **Actions** -> **Enable CORS** (Allow `*` origins and headers).
4. Click **Deploy API** -> create stage name `prod`.
5. Copy the **Invoke URL** (e.g. `https://xxx.execute-api.us-east-1.amazonaws.com/prod`).

---

## 📱 Connecting the Frontend

1. Open `index.html` in your web browser.
2. Click the **AWS Cloud** link in the navigation header.
3. Toggle **Enable AWS Cloud Sync** to ON.
4. Paste your **API Gateway Endpoint URL**.
5. Click **Test Connection**.
6. When you see:
   `[Status: 200] Successfully connected to AWS Cloud API Gateway!`
   your Smart Bin will now stream every QR deposit and reward redemption to Amazon Web Services automatically!
