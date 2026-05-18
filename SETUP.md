# Local Environment Setup Guide

This guide will help you install the necessary tools to develop and deploy the Learning Futures Hackathon project.

## 1. Install Node.js (v20 or newer)

Node.js is the runtime used for both the frontend and backend. **Any version from 20 onwards (e.g., v21, v22) will work perfectly.**

### **macOS**
- **Option 1 (Homebrew):** `brew install node@20`
- **Option 2 (Direct):** Download the macOS Installer from [nodejs.org](https://nodejs.org/en/download/) (select LTS).

### **Windows**
- **Option 1 (Direct):** Download the Windows Installer (.msi) from [nodejs.org](https://nodejs.org/en/download/) (select LTS).
- **Option 2 (Winget):** `winget install OpenJS.NodeJS.LTS`

### **Linux (Ubuntu/Debian)**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**Verify installation:**
```bash
node --version # Should be v20.x.x or newer
npm --version
```

---

## 2. Install AWS CLI

The AWS CLI is required to deploy your infrastructure to the Innovation Sandbox.

### **macOS**
- **Option 1 (Direct):** Download the [macOS PKG installer](https://awscli.amazonaws.com/AWSCLIV2.pkg).
- **Option 2 (Homebrew):** `brew install awscli`

### **Windows**
- **Option 1 (Direct):** Download and run the [AWS CLI MSI installer for Windows](https://awscli.amazonaws.com/AWSCLIV2.msi).
- **Option 2 (Winget):** `winget install Amazon.AWSCLI`

### **Linux**
```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

**Verify installation:**
```bash
aws --version # Should show aws-cli/2.x.x
```

---

## 3. Configure AWS Credentials

Once you have the AWS CLI installed, you need to configure it with the credentials provided in the Innovation Sandbox portal.

1. **Log in** to your Innovation Sandbox portal.
2. Find your assigned sandbox and click **"Command line or programmatic access"**.

![Find AWS credentials step 1](./docs/images/aws_credentials_1.png)

3. Copy the **Environment Variables** (Option 1) and paste them into your terminal.

![Find AWS credentials step 2](./docs/images/aws_credentials_2.png)

**Test your connection:**
```bash
aws sts get-caller-identity
```
If you see your Account ID and User ID, you are ready to deploy!

---

## 4. Troubleshooting

- **"Command not found":** Restart your terminal after installation.
- **"ExpiredToken":** Sandbox credentials expire every few hours. Go back to the portal and copy fresh ones.
- **Node version mismatch:** If you have an older version of Node, use `nvm` (Node Version Manager) to switch to version 20.
