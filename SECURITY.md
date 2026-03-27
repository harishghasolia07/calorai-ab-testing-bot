# 🚨 SECURITY ALERT

## ⚠️ IMMEDIATE ACTION REQUIRED

**If you've exposed credentials, you MUST revoke them immediately:**

### 1. Revoke Telegram Bot Token
```bash
# Create a new bot with @BotFather on Telegram
# OR revoke the current token:
# 1. Open @BotFather on Telegram
# 2. Send /mybots
# 3. Select your bot
# 4. Bot Settings → Revoke token
```

### 2. Rotate Statsig API Key
```bash
# 1. Go to https://console.statsig.com/
# 2. Navigate to Settings → API Keys
# 3. Delete the exposed key
# 4. Generate a new Server Secret Key
```

### 3. Rotate Neon Database Credentials
```bash
# 1. Go to https://console.neon.tech/
# 2. Select your project
# 3. Settings → Reset password
# 4. Update your connection string
```

---

## 🔒 Security Best Practices

### Never Commit Sensitive Data
- ✅ Use `.env.local` for all credentials (already in .gitignore)
- ✅ Use placeholder values in documentation
- ✅ Review files before `git add`
- ❌ Never commit real tokens, keys, or passwords

### Before Pushing to GitHub
```bash
# Check for exposed credentials
git diff --cached | grep -E "(token|key|password|secret)"

# If you find any, remove them immediately
git reset HEAD <file>
```

### If You've Already Pushed Credentials
1. **Revoke ALL exposed credentials immediately**
2. **Remove sensitive data from git history:**
   ```bash
   # Use BFG Repo-Cleaner or git-filter-repo
   # DO NOT just delete the file - it stays in git history!
   ```
3. **Force push the cleaned history** (if possible)
4. **Notify anyone who may have cloned the repo**

---

## 📝 Checklist Before Push

- [ ] All credentials are in `.env.local`
- [ ] `.env.local` is in `.gitignore`
- [ ] No real tokens in documentation files
- [ ] No real tokens in code comments
- [ ] No connection strings with passwords
- [ ] Ran `git diff --cached` to verify

---

## 🛡️ What to Keep Secret

- Telegram Bot Tokens
- Statsig API Keys
- Database Connection Strings (with passwords)
- API Keys and Secrets
- OAuth Client Secrets
- Private Keys and Certificates
- ngrok Auth Tokens
- Expo Access Tokens

---

## ✅ Safe to Commit

- Code files with placeholder values
- `.env.example` with dummy values
- Documentation with `YOUR_TOKEN_HERE` placeholders
- Configuration files without secrets
- Public endpoints and URLs

---

## 📚 Resources

- [GitHub: Removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
- [OWASP: Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [12 Factor App: Config](https://12factor.net/config)
